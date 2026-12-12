"""Normalização única do texto para COMPARAR e ESTRUTURAR. O texto guardado nunca muda.

Toda comparação entre leituras (extrator × segunda leitura, citação × fonte, gabarito × sistema) passa
por aqui, para que espaços, quebras de linha, hifenização, aspas, travessões e grafia antiga sejam
tratados do mesmo jeito em todo lugar. `normalizar` devolve o texto normalizado e o mapa de posições:
`mapa[i]` é a posição, no texto original, do caractere `i` do texto normalizado. Assim um trecho
achado no normalizado volta ao intervalo exato do original.
"""

import re
import unicodedata

# Aspas e travessões tipográficos viram ASCII: motores de PDF divergem neles.
EQUIVALENTES = {c: '"' for c in "“”„‟«»"} | {c: "'" for c in "‘’‚‛"} | {c: "-" for c in "–—‐‑‒−"}
# Invisíveis: hífen condicional, espaço de largura zero, BOM, marca de direção.
INVISIVEIS = set("­​‌‍⁠﻿‎‏")
TREMA = "̈"


def _hifenizacao(texto, i):
    """Fim do trecho "palavra-<quebra de linha>continuação" a partir do hífen em `i`, ou None.

    Só junta quando há letra antes do hífen, quebra de linha depois (com espaços opcionais) e a
    linha seguinte começa com letra minúscula: "manu-\\ntenção". "Art. 3º-D", "I -" e "auto-\\nProdução"
    (maiúscula) não são juntados.
    """
    if i == 0 or not texto[i - 1].isalpha():
        return None
    j = i + 1
    while j < len(texto) and texto[j] in " \t\r ":
        j += 1
    if j >= len(texto) or texto[j] != "\n":
        return None
    j += 1
    while j < len(texto) and texto[j] in " \t\r \f":
        j += 1
    return j if j < len(texto) and texto[j].islower() else None


def normalizar(texto, espacos="um", hifenizacao=True, trema=True, caixa=False):
    """Texto normalizado e mapa de posições. `espacos`: "um" (sequências viram um espaço),
    "nenhum" (removidos: motores divergem na inferência de espaços) ou "manter"."""
    texto = texto or ""
    saida, mapa = [], []
    i = 0
    while i < len(texto):
        c = texto[i]
        if c in INVISIVEIS:
            i += 1
            continue
        if hifenizacao and c == "-" and (fim := _hifenizacao(texto, i)) is not None:
            i = fim  # "manu-\ntenção" → "manutenção"
            continue
        if c.isspace():
            if espacos == "nenhum" or (espacos == "um" and saida and saida[-1] == " "):
                i += 1
                continue
            if espacos == "um":
                c = " "
        elif unicodedata.combining(c):
            # Acento separado do caractere base: compõe com o anterior (mesma posição de origem).
            composto = unicodedata.normalize("NFC", saida[-1] + c) if saida else ""
            if trema and c == TREMA:
                i += 1
                continue
            if len(composto) == 1:
                saida[-1] = composto
                i += 1
                continue
            # Não compõe ("0" + virama): fica como caractere próprio, para o mapa não perder posição.
        else:
            c = EQUIVALENTES.get(c, c)
            if trema and c in "üÜ":
                c = "u" if c == "ü" else "U"
        for parte in c.casefold() if caixa else c:
            saida.append(parte)
            mapa.append(i)
        i += 1
    if espacos == "um" and saida and saida[0] == " ":
        saida, mapa = saida[1:], mapa[1:]
    if espacos == "um" and saida and saida[-1] == " ":
        saida, mapa = saida[:-1], mapa[:-1]
    return "".join(saida), mapa


def chave(texto):
    """Forma de comparação entre leituras de motores diferentes (sem espaços)."""
    return normalizar(texto, espacos="nenhum")[0]


def espacos(texto):
    """Só colapsa espaços e quebras de linha, para exibir; não muda mais nada."""
    return " ".join((texto or "").split())


_PONTILHADO_FIM = r"\s*(?:\.\s*){%d,}[”\"]*\s*(?:\((?:NR|AC)\))?\s*$"


# Título de seção ou subseção que a extração colou no fim do dispositivo anterior ("…linguagem clara e
# adequada. Informações Detalhadas"): de 1 a 6 palavras com inicial maiúscula (preposições à parte),
# depois do ponto final da frase e sem pontuação própria.
_CONECTIVO = r"(?:d[aeo]s?|e|em|n[ao]s?|para|com|por|ao?s?|à|às)"
_CABECALHO_COLADO = re.compile(
    rf"(?<=[.;:])\s+[A-ZÀ-Ý][\wÀ-ÿ\-]*(?:\s+(?:[A-ZÀ-Ý][\wÀ-ÿ\-]*|{_CONECTIVO})){{0,5}}\s*$"
)


def sem_cabecalho_colado(texto):
    """Tira do fim o título de seção colado: o que sobra é um prefixo literal da fonte."""
    return None if texto is None else _CABECALHO_COLADO.sub("", texto)


def fim_limpo(texto):
    """Sem pontilhado de preenchimento e sem título de seção colado no fim."""
    return sem_cabecalho_colado(sem_pontilhado(texto))


def sem_pontilhado(texto):
    """Tira o pontilhado de preenchimento do fim ("…migração. ......”(NR)"): o que sobra é um
    prefixo literal da fonte, terminado no ponto da frase."""
    if texto is None:
        return None
    t = re.sub(r"(?<=[^.\s]\.)" + _PONTILHADO_FIM % 3, "", texto)
    return re.sub(r"(?<=[^.\s])" + _PONTILHADO_FIM % 4, "", t)


def intervalo_original(mapa, inicio, fim):
    """Intervalo [início, fim) no texto original de um trecho [inicio, fim) do texto normalizado."""
    return mapa[inicio], mapa[fim - 1] + 1


_UNIDADES = {
    "dois": 2, "duas": 2, "tres": 3, "quatro": 4, "cinco": 5, "seis": 6, "sete": 7, "oito": 8, "nove": 9,
    "dez": 10, "onze": 11, "doze": 12, "treze": 13, "quatorze": 14, "catorze": 14, "quinze": 15,
    "dezesseis": 16, "dezessete": 17, "dezoito": 18, "dezenove": 19, "vinte": 20, "trinta": 30,
    "quarenta": 40, "cinquenta": 50, "sessenta": 60, "setenta": 70, "oitenta": 80, "noventa": 90,
    "cem": 100, "cento": 100, "duzentos": 200, "duzentas": 200, "trezentos": 300, "trezentas": 300,
    "quatrocentos": 400, "quatrocentas": 400, "quinhentos": 500, "quinhentas": 500,
    "seiscentos": 600, "seiscentas": 600, "setecentos": 700, "setecentas": 700,
    "oitocentos": 800, "oitocentas": 800, "novecentos": 900, "novecentas": 900,
}  # fmt: skip


def numeros(texto):
    """Valores numéricos do texto, em algarismos ("12", "1.000") ou por extenso ("doze", "cento e oitenta",
    "dois mil"): 12 e doze são o mesmo número. "um"/"uma" sozinhos são artigo; só contam dentro de um número
    composto ("vinte e um"). Inclui também cada parcela de um composto (180, 100 e 80)."""
    valores = {int(m.replace(".", "")) for m in re.findall(r"\d+(?:\.\d{3})+|\d+", texto or "")}
    valores |= {int(m) for m in re.findall(r"\d+", texto or "")}
    sem_acento = "".join(
        c
        for c in unicodedata.normalize("NFD", (texto or "").lower())
        if not unicodedata.combining(c)
    )
    total, atual, aberto = 0, 0, False
    for p in re.findall(r"[a-z]+", sem_acento) + [""]:
        if p in _UNIDADES or (p in {"um", "uma"} and aberto):
            v = _UNIDADES.get(p, 1)
            atual += v
            valores.add(v)
            aberto = False
        elif p == "mil":
            total += (atual or 1) * 1000
            atual, aberto = 0, False
        elif p == "e" and (atual or total):
            aberto = True
            continue
        else:
            if atual or total:
                valores.add(total + atual)
            total, atual, aberto = 0, 0, False
    return valores

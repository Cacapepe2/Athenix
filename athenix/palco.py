"""Modo palco: uma norma nova, do DOU (via INLABS) ou de um arquivo, até os JSON do site, com o tempo
de cada etapa. Sem --executar não há chamada de IA: só o motor e a estimativa de custo.

    python -m athenix.palco --inlabs 24649656
    python -m athenix.palco --inlabs 24649656 --executar --teto-usd 0.55
    python -m athenix.palco --pdf caminho/da/norma.pdf --slug ren1200 --nome "REN ANEEL 1.200/2027"

Etapas: texto oficial (ZIP do INLABS já baixado por scripts/inlabs_radar.py), registro da norma
(athenix/data/normas_plano.json), enquadramento sugerido pela IA, plano (motor, sem IA no cálculo),
GPS por dever e índice, FAQ. Cada etapa de IA usa o script que já existe, com a própria trava de custo e
o validador de citação literal; o palco só soma os máximos e para antes de passar do teto. O que já está
no cache não é pedido de novo (a segunda execução mede o tempo "com cache", sem gasto)."""

import argparse
import json
import os
import re
import subprocess
import sys
import time
import zipfile
from decimal import Decimal
from pathlib import Path
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
REGISTRO = ROOT / "athenix/data/normas_plano.json"
INLABS = ROOT / ".local/inlabs"
FONTES_DOU = ROOT / "tests/fontes_impacto/dou"
CONTEUDO = ROOT / "landing/src/content"
PYTHON = sys.executable
NUMERO = re.compile(r"N[º°o]\s*([\d.]+)\s*,\s*DE\s+\d{1,2}\s+DE\s+\w+\s+DE\s+(\d{4})", re.I)


def materia_do_inlabs(id_materia, pasta=INLABS):
    """(atributos, Texto em HTML) da matéria nos ZIPs já baixados; None se não estiver em nenhum."""
    alvo = f'idMateria="{id_materia}"'.encode()
    for z in sorted(pasta.glob("*-DO1.zip"), reverse=True):
        with zipfile.ZipFile(z) as arq:
            for nome in arq.namelist():
                conteudo = arq.read(nome)
                if alvo in conteudo:
                    art = ElementTree.fromstring(conteudo)
                    art = art if art.tag == "article" else art.find(".//article")
                    texto = art.find(".//Texto")
                    return dict(art.attrib), (texto.text or "") if texto is not None else ""
    return None


def html_do_dou(atributos, texto):
    """Matéria no formato da página do DOU (o leitor athenix.dou tira dela a data de publicação)."""
    orgao = atributos.get("artCategory", "")
    secao = re.sub(r"\D", "", atributos.get("pubName", ""))
    return (
        "<!DOCTYPE html><html lang='pt-BR'><head><meta charset='utf-8'>"
        f"<title>{atributos.get('name', '')}</title></head><body>"
        "<!-- Texto oficial do DOU, Seção 1, obtido pelo INLABS (Imprensa Nacional). -->"
        "\n<div class='detalhes-dou'><p>\n"
        f"<span class='publicado-dou'>Publicado em: </span><span class='publicado-dou-data'>{atributos.get('pubDate', '')}</span>\n"
        f"<span class='pipe'> | </span><span class='edicao-dou'>Edição: </span><span class='edicao-dou-data'>{atributos.get('editionNumber', '')}</span>\n"
        f"<span class='pipe'> | </span><span class='secao-dou'>Seção: {secao}</span>\n"
        f"<span class='pipe'> | </span><span class='secao-dou'>Página: </span><span class='secao-dou-data'>{atributos.get('numberPage', '')}</span>\n"
        f"</p><p class='orgao-dou-data'>{orgao}</p></div>\n"
        f"<div class='texto-dou'>{texto}</div></body></html>\n"
    )


def norma_do_inlabs(id_materia):
    """Grava o HTML oficial em tests/fontes_impacto/dou/ e devolve (arquivo, entrada do registro)."""
    achada = materia_do_inlabs(id_materia)
    if not achada:
        raise SystemExit(
            f"Matéria {id_materia} não está nos ZIPs de {INLABS.relative_to(ROOT)}: baixe o dia antes "
            "com scripts/inlabs_radar.py --dias N."
        )
    atributos, texto = achada
    m = NUMERO.search(re.sub(r"<[^>]+>", " ", texto)[:400])
    if not m:
        raise SystemExit(
            f"Matéria {id_materia}: número e ano do ato não encontrados na identificação."
        )
    numero, ano = m.group(1), m.group(2)
    arquivo = FONTES_DOU / f"dou_ren{ano}{numero.replace('.', '')}.html"
    html = html_do_dou(atributos, texto)
    if not arquivo.exists() or arquivo.read_text(encoding="utf-8") != html:
        arquivo.write_text(html, encoding="utf-8", newline="\n")
    data = atributos.get("pubDate", "")
    entrada = {
        "titulo": f"REN ANEEL {numero}/{ano}",
        "url": re.sub(r"^http://", "https://", atributos.get("pdfPage") or "") or None,
        "origem": f"{arquivo.relative_to(ROOT).as_posix()} (DOU de {data}, seção 1, "
        f"p. {atributos.get('numberPage')}, via INLABS)",
        "data_rotulo": "publicada em",
        "slug": f"ren{numero.replace('.', '')}",
        "numero": numero,
        "arquivo": arquivo.relative_to(ROOT).as_posix(),
    }
    return arquivo, entrada


def registrar(arquivo, entrada):
    """Põe a norma no registro (chave: nome do arquivo sem extensão), sem apagar campos que já existam."""
    dados = json.loads(REGISTRO.read_text(encoding="utf-8"))
    atual = dados["normas"].setdefault(arquivo.stem, {})
    if atual.get("arquivo") == entrada.get("arquivo") and not entrada.get("url"):
        # Reprocessar o mesmo arquivo local não deve apagar a proveniência oficial cadastrada.
        entrada = entrada | {
            "url": atual.get("url"),
            "origem": atual.get("origem", entrada["origem"]),
        }
    novo = {**entrada, **{k: v for k, v in atual.items() if k not in entrada}}
    cache_ia = ROOT / "athenix/data" / f"ia_cache_{arquivo.stem}.json"
    if cache_ia.exists():
        novo["ia"] = cache_ia.name
    if novo != atual:
        dados["normas"][arquivo.stem] = novo
        REGISTRO.write_text(
            json.dumps(dados, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n"
        )
    return novo


def rodar(args, ao_vivo=False):
    """Roda um script do repositório; devolve (saída, segundos). IA ao vivo só quando pedida."""
    env = {**os.environ, "PYTHONIOENCODING": "utf-8"}
    if ao_vivo:
        env["ATHENIX_AI_MODE"] = "live"
    t0 = time.perf_counter()
    r = subprocess.run(
        [PYTHON, *args], cwd=ROOT, env=env, capture_output=True, text=True, encoding="utf-8",
        errors="replace",
    )  # fmt: skip
    segundos = time.perf_counter() - t0
    if r.returncode != 0:
        raise SystemExit(f"{args[0]} falhou:\n{(r.stderr or r.stdout).strip()[-1500:]}")
    return r.stdout, segundos


def custo_maximo(saida):
    m = re.search(r'"custo_maximo_usd":\s*"([\d.]+)"', saida)
    return Decimal(m.group(1)) if m else Decimal(0)


def custo_real(saida):
    achados = re.findall(r"custo US\$ ([\d.]+)", saida)
    return Decimal(achados[-1]) if achados else Decimal(0)


def ja_no_cache(cache, slug, chave="normas"):
    caminho = ROOT / "athenix/data" / cache
    return caminho.exists() and slug in json.loads(caminho.read_text(encoding="utf-8"))[chave]


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    fonte = ap.add_mutually_exclusive_group(required=True)
    fonte.add_argument("--inlabs", metavar="ID_MATERIA", help="idMateria do ato no XML do INLABS")
    fonte.add_argument("--pdf", metavar="CAMINHO", help="PDF ou HTML oficial da norma")
    ap.add_argument("--slug", help="com --pdf: identificador no site (ex.: ren1200)")
    ap.add_argument("--nome", help="com --pdf: nome da norma no site")
    ap.add_argument("--executar", action="store_true", help="faz as chamadas de IA (pagas)")
    ap.add_argument("--teto-usd", default="0", help="teto do palco para a IA, somando as etapas")
    ap.add_argument(
        "--refazer-falhas",
        action="store_true",
        help="pede de novo à IA o que a validação reprovou (pago); sem isso, norma já tentada não chama",
    )
    a = ap.parse_args()

    etapas, gasto, teto = [], Decimal(0), Decimal(a.teto_usd)
    t_total = time.perf_counter()
    t0 = time.perf_counter()
    if a.inlabs:
        arquivo, entrada = norma_do_inlabs(a.inlabs)
    else:
        if not (a.slug and a.nome):
            raise SystemExit("--pdf pede --slug e --nome.")
        arquivo = Path(a.pdf).resolve()
        relativo = (
            arquivo.relative_to(ROOT).as_posix() if arquivo.is_relative_to(ROOT) else str(arquivo)
        )
        entrada = {
            "titulo": a.nome,
            "url": None,
            "origem": relativo,
            "slug": a.slug,
            "arquivo": relativo,
        }
    cfg = registrar(arquivo, entrada)
    slug = cfg["slug"]
    etapas.append(("texto oficial e registro", time.perf_counter() - t0, Decimal(0)))
    print(
        f"Norma: {cfg['titulo']} ({arquivo.relative_to(ROOT) if arquivo.is_relative_to(ROOT) else arquivo})"
    )

    def etapa_ia(nome, args, feita, executar=("--executar",)):
        nonlocal gasto
        if feita:
            print(f"{nome}: já no cache, sem chamada.")
            etapas.append((f"{nome} (cache)", 0.0, Decimal(0)))
            return
        estimativa, _ = rodar(args)  # sem --executar / modo off: só estimativa
        maximo = custo_maximo(estimativa)
        if not a.executar:
            print(f"{nome}: custo máximo estimado US$ {maximo} (sem --executar: nenhuma chamada).")
            etapas.append((f"{nome} (só estimativa)", 0.0, Decimal(0)))
            return
        if gasto + maximo > teto:
            raise SystemExit(
                f"{nome}: máximo US$ {maximo} + gasto US$ {gasto} passa do teto de US$ {teto}. Parado."
            )
        saida, s = rodar([*args, *executar, "--confirmo-custo-usd", str(maximo)], ao_vivo=True)
        custo = custo_real(saida)
        gasto += custo
        print(f"{nome}: US$ {custo} em {s:.1f} s · {saida.strip().splitlines()[-1]}")
        etapas.append((nome, s, custo))

    stem = arquivo.stem
    etapa_ia(
        "enquadramento (IA)",
        ["scripts/sugerir_enquadramento.py", "--arquivo", str(arquivo)],
        (ROOT / "athenix/data" / f"ia_cache_{stem}.json").exists(),
        executar=(),  # esse script chama a IA quando recebe --confirmo-custo-usd
    )
    cfg = registrar(arquivo, entrada)  # liga o cache de IA, se a etapa acima o gravou

    plano = CONTEUDO / f"plano-{slug}.json"
    saida, s = rodar(
        ["scripts/exportar_plano_demo.py", "--arquivo", str(arquivo), "--saida", str(plano)]
    )
    etapas.append(("plano (motor, sem IA no cálculo)", s, Decimal(0)))
    print(f"plano: {plano.relative_to(ROOT)} em {s:.1f} s")
    resumo = json.loads(plano.read_text(encoding="utf-8"))["resumo"]
    print(f"  {resumo['aplicaveis']} deveres da distribuidora")

    # Norma já tentada não chama de novo (o que a validação reprovou só volta com --refazer-falhas).
    gps_feito = ja_no_cache("gps_cache.json", slug) and (
        not a.refazer_falhas or ja_no_cache("gps_cache.json", slug, "resumos")
    )
    etapa_ia("GPS e resumo (IA)", ["scripts/gerar_gps.py", "--norma", slug], gps_feito)
    etapa_ia(
        "FAQ (IA)", ["scripts/gerar_faq.py", "--norma", slug], ja_no_cache("faq_cache.json", slug)
    )

    for script in ("scripts/gerar_gps.py", "scripts/gerar_faq.py"):  # site a partir do cache
        _, s = rodar([script, "--publicar"])
        etapas.append((f"publicar {Path(script).stem}", s, Decimal(0)))

    total = time.perf_counter() - t_total
    print("\nEtapa | segundos | US$")
    for nome, s, custo in etapas:
        print(f"{nome} | {s:.1f} | {custo}")
    print(f"total | {total:.1f} | {gasto}")


if __name__ == "__main__":
    main()

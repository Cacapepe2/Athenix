"""Radar do Diário Oficial: baixa a Seção 1 (XML) do INLABS e lista os atos da ANEEL.

Login e download como no script oficial da Imprensa Nacional (github.com/Imprensa-Nacional/inlabs,
public/python/inlabs-auto-download-xml.py): POST em logar.php com `email` e `password`, cookie
`inlabs_session_cookie`, GET em index.php?p=AAAA-MM-DD&dl=AAAA-MM-DD-DO1.zip com o cabeçalho `origem`.

- Credenciais só por variável de ambiente (INLABS_EMAIL, INLABS_SENHA; lidas do .env sem imprimir).
  Nunca imprime nem grava e-mail, senha ou cookie.
- Só a DO1 (XML). Cada dia vai para .local/inlabs/ (fora do Git) e nunca é baixado duas vezes.
- Pausa entre requisições; 403/429 ou resposta que não é ZIP (sessão expirada) encerra sem insistir.
- Gera landing/src/content/radar-inlabs.json só com metadados, ementa e link oficial do in.gov.br.

Uso: python scripts/inlabs_radar.py --dias 1               # baixa (se faltar) e mede o primeiro dia
     python scripts/inlabs_radar.py --dias 30
     python scripts/inlabs_radar.py --dias 30 --sem-rede    # só relê os ZIPs já baixados
"""

import argparse
import io
import json
import os
import re
import sys
import time
import zipfile
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.stdout.reconfigure(encoding="utf-8")

from athenix.config import carregar_env  # noqa: E402

BASE = "https://inlabs.in.gov.br"
PASTA = ROOT / ".local" / "inlabs"
SAIDA = ROOT / "landing/src/content/radar-inlabs.json"
SECAO = "DO1"
PAUSA_S = 2.0
ORIGEM = "736372697074"  # cabeçalho do script oficial ("scripts" em hexadecimal)
ANEEL = "Agência Nacional de Energia Elétrica"
BRT = timezone(timedelta(hours=-3))
# Já publicadas no site: as normas do registro com número e slug.
JA_PROCESSADAS = {
    n["numero"]: n["slug"]
    for n in json.loads((ROOT / "athenix/data/normas_plano.json").read_text(encoding="utf-8"))[
        "normas"
    ].values()
    if n.get("numero") and n.get("slug")
}
TIPOS = re.compile(
    r"^(RESOLUÇÃO NORMATIVA|RESOLUÇÃO HOMOLOGATÓRIA|RESOLUÇÃO AUTORIZATIVA|DESPACHO|PORTARIA)", re.I
)
# O site mostra só as Resoluções Normativas (as que criam deveres); o resto entra só na contagem.
TIPOS_NO_RADAR = {"Resolução Normativa"}


class ParadaDoServico(RuntimeError):
    """O serviço recusou (403/429) ou devolveu algo que não é o ZIP: encerrar sem insistir."""


def login(cliente):
    email, senha = os.environ.get("INLABS_EMAIL"), os.environ.get("INLABS_SENHA")
    if not email or not senha:
        raise SystemExit("INLABS_EMAIL e INLABS_SENHA não definidos no .env: nada baixado.")
    r = cliente.post(
        f"{BASE}/logar.php",
        data={"email": email, "password": senha},
        headers={"Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"},
    )
    if r.status_code in (403, 429):
        raise ParadaDoServico(f"login recusado (HTTP {r.status_code})")
    if not cliente.cookies.get("inlabs_session_cookie"):
        raise SystemExit(
            "Login sem cookie de sessão: confira as credenciais no .env (nada impresso)."
        )


def baixar_dia(cliente, dia):
    """Caminho do ZIP do dia (None se não houve edição). Não baixa de novo o que já existe."""
    destino = PASTA / f"{dia.isoformat()}-{SECAO}.zip"
    if destino.exists():
        return destino
    nome = f"{dia.isoformat()}-{SECAO}.zip"
    r = cliente.get(f"{BASE}/index.php", params={"p": dia.isoformat(), "dl": nome},
                    headers={"origem": ORIGEM})  # fmt: skip
    if r.status_code in (404, 302):
        return None  # sem o arquivo do dia (o INLABS redireciona quando não há edição)
    if r.status_code in (403, 429):
        raise ParadaDoServico(f"download recusado (HTTP {r.status_code})")
    if r.status_code != 200 or not r.content.startswith(b"PK"):
        if r.status_code == 200 and len(r.content) < 2048 and b"<" in r.content[:200]:
            return None  # página HTML curta: sem edição nesse dia
        raise ParadaDoServico(f"resposta inesperada (HTTP {r.status_code}, não é ZIP)")
    PASTA.mkdir(parents=True, exist_ok=True)
    destino.write_bytes(r.content)
    return destino


def _texto(el, tag):
    achado = el.find(f".//{tag}")
    return " ".join("".join(achado.itertext()).split()) if achado is not None else ""


def _inicio(texto, limite=280):
    """Início do texto (ato sem ementa, como o despacho), cortado no fim de uma frase."""
    if len(texto) <= limite:
        return texto
    corte = texto[:limite].rsplit(". ", 1)[0]
    return corte + ("." if len(corte) < limite else "…")


def atos_da_aneel(zip_path):
    """Atos da ANEEL de um ZIP da DO1 (um XML por matéria)."""
    atos = []
    with zipfile.ZipFile(zip_path) as z:
        for nome in z.namelist():
            if not nome.lower().endswith(".xml"):
                continue
            try:
                raiz = ElementTree.parse(io.BytesIO(z.read(nome))).getroot()
            except ElementTree.ParseError:
                continue
            art = raiz if raiz.tag == "article" else raiz.find(".//article")
            if art is None or ANEEL not in (art.get("artCategory") or ""):
                continue
            identifica = _texto(art, "Identifica")
            tipo = TIPOS.match(identifica)
            numero = re.search(r"N[º°o]\s*([\d.]+)", identifica, re.I)
            d = art.get("pubDate") or ""
            atos.append({
                "id": art.get("idMateria") or art.get("id"),
                "tipo": tipo.group(1).upper().title().replace(" De ", " de ") if tipo else (art.get("artType") or "Ato"),
                "numero": numero.group(1).rstrip(".") if numero else None,
                "data_publicacao": f"{d[6:]}-{d[3:5]}-{d[:2]}" if re.match(r"\d{2}/\d{2}/\d{4}$", d) else None,
                "ementa": _texto(art, "Ementa") or _inicio(_texto(art, "Texto")) or identifica,
                "url": art.get("pdfPage") or "",
                "tamanho_texto": len(_texto(art, "Texto")),
                "arquivo": f"{zip_path.name}:{nome}",
            })  # fmt: skip
    return atos


def publicar(atos, dias):
    """radar-inlabs.json (contrato do site): só metadados, ementa e link oficial."""
    vistos, saida = set(), []
    for a in sorted(atos, key=lambda a: (a["data_publicacao"] or "", a["id"] or ""), reverse=True):
        if a["id"] in vistos or a["tipo"] not in TIPOS_NO_RADAR or "in.gov.br" not in a["url"]:
            continue
        vistos.add(a["id"])
        processada = a["tipo"] == "Resolução Normativa" and a["numero"] in JA_PROCESSADAS
        saida.append({
            "id": a["id"], "tipo": a["tipo"], "numero": a["numero"],
            "data_publicacao": a["data_publicacao"], "ementa": a["ementa"], "url": a["url"],
            "ja_processada": processada,
        })  # fmt: skip
    SAIDA.write_text(
        json.dumps(
            {"gerado_em": datetime.now(BRT).replace(microsecond=0).isoformat(), "janela_dias": dias,
             "fonte": "DOU Seção 1 via INLABS", "atos": saida},
            ensure_ascii=False, indent=1,
        ) + "\n",
        encoding="utf-8", newline="\n",
    )  # fmt: skip
    return saida


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dias", type=int, default=1)
    ap.add_argument("--sem-rede", action="store_true", help="só relê os ZIPs já baixados")
    ap.add_argument("--ate", help="último dia (AAAA-MM-DD); padrão: hoje")
    a = ap.parse_args()
    ultimo = date.fromisoformat(a.ate) if a.ate else datetime.now(BRT).date()
    dias = [ultimo - timedelta(days=i) for i in range(a.dias)]
    zips, baixados, bytes_novos = [], 0, 0
    if a.sem_rede:
        zips = [p for d in dias if (p := PASTA / f"{d.isoformat()}-{SECAO}.zip").exists()]
    else:
        import httpx

        carregar_env(prefixos=("INLABS_",))  # .env local; nunca impresso
        with httpx.Client(timeout=120, follow_redirects=False) as cliente:
            login(cliente)
            seguidos = 0
            for d in dias:
                existia = (PASTA / f"{d.isoformat()}-{SECAO}.zip").exists()
                t0 = time.perf_counter()
                try:
                    caminho = baixar_dia(cliente, d)
                except ParadaDoServico as erro:
                    print(f"{d}: {erro}. Parando sem insistir.")
                    break
                seguidos = 0 if caminho else seguidos + 1
                if seguidos >= 3 and not zips:
                    print(
                        "3 dias seguidos sem arquivo logo no início: sessão pode ter expirado. Parando."
                    )
                    break
                if caminho:
                    zips.append(caminho)
                    if not existia:
                        baixados += 1
                        bytes_novos += caminho.stat().st_size
                        print(
                            f"{d}: {caminho.stat().st_size / 1e6:.1f} MB em {time.perf_counter() - t0:.1f} s"
                        )
                        time.sleep(PAUSA_S)
                else:
                    print(f"{d}: sem edição da {SECAO}")
    if not zips:
        print(f"Nenhum dia lido: {SAIDA.name} não foi alterado.")
        return
    atos = [ato for z in zips for ato in atos_da_aneel(z)]
    saida = publicar(atos, a.dias)
    print(f"{len(zips)} dias lidos ({baixados} baixados agora, {bytes_novos / 1e6:.1f} MB); "
          f"{len(atos)} atos da ANEEL; {len(saida)} no radar → {SAIDA.name}")  # fmt: skip


if __name__ == "__main__":
    main()

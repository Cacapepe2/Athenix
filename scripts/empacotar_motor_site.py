"""Empacota somente fontes versionadas para a função Python da Vercel (raiz landing/)."""

import argparse
import io
import subprocess
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SAIDA = ROOT / "landing/motor.zip"
SCRIPTS = {
    "scripts/exportar_plano_demo.py",
    "scripts/exportar_demo_site.py",
    "scripts/extrair_parametros.py",
}


def conteudo(dados):
    # Os bytes do zip mudam entre Windows, Linux e macOS (metadados e zlib); nomes e conteúdo não.
    with zipfile.ZipFile(io.BytesIO(dados)) as z:
        return {n: z.read(n) for n in z.namelist()}


def compilar():
    arquivos = subprocess.check_output(["git", "ls-files", "-z"], cwd=ROOT).decode().split("\0")
    nomes = sorted(
        n
        for n in arquivos
        if n
        and (
            n.startswith("athenix/")
            or n.startswith("migrations/")
            or n == "alembic.ini"
            or n.startswith("tests/fontes_impacto/")
            or n.startswith("tests/norma_poc/")
            or n.startswith("tests/gabarito/")
            or n in SCRIPTS
        )
        and "leisorg" not in n.lower()
        and Path(n).name != "846.pdf"
    )
    assert "athenix/plano.py" in nomes and "scripts/exportar_plano_demo.py" in nomes
    assert not any(".env" in Path(n).parts or ".local" in Path(n).parts for n in nomes)
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as z:
        for nome in nomes:
            info = zipfile.ZipInfo(nome, (2026, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(info, (ROOT / nome).read_bytes())
    return buffer.getvalue()


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--verificar", action="store_true")
    args = ap.parse_args()
    dados = compilar()
    dependencias = (ROOT / "requirements.lock").read_text(encoding="utf-8-sig").encode("utf-8")
    if args.verificar:
        assert conteudo(SAIDA.read_bytes()) == conteudo(dados), "motor.zip deve ser regenerado"
        assert (ROOT / "landing/requirements.txt").read_bytes() == dependencias
    else:
        SAIDA.write_bytes(dados)
        (ROOT / "landing/requirements.txt").write_bytes(dependencias)
    print(f"motor.zip: {len(dados)} bytes; somente fontes versionadas, sem credenciais")

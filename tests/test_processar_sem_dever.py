"""Norma sem nenhum dispositivo de dever (só aprova um módulo e entra em vigor): mensagem clara, sem
IndexError, no export e no modo palco."""

import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import exportar_plano_demo  # noqa: E402


def test_norma_sem_dever_sai_com_mensagem_clara(tmp_path):
    norma = tmp_path / "rn_sem_dever.html"
    norma.write_text(
        "<!DOCTYPE html><html><head><meta charset='utf-8'><title>RN</title></head><body><main>"
        "<p>Art. 1º Aprovar a revisão 6 do Módulo 5 das Regras dos Serviços de Transmissão.</p>"
        "<p>Art. 2º Esta Resolução entra em vigor na data de sua publicação.</p></main></body></html>",
        encoding="utf-8",
    )
    with pytest.raises(SystemExit, match="nenhum dispositivo com dever"):
        exportar_plano_demo.processar(norma)

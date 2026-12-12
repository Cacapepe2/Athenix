"""A fronteira HTTP recusa origem externa e tamanho inválido antes de executar o motor."""

import importlib.util
import io
import json
from email.message import Message
from pathlib import Path
from types import SimpleNamespace

import httpx
import pytest


@pytest.fixture
def api(monkeypatch):
    caminho = Path(__file__).resolve().parents[1] / "landing/api/processar.py"
    spec = importlib.util.spec_from_file_location("upload_publico", caminho)
    modulo = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(modulo)
    chamadas = []

    def motor(conteudo, nome):
        chamadas.append((conteudo, nome))
        return {"arquivo": nome, "plano": {"obrigacoes": []}}

    monkeypatch.setattr(modulo, "processar", motor)

    def enviar(_url, content, headers):
        pedido = object.__new__(modulo.handler)
        pedido.headers = Message()
        for k, v in {"Host": "127.0.0.1", "Content-Length": str(len(content)), **headers}.items():
            pedido.headers[k] = v
        pedido.rfile, pedido.wfile = io.BytesIO(content), io.BytesIO()
        pedido.request_version = "HTTP/1.1"
        pedido.requestline = "POST /api/processar HTTP/1.1"
        pedido.command = "POST"
        pedido.do_POST()
        cabecalho, corpo = pedido.wfile.getvalue().split(b"\r\n\r\n", 1)
        return SimpleNamespace(
            status_code=int(cabecalho.split()[1]), json=lambda: json.loads(corpo)
        )

    monkeypatch.setattr(httpx, "post", enviar)
    return "http://127.0.0.1", chamadas, modulo


def test_origem_e_tamanho_recusados_antes_do_motor(api):
    url, chamadas, _ = api
    assert (
        httpx.post(
            url, content=b"x", headers={"Origin": "https://outro.site", "X-Athenix-Upload": "1"}
        ).status_code
        == 403
    )
    assert httpx.post(url, content=b"x", headers={"Origin": url}).status_code == 403
    assert (
        httpx.post(url, content=b"", headers={"Origin": url, "X-Athenix-Upload": "1"}).status_code
        == 413
    )
    assert chamadas == []


def test_upload_encaminha_bytes_sem_mudar_o_documento(api):
    url, chamadas, modulo = api
    r = httpx.post(
        url,
        content=b"%PDF-exemplo",
        headers={"Origin": url, "X-Athenix-Upload": "1", "X-Filename": "norma%20oficial.pdf"},
    )
    assert r.status_code == 200 and r.json()["arquivo"] == "norma oficial.pdf"
    assert chamadas == [(b"%PDF-exemplo", "norma oficial.pdf")]
    for _ in range(10):
        modulo.PEDIDOS.append(__import__("time").monotonic())
    assert (
        httpx.post(url, content=b"x", headers={"Origin": url, "X-Athenix-Upload": "1"}).status_code
        == 429
    )


def test_conteudo_que_nao_e_pdf_e_recusado():
    caminho = Path(__file__).resolve().parents[1] / "landing/api/processar.py"
    spec = importlib.util.spec_from_file_location("upload_publico_invalido", caminho)
    modulo = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(modulo)
    with pytest.raises(ValueError, match="PDF"):
        modulo.processar(b"texto invalido", "norma.pdf")

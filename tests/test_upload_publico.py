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
    for nome in (
        "SUPABASE_URL",
        "SUPABASE_PUBLISHABLE_KEY",
        "VITE_SUPABASE_URL",
        "VITE_SUPABASE_PUBLISHABLE_KEY",
        "ATHENIX_CONVIDADOS",
    ):
        monkeypatch.delenv(nome, raising=False)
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


class _Resposta:
    def __init__(self, status, dados):
        self.status, self._corpo = status, json.dumps(dados).encode()

    def read(self, _limite=-1):
        return self._corpo

    def __enter__(self):
        return self

    def __exit__(self, *_):
        return False


def test_login_ligado_exige_token_valido_e_convite(api, monkeypatch):
    url, chamadas, modulo = api
    monkeypatch.setenv("VITE_SUPABASE_URL", "https://projeto.supabase.co")
    monkeypatch.setenv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_teste")
    monkeypatch.setenv("ATHENIX_CONVIDADOS", "ana@distribuidora.com.br, @empresa.com.br")
    vistos = []

    def supabase(pedido, timeout):
        vistos.append((pedido.full_url, pedido.get_header("Apikey"), timeout))
        token = pedido.get_header("Authorization")
        emails = {"Bearer bom": "ana@distribuidora.com.br", "Bearer outro": "zeca@fora.com"}
        if token in emails:
            return _Resposta(200, {"email": emails[token]})
        raise modulo.URLError("401")

    monkeypatch.setattr(modulo, "urlopen", supabase)
    base = {"Origin": url, "X-Athenix-Upload": "1"}
    assert httpx.post(url, content=b"%PDF-x", headers=base).status_code == 401
    ruim = {**base, "Authorization": "Bearer ruim"}
    assert httpx.post(url, content=b"%PDF-x", headers=ruim).status_code == 401
    fora = {**base, "Authorization": "Bearer outro"}
    assert httpx.post(url, content=b"%PDF-x", headers=fora).status_code == 403
    assert chamadas == []
    bom = {**base, "Authorization": "Bearer bom"}
    assert httpx.post(url, content=b"%PDF-x", headers=bom).status_code == 200
    assert vistos[-1] == ("https://projeto.supabase.co/auth/v1/user", "sb_publishable_teste", 8)


def test_convite_por_email_ou_dominio(api):
    _, _, modulo = api
    lista = {"ana@distribuidora.com.br", "@empresa.com.br"}
    assert modulo.convidado("Ana@Distribuidora.com.br", lista)
    assert modulo.convidado("joao@empresa.com.br", lista)
    assert not modulo.convidado("joao@outra.com.br", lista)
    assert not modulo.convidado("", lista)
    assert modulo.convidado("qualquer@x.com", set())
    inseguro = {"VITE_SUPABASE_URL": "http://x", "VITE_SUPABASE_PUBLISHABLE_KEY": "k"}
    assert modulo.config_login(inseguro) is None

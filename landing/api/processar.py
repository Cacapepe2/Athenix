"""Upload limitado; motor determinístico em diretório temporário, sem chamadas de IA.

Com o login ligado (SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY no ambiente, ou as mesmas com o prefixo
VITE_), só aceita quem tem sessão válida no Supabase Auth: o token é conferido no próprio Supabase
(GET /auth/v1/user). ATHENIX_CONVIDADOS (e-mails ou @dominio, separados por vírgula) restringe ainda mais.
"""

import hashlib
import io
import json
import os
import subprocess
import sys
import tempfile
import threading
import time
import zipfile
from collections import deque
from http.server import BaseHTTPRequestHandler
from pathlib import Path
from urllib.error import URLError
from urllib.parse import unquote
from urllib.request import Request, urlopen

MAX_BYTES = 2 * 1024 * 1024
LIMITE = threading.BoundedSemaphore(1)
PEDIDOS = deque(maxlen=20)
TRAVA = threading.Lock()


def processar(conteudo, nome):
    import pdfplumber

    if not 0 < len(conteudo) <= MAX_BYTES:
        raise ValueError("Envie um PDF de até 2 MB.")
    if not conteudo.startswith(b"%PDF-"):
        raise ValueError("Envie um PDF com texto da norma oficial.")
    with pdfplumber.open(io.BytesIO(conteudo)) as pdf:
        if len(pdf.pages) > 60:
            raise ValueError("Esta demonstração aceita até 60 páginas por PDF.")
    pacote = Path(__file__).resolve().parents[1] / "motor.zip"
    sha_pacote = hashlib.sha256(pacote.read_bytes()).hexdigest()[:16]
    motor = Path(tempfile.gettempdir()) / f"athenix-motor-{sha_pacote}"
    if not (motor / ".completo").is_file():
        with zipfile.ZipFile(pacote) as z:
            for membro in z.infolist():
                if not (motor / membro.filename).resolve().is_relative_to(motor.resolve()):
                    raise ValueError("Pacote do motor inválido.")
            z.extractall(motor)  # Pacote produzido pelo build, nunca um ZIP enviado pelo usuário.
        (motor / ".completo").write_text(sha_pacote, encoding="ascii")
    sha = hashlib.sha256(conteudo).hexdigest()
    arquivo_nome = f"anexada_{sha[:16]}.pdf"
    registro = json.loads((motor / "athenix/data/normas_plano.json").read_text(encoding="utf-8"))
    for cfg in registro["normas"].values():
        fonte = motor / cfg["arquivo"]
        if fonte.is_file() and hashlib.sha256(fonte.read_bytes()).hexdigest() == sha:
            arquivo_nome = fonte.name
            break
    with tempfile.TemporaryDirectory(prefix="athenix-upload-") as pasta:
        entrada, saida = Path(pasta) / arquivo_nome, Path(pasta) / "plano.json"
        entrada.write_bytes(conteudo)
        # O subprocesso não precisa herdar chaves, tokens ou credenciais da hospedagem.
        env = {k: v for k, v in os.environ.items() if k in {
            "PATH", "SYSTEMROOT", "WINDIR", "HOME", "TMPDIR", "TEMP", "TMP",
            "LD_LIBRARY_PATH", "PYTHONHOME", "LANG", "LC_ALL",
        }}  # fmt: skip
        env.update(
            {
                "ATHENIX_AI_MODE": "off",
                "PYTHONUTF8": "1",
                "PYTHONPATH": os.pathsep.join(p for p in sys.path if p),
            }
        )
        r = subprocess.run(
            [
                sys.executable,
                str(motor / "scripts/exportar_plano_demo.py"),
                "--arquivo",
                str(entrada),
                "--saida",
                str(saida),
                "--commit",
                "upload-publico",
            ],
            cwd=motor,
            env=env,
            capture_output=True,
            timeout=45,
        )
        if r.returncode or not saida.is_file():
            raise ValueError(
                "Não foi possível montar o plano. Envie uma norma integral com texto selecionável e deveres de distribuidora."
            )
        plano = json.loads(saida.read_text(encoding="utf-8"))
    return {"arquivo": nome, "plano": plano}


def config_login(env=os.environ):
    url = env.get("SUPABASE_URL") or env.get("VITE_SUPABASE_URL") or ""
    chave = env.get("SUPABASE_PUBLISHABLE_KEY") or env.get("VITE_SUPABASE_PUBLISHABLE_KEY") or ""
    convidados = {
        c.strip().lower() for c in env.get("ATHENIX_CONVIDADOS", "").split(",") if c.strip()
    }
    return (url.rstrip("/"), chave, convidados) if url.startswith("https://") and chave else None


def convidado(email, convidados):
    """Sem lista, vale o convite do Supabase; com lista, o e-mail ou o @dominio precisa estar nela."""
    email = (email or "").strip().lower()
    if not email or "@" not in email:
        return False
    return not convidados or email in convidados or "@" + email.rsplit("@", 1)[1] in convidados


def usuario_do_token(autorizacao, cfg, abrir=urlopen):
    """E-mail do usuário se o token for válido no Supabase; None se não for (ou se o Supabase falhar)."""
    if not autorizacao.startswith("Bearer ") or len(autorizacao) > 4096:
        return None
    url, chave, _ = cfg
    pedido = Request(
        f"{url}/auth/v1/user", headers={"apikey": chave, "Authorization": autorizacao}
    )
    try:
        with abrir(pedido, timeout=8) as r:
            dados = json.loads(r.read(65536)) if r.status == 200 else {}
    except (URLError, TimeoutError, ValueError, OSError):
        return None
    email = dados.get("email") if isinstance(dados, dict) else None
    return email if isinstance(email, str) else None


class handler(BaseHTTPRequestHandler):
    def responder(self, status, dados):
        corpo = json.dumps(dados, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(corpo)

    def do_POST(self):
        origem = self.headers.get("Origin", "")
        host = self.headers.get("Host", "")
        if (
            origem not in {f"https://{host}", f"http://{host}"}
            or self.headers.get("X-Athenix-Upload") != "1"
        ):
            self.responder(403, {"erro": "Abra o site para anexar a norma."})
            return
        cfg = config_login()
        if cfg:
            email = usuario_do_token(self.headers.get("Authorization", ""), cfg)
            if not email:
                self.responder(401, {"erro": "Entre no Athenix para anexar a norma."})
                return
            if not convidado(email, cfg[2]):
                self.responder(403, {"erro": "Este e-mail não foi convidado para o Athenix."})
                return
        if (
            self.headers.get("Transfer-Encoding")
            or len(self.headers.get_all("Content-Length", [])) != 1
        ):
            self.responder(400, {"erro": "Envio inválido. Selecione novamente o PDF."})
            return
        if self.headers.get("Content-Encoding", "identity").lower() != "identity":
            self.responder(415, {"erro": "Envie o PDF original, sem compressão adicional."})
            return
        try:
            tamanho = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            tamanho = 0
        if not 0 < tamanho <= MAX_BYTES:
            self.responder(413, {"erro": "Envie um PDF de até 2 MB."})
            return
        with TRAVA:
            agora = time.monotonic()
            # shortcut: cota por instância; usar limite compartilhado antes de divulgação ampla.
            if sum(t > agora - 300 for t in PEDIDOS) >= 10:
                self.responder(
                    429,
                    {"erro": "Limite da demonstração atingido. Tente novamente em alguns minutos."},
                )
                return
            PEDIDOS.append(agora)
        if not LIMITE.acquire(blocking=False):
            self.responder(
                429, {"erro": "Uma norma está sendo processada. Tente novamente em instantes."}
            )
            return
        inicio = time.monotonic()
        try:
            conteudo = self.rfile.read(tamanho)
            if len(conteudo) != tamanho:
                self.responder(
                    400, {"erro": "O PDF chegou incompleto. Selecione o arquivo novamente."}
                )
                return
            nome = (
                unquote(self.headers.get("X-Filename", "norma.pdf"))
                .replace("\\", "/")
                .rsplit("/", 1)[-1]
            )
            nome = "".join(c for c in nome if c.isprintable())[:180] or "norma.pdf"
            resultado = processar(conteudo, nome)
            resultado["segundos"] = round(time.monotonic() - inicio, 1)
            self.responder(200, resultado)
        except subprocess.TimeoutExpired:
            self.responder(
                422,
                {
                    "erro": "O arquivo ultrapassou 45 segundos de processamento. Use uma norma menor na demonstração."
                },
            )
        except ValueError as e:
            self.responder(422, {"erro": str(e)})
        except Exception:
            self.responder(
                422,
                {
                    "erro": "Não foi possível ler este PDF. Confira se tem texto selecionável e não está protegido."
                },
            )
        finally:
            LIMITE.release()

    def log_message(self, *_):
        pass  # Não registrar nomes de arquivos nem conteúdo enviado.

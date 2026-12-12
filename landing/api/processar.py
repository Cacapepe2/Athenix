"""Upload público limitado; motor determinístico em diretório temporário, sem chamadas de IA."""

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
from urllib.parse import unquote

MAX_BYTES = 2 * 1024 * 1024
LIMITE = threading.BoundedSemaphore(1)
PEDIDOS = deque(maxlen=20)
TRAVA = threading.Lock()


def processar(conteudo, nome):
    import pdfplumber

    if not conteudo.startswith(b"%PDF-"):
        raise ValueError("Envie um PDF com texto da norma oficial.")
    with pdfplumber.open(io.BytesIO(conteudo)) as pdf:
        if len(pdf.pages) > 60:
            raise ValueError("Esta demonstração aceita até 60 páginas por PDF.")
    pacote = Path(__file__).resolve().parents[1] / "motor.zip"
    sha_pacote = hashlib.sha256(pacote.read_bytes()).hexdigest()[:16]
    motor = Path(tempfile.gettempdir()) / f"athenix-motor-{sha_pacote}"
    if not (motor / "athenix/plano.py").exists():
        with zipfile.ZipFile(pacote) as z:
            z.extractall(motor)  # Pacote produzido pelo build, nunca um ZIP enviado pelo usuário.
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
        env = {
            **os.environ,
            "ATHENIX_AI_MODE": "off",
            "PYTHONUTF8": "1",
            "PYTHONPATH": os.pathsep.join(p for p in sys.path if p),
        }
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
            resultado = processar(
                self.rfile.read(tamanho), unquote(self.headers.get("X-Filename", "norma.pdf"))[:180]
            )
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

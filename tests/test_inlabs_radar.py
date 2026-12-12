"""Radar do DOU (INLABS): leitura do ZIP da Seção 1 e formato do radar-inlabs.json, sem rede."""

import json
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import inlabs_radar as radar  # noqa: E402

ANEEL = "Ministério de Minas e Energia/Agência Nacional de Energia Elétrica/Diretoria"


def materia(id_, categoria, identifica, ementa, texto="O Diretor decide aprovar."):
    return (
        f'<xml><article id="{id_}" idMateria="{id_}" artCategory="{categoria}" artType="Resolução" '
        f'pubDate="11/12/2026" pdfPage="http://pesquisa.in.gov.br/imprensa/jsp/visualiza/index.jsp?'
        f'data=11/12/2026&amp;jornal=515&amp;pagina=148"><body><Identifica>{identifica}</Identifica>'
        f"<Ementa>{ementa}</Ementa><Texto>{texto}</Texto></body></article></xml>"
    )


def zip_do_dia(tmp_path):
    caminho = tmp_path / "2026-12-11-DO1.zip"
    with zipfile.ZipFile(caminho, "w") as z:
        z.writestr(
            "a.xml",
            materia(
                "1",
                ANEEL,
                "RESOLUÇÃO NORMATIVA Nº 1.186, DE 8 DE DEZEMBRO DE 2026",
                "Estabelece critérios.",
            ),
        )
        z.writestr("b.xml", materia("2", ANEEL, "DESPACHO Nº 4.762, DE 8 DE DEZEMBRO DE 2026", ""))
        z.writestr(
            "c.xml",
            materia(
                "3", "Ministério da Saúde/Gabinete", "PORTARIA Nº 1, DE 8 DE DEZEMBRO DE 2026", "x"
            ),
        )
        z.writestr(
            "d.xml",
            materia(
                "4",
                ANEEL,
                "RESOLUÇÃO NORMATIVA Nº 1.174, DE 27 DE OUTUBRO DE 2026",
                "Abre o mercado.",
            ),
        )
    return caminho  # fmt: skip


def test_so_atos_da_aneel_com_tipo_numero_data_e_ementa(tmp_path):
    atos = {a["id"]: a for a in radar.atos_da_aneel(zip_do_dia(tmp_path))}
    assert set(atos) == {"1", "2", "4"}
    assert atos["1"]["tipo"] == "Resolução Normativa" and atos["1"]["numero"] == "1.186"
    assert atos["1"]["data_publicacao"] == "2026-12-11"
    assert atos["2"]["tipo"] == "Despacho" and atos["2"]["ementa"] == "O Diretor decide aprovar."


def test_radar_publica_so_resolucoes_normativas_e_marca_as_processadas(tmp_path, monkeypatch):
    saida = tmp_path / "radar-inlabs.json"
    monkeypatch.setattr(radar, "SAIDA", saida)
    radar.publicar(radar.atos_da_aneel(zip_do_dia(tmp_path)), 30)
    r = json.loads(saida.read_text(encoding="utf-8"))
    assert set(r) == {"gerado_em", "janela_dias", "fonte", "atos"}
    assert r["janela_dias"] == 30 and r["fonte"] == "DOU Seção 1 via INLABS"
    assert {a["numero"]: a["ja_processada"] for a in r["atos"]} == {"1.186": False, "1.174": True}
    campos = {"id", "tipo", "numero", "data_publicacao", "ementa", "url", "ja_processada"}
    assert all(set(a) == campos and "in.gov.br" in a["url"] for a in r["atos"])


def test_radar_versionado_segue_o_contrato():
    r = json.loads((ROOT / "landing/src/content/radar-inlabs.json").read_text(encoding="utf-8"))
    assert all(a["tipo"] in radar.TIPOS_NO_RADAR and "in.gov.br" in a["url"] for a in r["atos"])


class _Resposta:
    def __init__(self, status, conteudo=b""):
        self.status_code, self.content = status, conteudo


class _Cliente:
    def __init__(self, resposta):
        self.resposta, self.pedidos = resposta, 0

    def get(self, *a, **k):
        self.pedidos += 1
        return self.resposta


def test_dia_sem_edicao_nao_para_e_dia_baixado_nao_baixa_de_novo(tmp_path, monkeypatch):
    from datetime import date

    import pytest

    monkeypatch.setattr(radar, "PASTA", tmp_path)
    assert radar.baixar_dia(_Cliente(_Resposta(302)), date(2026, 12, 12)) is None
    assert radar.baixar_dia(_Cliente(_Resposta(404)), date(2026, 12, 12)) is None
    with pytest.raises(radar.ParadaDoServico):
        radar.baixar_dia(_Cliente(_Resposta(429)), date(2026, 12, 11))
    cliente = _Cliente(_Resposta(200, b"PK\x03\x04zip"))
    assert radar.baixar_dia(cliente, date(2026, 12, 11)).name == "2026-12-11-DO1.zip"
    assert radar.baixar_dia(cliente, date(2026, 12, 11)) is not None and cliente.pedidos == 1

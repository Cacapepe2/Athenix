"""GPS por norma e índice das normas: validação da resposta da IA e formato do contrato com o site."""

import json
import re
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import gerar_gps as gps  # noqa: E402

CONTEUDO = ROOT / "landing/src/content"
DEVER = {
    "id": "x1",
    "dispositivo": "Art. 13, I",
    "area": "Meio Ambiente/Arborização",
    "trecho": "I - Até 90 (noventa) dias para revisar e publicar os planos de manejo vegetal.",
    "contexto": "Art. 13. As distribuidoras devem observar os seguintes prazos:",
    "titulo_completo": "Revisar e publicar os planos de manejo vegetal",
    "evidencias": [],
    "guardar": [],
}
PLANO = {"evidencias": {}, "guardar": {}}


def resposta(**extra):
    base = {
        "passos": [
            {
                "acao": "Revisar o plano de manejo vegetal vigente",
                "area": "Meio Ambiente/Arborização",
            },
            {"acao": "Publicar o plano revisado em até 90 dias", "area": "Comunicação/Atendimento"},
        ],
        "evitar": ["Publicar o plano sem a revisão"],
        "provas": ["Página publicada com data"],
        "ancora_trecho": "revisar e publicar os planos de manejo vegetal",
    }
    return base | extra


def test_ancora_literal_e_dispositivo_do_plano():
    e = gps.validar(resposta(), DEVER, PLANO)
    assert e["ancora"] == {
        "trecho": "revisar e publicar os planos de manejo vegetal",
        "dispositivo": "Art. 13, I",
        "conferido": True,
    }
    assert [p["n"] for p in e["passos"]] == [1, 2]


def test_ancora_que_nao_esta_no_texto_descarta_o_dever():
    assert (
        gps.validar(resposta(ancora_trecho="revisar os planos de poda anualmente"), DEVER, PLANO)
        is None
    )


def test_numero_ou_frequencia_inventados_saem():
    r = resposta(
        passos=[
            {"acao": "Revisar o plano em 30 dias", "area": "Regulatório"},
            {"acao": "Revisar o plano mensalmente", "area": "Regulatório"},
            {"acao": "Revisar o plano de manejo vegetal", "area": "Regulatório"},
            {"acao": "Publicar o plano de manejo vegetal", "area": "Regulatório"},
        ],
        evitar=["Atrasar mais de 120 dias"],
    )
    e = gps.validar(r, DEVER, PLANO)
    assert [p["acao"] for p in e["passos"]] == [
        "Revisar o plano de manejo vegetal",
        "Publicar o plano de manejo vegetal",
    ]
    assert e["evitar"] == [gps.SEM_BASE]


def test_menos_de_dois_passos_validos_descarta():
    r = resposta(passos=[{"acao": "Revisar o plano de manejo vegetal", "area": "Regulatório"}])
    assert gps.validar(r, DEVER, PLANO) is None


def test_resumo_exige_trecho_literal():
    texto = "Altera a Resolução Normativa nº 1.000 para tratar da migração ao ACL."
    ok = {
        "resumo": "Trata da migração ao ACL. Inventa uma frase sem lastro algum.",
        "trecho_citado": "tratar da migração ao ACL",
    }
    assert gps.validar_resumo(ok, texto) == {
        "resumo": "Trata da migração ao ACL.",
        "trecho_citado": "tratar da migração ao ACL",
    }
    assert gps.validar_resumo(ok | {"trecho_citado": "migração ao mercado livre"}, texto) is None


def _gps(slug):
    caminho = CONTEUDO / f"gps-{slug}.json"
    if not caminho.exists():
        pytest.skip(f"{caminho.name} ainda não gerado")
    return json.loads(caminho.read_text(encoding="utf-8"))


@pytest.mark.parametrize("slug", sorted(gps.NORMAS))
def test_gps_segue_o_contrato_e_a_ancora_esta_no_dever(slug):
    g = _gps(slug)
    plano = json.loads((CONTEUDO / gps.NORMAS[slug]["plano"]).read_text(encoding="utf-8"))
    por_id = {o["id"]: o for o in plano["obrigacoes"]}
    assert set(g) == {"norma", "gerado_em", "modelo", "rotulo", "deveres"}
    assert g["norma"] == slug and g["rotulo"] == gps.ROTULO and g["deveres"]
    for i, d in g["deveres"].items():
        o = por_id[i]
        assert set(d) == {"passos", "evitar", "provas", "ancora"}
        assert 2 <= len(d["passos"]) <= 5
        assert [p["n"] for p in d["passos"]] == list(range(1, len(d["passos"]) + 1))
        assert all(
            set(p) == {"n", "acao", "area"} and p["area"] in gps.AREAS + [o["area"]]
            for p in d["passos"]
        )
        assert all(
            (gps.INFINITIVO.match(p["acao"]) or p["acao"] == gps.SEM_BASE)
            and "amanhã" not in p["acao"].lower()
            and "matinal" not in p["acao"].lower()
            for p in d["passos"]
        )
        assert 1 <= len(d["evitar"]) <= 3 and 1 <= len(d["provas"]) <= 3
        a = d["ancora"]
        assert a["conferido"] is True and a["dispositivo"] == o["dispositivo"]
        assert any(a["trecho"] in f for f in gps.fonte_do_dever(o))


def test_indice_das_normas_segue_o_contrato():
    caminho = CONTEUDO / "normas-index.json"
    if not caminho.exists():
        pytest.skip("normas-index.json ainda não gerado")
    idx = json.loads(caminho.read_text(encoding="utf-8"))
    assert set(idx) == {"gerado_em", "normas"}
    campos = {"slug", "nome", "data_publicacao", "deveres", "resumo", "resumo_rotulo", "arquivo_plano",
              "arquivo_gps", "fonte_oficial"}  # fmt: skip
    for n in idx["normas"]:
        assert set(n) == campos
        plano = json.loads((CONTEUDO / n["arquivo_plano"]).read_text(encoding="utf-8"))
        assert n["deveres"] == plano["resumo"]["aplicaveis"]
        assert re.match(r"\d{4}-\d{2}-\d{2}$", n["data_publicacao"])
        assert n["fonte_oficial"].startswith(
            ("https://www.in.gov.br/", "https://pesquisa.in.gov.br/", "https://www2.aneel.gov.br/")
        )
        assert n["resumo_rotulo"] == (gps.ROTULO_RESUMO if n["resumo"] else None)

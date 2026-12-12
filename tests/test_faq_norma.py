"""FAQ por norma: validação das respostas da IA e formato do contrato com o site."""

import json
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import gerar_faq as faq  # noqa: E402
import gerar_gps as gps  # noqa: E402

ITENS = {
    "d1": {
        "dispositivo": "Art. 13, I",
        "fontes": [
            "I - Até 90 (noventa) dias para revisar e publicar os planos de manejo vegetal."
        ],
        "dever": True,
    },
    "multa-t1": {
        "dispositivo": "REN 846, Art. 12, XXVII",
        "fontes": ["XXVII – a ausência, inadequação ou descumprimento do Plano de Manejo Vegetal"],
        "dever": False,
        "multa": "Tema Manejo: até R$ 50 milhões por infração (Grupo IV da REN 846, Art. 12, XXVII)",
    },
}


def pergunta(**extra):
    base = {
        "pergunta": "Até quando a distribuidora deve revisar o plano de manejo?",
        "resposta": "A distribuidora tem até 90 dias para revisar e publicar os planos de manejo vegetal.",
        "citacoes": [{"id": "d1", "trecho": "Até 90 (noventa) dias para revisar e publicar"}],
    }
    return {"perguntas": [base | extra]}


def test_citacao_literal_entra_conferida_com_o_dispositivo_do_plano():
    (q,) = faq.validar(pergunta(), ITENS)
    assert q["citacoes"] == [
        {
            "dever_id": "d1",
            "dispositivo": "Art. 13, I",
            "trecho": "Até 90 (noventa) dias para revisar e publicar",
            "conferido": True,
        }
    ]


def test_sem_citacao_valida_a_pergunta_sai():
    assert (
        faq.validar(pergunta(citacoes=[{"id": "d1", "trecho": "em até 60 dias publicar"}]), ITENS)
        == []
    )
    assert (
        faq.validar(pergunta(citacoes=[{"id": "x", "trecho": "Até 90 (noventa) dias"}]), ITENS)
        == []
    )


def test_numero_fora_das_citacoes_derruba_a_resposta():
    r = pergunta(resposta="A distribuidora tem 60 dias para revisar e publicar os planos.")
    assert faq.validar(r, ITENS) == []


def test_multa_por_infracao_com_citacao_da_ren_846_e_sem_soma():
    r = pergunta(
        pergunta="Qual a multa se o plano de manejo não for publicado?",
        resposta="Até R$ 50 milhões por infração, no Grupo IV da REN 846.",
        citacoes=[{"id": "multa-t1", "trecho": "descumprimento do Plano de Manejo Vegetal"}],
    )
    (q,) = faq.validar(r, ITENS)
    assert q["citacoes"][0]["dever_id"] is None
    assert q["citacoes"][0]["dispositivo"] == "REN 846, Art. 12, XXVII"
    somada = pergunta(
        resposta="Somadas, as multas chegam a R$ 50 milhões por infração.",
        citacoes=r["perguntas"][0]["citacoes"],
    )
    assert faq.validar(somada, ITENS) == []


def test_valor_em_reais():
    assert faq.reais(50_000_000) == "R$ 50 milhões"
    assert faq.reais(2_500_000) == "R$ 2,5 milhões"
    assert faq.reais(5_000_000_000) == "R$ 5 bilhões"


@pytest.mark.parametrize("slug", sorted(gps.NORMAS))
def test_faq_segue_o_contrato_e_cita_o_texto(slug):
    caminho = gps.CONTEUDO / f"faq-{slug}.json"
    if not caminho.exists():
        pytest.skip(f"{caminho.name} ainda não gerado")
    f = json.loads(caminho.read_text(encoding="utf-8"))
    itens = faq.itens_citaveis(gps.carregar_plano(slug))
    assert set(f) == {"norma", "rotulo", "perguntas"}
    assert f["norma"] == slug and f["rotulo"] == faq.ROTULO
    assert 1 <= len(f["perguntas"]) <= faq.MAXIMO_DE_PERGUNTAS
    for q in f["perguntas"]:
        assert set(q) == {"pergunta", "resposta", "citacoes"} and q["citacoes"]
        for c in q["citacoes"]:
            assert (
                set(c) == {"dever_id", "dispositivo", "trecho", "conferido"}
                and c["conferido"] is True
            )
            fontes = [
                f
                for i in itens.values()
                for f in i["fontes"]
                if i["dispositivo"] == c["dispositivo"]
            ]
            if c["dever_id"]:
                fontes = itens[c["dever_id"]]["fontes"]
            assert any(c["trecho"] in x for x in fontes)


def test_resposta_de_multa_diz_a_base_ilustrativa_e_que_nao_soma():
    q = {
        "pergunta": "Qual a multa?",
        "resposta": "Até R$ 50 milhões por infração, conforme indicado no dado.",
        "citacoes": [
            {
                "dever_id": None,
                "dispositivo": "REN 846, Art. 12, XIV",
                "trecho": "x",
                "conferido": True,
            }
        ],
    }
    r = faq.ajustar_multa(q, {"perfil": {"base_reais": 5_000_000_000}})["resposta"]
    assert r == (
        "Até R$ 50 milhões por infração. O valor é calculado sobre a base ilustrativa de R$ 5 bilhões,"
        " sem somar infrações."
    )

"""Sujeito dos deveres contra a segunda leitura por IA de 11/12/2026 (só vereditos de confiança alta).

A segunda leitura NÃO é revisão humana: os vereditos servem de gabarito de regressão do motor e nada vira
"confirmado". Os planos versionados são regenerados e comparados no CI (exportar_plano_demo.py --verificar).
"""

import json
from pathlib import Path

import pytest

from athenix import plano

CONTEUDO = Path(__file__).resolve().parents[1] / "landing" / "src" / "content"

# REN 1.174: deveres de outro agente, faculdade, condicionais e cabeçalho (16 de 37 com sujeito implícito).
REN1174_FORA = {
    "d0344387a3350022": "dever_de_outro_agente",  # Art. 159-B, § 1º (caput: a CCEE)
    "f0cd208483b0ece3": "dever_de_outro_agente",  # Art. 166, I (caput: o consumidor)
    "7df077bdc114900b": "dever_de_outro_agente",  # Art. 166, II
    "f958a912777a3264": "dever_de_outro_agente",  # Art. 9º-A, I (caput: o agente comercializador)
    "f4d8768ac72bd7d3": "dever_de_outro_agente",  # Art. 9º-A, II
    "dff8615bdeeaf106": "dever_de_outro_agente",  # Art. 9º-A, III
    "17328d915cd7dc29": "dever_de_outro_agente",  # Art. 9º-A, IV
    "58ea67abc3ec2971": "dever_de_outro_agente",  # Art. 9º-A, § 1º
    "1cc27f2c34dd3d5f": "dever_de_outro_agente",  # Art. 160, § 4º, I (pai: unidade consumidora)
    "8174eb909c2b034a": "dever_de_outro_agente",  # Art. 160, § 4º, II
    "256d3b52eb869bf7": "faculdade",  # Art. 168, I ("fica autorizada")
    "92f995ec346e17a6": "dever_condicional",  # § 6º ("é opcional e, se realizado")
    "d82397fc3b81b89e": "dever_condicional",  # Art. 629, § 9º ("caso seja oferecida")
    "efb86cc4a7e1b3ee": "sem_dever_identificado",  # Art. 655-Y (cabeçalho)
    "5601d7cf3867bf32": "dever_de_outro_agente",  # Art. 21-A ("submetidas ao representante")
    "48facbbb1cb1cce4": "dever_de_outro_agente",  # Art. 21-B, § 1º (caput: o representante)
}
REN1174_DEVER = [
    "93230d4b3dad607f",
    "0b3bd6ad5b32c8bd",
    "a18cdd2d9ab0da66",  # Art. 166, § 7º, I: o caput do consumidor é do avô, não herda
    "8ceadb0f8fb6a1b2",
    "c0a868f1dc449059",
    "8a0223ac7c168448",
    "60efb422a7e8e6be",
]
# RN 1.137: os 60 de confiança alta seguem como dever da distribuidora (amostra estável).
RN1137_DEVER = ["09960ed39dc51125", "03038d3317d5920c", "ef8c0e08544c2dc6", "610cc5d8b942d8ac"]


def _naturezas(slug):
    d = json.loads((CONTEUDO / f"plano-{slug}.json").read_text(encoding="utf-8"))
    nat = {o["id"]: "dever" for o in d["obrigacoes"]}
    nat |= {o["id"]: o["natureza"] for o in d["outros_dispositivos"] + d["sem_dever_identificado"]}
    return nat


def test_ren1174_segue_o_gabarito_de_confianca_alta():
    nat = _naturezas("ren1174")
    assert {i: nat.get(i) for i in REN1174_FORA} == REN1174_FORA
    assert all(nat.get(i) == "dever" for i in REN1174_DEVER)


def test_rn1137_mantem_os_deveres_de_sujeito_implicito():
    nat = _naturezas("rn1137")
    assert all(nat.get(i) == "dever" for i in RN1137_DEVER)


CAPUT_CCEE = "Art. 159-B. A CCEE deve elaborar e executar plano de comunicação:"


@pytest.mark.parametrize(
    ("linha", "caput", "pai", "esperado"),
    [
        # Sujeito impessoal herda o agente do caput do pai.
        (
            {"subject": "A comunicação prevista neste artigo", "modality": "duty",
             "action": "§ 1º A comunicação prevista neste artigo deve ser realizada na página da CCEE."},
            CAPUT_CCEE, CAPUT_CCEE, "dever_de_outro_agente",
        ),
        # Caput deôntico de um avô: não herda.
        (
            {"subject": "a cobrança pelo encerramento", "modality": "duty",
             "action": "I - a cobrança pelo encerramento deve ser feita exclusivamente nos casos..."},
            "Art. 166. O consumidor potencialmente livre deve:", "§ 7º Na migração:", "dever",
        ),
        (
            {"subject": "não identificado", "modality": "duty",
             "action": "I - a distribuidora, em substituição à suspensão, fica autorizada a efetuar o faturamento;"},
            "", "", "faculdade",
        ),
        (
            {"subject": "No caso de interesse de migração", "modality": "duty",
             "action": "Art. 655-Y. No caso de interesse de migração devem ser observadas as seguintes disposições:"},
            "", "", "sem_dever_identificado",
        ),
        (
            {"subject": "não identificado", "modality": "duty",
             "action": "I - com opção pelo grupo B, que previamente à migração deve retornar ao grupo A; e"},
            "", "§ 4º As disposições deste artigo não se aplicam a unidade consumidora:",
            "dever_de_outro_agente",
        ),
        (
            {"subject": "As controvérsias", "modality": "duty",
             "action": "Art. 21-A. As controvérsias deverão ser inicialmente submetidas ao representante da comercialização varejista."},
            "", "", "dever_de_outro_agente",
        ),
        # A distribuidora no caput: continua dever dela.
        (
            {"subject": "A comunicação", "modality": "duty", "action": "§ 1º A comunicação deve ser anual."},
            "Art. 5º A distribuidora deve comunicar:", "Art. 5º A distribuidora deve comunicar:", "dever",
        ),
    ],
)  # fmt: skip
def test_natureza_herda_o_sujeito(linha, caput, pai, esperado):
    assert plano.natureza(linha, caput, pai) == esperado


def test_oferta_opcional_vira_dever_condicional():
    u = {
        "id": "u1",
        "text": "§ 6º O oferecimento é opcional e, se realizado, deve ser feito com isonomia.",
    }
    assert plano.oferta_opcional(u)["texto"] == "Dever condicional: se oferecer o serviço"
    assert plano.oferta_opcional({"id": "u2", "text": "A distribuidora deve publicar."}) is None

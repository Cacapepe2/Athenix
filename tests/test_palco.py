"""Modo palco: acha a matéria nos ZIPs do INLABS e grava o HTML no formato do DOU (sem rede, sem IA)."""

import json
import zipfile

import pytest

from athenix import dou, palco

XML = (
    '<xml><article id="1" name="Int_REN_1.999_2026" pubName="DO1" artType="Resolução" '
    'pubDate="23/11/2026" artCategory="Ministério de Minas e Energia/Agência Nacional de Energia '
    'Elétrica" numberPage="132" pdfPage="http://pesquisa.in.gov.br/x" editionNumber="219" '
    'idMateria="555"><body><Identifica>RESOLUÇÃO NORMATIVA Nº 1.999, DE 17 DE NOVEMBRO DE 2026'
    '</Identifica><Texto><![CDATA[<p class="identifica">RESOLUÇÃO NORMATIVA Nº 1.999, DE 17 DE '
    'NOVEMBRO DE 2026</p><p class="ementa">Estabelece regras.</p><p>Art. 1º A distribuidora deve '
    "informar.</p>]]></Texto></body></article></xml>"
)


def test_materia_do_inlabs_e_html_no_formato_do_dou(tmp_path):
    with zipfile.ZipFile(tmp_path / "2026-11-23-DO1.zip", "w") as z:
        z.writestr("515_20261123_555.xml", XML.encode("utf-8"))
    assert palco.materia_do_inlabs("999", tmp_path) is None
    atributos, texto = palco.materia_do_inlabs("555", tmp_path)
    assert atributos["pubDate"] == "23/11/2026" and "Art. 1º A distribuidora deve" in texto
    lido = dou.ler_html(palco.html_do_dou(atributos, texto).encode("utf-8"))
    assert lido["publicacao"]["data"] == "23/11/2026" and lido["publicacao"]["pagina"] == "132"
    assert (
        lido["ementa"] == "Estabelece regras."
        and "Art. 1º A distribuidora deve informar." in lido["texto"]
    )
    m = palco.NUMERO.search("RESOLUÇÃO NORMATIVA Nº 1.999, DE 17 DE NOVEMBRO DE 2026")
    assert m.groups() == ("1.999", "2026")


@pytest.mark.parametrize("mesmo_arquivo", [True, False])
def test_reprocessar_arquivo_preserva_fonte_sem_atribui_la_a_outro(
    tmp_path, monkeypatch, mesmo_arquivo
):
    registro = tmp_path / "normas.json"
    arquivo = tmp_path / "norma.html"
    url = "https://www.in.gov.br/fonte-oficial"
    registro.write_text(
        json.dumps(
            {
                "normas": {
                    "norma": {
                        "arquivo": "norma.html",
                        "url": url,
                        "origem": "DOU oficial",
                    }
                }
            }
        ),
        encoding="utf-8",
    )
    monkeypatch.setattr(palco, "ROOT", tmp_path)
    monkeypatch.setattr(palco, "REGISTRO", registro)
    entrada = {
        "arquivo": "norma.html" if mesmo_arquivo else "outra/norma.html",
        "url": None,
        "origem": "arquivo local",
    }
    novo = palco.registrar(arquivo, entrada)
    assert novo["url"] == (url if mesmo_arquivo else None)
    assert novo["origem"] == ("DOU oficial" if mesmo_arquivo else "arquivo local")
    assert json.loads(registro.read_text(encoding="utf-8"))["normas"]["norma"] == novo


def test_vigencia_na_data_da_sua_publicacao():
    from athenix.structure import act_dates

    texto = "Publicado em: 23/11/2026\nArt. 16. Esta Resolução entra em vigor na data da sua publicação."
    assert {d["date"] for d in act_dates(texto) if d["kind"] == "effective"} == {"2026-11-23"}

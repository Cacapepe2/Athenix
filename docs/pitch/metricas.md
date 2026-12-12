# Métricas de eficiência: duas normas reais

Medido em **12/12/2026**, código da branch `feat/backend` em `241e163`, sem IA (`ATHENIX_AI_MODE=off`) e sem rede.

```bash
python scripts/demo/medir_normas.py --execucoes 3
```

**Máquina:** AMD Ryzen 5 5500 (6 núcleos, 12 threads), 15,9 GB de RAM, Windows 11 (10.0.26300),
Python 3.13.14. O tempo é de parede do comando único `python -m athenix processar`, incluindo a
partida do Python, a estruturação do arquivo, as regras, o cálculo e a gravação do JSON.

| Métrica | RN ANEEL 1.137/2025 | REN ANEEL 1.174/2026 |
| :-- | --: | --: |
| Arquivo oficial | PDF da ANEEL | HTML do DOU |
| Páginas do arquivo oficial | 31 | 1 (HTML sem paginação) |
| Unidades estruturais (artigo, parágrafo, inciso, alínea, item) | 315 | 369 (inclui a assinatura do ato, fora da conta) |
| Dispositivos classificados (dever, faculdade, outro agente) | 170 | 167 |
| Deveres da distribuidora | 147 | 59 (mais 12 condicionais, separados) |
| … com sujeito implícito (a revisar) | 63 | 21 |
| … com data de prazo (texto ou transição da norma) | 19 | 23 |
| … já vencidos em 12/12/2026 | 19 (8 obrigações e 11 itens de detalhe delas) | 0 |
| … recorrentes | 2 | 1 |
| … dependentes de um evento (inclui minutos/horas, ex.: item 105) | 21 | 1 |
| … sem prazo no texto (em vigor desde a publicação ou sem marco) | 105 | 34 |
| Deveres com citação literal conferida de novo na medição | 147 | 59 |
| … dos quais pela primeira frase do dispositivo | 2 | 0 |
| **Tempo do comando único, mediana de 3 (s)** | **15,6** | **11,4** |
| Execuções (s) | 15,5 · 15,7 · 15,6 | 11,4 · 11,3 · 11,4 |

As 147 obrigações da RN 1.137 se concentram em 24 dispositivos da REN 846 (4 identificados no texto, cobrindo 41 obrigações; o resto é sugestão da IA, rotulada). A REN 1.174 tem 17 dispositivos, todos sugeridos pela IA. As multas nunca são somadas.

Arquivos e hashes:
- RN 1.137/2025: `tests/norma_poc/ren20251137.pdf`, SHA-256
  `4a581592e981158bb9a9ebbbed10a019d3c06399fd2890389bf88f3609cc5887`
- REN 1.174/2026: `tests/fontes_impacto/dou/dou_ren20261174.html`, SHA-256
  `fe1f0608ff63945912f5a37de9ffa612cbdc714cf77c231dc7df2fb4d6361507`

Como ler:
- "Citação conferida de novo" = a âncora da obrigação passou outra vez por
  `athenix.evidence.recheck` (trecho literal, posição na unidade, hash do trecho e do texto) e o
  trecho do plano está dentro da unidade. As 2 da RN 1.137 sem posição são as que o plano recupera
  pela primeira frase do dispositivo (`plano.ancorar_pendentes`).
- Conferência independente, com outro extrator (pypdfium2 / html.parser), de **todos** os trechos
  publicados no site: `python scripts/demo/conferir_citacoes.py` → RN 1.137: 228 de 228; REN 1.174:
  308 de 308 (deveres + outros dispositivos + "sem dever identificado").
- Num ambiente limpo (clone novo, venv novo, mesma máquina), o mesmo comando levou 15,4 s na RN 1.137 (em 21/11, antes de C1 e A1).

## Referência manual

Tempo manual de referência: ___ (fonte: conversa com ___)

> Preencher com o que for ouvido nas conversas com distribuidoras (tempo para ler a norma, separar
> os deveres, achar prazos e enquadrar na REN 846). Não usar estimativa sem fonte.

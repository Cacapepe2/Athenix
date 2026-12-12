<div align="center">
  <img src="assets/banner.svg" alt="Athenix — Inteligência Regulatória com IA" width="100%">
</div>

# Athenix

**O Athenix automatiza o fluxo regulatório: da publicação da norma no Diário Oficial ao plano de
ação dividido por área, com prazo, valor em risco e o que guardar como prova.**

- **Demo executiva:** <https://athenix-two.vercel.app/demo/executivo>
- **Plano completo:** <https://athenix-two.vercel.app/demo> (RN ANEEL 1.137/2025) e
  <https://athenix-two.vercel.app/demo?norma=ren1174> (REN ANEEL 1.174/2026) e
  <https://athenix-two.vercel.app/demo?norma=ren1176> (REN ANEEL 1.176/2026)

> **Problema:** acompanhar as normas da ANEEL e saber o que cada uma exige (obrigações, prazos, a
> fonte exata) ainda é leitura manual, espalhada em arquivos, e-mails e planilhas.<br>
> **Para quem:** Assuntos Regulatórios de distribuidoras e transmissoras; decide a gerência ou
> diretoria de Regulação, Compliance ou Riscos.<br>
> **Impacto:** quanto cada norma pode custar à empresa e o que priorizar, com cada conclusão ligada
> ao trecho exato da fonte. Mais em [docs/POSICIONAMENTO.md](docs/POSICIONAMENTO.md).

Começa pelo setor elétrico (normas da ANEEL, perfil de distribuidora). É um MVP técnico: funciona
de ponta a ponta em três normas reais, ainda sem validação comercial nem revisão jurídica humana.

## Como rodar em 5 minutos

Precisa de Python 3.11 ou mais recente e Git. Sem chave de API, sem conta, sem variável de ambiente: o
`.env` é opcional e só serve para a IA paga e para o radar do DOU (copie `.env.example`, que só tem
valores fictícios).

```bash
git clone https://github.com/Cacapepe2/Athenix.git && cd Athenix
python -m venv .venv && . .venv/bin/activate        # Windows: .venv\Scripts\activate

python -m pip install -r requirements-dev.lock       # 1. instalar  (~40 s; versões fixadas)
python -m pytest -q                                  # 2. testar    (~3 min)
python -m athenix processar tests/norma_poc/ren20251137.pdf --saida plano.json   # 3. processar (~15 s)
```

Conferido do zero em 12/12/2026 (Windows, Python 3.13, clone limpo): 5 min 43 s no total, dos quais
~2 min de clone e criação do venv, 38 s de instalação, 2 min 50 s de testes e 16 s do passo 3. Saída do
passo 3 (igual na `main` em `c45c1a5`):

```text
Athenix · processar ren20251137.pdf para distribuidora
  Norma: RN ANEEL 1.137/2025 (sem chamada de IA nem rede; sugestões de IA só do cache versionado, marcadas)
  1. Obrigações extraídas: 170 dispositivos lidos
  2. Deveres da distribuidora: 147 · outros dispositivos (faculdades, direitos, outros agentes): 22 · fora do perfil: 1
  3. Prazos: 19 vencidas · 0 nos próximos 90 dias · 2 recorrentes · 126 sem data
  4. Enquadramento na REN 846: 41 identificados no texto · 106 a confirmar (98 com sugestão da IA em cache, marcadas) · 0 sem multa
  5. Temas: 8 · plano gravado em plano.json
```

No passo 2, 6 testes dependem de dados locais que não vão para o Git (CSV de autos, votos da ANEEL) e
ficam pulados sem eles; o resto passa. As 19 vencidas do passo 3 são
8 obrigações e 11 itens de detalhe. A segunda norma:
`python -m athenix processar tests/fontes_impacto/dou/dou_ren20261174.html --saida plano.json`.

### Rodar o site local

Precisa também de Node.js 24 e npm. Em outro terminal, na raiz do projeto:

```bash
cd landing
npm ci
npm run dev -- --host 127.0.0.1
```

Abra `http://127.0.0.1:5173/demo/executivo?norma=ren1176`. O site lê JSONs versionados;
o botão de anexar PDF em `/demo/inicio` usa uma função Python na Vercel e mostra o resultado na
mesma página. Limites: 2 MB, 60 páginas, sem chamada nova de IA e sem persistência do documento.
Detalhes: [UPLOAD_PUBLICO.md](docs/UPLOAD_PUBLICO.md). Build: `npm run build`; testes: `npm test`.

### Radar, GPS, FAQ e modo palco

- `scripts/inlabs_radar.py --dias 30` coleta a DO1 do INLABS com credenciais locais e gera o radar;
  `--sem-rede` relê apenas os ZIPs já baixados. Não há agendamento automático implantado.
- GPS: 143/147 deveres da RN 1.137, 59/59 da REN 1.174 e 21/21 da REN 1.176, com âncoras
  literais. Quatro deveres da RN 1.137 não passaram pela validação e permanecem sem GPS.
- FAQ: 13, 15 e 11 perguntas, respectivamente, com citações verificadas.
- `python -m athenix.palco` coordena plano, GPS, FAQ e índice. A REN 1.176 levou 616 s a frio
  com IA e 20,8 s com cache, na medição anterior. Não promete processamento inédito em 90 s.
  O comando não inicia o servidor web nem publica na Vercel. Roteiro: [docs/PALCO.md](docs/PALCO.md).

## Como funciona

```mermaid
flowchart LR
    A["PDF / HTML oficial<br/>(ANEEL, DOU)"] --> B["SHA-256 +<br/>estrutura"]
    B --> C["Dever × faculdade ×<br/>competência de outro"]
    C --> D["Prazos"]
    D --> E["Enquadramento REN 846<br/>regra + IA com citação"]
    E --> F["Valor por infração<br/>e atenuantes"]
    F --> G["Área, recomendação,<br/>o que guardar"]
    G --> H["JSON · API · CSV · .ics<br/>site"]
```

Regras determinísticas fazem a extração, os prazos e o cálculo; a IA só sugere onde a regra não
alcança, sempre com citação literal conferida na fonte e marcada como "aguarda revisão humana".
Cada etapa, com o módulo, os testes e um exemplo real: [docs/ARQUITETURA.md](docs/ARQUITETURA.md).
O que existe e o que funciona, com a saída dos comandos: [docs/INVENTARIO_TECNICO.md](docs/INVENTARIO_TECNICO.md).

## Qualidade

| | Número | De onde vem |
| :-- | :-- | :-- |
| Testes automatizados | **655 coletados em Python (6 dependem de dados privados) + 152 no site** | `python -m pytest -q`; `npm test`; confira o resultado do commit atual no CI |
| CI | Ubuntu, Windows e macOS configurados; resultado depende do commit | `.github/workflows/ci.yml` |
| Trava do gabarito | **29 de 29 casos** (9 de vigência e transição da REN 1.174), citações corretas 0,9961, sem regressão | `python scripts/avaliar.py --rotulo local --comparar tests/baseline/metricas_v2.json` |
| Citações conferidas contra o arquivo oficial, com outro extrator | **588 de 588** (RN 1.137: 228; REN 1.174: 308; REN 1.176: 52) | `python scripts/demo/conferir_citacoes.py`; inclui deveres e demais dispositivos, não mede acerto da classificação |
| Segunda leitura independente da REN 846 (outro modelo) | **108 de 108 infrações no mesmo grupo** (catálogo: 109) | `python scripts/demo/conferir_segunda_leitura.py` |
| Auditorias independentes (21/11) | amostra de **20 de 20 citações** conferidas; achados da primeira auditoria corrigidos no #43; da segunda, C1 e A1 corrigidos no #46 (`tests/test_auditoria.py`); os abertos em [Limitações](#limitações-e-roteiro) | relatórios locais das auditorias |
| Tempo da norma ao plano | **15,6 s** (RN 1.137, 31 páginas) · **11,4 s** (REN 1.174), mediana de 3, medida em 12/12/2026 | `python scripts/demo/medir_normas.py` → [docs/pitch/metricas.md](docs/pitch/metricas.md) |
| Custo de IA | Histórico anterior: US$ 1,02 nas duas primeiras normas; etapas de 12/12: US$ 0,5906 (GPS, FAQ, REN 1.176 e retentativa). Cache não faz nova chamada | Registros das execuções e `python scripts/demo/custo_ia.py` (escopo próprio, não soma todas as etapas novas) |

O export do plano é reproduzível: o CI regenera os dois primeiros JSONs do site e compara com os
versionados. Para a terceira norma, rode também:

```bash
python scripts/exportar_plano_demo.py --verificar --arquivo tests/fontes_impacto/dou/dou_ren20261176.html --saida landing/src/content/plano-ren1176.json
```

## Integrações

- **API HTTP (FastAPI):** envia o arquivo da norma e recebe as obrigações com citação verificada,
  hash e trilha de auditoria. Rotas, `curl` e PowerShell em [docs/API.md](docs/API.md). Demonstração
  em um comando: `python scripts/demo/demo_api.py`.
- **Comando único:** `python -m athenix processar <arquivo> --agente distribuidora --saida <json>`,
  do arquivo oficial ao JSON do plano.
- **CSV por área:** no site, "Quem faz o quê" baixa as tarefas por área responsável; na API,
  `GET /export/csv`.
- **Calendário (.ics):** os prazos do plano vão para Outlook ou Google Agenda pelo site.
- **Aplicativo web local:** `python -m athenix demo` sobe o app com login (usuário `demo`, senha
  gerada na hora), a RN 1.137 já processada, ficha de cada obrigação com o trecho destacado,
  revisão humana e exportação.
- **Banco:** SQLite local (padrão) ou PostgreSQL com `docker compose up -d --build`
  (detalhes em [docs/API.md](docs/API.md#subir) e
  [docs/INVENTARIO_TECNICO.md](docs/INVENTARIO_TECNICO.md#banco)).

### Modos de IA

A IA é opcional. O modo vem de `ATHENIX_AI_MODE` e aparece em `/health` e na saída da CLI.

| Modo | O que faz |
| :-- | :-- |
| `off` (padrão) | Nenhuma chamada de rede. Regras + sugestões já gravadas no cache versionado. |
| `cached` | Só reaproveita respostas gravadas no banco; nunca faz chamada nova. |
| `live` | Chama o provedor só com modelo, chave, preço com fonte e data e teto de custo (`ATHENIX_RUN_BUDGET_USD`); senão cai para `off` e diz o motivo. |

## Fontes de dados

Só fontes oficiais e públicas, versionadas com SHA-256 em `tests/fontes_impacto/fontes.json`:
PDFs da ANEEL (`www2.aneel.gov.br/cedoc`), HTML e página certificada do Diário Oficial da União
(`in.gov.br`), leis do Planalto e o dicionário dos dados abertos da ANEEL. Nada com termos de uso
restritivos vai para o repositório (o `.gitignore` bloqueia cópias de terceiros e a pasta `.local/`).
Os CSVs dos dados abertos de autos de infração ficam fora do Git e alimentam só a referência de escala.

## Limitações e roteiro

**Limitações conhecidas** (detalhes em [docs/ARQUITETURA.md](docs/ARQUITETURA.md#limitações-conhecidas)):
- Nenhum enquadramento revisado por especialista; na REN 1.174 todos são sugestão da IA.
- Prazos provisórios, contados da publicação ou da vigência.
- Deveres de sujeito impessoal contam como da distribuidora, marcados "sujeito implícito (a revisar)":
  63 de 147 na RN 1.137 e 21 de 59 na REN 1.174. Na REN, o sujeito herdado de outro agente (CCEE,
  consumidor, comercializador, representante varejista) tira o dispositivo da conta.
- Marcos de vigência e transição lidos da própria norma. Na REN 1.174, 5 deveres sem artigo no bloco do
  art. 2º usam o artigo inferido pela posição (342-A, 655-Y), marcados "a confirmar".
- Vencidas na RN 1.137: 8 obrigações · 11 itens de detalhe (19 registros; os prazos do art. 13, I a V, valem
  nos itens que eles citam). Prazo do art. 13, VI ("180 dias mês") e do art. 14 esclarecidos pelo FAQ oficial da ANEEL.
- REN 1.174: 59 deveres e mais 12 condicionais (9 "se aderir ao sandbox", 1 "se exercer a faculdade do
  caput", art. 166, § 6º, I, e 2 "se oferecer o serviço"), fora do top 5, da exposição e da agenda principal.
- Auditoria de 21/11/2026: C1 e A1 corrigidos no #46; A2 (relatório-piloto no CI), M1 (área de tipo
  "a revisar") e M2 (script antigo de IA sob a mesma trava de modo e custo) no #48. Abertos: M3
  (comentários antigos) e B1 (tamanho do bundle); 1 dever sem título curto, na REN 1.174 (a tela usa o título completo).
- Três normas no plano. Na REN 1.176, os 21 registros incluem enumerações contadas como deveres:
  a contagem ainda exige revisão de classificação. Citação literal válida não confirma um dever.
- 1 dever com área "A definir" nas duas primeiras normas (RN 1.137, item 142, alínea f: o trecho citado pela IA não
  está no dever). Outros 60, antes em "A definir", têm "área sugerida (IA)" com trecho literal conferido, a
  revisar (amostra em [docs/pitch/amostra_areas_ia.md](docs/pitch/amostra_areas_ia.md)); PostgreSQL não testado nesta conferência.
- Datas no site: "hoje" é o dia em São Paulo; na executiva os prazos aparecem só no navegador e o plano completo
  só hidrata no mesmo dia do build (correção do erro 418 do React no #54).

**Roteiro:**
1. Agendamento e expansão do radar do DOU (coleta local já implementada; [docs/INLABS.md](docs/INLABS.md)).
2. Compilação de normas por data (base em [docs/COMPILACAO.md](docs/COMPILACAO.md)).
3. "O que mudou para mim": a diferença entre versões, filtrada pelo perfil da empresa.
4. Base que liga multas aplicadas às obrigações que as originaram.
5. API para clientes que devolve o plano completo (hoje a API devolve as obrigações; o plano sai do
   comando único).

## Licença e responsabilidade

Código sob a **PolyForm Noncommercial License 1.0.0** ([LICENSE](LICENSE)): uso, cópia e modificação
para fins não comerciais; uso comercial depende de autorização do titular. Copyright (c) 2026 Athenix.

> Os resultados são auxiliares e devem ser revisados por profissionais habilitados. O Athenix não
> oferece parecer jurídico nem garante conformidade regulatória. Valores calculados sobre um perfil
> ilustrativo, que não corresponde a nenhuma empresa real.

<img src="assets/footer.svg" alt="" width="100%">

# Estrutura do repositório: o que mexe em quê

Objetivo: mudar uma parte sem mexer no todo. O motor (Python) gera JSON; o front (React) só lê JSON.

## Pastas

| Pasta | O que é | Quem mexe |
| :-- | :-- | :-- |
| `athenix/` | Motor: leitura da norma, deveres, prazos, enquadramento, plano | Python; muda o `motor.zip` (ver abaixo) |
| `scripts/` | Geradores (planos, GPS, FAQ, fontes) e conferências | Python |
| `tests/` | Testes do motor, gabarito e linha de base da trava | Python |
| `landing/src/site/` | Landing (`Home.tsx`, `sections/`, `product/`) | Front |
| `landing/src/app/` | Demo que vai virar o web app (`demo/`, `executivo/`, `plano/`) | Front |
| `landing/src/shared/` | O que site e app usam (`ui/`, `hooks/`, `lib/`) | Front |
| `landing/src/content/` | Dados (JSON gerados) e lógica pura com testes | Scripts Python gravam; front lê |
| `landing/src/styles/` | `tokens.css` (cores, fontes, raios, temas); guia em `docs/IDENTIDADE_VISUAL.md` | Front |
| `landing/api/` | Função Python da Vercel (upload de norma) | Usa o `motor.zip` |

## Fronteiras (conferidas por `landing/src/fronteiras.test.ts`)

- `site/` não importa `app/`, e `app/` não importa `site/`.
- `shared/`, `content/` e `styles/` não importam `site/` nem `app/`.
- Precisa de algo nos dois lados? Vai para `shared/` (componente) ou `content/` (lógica pura, com teste).
- `content/` e `styles/` não mudam de lugar: os scripts Python e o CI gravam e leem nesses caminhos.

## Contrato motor → front

| Gerador (raiz do repositório) | Grava | Quem lê no front |
| :-- | :-- | :-- |
| `python scripts/exportar_plano_demo.py [--arquivo … --saida …]` | `content/plano-<norma>.json` | `content/plano.ts` (tipo `PlanoDados`) → `app/plano`, `app/executivo`, `app/demo` |
| `python scripts/exportar_demo_site.py` | `content/demo-rn1137.json` | `content/demo.ts` → `site/` |
| `python scripts/gerar_gps.py` | `content/gps-<norma>.json`, `content/normas-index.json` | `content/rota.ts` (tipo `Gps`) → `app/plano/Caminho.tsx`; `content/inicio.ts` → `app/demo` |
| `python scripts/gerar_faq.py` | `content/faq-<norma>.json` | `content/faq.ts` → `app/plano/FaqNorma.tsx` |
| `python scripts/demo/publicar_fontes.py` | `content/fontes-publicas.json` | `content/fontes.ts` |
| `python scripts/inlabs_radar.py` | `content/radar-inlabs.json` | `content/inicio.ts` |

Os JSON gerados não se editam à mão. O CI confere que o export reproduz os planos versionados
(`exportar_plano_demo.py --verificar`).

## `motor.zip` (função da Vercel)

`landing/motor.zip` leva o código do motor para `landing/api/processar.py`. Qualquer mudança em
`athenix/`, `migrations/`, nas fontes de `tests/` ou nos scripts listados em
`scripts/empacotar_motor_site.py` obriga a regerar:

```
python scripts/empacotar_motor_site.py            # regenera motor.zip e landing/requirements.txt
python scripts/empacotar_motor_site.py --verificar  # o que o CI roda
```

A verificação compara nomes e conteúdo dos arquivos do zip, não os bytes (que mudam de um sistema para outro).

## Caminho para o web app

1. Hoje: `app/` vive dentro de `landing/`, com as rotas `/demo`, `/demo/executivo` e `/demo/inicio`.
2. Próximo: um app separado (`web/`) lendo os mesmos `content/` e os mesmos `tokens.css`, sem login.
3. Depois: trocar a leitura dos JSON versionados por chamadas à API (`athenix/app.py`), sem mudar as telas.

Mover `landing/` de pasta exige mudar a raiz do projeto na Vercel: fica para quando o web app existir.

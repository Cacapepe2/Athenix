# Design da Athenix: o que usar

Guia único de design do front. Os valores moram só em `tokens.css` (nesta pasta); as peças, em
`../index.css`. O CI confere as regras em `tokens.test.ts`. Mudou um valor? Mude em `tokens.css` e rode
`npm test` dentro de `landing/`.

## Onde vale cada coisa

| Parte | Visual | Onde |
| :-- | :-- | :-- |
| Landing (`/`, `src/site/`) | Fundo branco, bordas fortes, cantos de 6 px (identidade de lançamento) | `:root` de `tokens.css` |
| Telas da demo e do app (`/demo`, `/demo/executivo`, `/demo/inicio`, `src/app/`) | Painel de dados: bordas finas, cantos de 10 a 16 px, pílulas, cor com significado, tema claro e escuro | `[data-area="app"]` (posto pelo `LayoutDemo`) |

Regra: nada do visual do app vaza para a landing. Peça nova do app usa as classes abaixo; regra nova de CSS
do app começa com `[data-area="app"]` ou é uma classe própria usada só em `src/app/`.

## Cores: as da Athenix, com significado

O vermelho da marca é o acento e marca o que é problema. O verde é o verde de status da própria Athenix e
marca o que está certo ou escolhido. Nunca usar vermelho para "selecionado".

| Significado | Token | Claro | Escuro | Classe |
| :-- | :-- | :-- | :-- | :-- |
| Problema: prazo que já passou, multa, "Evite" | `--cor-problema` / `-fundo` | `#b3241a` / `#fbe9e7` | `#f47a6d` / `#3f1714` | `num-problema`, `ponto-problema`, `pilula-problema`, `text-problema`, `bg-problema` |
| Acento da marca (número grande, barra de redução) | `--cor-destaque` | `#c8261a` | `#ef5b4c` | `text-acento` |
| Certo / ativo: em dia, feito, conferido, item escolhido, botão principal | `--cor-certo` / `-fundo` | `#14532d` / `#e3f4e6` | `#7ee08f` / `#17321d` | `num-certo`, `ponto-certo`, `pilula-certo`, `botao-certo`, `text-certo`, `bg-certo` |
| Texto | `--cor-texto` | `#111111` | `#f2f2f2` | `text-obsidian` |
| Texto secundário e rótulos | `--cor-barra-media` | `#555555` | `#a3a3a3` | `text-ink-soft`, `rotulo` |
| Fundo da página / card | `--cor-pagina` / `--cor-superficie` | `#ffffff` / `#ffffff` | `#111111` / `#1a1a1a` | `bg-superficie` |
| Borda fina / borda em destaque | `--cor-borda` / `--cor-borda-forte` | `#dddddd` / `#111111` | `#2e2e2e` / `#5a5a5a` | `border-borda` |
| Hover | `--cor-hover` | `#ededed` | `#262626` | `bg-stone` |

Número com significado sai colorido e o rótulo ao lado fica em cinza ("**12** vencidas", com o 12 em
vermelho). Todo par de texto e fundo passa de 4,5:1 nos dois temas (o teste confere).

## Tema claro e escuro

- Botão sol/lua na barra do topo da demo (`BotaoTema`, em `src/app/demo/LayoutDemo.tsx`). A escolha fica no
  navegador (`localStorage`, chave `athenix:tema`) e vale só nas telas da demo.
- `src/tema.ts` aplica o tema; o `index.html` repete a leitura antes da primeira pintura (sem piscar).
- `?tema=escuro` (ou `?tema=alternativo`) na URL força um tema para teste.
- O escuro é o bloco `:root[data-tema="escuro"]` de `tokens.css`: troca só valores; nenhum componente
  precisa saber em que tema está.

## Formas e tipografia (telas do app)

- Fonte: `--fonte-base` (Inter Tight). Datas e intervalos podem usar `.mono` (`--fonte-mono`).
- Bordas de 1 px (`--borda-forte` no app), cantos de 10 px em botões e campos (`--raio`), 16 px em cards
  (`--raio-card`), pílulas com `--raio-pilula`. No Tailwind, `rounded-md` e `rounded-card` seguem os tokens.
- Rótulo de seção: pequeno, em caixa-alta espaçada e cinza (`.rotulo`). Não usar `uppercase` nem
  `tracking-[…]` direto no componente (o teste bloqueia): use a classe.
- Sombra só suave e só em hover ou painel aberto (`--sombra-cartao`); nada de sombra dura.

## Peças (`../index.css`)

| Peça | Classe | Uso |
| :-- | :-- | :-- |
| Barra do topo com ícones | `LayoutDemo` + `.menu-topico` | Item ativo com fundo verde suave (`aria-current`) |
| Card | `.cartao` | Contêiner com borda fina e canto de 16 px |
| Bloco clicável | `.bloco` | Sobe 2 px com sombra suave no hover; aberto, borda e fundo verdes; `data-problema="true"` põe filete vermelho |
| Seletor (no lugar do `<select>`) | `Seletor` (`shared/ui/Seletor.tsx`) + `.seletor-*` | Campo igual aos outros; lista em card; escolhida em verde com ✓; aceita ícone e dica por opção |
| Dica (no lugar do `title`) | `data-dica="…"` + `Dicas` no `LayoutDemo` (`.dica`) | Balão com cores invertidas; mouse ou foco pelo teclado; não usar `title` nas telas do app |
| Segmentado | `.seg` dentro de `role="group"` | Trilho cinza, opção ativa em verde (`aria-pressed`) |
| Botão | `.botao`, principal `.botao-escuro` (verde cheio), `.botao-certo`, `.botao-remover` (vermelho) | |
| Filtros como camadas | `.filtro` | Linha com ponto: vazio = desligado, verde aceso = ativo |
| Pílula | `.pilula`, `.pilula-certo`, `.pilula-problema` | Contagens e etiquetas |
| Ponto de status | `.ponto`, `.ponto-certo`, `.ponto-problema` | Sempre com o rótulo escrito ao lado |
| Número do passo | `.numero-passo` | Círculo verde suave |
| Estado vazio | `.vazio` | Caixa tracejada com ícone e frase |
| Campos | `input`, `select`, `textarea` no app | Caixa com borda fina, foco verde |

## Regras que o CI confere (`tokens.test.ts`)

1. Nenhum `#hex`, `rgb(`, `hsl(` nem nome de fonte em `src/` fora de `tokens.css` (exceção só com
   `token-ok: <motivo>` na mesma linha).
2. Sem `rounded-[…]`, `rounded-full` (fora do pontinho), `shadow-[…]`, `font-serif`, `tracking-[…]` nem
   `uppercase` nos componentes.
3. Contraste de 4,5:1 nos pares de texto e fundo, no tema base e em cada `[data-tema]`.
4. Existem o tema escuro, o tema `alternativo` e o escopo `[data-area="app"]` com borda de 1 px.
5. O botão de tema vale só nas telas da demo; `?tema=` tem prioridade; o `index.html` aplica antes da pintura.

## Acessibilidade

Cor nunca é o único sinal: todo ponto ou número colorido tem o texto ao lado ("vencidas", "em dia").
Alvos de toque com 44 px. `prefers-reduced-motion` desliga as animações.

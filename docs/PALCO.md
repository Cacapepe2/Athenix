# Demonstração no palco (até dez minutos)

## Upload no site público

O botão Anexar norma em `/demo/inicio` agora envia um PDF ao motor Python na Vercel e exibe
deveres, prazos e citações na mesma página, com download do JSON. Aceita até 2 MB e 60 páginas,
sem nova chamada de IA. O arquivo é temporário; use somente normas públicas com texto selecionável.
Não adiciona automaticamente a norma às três executivas preparadas e não gera GPS/FAQ novos.
Ensaie na Vercel antes do palco: o limite de processamento é 45s, não uma promessa de tempo para
qualquer PDF. A alternativa local ensaiada continua descrita abaixo. [Detalhes](UPLOAD_PUBLICO.md).

Use a REN 1.176 já preparada para mostrar processamento real e navegação no mesmo computador.
Não dependa de rede, credenciais ou chamadas novas de IA durante a apresentação. O ensaio anterior
levou 616 s a frio com IA (já passa de dez minutos) e 20,8 s com cache. Tempos variam por máquina.

## Preparar antes de subir

Na pasta do projeto com Python e dependências instalados, abra dois terminais PowerShell.
No primeiro, desative chamadas novas e deixe o comando pronto, sem `--executar`:

```powershell
$env:ATHENIX_AI_MODE = 'off'
.\.venv\Scripts\python.exe -m athenix.palco --pdf tests/fontes_impacto/dou/dou_ren20261176.html --slug ren1176 --nome "REN ANEEL 1.176/2026"
```

O comando relê a fonte oficial, executa o motor, gera o plano e reaproveita GPS e FAQ do cache.
Não inicia servidor, não faz upload para a Vercel e não publica uma norma inédita automaticamente.
`--inlabs <id>` só funciona se o ZIP da matéria já estiver baixado na pasta local desse checkout.

No segundo terminal, com Node.js 24 e npm instalados, prepare o site **antes** da apresentação:

```powershell
cd landing
npm ci
npm run dev -- --host 127.0.0.1
```

Deixe aberto `http://127.0.0.1:5173/demo/executivo?norma=ren1176` e o plano completo
`http://127.0.0.1:5173/demo?norma=ren1176`. Confira a porta informada pelo Vite caso 5173 esteja ocupada.
Ensaie uma vez nessa mesma máquina. Durante o palco, reexecute o comando Python e recarregue a página.

## Roteiro de quatro minutos para a demonstração

1. Mostre o arquivo oficial e explique: "Esta norma foi preparada hoje; vou reprocessar o texto
   agora, reaproveitando as sugestões de IA já geradas e verificadas."
2. Execute o comando e mostre tempo e quantidade de registros. Na REN 1.176 são 21 registros
   classificados como deveres, ainda com enumerações que precisam de revisão de classificação.
3. Abra a visão executiva: prazo, exposição **por infração**, rótulo preliminar e premissas.
4. Abra um dever, sua citação na fonte, passos sugeridos e uma pergunta do FAQ.
5. Reserve o restante dos dez minutos para problema, proposta de valor e perguntas.

Se houver falha no processamento, mostre a versão já publicada e diga que ela foi processada
anteriormente. Não apresente o cache como geração nova de IA ou como uma norma inédita.

## E se quiser anexar outra norma na hora?

O botão "Anexar norma" do site público processa o PDF nos limites descritos acima.
Para um PDF/HTML oficial novo, o motor pode gerar JSON pelo comando abaixo, sem IA paga:

```powershell
.\.venv\Scripts\python.exe -m athenix processar "C:\caminho\norma.pdf" --saida plano-novo.json
```

Isso não garante classificação correta para qualquer norma e não a adiciona automaticamente ao
seletor do site. O frontend atual carrega três planos fixos; uma quarta norma requer integração e
testes antes da apresentação. O modo `python -m athenix demo` inicia outro aplicativo local,
com login e revisão, não esta interface React. Nenhum desses caminhos é upload público na Vercel.

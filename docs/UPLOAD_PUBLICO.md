# Processamento de PDF no site

O botão Anexar norma em `/demo/inicio` envia o PDF a `/api/processar`, função Python da Vercel.
O resultado é exibido nessa mesma página: registros classificados como deveres da distribuidora,
áreas sugeridas, prazos provisórios, trechos e SHA-256. O JSON completo pode ser baixado.
Não é cadastro automático nas três normas da executiva nem geração de GPS/FAQ por IA.

## Decisão e limites

Foi escolhido reutilizar o motor existente na própria Vercel, sem novo provedor ou banco permanente.
Uma API em outro host exigiria implantação, credenciais e CORS adicionais; processar no navegador
exigiria substituir dependências do motor. A função usa um pacote determinístico das fontes
versionadas, gerado por `scripts/empacotar_motor_site.py`; `--verificar` confere o pacote e o lock.
O pacote resolve a separação entre a raiz `landing/` da Vercel e o código Python do repositório,
ao custo de um artefato derivado que precisa ser regenerado quando suas fontes mudarem.

Sem chamada nova de IA. PDF com texto, até 2 MB e 60 páginas; subprocesso limitado a 45 segundos
e função configurada para até 60 segundos. PDFs protegidos, digitalizações sem texto e normas sem
deveres reconhecidos são recusados. Não há garantia de tempo para qualquer PDF.

O documento é gravado em diretório temporário, removido depois da execução; nenhum arquivo enviado
é publicado no Git ou armazenado permanentemente pelo aplicativo. Usar apenas documentos públicos.
Somente o hash exato de uma fonte cadastrada permite reaproveitar seus metadados e sugestões em cache.
O nome do arquivo enviado nunca é usado como caminho nem como comprovação da origem oficial.

A fronteira exige origem correspondente ao próprio site e cabeçalho específico, limita corpo,
uma execução por instância e dez pedidos por cinco minutos por instância. Essa cota não é global:
antes de divulgação ampla, adicionar limite compartilhado/WAF e autenticação conforme o uso.
O endpoint público faz apenas processamento temporário, não dá acesso ao banco autenticado local.
O corpo deve corresponder ao tamanho declarado; framing ambíguo e compressão adicional são
recusados. O nome exibido perde caminhos e caracteres de controle. O subprocesso recebe somente
variáveis necessárias ao runtime, sem herdar as credenciais da hospedagem. A extração do pacote
interno exige caminhos contidos no diretório de destino e uma marca de conclusão do cache.
Os checks anteriores da auditoria precedem esta mudança; validar o fluxo de upload separadamente.

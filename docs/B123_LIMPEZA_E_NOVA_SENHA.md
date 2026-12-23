# B123: limpeza completa e tela de nova senha

Mudaram `index.html`, `js/json.js` e `js/auth.js`. Motores, índices e relatórios não foram tocados.

## Novo caso / Limpar (`js/json.js`)

A tela original é guardada quando a página abre e reposta na limpeza, junto com os dados em memória (evolução, diferenças, atualização, ajuizamento, renúncia, requisitório e termo inicial). Depois da limpeza, o sistema volta para a Guia 1. A Guia 9 não é limpa, porque é consulta.

Conferido: depois de limpar, campos, textos visíveis, relatório e arquivo exportado ficam iguais aos de uma página recém-aberta, em ação previdenciária e em ação condenatória. O rascunho é apagado e não volta com F5.

## Nova senha (`js/auth.js` e `index.html`)

Quem chega pelo link do e-mail vê "Crie sua nova senha" antes de entrar. Mínimo de 6 caracteres, igual ao exigido pelo Supabase. Cancelar encerra a sessão aberta pelo link. Link vencido mostra aviso no login.

Endereços que precisam estar em Authentication > URL Configuration > Redirect URLs:

- `https://contadjus.com.br/`
- `https://carlospatrickds.github.io/CONTADJUS-REDESIGNER/`

Testado com a biblioteca real do Supabase e respostas simuladas do servidor. O envio real do e-mail não foi testado.

## Observado e não alterado

Importar um caso sem parâmetros de correção por cima de outro já calculado mantém o total antigo na Guia 5. Usar "Novo caso / Limpar" antes de importar evita isso.

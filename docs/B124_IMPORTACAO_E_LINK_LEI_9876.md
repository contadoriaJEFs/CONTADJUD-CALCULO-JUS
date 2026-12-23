# B124: importação limpa o caso anterior e novo link

Mudaram `index.html` e `js/json.js`. Motores, índices e relatórios não foram tocados.

## Importar (`js/json.js`)

A importação limpa o caso aberto antes de carregar o arquivo, com a mesma limpeza do "Novo caso / Limpar" (`limparCaso()`). O arquivo é validado antes da limpeza. Se ele falhar durante o carregamento, o caso que estava aberto é devolvido e recalculado. Arquivo sem os dados do caso passou a ser recusado.

Conferido: importar por cima de um caso calculado dá o mesmo resultado que importar em uma página recém-aberta.

## Guia 10

Novo link "Cálculo de RMI pela Lei 9.876", para `rmi-lei9876.contadjus.com.br`.

O link usa `http://`, porque em 23/12/2026 o certificado HTTPS desse endereço ainda não era válido. Quando o HTTPS estiver ativo, trocar para `https://`.

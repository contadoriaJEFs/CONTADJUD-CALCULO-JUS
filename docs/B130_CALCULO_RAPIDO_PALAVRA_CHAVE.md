# B130: Cálculo Rápido com palavra-chave

A guia começa escondida. Ctrl+Shift+F abre a janela da palavra-chave. Com a palavra certa, a guia aparece e continua visível, mesmo fechando o navegador, até sair da conta. Ctrl+Shift+F esconde antes disso. Escondida, o menu é igual ao da B126. Substitui a B128 e a B129.

A palavra não está escrita no código: `js/calculo-rapido.js` guarda só o resumo dela (PBKDF2, SHA-256), sem diferenciar maiúsculas nem acentos. Para trocar, gerar outro `RESUMO` com o mesmo sal e o mesmo número de repetições, com a palavra em minúsculas e sem acentos.

Isso esconde a guia, mas não protege o acesso: os arquivos do site são públicos, e quem entende de programação consegue abrir a guia.

Para liberar para todos: em `index.html`, remover o script do início da página, a janela `crChave`, a regra `html:not(.com-calculo-rapido)` e o prefixo `.com-calculo-rapido` das regras do menu; em `js/calculo-rapido.js`, remover o bloco "Palavra-chave".

Alterados: `index.html` e `js/calculo-rapido.js`. Motores e índices não foram tocados.

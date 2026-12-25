# B137: 1% do mês da conta à vista nas ações tributárias

O 1% do mês da conta já entrava no cálculo da B136, somado dentro da coluna "% SELIC". A Guia 5 e o relatório passam a mostrar a Selic aberta em duas colunas: a acumulada até o mês anterior ao da conta e o 1% do mês da conta. Só nas ações tributárias. Nenhum valor muda.

Exemplo, conta em 12/2026 e recolhimento em 01/1996: 404,57% (02/1996 a 11/2026) + 1% = 405,57%.

Recolhimento no próprio mês da conta fica com 0%, porque a Selic só começa no mês seguinte.

Conferência com a tabela do CJF "Repetição de Indébito Tributário", válida para 12/2026:

- Selic: os 372 meses, de 01/1996 a 12/2026, iguais. A parcela de um mês usa a linha do mês seguinte (observação 3 da tabela).
- IPCA série especial de 12/1991: confirmado, o coeficiente do mês é igual (0,0017055347).
- OTN de 01/1989: a tabela usa 6,17019 e o texto do Manual, 6,17. O motor segue o texto. De 03/1986 a 12/1988 os coeficientes ficam 0,003% abaixo dos da tabela.

Alterados: `index.html`, `js/tributario.js` e `js/relatorios.js`.

# B139: início da Selic nas ações tributárias

A Selic passa a contar, por padrão, do próprio mês da parcela. Cada linha recebe o percentual da linha do mesmo mês na tabela de Selic acumulada do CJF. Conta em 12/2026: 12/2026 = 1%, 11/2026 = 1,97%, 01/1996 = 408,15%.

O campo "Início da Selic" saiu da Guia 1 e está na Guia 5, com três opções:

1. **No próprio mês da parcela** (padrão, a pedido do usuário). A parcela do mês da conta recebe 1%.
2. **No mês seguinte ao recolhimento**: regra da Nota 1 do item 4.4.1.1 do Manual e da observação 3 da tabela. A parcela do mês da conta fica com 0%. Era o padrão até a B138.
3. **IRPF com ajuste anual**: depois do prazo da declaração. O 13º continua no mês seguinte à retenção.

A opção 1 soma a Selic do próprio mês. Se a parcela estiver no mês do pagamento, o resultado fica acima do que a Nota 1 prevê, em um mês de Selic por parcela.

Saíram as colunas da Selic aberta (B137) e a caixa do 1% (B138). Caso salvo da B136 à B138 abre com a opção gravada nele (mês seguinte ou ajuste anual). O valor renunciado (Guia 6) segue do mês seguinte ao ajuizamento, porque o total até o ajuizamento já inclui o 1% desse mês.

Alterados: `index.html`, `js/motor-tributario.js`, `js/tributario.js`, `js/json.js`, `js/app.js` e `js/relatorios.js`.

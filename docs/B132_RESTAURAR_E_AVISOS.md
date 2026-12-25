# B132: restaurar parcelas, Tema 1207 e aviso das condenatórias

1. **Restaurar e Restaurar Todas (Guia 4).** A restauração parava com erro ao chegar em uma linha de 13º, e os totais das Guias 4 a 7 continuavam com o valor editado até atualizar a página. Agora, depois de retirar as edições, a tabela é montada de novo por `montarTabelaDiferencas()`, a mesma função usada no resto do sistema, e as guias seguintes são recalculadas.
2. **Tema 1207 do STJ.** O botão e a janela da compensação diziam 1027.
3. **Aviso "Módulo em construção".** Deixa de aparecer nas ações condenatórias. Continua nas tributárias.

Alterados: `index.html`, `js/diferencas.js` e `js/app.js`. Motores, fórmulas, índices, relatórios e salvamento não foram tocados.

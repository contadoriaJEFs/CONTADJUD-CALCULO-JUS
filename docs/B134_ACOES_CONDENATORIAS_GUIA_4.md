# B134: correções na Guia 4 das ações condenatórias

Correções autorizadas pelo responsável em 25/12/2026.

1. **Resultados desatualizados.** Depois de calcular, qualquer mudança nas parcelas, nas datas, na prescrição ou no modelo refaz as Guias 5, 6 e 7 que já tinham sido calculadas. Se faltar um dado, o resultado anterior é apagado em vez de continuar no relatório.
2. **Leitura de valores.** `1234.56` e `1,234.56` são lidos como 1.234,56. `(200,00)`, `200,00-` e `-200,00` são negativos. `1.234` continua sendo mil duzentos e trinta e quatro. O relatório usa a mesma leitura.
3. **Prescrição "Não".** O termo inicial automático passa a ser a primeira competência com valor, e nenhuma parcela fica de fora. O cadeado continua permitindo o ajuste manual. Casos antigos salvos com "Não" recebem a nova regra ao serem abertos, exceto se o termo foi informado à mão.
4. **13º.** Aceita `13º/2023`, `13/2023` e `132023`, na tabela e na colagem. A Guia 5 já o atualizava a partir de dezembro.
5. **Competência inválida.** A Guia 5 recusa o cálculo e mostra qual é. Antes, `01/202` era calculado sem correção.
6. **Colagem.** Avisa quais linhas não serão importadas e soma as competências repetidas dentro dos dados colados, depois de confirmação.
7. **Total da Guia 4.** Mostra o total considerado e, em vermelho, o que ficou fora da conta e por quê.

Alterados: `index.html`, `js/app.js`, `js/composicao-acoes-gerais.js` e `js/relatorios.js`. O motor (`js/admin-encadeamentos.js`), os índices e o módulo previdenciário não foram tocados.

Comparação com a B133: 20 casos condenatórios fictícios, com valores bem preenchidos e prescrição "Sim" ou termo manual, nos cinco modelos, e um caso previdenciário. Resultados iguais nas Guias 5, 6 e 7.

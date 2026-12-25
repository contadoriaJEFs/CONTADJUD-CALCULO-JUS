# B136: ações tributárias (repetição de indébito)

O tipo "Ações Tributárias" passa a calcular, com motor próprio, só pelo Manual de Cálculos de dezembro de 2026, itens 4.4.1.1 e 4.4.2.

## Regras

1. **A partir de 01/1996:** só a Selic, somada mês a mês (simples), do mês seguinte ao recolhimento até o mês anterior ao da conta, mais 1% no mês da conta. A EC 113/2021 não muda o cálculo (Nota 4).
2. **IRPF com ajuste anual:** opção "Início da Selic", na Guia 1. A Selic começa no mês seguinte ao do prazo final da declaração: abril até 2019, junho em 2020 e maio de 2021 em diante. O 13º segue a regra geral, porque a retenção é definitiva; essa é uma interpretação, o Manual não trata do 13º.
3. **Antes de 1996:** OTN, IPC, BTN, INPC, IPCA série especial e Ufir, até 01/1996, com conversão de moeda. Débitos anteriores a 01/1989 usam 6,17 por OTN.
4. **Juros de 1% ao mês** até 12/1995 só com trânsito em julgado anterior a 1996.
5. **Honorários sobre o valor da causa:** ações condenatórias em geral (itens 4.1.4.1 e 4.2.1), com juros desde o trânsito em julgado, se informado.
6. **Nota 5 (Tema 894):** a Guia 4 recebe a diferença de IRPF já apurada. O sistema não refaz o imposto pelo regime de competência.

## Limites

- Recolhimentos anteriores a 03/1986 são recusados: a base não tem a ORTN.
- Mês sem Selic publicada também impede o cálculo, em vez de contar como zero.
- IPCA série especial de 12/1991 (22,88%): não há série na base. O percentual foi deduzido da Ufir de 01/1992 (597,06 = 126,8621 x INPC de 02 a 11/1991 x 1,2288). Vale conferir em tabela oficial antes de usar em caso anterior a 1992.
- Na renúncia, o excedente é atualizado como parcela única desde o ajuizamento, como nos outros tipos de ação.

## Arquivos

Novos: `js/motor-tributario.js` (cálculo) e `js/tributario.js` (ligação com as guias).
Alterados: `index.html`, `js/app.js`, `js/composicao-acoes-gerais.js`, `js/json.js` e `js/relatorios.js`.
Não tocados: `js/admin-encadeamentos.js`, `js/motor-evolucao.js`, `js/requisitorio.js`, `js/diferencas.js`, `js/beneficios-recebidos.js` e a pasta `data/`.

Comparação com a B135: 15 casos condenatórios e 2 previdenciários fictícios, nos cinco modelos. Resultados das Guias 5, 6 e 7 e texto do relatório iguais.

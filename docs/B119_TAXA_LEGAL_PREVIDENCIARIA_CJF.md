# B119: índices até 12/2026, com a Taxa Legal Previdenciária alinhada ao CJF

Reúne a atualização da B118 e o ajuste da Taxa Legal Previdenciária à tabela do CJF.

Só dados foram alterados: `data/indexadores.js`, `data/indexadores-juros.js` e a cópia idêntica `js/indexadores-juros.js`. Motores, telas, relatórios e salvamento não mudaram.

Fonte: API de séries do Banco Central (SGS), consultada em 23/12/2026. O número da série está em cada linha.

## Conferência

| Índice | Mês | Valor na B117 | Valor na B119 | Publicado | Fonte |
|---|---|---|---|---|---|
| INPC | 10/2026 | 1.0000 | 1.0022 | 0,22% | IBGE, SGS 188 |
| INPC | 11/2026 | 1.0000 | 1.0041 | 0,41% | IBGE, SGS 188 |
| INPC | 12/2026 | 1.0000 | 1.0000 | pendente | não publicado |
| IPCA | 10/2026 | 1.0000 | 1.0014 | 0,14% | IBGE, SGS 433 |
| IPCA | 11/2026 | 1.0000 | 1.0036 | 0,36% | IBGE, SGS 433 |
| IPCA | 12/2026 | 1.0000 | 1.0000 | pendente | não publicado |
| IPCA-E | 10/2026 | 1.0000 | 1.0032 | 0,32% | IBGE, SGS 7478 (IPCA-15) |
| IPCA-E | 11/2026 | não constava | 1.0022 | 0,22% | IBGE, SGS 7478 (IPCA-15) |
| IPCA-E | 12/2026 | não constava | 1.0067 | 0,67% | IBGE, SGS 7478 (IPCA-15) |
| IGP-DI | 10/2026 | 1.0000 | 1.0115 | 1,15% | FGV, SGS 190 |
| IGP-DI | 11/2026 | 1.0000 | 1.0170 | 1,70% | FGV, SGS 190 |
| IGP-DI | 12/2026 | 1.0000 | 1.0000 | pendente | não publicado |
| TR | 08/2026 | 1.0000 | 1.0016 | 0,1693% | BCB, SGS 7811 |
| TR | 09/2026 | 1.0000 | 1.0016 | 0,1690% | BCB, SGS 7811 |
| TR | 10/2026 | 1.0000 | 1.0016 | 0,1616% | BCB, SGS 7811 |
| TR | 11/2026 | 1.0000 | 1.0011 | 0,1196% | BCB, SGS 7811 |
| TR | 12/2026 | 1.0000 | 1.0017 | 0,1705% | BCB, SGS 7811 |
| SELIC | 10/2026 | 0.00 | 1.07 | 1,07% | BCB, SGS 4390 |
| SELIC | 11/2026 | não constava | 0.97 | 0,97% | BCB, SGS 4390 |
| SELIC | 12/2026 | não constava | 0.00 | pendente (0,82% parcial até 22/12) | mês não encerrado |
| Taxa Legal | 11/2026 | não constava | 0.749583 | 0,749583% | BCB, SGS 29543 |
| Taxa Legal | 12/2026 | não constava | 0.747751 | 0,747751% | BCB, SGS 29543 |
| Taxa Legal Previdenciária | 09/2026 | 1.417660 | 1.417659 | 1,417659% | CJF, Cap. 4, item 4.3.2 |
| Taxa Legal Previdenciária | 10/2026 | 0.259545 | 0.259544 | 0,259544% | CJF, Cap. 4, item 4.3.2 |
| Taxa Legal Previdenciária | 11/2026 | não constava | 0.850111 | 0,850111% | CJF, Cap. 4, item 4.3.2 |
| Taxa Legal Previdenciária | 12/2026 | não constava | 0.557111 | calculada | SELIC de 11/2026 descontado o INPC de 11/2026 |
| Poupança | 08/2026 | 1.09 | 0.5000 | 0,5% | regra legal: meta SELIC acima de 8,5% a.a. (SGS 432) |
| Poupança | 11/2026 | não constava | 0.5000 | 0,5% | idem, meta de 13,75% |
| Poupança | 12/2026 | não constava | 0.5000 | 0,5% | idem, meta de 13,75% |

## Convenções seguidas

- INPC, IPCA, IPCA-E, IGP-DI, TR e SELIC ficam no mês de referência. De 2020 a 09/2026, os valores já existentes conferem com a série oficial (exceto os meses de TR que estavam zerados).
- A TR é truncada, não arredondada, em 4 casas no fator, como já era feito.
- Taxa Legal Previdenciária: tabela do CJF enviada em 23/12/2026, pela coluna "Data da competência". O CJF divide o fator SELIC pelo fator INPC e trunca em 6 casas; essa conta reproduz os 15 meses publicados.

## Pendências

- Taxa Legal Previdenciária de 12/2026 (0.557111): calculada pela fórmula do CJF, a confirmar quando a tabela trouxer o mês.
- INPC, IPCA e IGP-DI de 12/2026: só são usados em atualização para 01/2027 em diante. Enquanto estiverem em 1.0000, contam como mês sem correção.
- SELIC de 12/2026: em 0.00, conta como mês sem SELIC. Afeta os modelos de 2022 atualizados para 12/2026.

## Não alterado

- A série SELIC de `data/indexadores.js` (parada em 06/2026) não é usada em nenhum encadeamento oficial.
- `BASE_INDICE_PREVID_MC2026` (chegada em 07/2026) está desativada: nada no sistema liga a opção que a usa.

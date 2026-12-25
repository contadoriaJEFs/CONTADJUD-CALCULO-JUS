# B131: origem dos dados no relatório e no arquivo exportado

Quando o caso vem da planilha do Cálculo Rápido, o cabeçalho do relatório mostra "Origem dos dados: Formulário preenchido em DD/MM/AAAA", nos três modelos. O arquivo `.contadjus` guarda a informação em `origemFormulario`, e ela volta ao importar ou atualizar a página. Casos digitados à mão não mostram nada.

A data vem da pergunta nova "Data do preenchimento deste formulário" ou, em formulário on-line, do carimbo de data e hora. Sem elas, o relatório mostra a data em que a planilha foi salva e diz que a de preenchimento não foi informada.

Alterados: `index.html` (só versões dos arquivos), `js/json.js`, `js/relatorios.js`, `js/calculo-rapido.js`, `data/formulario-calculo-rapido.js` e `assets/formulario-calculo-rapido.xlsx`. Motores e índices não foram tocados.

# B127: guia Cálculo Rápido

A parte preenche `assets/formulario-calculo-rapido.xlsx`. O usuário escolhe o arquivo na guia Cálculo Rápido, confere os campos lidos e clica em "Preencher e calcular". O sistema preenche as guias e calcula. Motores, índices, relatórios e `js/json.js` não foram alterados.

## Regras fixas

MC-PREVID-2026; data de atualização no mês anterior ao do dia do cálculo; 1 parcela anual; mês do ajuizamento integral; sem 13º nas vincendas; teto de 60 salários mínimos; requisitório "RPV / Precatório"; prescrição de 5 anos. Início dos juros: mês da citação. Acordo e sucumbência ficam em "Não", o padrão da tela.

## Arquivos

- `js/calculo-rapido.js`: lê o xlsx no navegador, confere e preenche o caso com `limparCaso()` e `aplicarDadosCaso()`.
- `data/formulario-calculo-rapido.js`: perguntas do formulário. O sistema reconhece cada campo pelo texto da pergunta.
- `ferramentas/gerar_formulario_calculo_rapido.py`: recria o modelo do Excel. Rodar sempre que mudar uma pergunta.
- `index.html`: guia nova e menu. O atalho do topo passou a mostrar só "Danos" para a guia caber.

Também aceita planilha de respostas de formulário on-line, com uma pessoa por linha, se as perguntas tiverem o mesmo texto.

## Conferência

Três casos (aposentadoria com benefício recebido, BPC com DIP, benefício transformado com cota e adicional) importados da planilha e digitados à mão na B126: valores, memórias e dados exportados iguais.

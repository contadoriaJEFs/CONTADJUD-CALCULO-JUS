# B109/B110 — Relatório profissional: composição do documento

## Escopo
Somente apresentação. Nenhum motor de cálculo, índice, fórmula, ID, vínculo entre guias ou JSON foi alterado.

## Arquivos
- `js/relatorios.js`: seções, estilos do documento (`RP_CSS`) e impressão.
- `index.html`: versão do script (`?v=b110`, evita cache antigo) e texto do seletor de modelo.

Os estilos ficam no mesmo arquivo do gerador para que um envio parcial ao site não deixe o relatório sem formatação.

As regras antigas de `.relatorio-documento` em `css/styles.css` deixaram de ser usadas pelo relatório e foram mantidas no arquivo.

## Documento
- Resumo do Cálculo na abertura, somente com valores já apurados pelas guias selecionadas.
- Identificação com juízo e data do ajuizamento, quando preenchidos.
- Seções numeradas conforme a seleção.
- Critérios de atualização: índices, taxas e vigências do encadeamento que alcançam o período do caso.
- Linha de totais em Diferenças, Composição das Parcelas, Vencidas e Vincendas.
- Vincendas pelo método "1 parcela anual" apresentadas por composição.
- Cabeçalho corrido com o processo e rodapé com "Página X de Y". Depende de navegador com caixas de margem CSS (Chrome e Edge atuais).
- Índices e coeficientes com vírgula decimal, sem mudança na quantidade de casas.

## Correção
Em Informações Complementares, as competências editadas saíam como "-" e R$ 0,00. Agora aparecem com campo, valor calculado, valor utilizado e justificativa. Só é impressa a justificativa marcada para constar no relatório.

## Requisitório
Com "RPV / Precatório" selecionado, a tabela de Precatório só é impressa quando a Guia 7 a indica como disponível. Se o valor cabe em RPV, sai apenas a tabela de RPV. Com "Precatório" selecionado, a tabela é sempre impressa.

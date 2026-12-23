# B120: Guia 9, Conferência de índices

- A guia "Em desenvolvimento" passou de 9 para 10, com os mesmos links.
- Nova Guia 9, "Conferência de índices": botões com o último valor de cada índice, dos reajustes da Previdência, do salário mínimo e do teto; tabelas por período; PDF próprio com os itens marcados.
- O PDF é independente da Guia 8 e dos três modelos de impressão, e não leva dados do processo.
- A guia lê os valores da pasta `data/` e não altera nada.

Arquivos: `index.html` (alterado) e `js/conferencia-indices.js` (novo). Motores, dados, relatórios e salvamento não foram alterados.

## Ao atualizar os índices

- Valor neutro no fim da série (fator 1.0000 ou taxa 0.00) aparece como "pendente". Se a fonte publicar variação zero de verdade no último mês, inclua o mês em `ZEROS_CONFIRMADOS`, no início de `js/conferencia-indices.js`.
- A Taxa Legal Previdenciária de 12/2026 aparece como "a confirmar". Quando o CJF publicar o mês, retire-o de `VALORES_CALCULADOS`, no mesmo arquivo.

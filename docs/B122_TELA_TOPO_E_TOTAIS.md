# B122: topo fixo, totais à vista e padrão visual

Só o `index.html` mudou em relação à B121. Motores, índices, JSON, relatórios e rascunho automático não foram tocados.

## O que mudou

1. **Topo compacto e fixo.** Logo, autor, processo, aviso do rascunho, Exportar, Importar, Novo caso e Sair em uma faixa. As dez guias ficam em uma linha.
2. **Totais sempre à vista** nas Guias 4 e 5, com o cabeçalho da tabela preso durante a rolagem. Em telas de até 1000 px, os totais não ficam presos.
3. **Guia 5 reorganizada.** Critério, datas e botão em uma linha. Observações, últimos índices e arquivos de parâmetros ficam em "Parâmetros avançados". O encadeamento mostra só os períodos que alcançam o caso, com opção de ver tudo.
4. **Cores do guia de design:** botão principal `#002b66`, secundário branco, cabeçalho de tabela azul institucional e destaque ciano.
5. **Textos:** "Memória da Evolução do Benefício Devido" na Guia 2 e descrição correta do Requisitório na Guia 8.

O estilo está no bloco `contadjus-b122-tela`, quase todo em `@media screen`, para não afetar a impressão. O script no fim do `index.html` só lê a tela.

## Conferência com a B121

Mesmos dados nas duas versões: ação previdenciária com benefício recebido, célula editada, renúncia, acordo e sucumbência; ação condenatória com três critérios; critério de 2022; DIB de 1998. Valores, tabelas e arquivo exportado iguais (na condenatória, só muda o código interno aleatório da coluna). PDFs dos três modelos de relatório, da Guia 2 e da Guia 9 iguais página a página. Recuperação do rascunho, exportar, importar, limpar e sair funcionando igual.

## Observado e não alterado

Em "Novo caso / Limpar", os resultados das Guias 4 e 5 do caso anterior continuam na tela até o próximo cálculo. Já era assim na B121.

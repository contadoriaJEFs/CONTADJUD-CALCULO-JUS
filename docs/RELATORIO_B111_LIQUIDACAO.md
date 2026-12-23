# B111 — Terceiro modelo: Demonstrativo de Liquidação

Somente apresentação. Motores, IDs, JSON e os modelos ContadJus e Cálculo Jus não foram alterados.

- A4 paisagem, preto e cinza, com tabelas em grade.
- `aplicarModeloLiquidacao` (`js/relatorios.js`) reorganiza a cópia de impressão do relatório já gerado. Os outros modelos não passam por ela.
- Atualização: Principal, Fator, Correção (R$), Valor atualizado, Juros, SELIC e Total. A Correção é a diferença entre o valor corrigido e o original exibidos. A Taxa Legal está incluída em Juros mora (%).
- Critérios em texto após a tabela; Memória do totalizador no final.
- Timbre opcional, escolhido na janela de impressão e salvo no `localStorage` do navegador (`contadjus.relatorio.timbre`). A imagem não acompanha o sistema.

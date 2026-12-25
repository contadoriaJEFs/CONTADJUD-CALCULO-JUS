# B133: tratamento da DIP nos benefícios recebidos (Guia 4)

Alteração de cálculo autorizada pelo responsável em 25/12/2026.

1. **13º recebido, em "Iniciar compensação na DIP".** Os avos eram contados desde a DIB, e o 13º de anos anteriores à DIP era abatido sem ter sido pago. Agora contam da DIP, como as parcelas mensais. No ano da DIP, o 13º fica proporcional.
2. **"Acumular atrasados na competência da DIP".** A variável `compNum` não existia nesse trecho e a tabela ficava vazia. Agora os meses entre a DIB e a DIP, e o 13º dos anos anteriores ao da DIP, são somados no mês da DIP. O 13º do ano da DIP fica na própria linha, com os avos contados da DIB. O mês da DIP respeita a DIB, a DCB e o início das diferenças.
3. **Edição manual.** O valor calculado usado na comparação e no relatório passa a ser o da própria célula, já com o tratamento da DIP.

"Compensar desde a DIB" e os casos sem DIP, ou com DIP igual à DIB, não mudam.

Alterados: `index.html`, `js/diferencas.js` e `js/relatorios.js`.

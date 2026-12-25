// Campos do formulário do Cálculo Rápido (B127).
// Fonte única: a guia lê a planilha por estes rótulos, e
// ferramentas/gerar_formulario_calculo_rapido.py cria o modelo do Excel com eles.
// Depois do sinal de igual, só JSON. Mudou um rótulo? Gere o modelo de novo.
window.FORMULARIO_CALCULO_RAPIDO = {
  "limiteRecebidos": 3,
  "secoes": [
    { "titulo": "1. Dados do processo", "campos": [
      { "id": "preenchimento", "rotulo": "Data do preenchimento deste formulário", "tipo": "data", "dica": "Dia em que você preencheu. Exemplo: 20/12/2026" },
      { "id": "autor", "rotulo": "Nome completo do autor", "tipo": "texto", "obrigatorio": true, "dica": "Como está no processo." },
      { "id": "cpf", "rotulo": "CPF do autor", "tipo": "cpf", "dica": "Exemplo: 123.456.789-09" },
      { "id": "processo", "rotulo": "Número do processo", "tipo": "texto", "dica": "Exemplo: 0001234-56.2022.4.05.8300" },
      { "id": "vara", "rotulo": "Vara", "tipo": "texto", "dica": "Exemplo: 14ª Vara Federal" },
      { "id": "varaOrigem", "rotulo": "Vara de origem", "tipo": "texto", "dica": "Só se o processo veio de outra vara." },
      { "id": "valorCausa", "rotulo": "Valor da causa (R$)", "tipo": "moeda", "dica": "Exemplo: 45.000,00" },
      { "id": "ajuizamento", "rotulo": "Data do ajuizamento da ação", "tipo": "data", "obrigatorio": true, "dica": "Dia em que a ação foi proposta. Exemplo: 15/03/2022" },
      { "id": "citacao", "rotulo": "Data da citação do INSS", "tipo": "data", "obrigatorio": true, "dica": "Os juros começam no mês da citação. Exemplo: 20/04/2022" }
    ] },
    { "titulo": "2. Benefício reconhecido na sentença", "campos": [
      { "id": "nb", "rotulo": "Número do benefício (NB)", "tipo": "digitos", "maximo": 11, "dica": "Se ainda não tiver número, deixe em branco." },
      { "id": "especie", "rotulo": "Espécie do benefício (código)", "tipo": "digitos", "maximo": 3, "dica": "Exemplo: 42 (tempo de contribuição), 41 (idade), 31 (auxílio-doença)" },
      { "id": "tipo", "rotulo": "Tipo do benefício", "tipo": "lista", "obrigatorio": true, "opcoes": ["Previdenciário", "Assistencial (BPC/LOAS)"], "dica": "Escolha na lista." },
      { "id": "salarioMinimo", "rotulo": "O benefício é de um salário mínimo?", "tipo": "simnao", "obrigatorio": true, "dica": "Se responder Sim, a RMI pode ficar em branco." },
      { "id": "dib", "rotulo": "DIB: data de início do benefício", "tipo": "data", "obrigatorio": true, "dica": "Data fixada na sentença. Exemplo: 10/08/2020" },
      { "id": "rmi", "rotulo": "RMI: renda mensal inicial (R$)", "tipo": "moeda", "dica": "Obrigatória, exceto se o benefício for de um salário mínimo. Exemplo: 2.345,67" },
      { "id": "dip", "rotulo": "DIP: data em que o INSS começou a pagar", "tipo": "data", "dica": "Deixe em branco se o benefício ainda não foi implantado." },
      { "id": "ultimoMes", "rotulo": "Último mês devido", "tipo": "mes", "dica": "Só se o benefício já terminou. Exemplo: 06/2024" },
      { "id": "abono", "rotulo": "Tem direito a 13º?", "tipo": "simnao", "dica": "Em branco, o sistema considera Sim. BPC/LOAS não tem 13º." },
      { "id": "transformado", "rotulo": "Veio da transformação de outro benefício?", "tipo": "simnao", "dica": "Exemplo: auxílio-doença que virou aposentadoria por invalidez." },
      { "id": "dibAnterior", "rotulo": "DIB do benefício anterior", "tipo": "data", "dica": "Só se respondeu Sim na pergunta de cima." },
      { "id": "cota", "rotulo": "Percentual da cota (%)", "tipo": "percentual", "dica": "Só para pensão dividida. Em branco, o sistema considera 100." },
      { "id": "adicional25", "rotulo": "Tem o adicional de 25%?", "tipo": "simnao", "dica": "Aposentado por invalidez que precisa de ajuda permanente." }
    ] },
    { "titulo": "3. Benefícios já recebidos", "campos": [
      { "id": "recebeu", "rotulo": "Recebeu outro benefício do INSS depois da DIB?", "tipo": "simnao", "obrigatorio": true, "dica": "Se responder Sim, preencha os quadros abaixo. Esses valores são descontados." }
    ] }
  ],
  "camposRecebido": [
    { "id": "nb", "rotulo": "NB", "tipo": "digitos", "maximo": 11, "dica": "Número do benefício recebido." },
    { "id": "especie", "rotulo": "espécie (código)", "tipo": "digitos", "maximo": 3, "dica": "Exemplo: 31" },
    { "id": "tipo", "rotulo": "tipo", "tipo": "lista", "opcoes": ["Previdenciário", "Assistencial (BPC/LOAS)"], "dica": "Em branco, o sistema considera Previdenciário." },
    { "id": "salarioMinimo", "rotulo": "é de um salário mínimo?", "tipo": "simnao", "dica": "Se responder Sim, a RMI pode ficar em branco." },
    { "id": "dib", "rotulo": "DIB (início do benefício)", "tipo": "data", "obrigatorio": true, "dica": "Exemplo: 05/01/2021" },
    { "id": "rmi", "rotulo": "RMI (R$)", "tipo": "moeda", "dica": "Obrigatória, exceto se for de um salário mínimo. Exemplo: 1.500,00" },
    { "id": "dip", "rotulo": "DIP (início do pagamento)", "tipo": "data", "dica": "Só se o pagamento começou depois da DIB." },
    { "id": "dcb", "rotulo": "DCB (fim do benefício)", "tipo": "data", "dica": "Deixe em branco se ainda recebe." }
  ]
};

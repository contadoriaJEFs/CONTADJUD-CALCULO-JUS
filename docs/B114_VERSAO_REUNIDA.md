# B114: versão reunida

Reúne o relatório novo com o Modelo Cinza (B112) e o rascunho automático (B113), sem alterar os motores de cálculo.

Correção incluída em `js/json.js`: edições manuais de valores recebidos (Guia 4) deixavam de valer quando o caso era reaberto por Importar ou pelo rascunho, porque a chave da célula usa o número do benefício na tela, que muda a cada abertura. O caso agora guarda `diferencas.idsBeneficios`, e `religarCelulasEditadas()` liga cada edição ao benefício certo. Em arquivos antigos a ligação é deduzida; quando não é possível, o sistema pede conferência.

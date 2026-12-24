// B126: botão "Instalar". Só aparece quando o navegador oferece a
// instalação e o aplicativo ainda não está instalado. Não lê nem altera o cálculo.
(function(){
"use strict";
const botao=document.getElementById("instalarApp");
let convite=null;
addEventListener("beforeinstallprompt",e=>{e.preventDefault();convite=e;botao.hidden=false;});
addEventListener("appinstalled",()=>{convite=null;botao.hidden=true;});
botao.addEventListener("click",async()=>{
 if(!convite)return;
 const atual=convite;convite=null;botao.hidden=true;
 await atual.prompt();
});
})();

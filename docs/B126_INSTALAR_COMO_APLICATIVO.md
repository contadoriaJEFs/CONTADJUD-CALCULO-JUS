# B126: instalar como aplicativo

O site pode ser instalado pelo navegador, com ícone e janela próprios. O botão "Instalar" aparece no topo quando o navegador oferece a instalação, e some depois de instalado.

O aplicativo abre o próprio site: precisa de internet e recebe as novas versões sem reinstalar. Não há service worker, para nenhum índice antigo ficar guardado no aparelho.

O ícone tem fundo azul para não se confundir com o da calculadora de danos, que tem fundo branco.

Arquivos novos: `manifest.json`, `js/instalar.js`, `assets/app-192.png`, `assets/app-512.png`, `assets/app-mascara-512.png` e `assets/app-apple-180.png`. Alterado: `index.html`. Motores, dados, relatórios e salvamento não foram alterados.

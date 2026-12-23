// ======================================================
// CONFIGURAÇÕES
// ======================================================

// Modo de desenvolvimento (logs ativados)
const DEV_MODE = true;

// Referências aos elementos do DOM
const overlay = document.getElementById('authOverlay');
const loginForm = document.getElementById('authForm');
const emailInput = document.getElementById('authEmail');
const passwordInput = document.getElementById('authPassword');
const errorDiv = document.getElementById('authError');
const loginBtn = document.getElementById('authLoginBtn');
const btnText = document.getElementById('authBtnText');
const btnLoader = document.getElementById('authBtnLoader');
const forgotLink = document.getElementById('authForgotLink');
const logoutBtn = document.getElementById('authLogoutBtn');
const novaSenhaForm = document.getElementById('authNovaSenhaForm');
const novaSenhaInput = document.getElementById('authNovaSenha');
const confirmarSenhaInput = document.getElementById('authConfirmarSenha');
const novaSenhaBtn = document.getElementById('authNovaSenhaBtn');
const senhaAlterada = document.getElementById('authSenhaAlterada');

// Quem chega pelo link do e-mail já entra com a sessão aberta. A marca faz a
// tela de nova senha continuar aparecendo se a página for atualizada no meio.
const CHAVE_NOVA_SENHA = 'contadjus.novaSenha';
const TAMANHO_MINIMO_SENHA = 6;
const linkDoEmail = window.contadjusLinkDoEmail || {};
if (linkDoEmail.recuperacao) sessionStorage.setItem(CHAVE_NOVA_SENHA, '1');
const criandoSenha = () => sessionStorage.getItem(CHAVE_NOVA_SENHA) === '1';

// ======================================================
// UTILITÁRIOS
// ======================================================

function log(...args) {
  if (DEV_MODE) console.log('[AUTH]', ...args);
}

function logError(...args) {
  if (DEV_MODE) console.error('[AUTH]', ...args);
}

// ======================================================
// OVERLAY
// ======================================================

function showOverlay() {
  overlay.classList.remove('auth-hidden');
  overlay.classList.add('auth-visible');
  logoutBtn.classList.remove('visible');
}

function hideOverlay() {
  // O sistema só abre depois que a senha nova for salva.
  if (criandoSenha()) return;
  overlay.classList.remove('auth-visible');
  overlay.classList.add('auth-hidden');
  logoutBtn.classList.add('visible');
}

// ======================================================
// MENSAGENS
// ======================================================

function showError(msg) {
  errorDiv.textContent = msg;
  errorDiv.classList.add('show');
}

function hideError() {
  errorDiv.classList.remove('show');
}

// ======================================================
// LOADING
// ======================================================

function setLoading(loading) {
  if (loading) {
    loginBtn.disabled = true;
    btnText.textContent = 'Entrando...';
    btnLoader.style.display = 'inline-block';
  } else {
    loginBtn.disabled = false;
    btnText.textContent = 'Entrar';
    btnLoader.style.display = 'none';
  }
}

// ======================================================
// SESSÃO
// ======================================================

async function checkSession() {
  try {
    const { data: { session }, error } = await CONTADJUS.supabase.auth.getSession();
    if (error) throw error;
    if (session && criandoSenha()) {
      mostrarNovaSenha(session.user.email);
    } else if (session) {
      log('Sessão ativa:', session.user.email);
      hideOverlay();
    } else {
      log('Nenhuma sessão ativa.');
      const linkFalhou = criandoSenha() || linkDoEmail.erro;
      mostrarLogin();
      if (linkFalhou) showError(MSG_LINK_VENCIDO);
    }
  } catch (err) {
    logError('Erro ao verificar sessão:', err);
    mostrarLogin();
  }
}

// ======================================================
// LOGIN
// ======================================================

async function handleLogin(e) {
  e.preventDefault();
  hideError();
  setLoading(true);

  try {
    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();

    if (!email || !password) {
      showError('Preencha e-mail e senha.');
      return;
    }

    const { data, error } = await CONTADJUS.supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;

    log('Login bem-sucedido:', data?.user?.email);
    hideOverlay();
    // Limpa o formulário
    loginForm.reset();
  } catch (err) {
    logError('Falha no login:', err.message);
    
    let errorMessage = 'Não foi possível realizar o login. Procure o administrador do sistema.';
    
    if (err.message === 'Invalid login credentials') {
      errorMessage = 'E-mail ou senha incorretos.';
    } else if (err.message === 'Email not confirmed') {
      errorMessage = 'Seu e-mail ainda não foi confirmado.';
    } else if (err.message === 'Too many requests') {
      errorMessage = 'Muitas tentativas de acesso. Aguarde alguns minutos e tente novamente.';
    } else if (err.message === 'Network request failed' || err.message === 'Failed to fetch') {
      errorMessage = 'Não foi possível conectar ao servidor. Verifique sua conexão com a Internet.';
    }

    showError(errorMessage);
  } finally {
    setLoading(false);
  }
}

// ======================================================
// LOGOUT
// ======================================================

async function handleLogout() {
  try {
    const { error } = await CONTADJUS.supabase.auth.signOut();
    if (error) throw error;
    log('Logout efetuado.');
    showOverlay();
  } catch (err) {
    logError('Erro no logout:', err);
    // Mesmo com erro, tenta forçar exibição do overlay
    showOverlay();
  }
}

// ======================================================
// RECUPERAÇÃO DE SENHA
// ======================================================

async function handleForgotPassword(e) {
  e.preventDefault();
  hideError();

  const email = emailInput.value.trim();
  if (!email) {
    showError('Informe seu e-mail para recuperação.');
    return;
  }

  try {
    const { error } = await CONTADJUS.supabase.auth.resetPasswordForEmail(email, {
      // Precisa ser igual ao endereço liberado em Redirect URLs, no Supabase.
      redirectTo: window.location.origin + window.location.pathname.replace(/index\.html$/, ''),
    });
    if (error) throw error;

    alert('Enviamos um link de recuperação para o seu e-mail.');
    log('Recuperação enviada para:', email);
  } catch (err) {
    logError('Erro na recuperação:', err);
    showError(err.code === 'over_email_send_rate_limit' || err.status === 429
      ? 'Muitos pedidos em pouco tempo. Aguarde e tente de novo mais tarde.'
      : 'Não foi possível enviar o e-mail de recuperação. Tente novamente.');
  }
}

// ======================================================
// NOVA SENHA (retorno do link enviado por e-mail)
// ======================================================

const MSG_LINK_VENCIDO = 'O link do e-mail venceu ou já foi usado. Informe seu e-mail e clique em "Esqueci minha senha" para receber outro.';

function mostrarNovaSenha(email) {
  hideError();
  document.getElementById('authNovaSenhaEmail').value = email || '';
  loginForm.hidden = true;
  forgotLink.parentElement.hidden = true;
  senhaAlterada.hidden = true;
  novaSenhaForm.hidden = false;
  showOverlay();
  novaSenhaInput.focus();
}

function mostrarLogin() {
  sessionStorage.removeItem(CHAVE_NOVA_SENHA);
  hideError();
  novaSenhaForm.reset();
  novaSenhaForm.hidden = true;
  senhaAlterada.hidden = true;
  loginForm.hidden = false;
  forgotLink.parentElement.hidden = false;
  showOverlay();
}

function validarNovaSenha(senha, confirmacao) {
  if (senha.length < TAMANHO_MINIMO_SENHA) return `A senha precisa ter pelo menos ${TAMANHO_MINIMO_SENHA} caracteres.`;
  // O login ignora espaços nas pontas; uma senha assim não entraria depois.
  if (senha !== senha.trim()) return 'A senha não pode começar nem terminar com espaço.';
  if (senha !== confirmacao) return 'As duas senhas não são iguais.';
  return '';
}

function mensagemErroNovaSenha(err) {
  if (err.code === 'same_password') return 'A senha nova precisa ser diferente da atual.';
  if (err.code === 'weak_password') return 'Senha fraca demais. Use uma senha maior, com letras e números.';
  if (err.name === 'AuthSessionMissingError' || ['session_not_found', 'session_expired', 'bad_jwt'].includes(err.code)) return MSG_LINK_VENCIDO;
  if (err.name === 'AuthRetryableFetchError') return 'Não foi possível conectar ao servidor. Verifique sua conexão com a Internet.';
  return 'Não foi possível salvar a senha nova. Tente novamente.';
}

async function handleNovaSenha(e) {
  e.preventDefault();
  hideError();
  const senha = novaSenhaInput.value;
  const problema = validarNovaSenha(senha, confirmarSenhaInput.value);
  if (problema) {
    showError(problema);
    return;
  }

  novaSenhaBtn.disabled = true;
  novaSenhaBtn.textContent = 'Salvando...';
  try {
    const { error } = await CONTADJUS.supabase.auth.updateUser({ password: senha });
    if (error) throw error;
    sessionStorage.removeItem(CHAVE_NOVA_SENHA);
    novaSenhaForm.reset();
    novaSenhaForm.hidden = true;
    senhaAlterada.hidden = false;
    document.getElementById('authEntrarBtn').focus();
  } catch (err) {
    logError('Falha ao salvar a senha nova:', err.message);
    const mensagem = mensagemErroNovaSenha(err);
    if (mensagem === MSG_LINK_VENCIDO) mostrarLogin();
    showError(mensagem);
  } finally {
    novaSenhaBtn.disabled = false;
    novaSenhaBtn.textContent = 'Salvar nova senha';
  }
}

// Desistir fecha a sessão aberta pelo link: a senha antiga continua valendo.
async function cancelarNovaSenha(e) {
  e.preventDefault();
  await handleLogout();
  mostrarLogin();
}

// ======================================================
// EVENTOS
// ======================================================

document.addEventListener('DOMContentLoaded', () => {
  log('DOM carregado. Inicializando autenticação...');

  // Verificar sessão inicial
  checkSession();

  // Login
  loginForm.addEventListener('submit', handleLogin);

  // Logout
  logoutBtn.addEventListener('click', handleLogout);

  // Recuperação de senha
  forgotLink.addEventListener('click', handleForgotPassword);

  // Nova senha
  novaSenhaForm.addEventListener('submit', handleNovaSenha);
  document.getElementById('authCancelarNovaSenha').addEventListener('click', cancelarNovaSenha);
  document.getElementById('authEntrarBtn').addEventListener('click', hideOverlay);
  document.getElementById('authMostrarSenha').addEventListener('change', e => {
    novaSenhaInput.type = confirmarSenhaInput.type = e.target.checked ? 'text' : 'password';
  });

  // Escuta mudanças de autenticação (ex: expiração de sessão)
  CONTADJUS.supabase.auth.onAuthStateChange((event, session) => {
    log('Evento de auth:', event, session?.user?.email);

    if (event === 'SIGNED_IN' && session) {
      hideOverlay();
    } else if (event === 'SIGNED_OUT' || !session) {
      showOverlay();
    }
  });
});

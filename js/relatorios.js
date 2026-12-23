// =====================================================================
// RELATÓRIOS – ALTERAÇÕES MANUAIS (Fase 1.7C2)
// =====================================================================

// =====================================================================
// FUNÇÕES AUXILIARES (consomem dados de diferencas.js)
// =====================================================================

function obterCompetenciasModificadasRelatorio() {
    // Esta função já existe em diferencas.js, mas se não estiver disponível globalmente, a implementamos aqui.
    if (typeof window.obterCompetenciasModificadas === 'function') {
        return window.obterCompetenciasModificadas();
    }
    // Fallback local (caso não esteja disponível)
    const competencias = new Set();
    for (const chave of Object.keys(dadosDiferencas.celulasEditadas)) {
        let comp;
        if (chave.startsWith('devido|')) {
            comp = chave.split('|')[1];
        } else {
            comp = chave.split('|')[0];
        }
        if (comp) competencias.add(comp);
    }
    return Array.from(competencias).sort((a, b) => {
        const [mesA, anoA] = a.split('/').map(Number);
        const [mesB, anoB] = b.split('/').map(Number);
        return (anoA * 12 + mesA) - (anoB * 12 + mesB);
    });
}

function obterValorOriginalDevido(comp) {
    // Recalcula o valor original do Benefício Devido para a competência
    const mes = parseInt(comp.split('/')[0], 10);
    const ano = parseInt(comp.split('/')[1], 10);
    const fracao = window.obterFracaoDevida ? window.obterFracaoDevida(mes, ano) : 1;
    const memoriaDevida = window.memoriaEvolucaoDevida || [];
    const rmiDevida = parseFloat(document.getElementById('rmi').value.replace(/\./g, '').replace(',', '.')) || 0;
    const valorIntegral = window.obterValorIntegral ? window.obterValorIntegral(memoriaDevida, comp, rmiDevida) : 0;
    return Math.round(valorIntegral * fracao * 100) / 100;
}

function obterValorOriginalRecebido(comp, benId) {
    // Recalcula o valor original do Benefício Recebido para a competência
    const mes = parseInt(comp.split('/')[0], 10);
    const ano = parseInt(comp.split('/')[1], 10);
    const beneficios = window.coletarBeneficiosRecebidosSimplificado ? window.coletarBeneficiosRecebidosSimplificado() : [];
    const ben = beneficios.find(b => b.id === benId);
    if (!ben) return 0;
    const fracao = window.obterFracaoRecebida ? window.obterFracaoRecebida(mes, ano, ben) : 1;
    const valorIntegral = window.obterValorIntegral ? window.obterValorIntegral(ben.memoria, comp, ben.rmi, ben.rmaFinal) : 0;
    return Math.round(valorIntegral * fracao * 100) / 100;
}

function formatarMoedaRelatorio(valor) {
    return 'R$ ' + valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// =====================================================================
// GERAR RELATÓRIO
// =====================================================================

function gerarRelatorio(tipo) {
    const competencias = obterCompetenciasModificadasRelatorio();
    if (competencias.length === 0) {
        return '<p class="text-slate-400 text-center py-4">Nenhuma alteração manual encontrada.</p>';
    }

    const linhas = [];
    let countExternas = 0;
    let countInternas = 0;

    competencias.forEach(comp => {
        const just = dadosDiferencas.justificativas[comp];
        const justTexto = just && typeof just === 'object' ? just.texto : (typeof just === 'string' ? just : null);
        const incluirRel = just && typeof just === 'object' ? just.incluirNoRelatorio : false;

        // Filtro para relatório externo: só inclui se houver justificativa externa
        if (tipo === 'externo' && !incluirRel) return;

        const temJustificativaExterna = incluirRel && justTexto && justTexto.trim() !== '';

        if (temJustificativaExterna) countExternas++;
        else if (justTexto && justTexto.trim() !== '') countInternas++;

        // --- Benefício Devido ---
        const chaveDevido = 'devido|' + comp;
        const valorEditado = dadosDiferencas.celulasEditadas[chaveDevido];
        if (valorEditado !== undefined) {
            const valorOriginal = obterValorOriginalDevido(comp);
            const status = (tipo === 'interno') ? (temJustificativaExterna ? 'EXTERNO' : 'INTERNO') : '';
            linhas.push({
                comp,
                campo: 'Benefício Devido',
                valorOriginal,
                valorEditado,
                justificativa: justTexto || 'Justificativa não informada.',
                status,
                incluirRel
            });
        }

        // --- Benefícios Recebidos ---
        for (const chave of Object.keys(dadosDiferencas.celulasEditadas)) {
            if (chave.startsWith(comp + '|')) {
                const benId = chave.split('|')[1];
                const valorEditado = dadosDiferencas.celulasEditadas[chave];
                const valorOriginal = obterValorOriginalRecebido(comp, benId);
                // Buscar identificador do benefício (NB)
                const beneficios = window.coletarBeneficiosRecebidosSimplificado ? window.coletarBeneficiosRecebidosSimplificado() : [];
                const ben = beneficios.find(b => b.id === benId);
                const nomeBen = ben ? ('NB ' + ben.nb) : ('Benefício ' + benId);
                const status = (tipo === 'interno') ? (temJustificativaExterna ? 'EXTERNO' : 'INTERNO') : '';
                linhas.push({
                    comp,
                    campo: nomeBen,
                    valorOriginal,
                    valorEditado,
                    justificativa: justTexto || 'Justificativa não informada.',
                    status,
                    incluirRel
                });
            }
        }
    });

    // Se não houver linhas para exibir (externo sem justificativas)
    if (linhas.length === 0) {
        return '<p class="text-slate-400 text-center py-4">Nenhuma alteração com justificativa para relatório externo foi encontrada.</p>';
    }

    // Ordenar por competência
    linhas.sort((a, b) => {
        const [mesA, anoA] = a.comp.split('/').map(Number);
        const [mesB, anoB] = b.comp.split('/').map(Number);
        return (anoA * 12 + mesA) - (anoB * 12 + mesB);
    });

    // Construir HTML
    let html = '';
    let currentComp = '';
    linhas.forEach(item => {
        if (item.comp !== currentComp) {
            if (currentComp !== '') html += '<div class="relatorio-separador"></div>';
            currentComp = item.comp;
            html += `<div class="relatorio-item"><div class="font-bold text-slate-800">COMPETÊNCIA: ${item.comp}</div>`;
        }
        html += `
            <div class="ml-4 mt-2">
                <div><span class="campo">Campo Alterado:</span> ${item.campo}</div>
                <div><span class="campo">Valor Original Calculado:</span> ${formatarMoedaRelatorio(item.valorOriginal)}</div>
                <div><span class="campo">Valor Utilizado:</span> ${formatarMoedaRelatorio(item.valorEditado)}</div>
                <div><span class="campo">Justificativa:</span> ${item.justificativa}</div>
        `;
        if (tipo === 'interno') {
            const statusClass = item.status === 'EXTERNO' ? 'status-externo' : 'status-interno';
            html += `<div><span class="campo">Status:</span> <span class="${statusClass}">${item.status}</span></div>`;
        }
        html += `</div>`;
    });
    html += `</div>`; // fecha último item

    // Atualizar resumo
    atualizarResumoRelatorio(competencias, countExternas, countInternas);

    return html;
}

// =====================================================================
// RESUMO DAS ALTERAÇÕES
// =====================================================================

function atualizarResumoRelatorio(competencias, externas, internas) {
    const resumoDiv = document.getElementById('resumoRelatorio');
    if (!resumoDiv) return;
    if (competencias.length === 0) {
        resumoDiv.classList.add('hidden');
        return;
    }
    resumoDiv.classList.remove('hidden');
    document.getElementById('resumoCompetencias').textContent = competencias.length;
    document.getElementById('resumoExternas').textContent = externas;
    document.getElementById('resumoInternas').textContent = internas;
}

// =====================================================================
// EXIBIR RELATÓRIO NO PREVIEW
// =====================================================================

function exibirRelatorio() {
    const tipoRadio = document.querySelector('input[name="tipoRelatorio"]:checked');
    const tipo = tipoRadio ? tipoRadio.value : 'interno';
    const preview = document.getElementById('previewRelatorio');
    if (!preview) return;

    const html = gerarRelatorio(tipo);
    preview.innerHTML = html;
}

function imprimirRelatorio() {
    window.print();
}

// =====================================================================
// INICIALIZAÇÃO (substitui a função placeholder anterior)
// =====================================================================

// Esta função será chamada pelo DOMContentLoaded em app.js, se existir.
// Caso contrário, manteremos a função vazia ou apenas configuramos eventos.


// =====================================================================
// LETREIRO DE ÍNDICES — SOMENTE INFORMATIVO
// Lê os últimos registros existentes nas bases locais da pasta data/.
// Não participa de qualquer cálculo.
// =====================================================================
function relatorioObterUltimoRegistroSerie(serie, opcoes = {}) {
    if (!serie || typeof serie !== 'object') return null;
    const registros = Object.keys(serie)
        .filter(chave => /^\d{4}-\d{2}$/.test(chave))
        .sort();
    if (!registros.length) return null;

    const tipo = opcoes.tipo || 'percentual';
    const ehPlaceholder = (valor) => {
        const n = Number(valor);
        if (!Number.isFinite(n)) return true;
        if (n === 0) return true;
        // Nas séries em fator, duas ou mais competências neutras consecutivas
        // no final da base são tratadas como registros ainda não atualizados.
        return tipo === 'fator' && Math.abs(n - 1) < 1e-12;
    };

    // Não confundir placeholders finais com o último índice efetivamente
    // informado. Um único fator 1,0000 pode ser um índice real; por isso só
    // recuamos quando existem pelo menos dois neutros consecutivos no final.
    if (tipo === 'fator') {
        let fim = registros.length - 1;
        let neutros = 0;
        while (fim >= 0 && Math.abs(Number(serie[registros[fim]]) - 1) < 1e-12) {
            neutros++;
            fim--;
        }
        if (neutros >= 2 && fim >= 0) {
            return { competencia: registros[fim], valor: serie[registros[fim]] };
        }
    }

    for (let i = registros.length - 1; i >= 0; i--) {
        const competencia = registros[i];
        if (!ehPlaceholder(serie[competencia])) {
            return { competencia, valor: serie[competencia] };
        }
    }
    return null;
}

function relatorioFormatarCompetenciaTicker(competencia) {
    const [ano, mes] = String(competencia || '').split('-');
    const nomes = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
    const indiceMes = Number(mes) - 1;
    return `${nomes[indiceMes] || mes}/${ano}`;
}

function relatorioFormatarPercentualTicker(valor, casas = 4) {
    const n = Number(valor);
    if (!Number.isFinite(n)) return 'não informado';
    return n.toLocaleString('pt-BR', {
        minimumFractionDigits: casas,
        maximumFractionDigits: casas
    }) + '%';
}

function relatorioFormatarFatorComoPercentualTicker(valor, casas = 4) {
    const n = Number(valor);
    if (!Number.isFinite(n)) return 'não informado';
    return relatorioFormatarPercentualTicker((n - 1) * 100, casas);
}

function obterUltimosIndicesParaLetreiro() {
    const baseAtualizacao = window.BASE_INDEXADORES_ATUALIZACAO || {};
    const baseJuros = window.BASE_INDEXADORES_JUROS || {};

    const definicoes = [
        { nome: 'INPC', serie: baseAtualizacao.INPC, tipo: 'fator', casas: 4 },
        { nome: 'IPCA-E', serie: baseAtualizacao.IPCAE, tipo: 'fator', casas: 4 },
        { nome: 'SELIC', serie: baseJuros.SELIC, tipo: 'percentual', casas: 4, sufixo: ' a.m.' },
        { nome: 'Taxa Legal', serie: baseJuros.TAXA_LEGAL, tipo: 'percentual', casas: 6, sufixo: ' a.m.' },
        { nome: 'Taxa Legal Previdenciária', serie: baseJuros.TAXA_LEGAL_PREVIDENCIARIA, tipo: 'percentual', casas: 6, sufixo: ' a.m.' }
    ];

    return definicoes.map(def => {
        const ultimo = relatorioObterUltimoRegistroSerie(def.serie, { tipo: def.tipo });
        if (!ultimo) {
            return `${def.nome}: <strong>não informado</strong>`;
        }
        const valor = def.tipo === 'fator'
            ? relatorioFormatarFatorComoPercentualTicker(ultimo.valor, def.casas)
            : relatorioFormatarPercentualTicker(ultimo.valor, def.casas);
        return `${def.nome} ${relatorioFormatarCompetenciaTicker(ultimo.competencia)}: <strong>${valor}${def.sufixo || ''}</strong>`;
    });
}

function atualizarLetreiroIndices() {
    const track = document.querySelector('.contadjus-indices-ticker-track');
    if (!track) return;

    const itens = obterUltimosIndicesParaLetreiro();
    const conteudo = '<span class="contadjus-indices-ticker-source">Últimos índices atualizados na base local:</span>'
        + itens.map(texto => `<span>${texto}</span>`).join('')
        + '<span class="contadjus-indices-ticker-source">Fonte: data/*.js • apenas informativo</span>';

    // Duplica a sequência para preservar o efeito contínuo do letreiro.
    track.innerHTML = conteudo + conteudo;
}

function initRelatorios() {
    // Configurar eventos da Guia 7 (já estão nos botões inline)
    // Nada mais necessário.
}

// Para compatibilidade, manter a função antiga como alias
function visualizarRelatorio() {
    exibirRelatorio();
}

function gerarRelatorioCompleto() {
    exibirRelatorio();
}
// =====================================================================
// RELATÓRIOS PROFISSIONAIS — FASE 1
// Central de seleção + relatório próprio da Guia 2.
// Não reutiliza a impressão da tela e não altera motores de cálculo.
// =====================================================================

function relatorioEscaparHtml(valor) {
    return String(valor ?? '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

function relatorioValorMoeda(valor) {
    // Aceita números e valores monetários digitados no padrão brasileiro.
    // Ex.: "1.200,00" -> 1200; 1200 -> 1200.
    if (typeof valor === 'number' && Number.isFinite(valor)) {
        return valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    const texto = String(valor ?? '').trim();
    if (!texto) return '0,00';
    const normalizado = texto.replace(/R\$\s*/g, '').replace(/\./g, '').replace(',', '.');
    const n = Number(normalizado);
    return (Number.isFinite(n) ? n : 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function relatorioCampo(id, fallback='') {
    const el = document.getElementById(id);
    return el && String(el.value || '').trim() ? String(el.value).trim() : fallback;
}

function obterSelecaoRelatorios() {
    return Array.from(document.querySelectorAll('#guia-relatorios .relatorio-opcao input[type="checkbox"]'))
        .filter(el => el.checked && !el.disabled)
        .map(el => el.value);
}

function atualizarDisponibilidadeRelatoriosPorTipoAcao() {
    const tipo = document.getElementById('tipoAcao')?.value || 'previdenciaria';
    const previdenciaria = tipo === 'previdenciaria';
    const idsPrevid = ['relatorioSelecionarEvolucao', 'relatorioSelecionarBeneficios'];

    idsPrevid.forEach(id => {
        const input = document.getElementById(id);
        if (!input) return;
        const option = input.closest('.relatorio-opcao');
        input.disabled = !previdenciaria;
        if (!previdenciaria) {
            input.checked = false;
            option?.classList.add('is-disabled');
        } else {
            option?.classList.remove('is-disabled');
        }
    });

    const aviso = document.getElementById('avisoRelatoriosTipoAcao');
    const opcaoDiferencas = document.getElementById('relatorioSelecionarDiferencas');
    const textoDiferencas = opcaoDiferencas?.closest('.relatorio-opcao')?.querySelector('strong');
    const descricaoDiferencas = opcaoDiferencas?.closest('.relatorio-opcao')?.querySelector('small');
    if (tipo === 'condenatoria') {
        if (textoDiferencas) textoDiferencas.textContent = '4. Composição das Parcelas';
        if (descricaoDiferencas) descricaoDiferencas.textContent = 'Parcelas, créditos, débitos e Total Devido por competência';
    } else {
        if (textoDiferencas) textoDiferencas.textContent = '4. Diferenças';
        if (descricaoDiferencas) descricaoDiferencas.textContent = 'Resultado consolidado das diferenças devidas e recebidas';
    }
    if (aviso) {
        if (!previdenciaria) {
            aviso.classList.remove('hidden');
            aviso.textContent = 'As seções 2 — Evolução Devida e 3 — Benefícios Recebidos ficam indisponíveis porque esta ação não é previdenciária.';
        } else {
            aviso.classList.add('hidden');
            aviso.textContent = '';
        }
    }
}

function atualizarNavegacaoPorTipoAcao() {
    const tipo = document.getElementById('tipoAcao')?.value || 'previdenciaria';
    const previdenciaria = tipo === 'previdenciaria';
    ['evolucao-devida', 'beneficios-recebidos'].forEach(nome => {
        const btn = document.querySelector(`#navGuias button[data-guia="${nome}"]`);
        if (!btn) return;
        btn.style.display = previdenciaria ? '' : 'none';
    });
    atualizarDisponibilidadeRelatoriosPorTipoAcao();
}

function selecionarTodosRelatorios() {
    atualizarDisponibilidadeRelatoriosPorTipoAcao();
    document.querySelectorAll('#guia-relatorios .relatorio-opcao input[type="checkbox"]:not(:disabled), #guia-relatorios .relatorio-detalhamento-opcao input[type="checkbox"]:not(:disabled)').forEach(el => el.checked = true);
}

function limparSelecaoRelatorios() {
    document.querySelectorAll('#guia-relatorios .relatorio-opcao input[type="checkbox"]:not(:disabled), #guia-relatorios .relatorio-detalhamento-opcao input[type="checkbox"]:not(:disabled)').forEach(el => el.checked = false);
}

// ---------------------------------------------------------------------
// Estilos do documento. Ficam junto do código que gera o HTML para que os dois
// sejam sempre publicados na mesma versão; separados, um envio parcial deixa o
// relatório sem formatação.
// ---------------------------------------------------------------------
const RP_CSS = `
/* =====================================================================
   RELATÓRIO PROFISSIONAL — documento da Guia 8 (prévia e PDF)
   Escopo exclusivo: .rp-doc. Não altera a interface nem os cálculos.
   A mesma folha atende a prévia e a impressão; os tamanhos partem de --rp-base.
   ===================================================================== */
.rp-doc {
    --rp-cor: #002b66;
    --rp-destaque: #00a8b5;
    --rp-destaque-fundo: #f0fbfc;
    --rp-texto: #1e293b;
    --rp-rotulo: #475569;
    --rp-borda: #cbd5e1;
    --rp-fundo: #f8fafc;
    --rp-zebra: #f1f5f9;
    --rp-base: 13px;
    color: var(--rp-texto);
    font: 400 var(--rp-base)/1.4 Arial, Helvetica, sans-serif;
    font-variant-numeric: tabular-nums;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
}
.rp-doc.rp-calculo-jus {
    --rp-cor: #a3563a;
    --rp-destaque: #b06447;
    --rp-destaque-fundo: #f8efea;
    --rp-texto: #2b2b2b;
    --rp-rotulo: #57534e;
    --rp-borda: #d6cfca;
    --rp-fundo: #faf8f6;
    --rp-zebra: #f7f4f2;
}
.rp-doc *, .rp-doc *::before { box-sizing: border-box; }

/* Prévia na tela */
#previewRelatorio.rp-doc {
    font: 400 var(--rp-base)/1.4 Arial, Helvetica, sans-serif;
    white-space: normal;
    background: #fff;
    border: 1px solid #dbe3ec;
    border-radius: 6px;
    padding: 36px;
    max-height: none;
}

/* Cabeçalho e identificação */
.rp-doc .rp-cabecalho {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
    padding-bottom: 1em;
    border-bottom: 2px solid var(--rp-destaque);
}
.rp-doc .rp-logo { width: 11.5em; height: auto; flex: none; }
.rp-doc .rp-titulo-area { text-align: right; margin-left: auto; }
.rp-doc .rp-titulo { font-size: 1.5em; font-weight: 700; color: var(--rp-cor); letter-spacing: .01em; line-height: 1.2; }
.rp-doc .rp-subtitulo { margin-top: .3em; color: var(--rp-rotulo); }
.rp-doc .rp-emissao { margin-top: .2em; font-size: .85em; color: var(--rp-rotulo); }
.rp-doc.rp-calculo-jus .rp-titulo-area { text-align: left; margin-left: 0; padding-left: 1em; border-left: 6px solid var(--rp-destaque); }
.rp-doc.rp-calculo-jus .rp-titulo { color: var(--rp-texto); }

.rp-doc .rp-identificacao {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: .55em 2em;
    margin: 1.1em 0 0;
    padding: .75em 1.1em;
    background: var(--rp-fundo);
    border: 1px solid var(--rp-borda);
}
.rp-doc .rp-rotulo { display: block; font-size: .78em; line-height: 1.3; color: var(--rp-rotulo); }
.rp-doc .rp-valor { display: block; font-weight: 700; overflow-wrap: anywhere; }

/* Títulos */
.rp-doc h2, .rp-doc .rp-recolhivel > summary {
    margin: 1.4em 0 .7em;
    padding-bottom: .3em;
    font-size: 1.25em;
    font-weight: 700;
    line-height: 1.25;
    color: var(--rp-cor);
    border-bottom: 1.5px solid var(--rp-destaque);
}
.rp-doc h3 { margin: 1.4em 0 .5em; font-size: .95em; font-weight: 700; line-height: 1.3; color: var(--rp-cor); }
.rp-doc .rp-recolhivel > summary { cursor: pointer; }
.rp-doc .rp-recolhivel > summary:focus-visible { outline: 2px solid var(--rp-destaque); outline-offset: 3px; }
.rp-doc .rp-recolhivel > .rp-secao > h2 { display: none; }
.rp-doc .rp-beneficio + .rp-beneficio { margin-top: 2em; }

/* Quadros */
.rp-doc .rp-cartoes {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: .8em 1.4em;
    margin: 0 0 1em;
}
.rp-doc .rp-totais {
    display: flex;
    margin: 0 0 1em;
    border: 1px solid var(--rp-borda);
    background: var(--rp-fundo);
}
.rp-doc .rp-total-item { flex: 1 1 0; min-width: 0; padding: .65em .9em; border-left: 1px solid var(--rp-borda); }
.rp-doc .rp-total-item:first-child { border-left: 0; }
.rp-doc .rp-total-item strong { font-size: 1.08em; white-space: nowrap; }
.rp-doc .rp-total-item.rp-principal { background: var(--rp-destaque-fundo); }
.rp-doc .rp-principal strong { color: var(--rp-cor); }
.rp-doc .rp-destaque {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1em;
    margin: 0 0 1em;
    padding: .7em 1em;
    background: var(--rp-destaque-fundo);
    border: 1px solid var(--rp-destaque);
}
.rp-doc .rp-destaque strong { font-size: 1.35em; color: var(--rp-cor); white-space: nowrap; }
.rp-doc .rp-resumo .rp-destaque { background: var(--rp-cor); border-color: var(--rp-cor); color: #fff; }
.rp-doc .rp-resumo .rp-destaque strong { font-size: 1.7em; color: #fff; }

/* Tabelas */
.rp-doc .rp-tabela-wrap { overflow-x: auto; margin: 0 0 1em; }
.rp-doc .rp-tabela { width: 100%; border-collapse: collapse; font-size: .92em; line-height: 1.3; }
.rp-doc .rp-tabela th {
    padding: .5em .6em;
    background: var(--rp-cor);
    color: #fff;
    font-weight: 700;
    text-align: left;
    vertical-align: bottom;
}
.rp-doc .rp-tabela th.rp-grupo { text-align: center; border-bottom: 1px solid rgba(255, 255, 255, .45); border-left: 1px solid rgba(255, 255, 255, .45); }
.rp-doc .rp-tabela td { padding: .42em .6em; border-bottom: 1px solid var(--rp-borda); vertical-align: top; }
.rp-doc .rp-tabela tbody tr:nth-child(even) td { background: var(--rp-zebra); }
.rp-doc .rp-tabela .rp-num { text-align: right; }
.rp-doc .rp-tabela td.rp-num, .rp-doc .rp-tabela td:first-child { white-space: nowrap; }
.rp-doc .rp-tabela td.rp-forte { font-weight: 700; color: var(--rp-cor); }
.rp-doc .rp-tabela tr.rp-ano td { border-top: 1.5px solid #94a3b8; }
.rp-doc .rp-tabela tr.rp-13 td:first-child { font-weight: 700; color: var(--rp-cor); }
.rp-doc .rp-tabela tbody tr.rp-linha-total td {
    font-weight: 700;
    color: var(--rp-cor);
    background: var(--rp-destaque-fundo);
    border-top: 1.5px solid var(--rp-destaque);
    border-bottom: 1.5px solid var(--rp-destaque);
}
.rp-doc .rp-tabela .rp-aviso-linha { white-space: normal !important; }
.rp-doc .rp-tabela-densa { font-size: .82em; }
.rp-doc .rp-tabela-densa th, .rp-doc .rp-tabela-densa td { padding-left: .4em; padding-right: .4em; }
.rp-doc .rp-tabela-resumo { margin: 0 0 1em; font-size: 1em; }
.rp-doc .rp-tabela-resumo tbody tr td { padding-top: .28em; padding-bottom: .28em; background: none !important; }
.rp-doc .rp-tabela-resumo td:first-child { white-space: normal; }
.rp-doc .rp-tabela-resumo .rp-subtotal td { font-weight: 700; color: var(--rp-cor); border-bottom: 1.5px solid var(--rp-cor); }
.rp-doc .rp-tabela-alteracoes td:last-child { width: 40%; }
.rp-doc .rp-legenda { margin-top: .4em; font-size: .78em; color: var(--rp-rotulo); }
.rp-doc .rp-nota { margin: 0 0 1em; color: var(--rp-rotulo); }

@media screen and (max-width: 700px) {
    #previewRelatorio.rp-doc { padding: 18px 14px; }
    .rp-doc .rp-cabecalho { flex-direction: column; align-items: flex-start; gap: 12px; }
    .rp-doc .rp-titulo-area { text-align: left; margin-left: 0; }
    .rp-doc .rp-identificacao { grid-template-columns: 1fr; }
    .rp-doc .rp-cartoes { grid-template-columns: 1fr 1fr; }
    .rp-doc .rp-totais { flex-direction: column; }
    .rp-doc .rp-total-item { border-left: 0; border-top: 1px solid var(--rp-borda); }
    .rp-doc .rp-total-item:first-child { border-top: 0; }
}

/* Modelo Demonstrativo de Liquidação: A4 paisagem, sóbrio, em preto e cinza */
.rp-doc.rp-liquidacao {
    --rp-cor: #111;
    --rp-destaque: #333;
    --rp-destaque-fundo: #fff;
    --rp-texto: #111;
    --rp-rotulo: #333;
    --rp-borda: #999;
    --rp-fundo: #fff;
    --rp-zebra: #fff;
}
.rp-liquidacao .rp-timbre { display: block; max-width: 150mm; max-height: 26mm; margin: 0 0 5mm; }
.rp-liquidacao .rp-liq-titulo { font-size: 1.6em; font-weight: 700; line-height: 1.2; text-align: center; }
.rp-liquidacao .rp-liq-subtitulo { margin-top: .4em; text-align: center; color: var(--rp-rotulo); }
.rp-liquidacao .rp-liq-identificacao {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: .45em 2em;
    margin-top: 1.1em;
    padding: .8em 1em;
    border: 1px solid #777;
    break-inside: avoid;
}
.rp-liquidacao .rp-liq-cabecalho { padding-bottom: 1em; border-bottom: 1px solid #222; }
.rp-liquidacao .rp-liq-identificacao b { display: inline-block; min-width: 9.5em; }
.rp-liquidacao h2 { border-bottom-width: 1px; }
.rp-liquidacao h3 { font-size: 1em; }
.rp-liquidacao .rp-cartoes, .rp-liquidacao .rp-totais { display: flex; flex-wrap: wrap; gap: .6em; border: 0; }
.rp-liquidacao .rp-cartao, .rp-liquidacao .rp-total-item, .rp-liquidacao .rp-total-item:first-child {
    flex: 1 1 20%;
    padding: .55em .75em;
    border: 1px solid #888;
}
.rp-liquidacao .rp-total-item.rp-principal { border: 1.5px solid #222; }
.rp-liquidacao .rp-destaque { border-color: #888; }
.rp-liquidacao .rp-tabela th { background: #eee; color: #111; }
.rp-liquidacao .rp-tabela th, .rp-liquidacao .rp-tabela td { border: 1px solid #999; }
.rp-liquidacao .rp-tabela th.rp-grupo { border: 1px solid #999; }
.rp-liquidacao .rp-tabela tbody tr.rp-linha-total td { background: #eee; border-color: #999; }
.rp-liquidacao .rp-criterios-texto { margin: 0 0 1em; font-size: .92em; }
.rp-liquidacao .rp-criterios-texto p { margin: 0 0 .35em; }
.rp-liquidacao .rp-encerramento { margin-top: 2em; text-align: center; font-size: .85em; color: var(--rp-rotulo); }

/* Opção do modelo na janela de impressão */
.rp-timbre-opcoes { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: -2px 0 12px 30px; font: 13px/1.4 Arial, Helvetica, sans-serif; color: #475569; }
.rp-timbre-opcoes img { max-width: 150px; max-height: 44px; }
.rp-timbre-opcoes[hidden] { display: none; }

/* Impressão / PDF. As margens, o número da página e o processo no topo
   são definidos em rpCssPaginaImpressao (js/relatorios.js). */
@media screen { #relatorioProPortal { display: none; } }
@media print {
    body > #relatorioProPortal { display: block !important; }
    #relatorioProPortal { --rp-base: 9pt; }
    #relatorioProPortal .rp-tabela-wrap { overflow: visible; }
    #relatorioProPortal .rp-nova-pagina { break-before: page; }
    #relatorioProPortal .rp-nova-pagina > h2 { margin-top: 0; }
    #relatorioProPortal h2, #relatorioProPortal h3 { break-after: avoid; }
    #relatorioProPortal .rp-cartoes, #relatorioProPortal .rp-totais, #relatorioProPortal .rp-destaque,
    #relatorioProPortal .rp-identificacao, #relatorioProPortal .rp-manter-junto,
    #relatorioProPortal .rp-tabela-resumo, #relatorioProPortal .rp-tabela-criterios,
    #relatorioProPortal .rp-tabela tr { break-inside: avoid; }
    #relatorioProPortal .rp-cartoes, #relatorioProPortal .rp-totais, #relatorioProPortal .rp-destaque { break-after: avoid; }
    #relatorioProPortal .rp-tabela thead { display: table-header-group; }
    /* A linha de totais nunca fica sozinha no topo da página. */
    #relatorioProPortal .rp-linha-total, #relatorioProPortal .rp-legenda { break-before: avoid; }
}
`;

(function instalarEstilosRelatorio() {
    if (!document.head || document.getElementById('rpEstilosRelatorio')) return;
    const estilo = document.createElement('style');
    estilo.id = 'rpEstilosRelatorio';
    estilo.textContent = RP_CSS;
    document.head.appendChild(estilo);
})();

// ---------------------------------------------------------------------
// Componentes visuais do documento (classes rp-*, estilos em RP_CSS)
// Somente apresentação: recebem textos/valores já calculados e devolvem HTML.
// ---------------------------------------------------------------------

function rpNumeroBR(valor, casas) {
    // Troca apenas o separador decimal; a quantidade de casas é preservada.
    if (valor === null || valor === undefined || valor === '') return '-';
    const texto = casas === undefined ? String(valor) : Number(valor).toFixed(casas);
    return /^-?\d+\.\d+$/.test(texto) ? texto.replace('.', ',') : texto;
}

function rpTextoOuTraco(valor) {
    const texto = String(valor ?? '').trim();
    return !texto || texto === '-' ? '—' : texto;
}

function rpCartoes(itens, classe = '') {
    return `<div class="rp-cartoes ${classe}">${itens.filter(Boolean).map(([rotulo, valor]) =>
        `<div class="rp-cartao"><span class="rp-rotulo">${relatorioEscaparHtml(rotulo)}</span><span class="rp-valor">${relatorioEscaparHtml(rpTextoOuTraco(valor))}</span></div>`
    ).join('')}</div>`;
}

function rpTotais(itens) {
    // O último item é o resultado do bloco e recebe o destaque.
    return `<div class="rp-totais">${itens.map(([rotulo, valor], i) =>
        `<div class="rp-total-item ${i === itens.length - 1 ? 'rp-principal' : ''}"><span class="rp-rotulo">${relatorioEscaparHtml(rotulo)}</span><strong>${relatorioEscaparHtml(rpTextoOuTraco(valor))}</strong></div>`
    ).join('')}</div>`;
}

function rpDestaque(rotulo, valor) {
    return `<div class="rp-destaque"><span>${relatorioEscaparHtml(rotulo)}</span><strong>${relatorioEscaparHtml(valor)}</strong></div>`;
}

function rpNota(texto) {
    return `<p class="rp-nota">${relatorioEscaparHtml(texto)}</p>`;
}

function rpSecao(titulo, conteudo, continuaEmNovaPagina = false, classe = '') {
    return `<section class="rp-secao ${classe} ${continuaEmNovaPagina ? 'rp-nova-pagina' : ''}"><h2>${relatorioEscaparHtml(titulo)}</h2>${conteudo}</section>`;
}

/**
 * Tabela padrão do documento.
 * colunas: [{ t: título, tipo: 'num' | 'txt', forte: bool, grupo: 'título do grupo' }]
 * linhas:  arrays de textos já formatados; total: array opcional para a linha de totais.
 * Competências (MM/AAAA) recebem separador na mudança de ano; 13º mantém o azul da Guia 4.
 */
function rpTabela(colunas, linhas, { total = null, classe = '', legenda = '' } = {}) {
    const cls = c => [c.tipo === 'txt' ? '' : 'rp-num', c.forte ? 'rp-forte' : ''].join(' ').trim();
    const temGrupos = colunas.some(c => c.grupo);
    let cabecalho;
    if (temGrupos) {
        let l1 = '';
        let l2 = '';
        for (let i = 0; i < colunas.length;) {
            const c = colunas[i];
            if (!c.grupo) {
                l1 += `<th rowspan="2" class="${cls(c)}">${relatorioEscaparHtml(c.t)}</th>`;
                i++;
                continue;
            }
            let n = 0;
            while (i + n < colunas.length && colunas[i + n].grupo === c.grupo) {
                l2 += `<th class="${cls(colunas[i + n])}">${relatorioEscaparHtml(colunas[i + n].t)}</th>`;
                n++;
            }
            l1 += `<th colspan="${n}" class="rp-grupo">${relatorioEscaparHtml(c.grupo)}</th>`;
            i += n;
        }
        cabecalho = `<tr>${l1}</tr><tr>${l2}</tr>`;
    } else {
        cabecalho = `<tr>${colunas.map(c => `<th class="${cls(c)}">${relatorioEscaparHtml(c.t)}</th>`).join('')}</tr>`;
    }

    let anoAnterior = null;
    const corpo = linhas.map(linha => {
        const comp = String(linha[0] ?? '').trim().match(/^(\d{1,2}|13º)\/(\d{4})$/);
        const classes = [];
        if (comp) {
            if (anoAnterior && comp[2] !== anoAnterior) classes.push('rp-ano');
            anoAnterior = comp[2];
            if (comp[1] === '13º') classes.push('rp-13');
        }
        return `<tr class="${classes.join(' ')}">${linha.map((v, i) =>
            `<td class="${cls(colunas[i])}">${relatorioEscaparHtml(rpTextoOuTraco(v))}</td>`).join('')}</tr>`;
    }).join('');
    const rodape = total
        ? `<tr class="rp-linha-total">${total.map((v, i) => `<td class="${cls(colunas[i])}">${relatorioEscaparHtml(v)}</td>`).join('')}</tr>`
        : '';

    return `<div class="rp-tabela-wrap"><table class="rp-tabela ${classe}"><thead>${cabecalho}</thead><tbody>${corpo}${rodape}</tbody></table>${legenda ? `<div class="rp-legenda">${relatorioEscaparHtml(legenda)}</div>` : ''}</div>`;
}

const RP_VALORES_EM_REAIS = 'Valores em reais (R$).';

function montarCabecalhoRelatorioProfissional(modelo = 'padrao') {
    const dataCalculo = relatorioCampo('dataCalculo', relatorioCampo('dataAtualizacao', 'Não informado'));
    const subtituloRelatorio = (document.getElementById('tipoAcao')?.value || 'previdenciaria') === 'previdenciaria'
        ? 'Evolução Previdenciária — RGPS / INSS'
        : 'Demonstrativo de Cálculo Judicial';

    // Campos principais sempre aparecem; os demais, somente quando preenchidos na Guia 1.
    const campos = [
        ['Número do processo', relatorioCampo('processo', 'Não informado')],
        ['Juízo', relatorioCampo('vara')],
        ['Nome da parte', relatorioCampo('autor', 'Não informado')],
        ['Nome do réu', relatorioCampo('reu', 'Não informado')],
        ['Data do ajuizamento', relatorioCampo('dataAjuizamento')],
        ['Data do cálculo', dataCalculo]
    ].filter(([, valor]) => valor);

    const marca = modelo === 'calculo-jus'
        ? ''
        : '<img src="assets/contadjus-logo-relatorio.png" alt="ContadJus — Liquidação de Sentenças" class="rp-logo">';

    return `
        <div class="rp-cabecalho">
            ${marca}
            <div class="rp-titulo-area">
                <div class="rp-titulo">RELATÓRIO DE CÁLCULO JUDICIAL</div>
                <div class="rp-subtitulo">${relatorioEscaparHtml(subtituloRelatorio)}</div>
                <div class="rp-emissao">Emissão: ${relatorioEscaparHtml(dataCalculo)}</div>
            </div>
        </div>
        <div class="rp-identificacao">${campos.map(([rotulo, valor]) =>
            `<div><span class="rp-rotulo">${relatorioEscaparHtml(rotulo)}</span><span class="rp-valor">${relatorioEscaparHtml(valor)}</span></div>`).join('')}
        </div>`;
}

/**
 * Quadro de abertura com os resultados do cálculo.
 * Apenas repete valores já apurados pelas guias selecionadas; não soma nem recalcula.
 */
function gerarResumoRelatorioProfissional({ temDiferencas, temAtualizacao, temRenuncia, temRequisitorio }) {
    const linhas = [];
    let destaque = null;
    const g5 = window.resultadosAtualizacao;
    const reais = v => `R$ ${relatorioValorMoeda(Number(v) || 0)}`;

    if (temDiferencas) {
        const condenatoria = (document.getElementById('tipoAcao')?.value || '') === 'condenatoria' && window.contadjusAcoesGerais;
        const temLinhas = Array.from(document.querySelectorAll('#corpoDiferencas tr')).some(tr => tr.cells.length > 1);
        if (!condenatoria && temLinhas) {
            linhas.push(['Valor devido (nominal)', relatorioTextoCampo('totalDevido', 'R$ 0,00')]);
            linhas.push(['Valor recebido (nominal)', relatorioTextoCampo('totalRecebido', 'R$ 0,00')]);
            const diferenca = relatorioTextoCampo('diferencaTotal', 'R$ 0,00');
            linhas.push(['Diferença total (nominal)', diferenca, true]);
            destaque = ['Diferença total', diferenca];
        }
    }

    if (temAtualizacao && Array.isArray(g5?.itens) && g5.itens.length) {
        const total = (Number(g5.totalCorrigido) || 0) + (Number(g5.totalJuros) || 0) + (Number(g5.totalSelic) || 0);
        linhas.push(['Principal corrigido', reais(g5.totalCorrigido)]);
        linhas.push(['Juros de mora', reais(g5.totalJuros)]);
        linhas.push(['SELIC', reais(g5.totalSelic)]);
        linhas.push(['Total geral atualizado', reais(total), true]);
        destaque = [`Total geral atualizado até ${g5.dataAtualizacao || relatorioCampo('dataAtualizacao', '-')}`, reais(total)];
    }

    const renuncia = window.resultadoAtualizacaoRenuncia;
    if (temAtualizacao && temRenuncia && renuncia) {
        if (Number(renuncia.valorBase) > 0) {
            linhas.push(['Valor renunciado atualizado', relatorioTextoCampo('abatimentoRenunciaAtualizado', 'R$ 0,00')]);
            const apos = relatorioTextoCampo('totalGuia5AposRenuncia', 'R$ 0,00');
            linhas.push(['Total após renúncia', apos, true]);
            destaque = ['Total após renúncia', apos];
        }
        if (renuncia.acordoAtivo === true) {
            const acordo = relatorioTextoCampo('totalAposAcordo', 'R$ 0,00');
            linhas.push([relatorioTextoCampo('rotuloTotalAposAcordo', 'Total após acordo'), acordo, true]);
            destaque = ['Total após acordo', acordo];
        }
    }

    if (temRequisitorio) {
        const base = relatorioTextoCampo('reqInfoTotalBase', '');
        // Só acrescenta a base quando ela não for o próprio valor em destaque.
        if (base && destaque && base.replace(/\s/g, '') !== destaque[1].replace(/\s/g, '')) linhas.push(['Total da base do requisitório', base]);
        if (document.getElementById('temSucumbencia')?.value === 'sim') {
            linhas.push(['Honorários de sucumbência (à parte)', relatorioTextoCampo('valorSucumbenciaRequisitorio', 'R$ 0,00')]);
        }
    }

    if (!destaque) return '';
    return `<section class="rp-secao rp-resumo"><h2>Resumo do Cálculo</h2>
        ${rpDestaque(destaque[0], destaque[1])}
        <table class="rp-tabela rp-tabela-resumo"><tbody>${linhas.map(([rotulo, valor, forte]) =>
            `<tr class="${forte ? 'rp-subtotal' : ''}"><td>${relatorioEscaparHtml(rotulo)}</td><td class="rp-num">${relatorioEscaparHtml(valor)}</td></tr>`).join('')}</tbody></table>
    </section>`;
}

function rpTipoEvolucao(tipo) {
    return tipo === 'PRO RATA/FALLBACK' ? 'PRO RATA' : (tipo || '-');
}

function rpStatusEvolucao(status) {
    const rotulos = { LIMITADO_TETO: 'Teto', SALARIO_MINIMO: 'Salário mínimo', PISO: 'Piso', NORMAL: 'Normal' };
    return rotulos[status] || status || 'Normal';
}

function gerarSecaoEvolucaoRelatorioProfissional(continuaEmNovaPagina = false) {
    const titulo = 'Resultado da Evolução Previdenciária';
    const memoria = Array.isArray(window.memoriaEvolucaoDevida) ? window.memoriaEvolucaoDevida : [];
    if (!memoria.length) {
        return rpSecao(titulo, rpNota('Não há memória de cálculo disponível. Realize o cálculo da evolução do benefício devido antes de gerar este relatório.'), continuaEmNovaPagina);
    }

    const dib = document.getElementById('resDIB')?.textContent?.trim() || relatorioCampo('dib', '-');
    const rmi = document.getElementById('resRMI')?.textContent?.trim() || relatorioValorMoeda(relatorioCampo('rmi'));
    const dataFinal = document.getElementById('resDataFinal')?.textContent?.trim() || relatorioCampo('dataFinal', '-');
    const qtd = document.getElementById('resQtdReajustes')?.textContent?.trim() || '-';
    const rma = document.getElementById('resRMA')?.textContent?.trim() || 'R$ 0,00';
    const nb = relatorioCampo('nb');
    const especie = relatorioCampo('especie');

    const linhas = memoria.map(item => [
        item.competencia, rpTipoEvolucao(item.tipo), rpNumeroBR(item.indice, 4),
        relatorioValorMoeda(item.salarioMinimo), relatorioValorMoeda(item.teto), rpStatusEvolucao(item.status),
        relatorioValorMoeda(item.valorTeorico), relatorioValorMoeda(item.valorEvoluido), relatorioValorMoeda(item.valorFinal)
    ]);

    return rpSecao(titulo, `
        ${rpCartoes([
            nb && ['NB', nb],
            especie && ['Espécie', especie],
            ['DIB considerada', dib], ['RMI base', rmi], ['Competência final', dataFinal], ['Reajustes aplicados', qtd]
        ])}
        ${rpDestaque('Renda Mensal Atualizada (RMA)', rma)}
        <h3>MEMÓRIA DA EVOLUÇÃO DO BENEFÍCIO DEVIDO</h3>
        ${rpTabela([
            { t: 'Comp.', tipo: 'txt' }, { t: 'Tipo', tipo: 'txt' }, { t: 'Índice' }, { t: 'Sal. mín.' }, { t: 'Teto' },
            { t: 'Status', tipo: 'txt' }, { t: 'Vlr. teórico' }, { t: 'Vlr. evoluído' }, { t: 'Vlr. final', forte: true }
        ], linhas, { classe: 'rp-tabela-evolucao', legenda: RP_VALORES_EM_REAIS })}`, continuaEmNovaPagina);
}


function obterBeneficiosRecebidosParaRelatorio() {
    try {
        if (typeof coletarBeneficiosRecebidos === 'function') {
            return coletarBeneficiosRecebidos();
        }
    } catch (e) {
        console.warn('[RELATÓRIO GUIA 3] Não foi possível coletar benefícios:', e);
    }
    return [];
}

function gerarTabelaMemoriaBeneficioRecebido(memoria) {
    const linhasMemoria = Array.isArray(memoria) ? memoria : [];
    if (!linhasMemoria.length) {
        return rpNota('Nenhuma memória de evolução disponível para este benefício.');
    }

    const linhas = [...linhasMemoria].sort((a, b) => {
        const [ma, aa] = String(a.competencia || '').split('/').map(Number);
        const [mb, ab] = String(b.competencia || '').split('/').map(Number);
        return (aa * 100 + ma) - (ab * 100 + mb);
    }).map(item => [
        item.competencia || '-', rpTipoEvolucao(item.tipo), rpNumeroBR(item.indice, 4),
        relatorioValorMoeda(item.salarioMinimo), relatorioValorMoeda(item.teto),
        item.indiceTeto === null || item.indiceTeto === undefined ? '-' : rpNumeroBR(item.indiceTeto, 5),
        rpStatusEvolucao(item.status),
        relatorioValorMoeda(item.valorTeorico), relatorioValorMoeda(item.valorEvoluido), relatorioValorMoeda(item.valorFinal)
    ]);

    return rpTabela([
        { t: 'Comp.', tipo: 'txt' }, { t: 'Tipo', tipo: 'txt' }, { t: 'Índice' }, { t: 'Sal. mín.' }, { t: 'Teto' }, { t: 'Índ. teto' },
        { t: 'Status', tipo: 'txt' }, { t: 'Vlr. teórico' }, { t: 'Vlr. evoluído' }, { t: 'Vlr. final', forte: true }
    ], linhas, { classe: 'rp-tabela-evolucao', legenda: RP_VALORES_EM_REAIS });
}

function gerarSecaoBeneficiosRecebidosRelatorioProfissional(continuaEmNovaPagina = false) {
    const titulo = 'Resultado da Evolução do Benefício Recebido';
    const beneficios = obterBeneficiosRecebidosParaRelatorio();
    const calculados = beneficios.filter(b => b && b.resultado && Array.isArray(b.resultado.memoria) && b.resultado.memoria.length);

    if (!beneficios.length) {
        return rpSecao(titulo, rpNota('Nenhum benefício recebido foi cadastrado.'));
    }
    if (!calculados.length) {
        return rpSecao(titulo, rpNota('Não há memória de evolução disponível. Calcule pelo menos um benefício recebido antes de gerar este relatório.'));
    }

    const tipos = { previdenciario: 'Previdenciário', assistencial: 'Assistencial' };
    const conteudo = calculados.map((beneficio, index) => {
        const resultado = beneficio.resultado;
        const ultimoIndice = resultado.ultimoIndice === null || resultado.ultimoIndice === undefined ? '-' : rpNumeroBR(resultado.ultimoIndice, 4);
        return `<div class="rp-beneficio">
            ${rpCartoes([
                ['Identificador', beneficio.identificador || `BEN-${index + 1}`],
                ['NB', beneficio.nb || 'Não informado'],
                ['Espécie', beneficio.especie || 'Não informada'],
                ['Tipo', tipos[beneficio.tipo] || beneficio.tipo || 'Previdenciário'],
                ['DIB', beneficio.dib], ['DIP', beneficio.dip], ['DCB', beneficio.dcb],
                ['RMI base', `R$ ${relatorioValorMoeda(beneficio.rmi)}`],
                ['Reajustes aplicados', resultado.qtdReajustes],
                ['Último reajuste', resultado.ultimoReajuste],
                ['Último índice', ultimoIndice],
                ['Status final', rpStatusEvolucao(resultado.statusFinal)]
            ])}
            ${rpDestaque('Renda Mensal Atualizada (RMA) — benefício recebido', `R$ ${relatorioValorMoeda(resultado.rmaFinal)}`)}
            <h3>MEMÓRIA DA EVOLUÇÃO DO BENEFÍCIO RECEBIDO</h3>
            ${gerarTabelaMemoriaBeneficioRecebido(resultado.memoria)}
        </div>`;
    }).join('');
    return rpSecao(titulo, conteudo, continuaEmNovaPagina);
}


function relatorioExtrairCelulaTabela(td) {
    if (!td) return '';
    const input = td.querySelector('input, textarea, select');
    if (input) {
        if (input.tagName === 'SELECT') {
            return input.options[input.selectedIndex]?.textContent?.trim() || '';
        }
        return String(input.value ?? '').trim();
    }
    return String(td.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function relatorioRotuloCabecalho(h) {
    const texto = String(h ?? '').replace(/\s+/g, ' ').trim();
    return /^competência$/i.test(texto) ? 'Comp.' : texto;
}

function gerarTabelaDiferencasRelatorioProfissional() {
    const tabela = document.getElementById('tabelaDiferencas');
    const tbody = document.getElementById('corpoDiferencas');
    if (!tabela || !tbody) return '';

    let titulos = Array.from(tabela.querySelectorAll('thead th')).map(th => relatorioRotuloCabecalho(th.textContent));
    const rows = Array.from(tbody.querySelectorAll('tr')).filter(tr => tr.querySelectorAll('td').length > 1);
    if (!titulos.length || !rows.length) return '';

    let linhas = rows.map(tr => Array.from(tr.querySelectorAll('td')).map(relatorioExtrairCelulaTabela));
    const primeira = Array.from(rows[0].querySelectorAll('td'));
    const iRecebido = primeira.findIndex(td => /total-recebido/i.test(td.className || ''));
    const iDiferenca = primeira.findIndex(td => /diferenca-devida/i.test(td.className || ''));

    // A coluna Observações só ocupa espaço quando existe alguma observação.
    const iObs = titulos.findIndex(t => /^observaç/i.test(t));
    if (iObs === titulos.length - 1 && linhas.every(l => rpTextoOuTraco(l[iObs]) === '—')) {
        titulos = titulos.slice(0, -1);
        linhas = linhas.map(l => l.slice(0, -1));
    }

    const semMoeda = id => relatorioValorTabelaSemMoeda(relatorioTextoCampo(id, '0,00'));
    const total = titulos.map((t, i) => i === 0 ? 'TOTAIS'
        : i === 1 ? semMoeda('totalDevido')
        : i === iRecebido ? semMoeda('totalRecebido')
        : i === iDiferenca ? semMoeda('diferencaTotal') : '');

    return rpTabela(titulos.map((t, i) => ({ t, tipo: i === 0 || (i === iObs) ? 'txt' : 'num', forte: i === iDiferenca })),
        linhas, { total, legenda: RP_VALORES_EM_REAIS });
}

function gerarSecaoComposicaoAcoesGeraisRelatorioProfissional(continuaEmNovaPagina = false) {
    const titulo = 'Resultado das Diferenças';
    const api = window.contadjusAcoesGerais;
    const dados = api?.obterDados?.();
    const colunas = api?.obterColunasComDados?.() || [];
    const todasLinhas = Array.isArray(dados?.linhas) ? dados.linhas.filter(l => String(l.competencia || '').trim()) : [];
    const compNumero = (v) => {
        const m = String(v || '').trim().match(/^(\d{1,2})\/(\d{4})$/);
        return m ? Number(m[2]) * 12 + Number(m[1]) - 1 : null;
    };
    const termoNumero = compNumero(document.getElementById('termoInicialDiferencas')?.value);
    const linhas = todasLinhas.filter(l => {
        const n = compNumero(l.competencia);
        return termoNumero === null || n === null || n >= termoNumero;
    });
    const linhasDesconsideradas = todasLinhas.length - linhas.length;
    const fmt = (v) => relatorioValorMoeda(v);
    const parse = (v) => {
        if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
        const t = String(v ?? '').trim();
        if (!t) return 0;
        const n = Number(t.replace(/R\$\s*/g, '').replace(/\./g, '').replace(',', '.').replace(/[^0-9.-]/g, ''));
        return Number.isFinite(n) ? n : 0;
    };
    const totalDaLinha = l => colunas.reduce((x, c) => x + (c.tipo === 'debito' ? -parse(l.valores?.[c.id]) : parse(l.valores?.[c.id])), 0);
    if (!linhas.length) {
        return rpSecao(titulo, rpNota('Não há competências preenchidas na composição das parcelas.'));
    }
    const total = linhas.reduce((s, l) => s + totalDaLinha(l), 0);

    return rpSecao(titulo, `
        ${rpCartoes([
            ['Termo inicial', relatorioCampo('termoInicialDiferencas', '-')],
            ['Competências', linhas.length],
            ['Colunas com dados', colunas.length]
        ])}
        ${rpDestaque('Total devido', `R$ ${fmt(total)}`)}
        ${linhasDesconsideradas > 0 ? rpNota(`${linhasDesconsideradas} competência(s) anterior(es) ao termo inicial foram desconsiderada(s) do resultado, embora permaneçam na composição para conferência.`) : ''}
        <h3>COMPOSIÇÃO DAS PARCELAS</h3>
        ${rpTabela([
            { t: 'Comp.', tipo: 'txt' },
            ...colunas.map(c => ({ t: `${c.nome || 'Valor'} ${c.tipo === 'debito' ? '(−)' : '(+)'}` })),
            { t: 'Total Devido', forte: true }
        ], linhas.map(l => [l.competencia, ...colunas.map(c => fmt(parse(l.valores?.[c.id]))), fmt(totalDaLinha(l))]),
        { total: ['TOTAL', ...colunas.map(() => ''), fmt(total)], legenda: RP_VALORES_EM_REAIS })}`, continuaEmNovaPagina);
}

function gerarSecaoDiferencasRelatorioProfissional(continuaEmNovaPagina = false) {
    if ((document.getElementById('tipoAcao')?.value || '') === 'condenatoria' && window.contadjusAcoesGerais) {
        return gerarSecaoComposicaoAcoesGeraisRelatorioProfissional(continuaEmNovaPagina);
    }
    const titulo = 'Resultado das Diferenças';
    const tbody = document.getElementById('corpoDiferencas');
    const temLinhas = !!tbody && Array.from(tbody.querySelectorAll('tr')).some(tr => tr.querySelectorAll('td').length > 1);
    if (!temLinhas) {
        return rpSecao(titulo, rpNota('Não há diferenças calculadas disponíveis. Calcule a evolução do benefício devido e dos benefícios recebidos e, em seguida, processe o demonstrativo das diferenças antes de gerar este relatório.'));
    }

    const modo = document.querySelector('input[name="modoCompensacao"]:checked')?.value === 'negativo'
        ? 'Permitir diferença negativa'
        : 'Limitar ao valor devido';

    return rpSecao(titulo, `
        ${rpCartoes([
            ['Termo inicial', relatorioCampo('termoInicialDiferencas', '-')],
            ['Competência final', relatorioCampo('dataFinal', '-')],
            ['Modo de compensação', modo],
            ['Competências', relatorioTextoCampo('qtdCompetencias', '0')]
        ])}
        ${rpTotais([
            ['Valor devido', relatorioTextoCampo('totalDevido', 'R$ 0,00')],
            ['Valor recebido', relatorioTextoCampo('totalRecebido', 'R$ 0,00')],
            ['Diferença total', relatorioTextoCampo('diferencaTotal', 'R$ 0,00')]
        ])}
        <h3>DEMONSTRATIVO DAS DIFERENÇAS</h3>
        ${gerarTabelaDiferencasRelatorioProfissional()}
        <div class="rp-legenda">Células editadas manualmente: ${relatorioEscaparHtml(relatorioTextoCampo('qtdEditadas', '0'))}</div>`, continuaEmNovaPagina);
}


function rpNumeroCompetencia(comp) {
    const texto = String(comp || '');
    const partes = texto.split('/');
    if (texto.indexOf('13º') === 0) return (Number(partes[1]) || 0) * 100 + 13;
    return (Number(partes[1]) || 0) * 100 + (Number(partes[0]) || 0);
}

function gerarTabelaAtualizacaoRelatorioProfissional() {
    const dados = Array.isArray(window.resultadosAtualizacao?.itens)
        ? window.resultadosAtualizacao.itens.slice()
        : [];

    if (!dados.length) {
        return rpNota('Não há memória de atualização disponível. Calcule a atualização antes de gerar este relatório.');
    }

    dados.sort((a, b) => rpNumeroCompetencia(a.competencia) - rpNumeroCompetencia(b.competencia));

    let totalOriginal = 0;
    let totalCorrigido = 0;
    let totalJuros = 0;
    let totalSelic = 0;

    const linhas = dados.map(item => {
        const original = Number(item.diferenca) || 0;
        const corrigido = Number(item.valorCorrigido) || 0;
        const juros = Number(item.valorJuros) || 0;
        const selic = Number(item.valorSelic) || 0;
        totalOriginal += original;
        totalCorrigido += corrigido;
        totalJuros += juros;
        totalSelic += selic;

        // Mantém a mesma apuração de Taxa Legal exibida na Guia 5.
        let taxaLegalAcumulado = 0;
        if (Array.isArray(item.detalhamentoJuros)) {
            const compAtualNum = rpNumeroCompetencia(item.competencia);
            const dataAtualizacaoISO = window.resultadosAtualizacao?.dataAtualizacaoISO || null;
            item.detalhamentoJuros.forEach(entry => {
                if (dataAtualizacaoISO && entry.competenciaISO === dataAtualizacaoISO) return;
                const entryNum = entry.competenciaISO ? rpNumeroCompetencia(String(entry.competenciaISO).slice(5, 7) + '/' + String(entry.competenciaISO).slice(0, 4)) : 0;
                if ((entry.indice === 'TAXA_LEGAL' || entry.indice === 'TAXA_LEGAL_PREVIDENCIARIA') && entryNum >= compAtualNum) {
                    taxaLegalAcumulado += Number(entry.taxaPercentual) || 0;
                }
            });
        }

        return [
            item.competencia || '-', relatorioValorMoeda(original), rpNumeroBR(item.coeficiente, 8), relatorioValorMoeda(corrigido),
            formatarPercentualRelatorio(item.percentualJurosAntesSelic),
            taxaLegalAcumulado ? formatarPercentualRelatorio(taxaLegalAcumulado) : '-',
            formatarPercentualRelatorio(item.percentualJurosTotal), relatorioValorMoeda(juros),
            formatarPercentualRelatorio(item.percentualSelic), relatorioValorMoeda(selic),
            relatorioValorMoeda(corrigido + juros + selic)
        ];
    });

    return rpTabela([
        { t: 'Comp.', tipo: 'txt' },
        { t: 'Dif. original', grupo: 'Correção monetária' }, { t: 'Coeficiente', grupo: 'Correção monetária' }, { t: 'Vlr. corrigido', grupo: 'Correção monetária' },
        { t: '% juros', grupo: 'Juros de mora' }, { t: 'Taxa Legal', grupo: 'Juros de mora' }, { t: '% total', grupo: 'Juros de mora' }, { t: 'Valor', grupo: 'Juros de mora' },
        { t: '%', grupo: 'SELIC' }, { t: 'Valor', grupo: 'SELIC' },
        { t: 'Total', forte: true }
    ], linhas, {
        classe: 'rp-tabela-densa',
        legenda: RP_VALORES_EM_REAIS,
        total: ['TOTAIS', relatorioValorMoeda(totalOriginal), '', relatorioValorMoeda(totalCorrigido), '', '', '', relatorioValorMoeda(totalJuros), '', relatorioValorMoeda(totalSelic), relatorioValorMoeda(totalCorrigido + totalJuros + totalSelic)]
    });
}

function formatarPercentualRelatorio(valor) {
    const n = Number(valor);
    if (!Number.isFinite(n)) return '-';
    return n.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 }) + '%';
}

/**
 * Lista os índices do encadeamento usado no cálculo, limitados aos períodos que
 * alcançam o intervalo do caso. A vigência de cada índice é mostrada por inteiro.
 */
function gerarCriteriosAtualizacaoRelatorio(g5) {
    const comps = g5.itens.map(i => rpNumeroCompetencia(i.competencia)).filter(Boolean);
    const inicioCaso = Math.min(...comps);
    const fimCaso = rpNumeroCompetencia(g5.dataAtualizacao) || Infinity;
    const nome = (codigo, tipo) => typeof adminObterNomeAmigavelIndice === 'function' ? adminObterNomeAmigavelIndice(codigo, tipo) : codigo;
    const linhas = [];
    [
        ['Correção monetária', g5.parametrosCorrecao, 'correcao_monetaria'],
        ['Juros de mora', g5.parametrosJuros, 'juros_mora'],
        ['SELIC', g5.parametrosSelic, 'selic']
    ].forEach(([rubrica, parametros, tipo]) => {
        const periodos = Array.isArray(parametros?.periodos) ? parametros.periodos : [];
        periodos
            .filter(p => rpNumeroCompetencia(p.inicio) <= fimCaso && (!p.fim || rpNumeroCompetencia(p.fim) >= inicioCaso))
            .sort((a, b) => rpNumeroCompetencia(a.inicio) - rpNumeroCompetencia(b.inicio))
            .forEach((p, i) => linhas.push([i === 0 ? rubrica : ' ', nome(p.indice, tipo), p.fim ? `${p.inicio} a ${p.fim}` : `${p.inicio} em diante`]));
    });
    if (!linhas.length) return '';
    return `<h3>CRITÉRIOS DE ATUALIZAÇÃO</h3>
        <div class="rp-tabela-wrap"><table class="rp-tabela rp-tabela-criterios"><thead><tr><th>Rubrica</th><th>Índice / taxa</th><th>Vigência</th></tr></thead>
        <tbody>${linhas.map(l => `<tr class="${l[0].trim() ? 'rp-ano' : ''}">${l.map((v, i) => `<td class="${i === 0 ? 'rp-forte' : ''}">${relatorioEscaparHtml(v.trim())}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function gerarSecaoAtualizacaoRelatorioProfissional(continuaEmNovaPagina = false) {
    const titulo = 'Resultado da Atualização';
    const g5 = window.resultadosAtualizacao;
    if (!g5 || !Array.isArray(g5.itens) || !g5.itens.length) {
        return rpSecao(titulo, rpNota('Não há memória de atualização disponível. Calcule a atualização antes de gerar este relatório.'));
    }

    const nomeParametro = p => p?.nome || p?.descricao || p?.codigo || '';
    const totalCorrigido = Number(g5.totalCorrigido) || 0;
    const totalJuros = Number(g5.totalJuros) || 0;
    const totalSelic = Number(g5.totalSelic) || 0;
    const inicioJuros = relatorioCampo('inicioJuros2', relatorioCampo('inicioJuros'));
    // Os modelos predefinidos não nomeiam os juros separadamente; nesse caso o quadro de Critérios lista os períodos.
    const juros = nomeParametro(g5.parametrosJuros);

    return rpSecao(titulo, `
        ${rpCartoes([
            ['Data de atualização', g5.dataAtualizacao || relatorioCampo('dataAtualizacao', '-')],
            ['Competências', g5.itens.length],
            inicioJuros && ['Início dos juros', inicioJuros],
            [juros ? 'Correção monetária' : 'Critério de atualização', nomeParametro(g5.parametrosCorrecao) || '-'],
            juros && ['Juros', juros]
        ])}
        ${rpTotais([
            ['Total corrigido', `R$ ${relatorioValorMoeda(totalCorrigido)}`],
            ['Juros de mora', `R$ ${relatorioValorMoeda(totalJuros)}`],
            ['SELIC', `R$ ${relatorioValorMoeda(totalSelic)}`],
            ['Total geral atualizado', `R$ ${relatorioValorMoeda(totalCorrigido + totalJuros + totalSelic)}`]
        ])}
        ${gerarCriteriosAtualizacaoRelatorio(g5)}
        <h3>MEMÓRIA DA ATUALIZAÇÃO</h3>
        ${gerarTabelaAtualizacaoRelatorioProfissional()}`, continuaEmNovaPagina, 'rp-sec-atualizacao');
}


function relatorioTextoCampo(id, fallback = '-') {
    const el = document.getElementById(id);
    if (!el) return fallback;
    const bruto = (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT')
        ? (el.value ?? '')
        : (el.textContent ?? '');
    const texto = String(bruto).replace(/\s+/g, ' ').trim();
    return texto || fallback;
}

function rpTextoOpcao(id, fallback = '-') {
    return document.getElementById(id)?.selectedOptions?.[0]?.textContent?.trim() || fallback;
}

function relatorioObterTipoRequisitorio() {
    const value = document.getElementById('tipoRequisitorio')?.value || 'ambos';
    const labels = { rpv: 'RPV', precatorio: 'Precatório', ambos: 'RPV / Precatório' };
    return labels[value] || value;
}

function relatorioValorTabelaSemMoeda(valor) {
    return String(valor ?? '').replace(/R\$\s*/g, '').replace(/\s+/g, ' ').trim();
}

function rpLinhasDaTabela(tbodyId) {
    const tbody = document.getElementById(tbodyId);
    return tbody ? Array.from(tbody.rows) : [];
}

function gerarTabelaParcelasVencidasRenunciaRelatorio() {
    const linhas = rpLinhasDaTabela('corpoMemoriaAjuizamento').filter(tr => tr.cells.length >= 2).map(tr =>
        Array.from(tr.cells).slice(0, 8).map((td, i) => {
            const v = relatorioValorTabelaSemMoeda(relatorioExtrairCelulaTabela(td));
            return i === 2 ? rpNumeroBR(v) : v;
        }));
    if (!linhas.length) return '';

    const r = window.resultadosAjuizamentoAtualizacao;
    const total = r && Array.isArray(r.itens) && r.itens.length === linhas.length
        ? ['TOTAIS', relatorioValorMoeda(r.totalOriginal), '', relatorioValorMoeda(r.totalCorrigido), relatorioValorMoeda(r.totalJuros), '', relatorioValorMoeda(r.totalSelic), relatorioValorMoeda(r.totalAtualizado)]
        : null;
    return `<h3>PARCELAS VENCIDAS — ATÉ O AJUIZAMENTO</h3>
        ${rpTabela([
            { t: 'Comp.', tipo: 'txt' }, { t: 'Valor original' }, { t: 'Coeficiente' }, { t: 'Corrigido' },
            { t: 'Juros' }, { t: '% SELIC' }, { t: 'SELIC' }, { t: 'Total', forte: true }
        ], linhas, { total, legenda: RP_VALORES_EM_REAIS })}`;
}

function gerarTabelaParcelasVincendasRenunciaRelatorio() {
    const resultado = window.resultadoAjuizamento || {};
    const parcelas = Array.isArray(resultado.parcelasVincendas) ? resultado.parcelasVincendas : [];
    const composicao = Array.isArray(resultado.composicaoVincendas) ? resultado.composicaoVincendas : [];
    const fmt = v => relatorioValorMoeda(Number(v) || 0);
    const totalVincendas = fmt(resultado.valorVincendas);

    if (parcelas.length) {
        return `<h3>PARCELAS VINCENDAS — ATÉ 12 COMPETÊNCIAS</h3>
            ${rpTabela([
                { t: 'Comp.', tipo: 'txt' }, { t: 'Valor original' }, { t: 'Coeficiente' }, { t: 'Corrigido' },
                { t: '% SELIC' }, { t: 'SELIC' }, { t: 'Total', forte: true }, { t: 'Observação', tipo: 'txt' }
            ], parcelas.map(p => [String(p.competencia || '-'), fmt(p.valor), '1,000000', fmt(p.valor), '0,00%', '0,00', fmt(p.valor), p.inclui13 ? '+ 13º' : '-']),
            { total: ['TOTAL', '', '', '', '', '', totalVincendas, ''], legenda: RP_VALORES_EM_REAIS })}`;
    }
    if (composicao.length) {
        // Método "1 parcela anual": as vincendas são apresentadas por composição, como na Guia 6.
        return `<h3>PARCELAS VINCENDAS — COMPOSIÇÃO</h3>
            ${rpTabela([
                { t: 'Descrição', tipo: 'txt' }, { t: 'Quantidade' }, { t: 'Valor unitário' }, { t: 'Total', forte: true }
            ], composicao.map(c => [c.descricao + (c.detalhe ? ` — ${c.detalhe}` : ''), String(c.quantidade), fmt(c.valorUnitario), fmt(c.total)]),
            { total: ['TOTAL', '', '', totalVincendas], legenda: RP_VALORES_EM_REAIS })}`;
    }
    return '';
}

function gerarSecaoRenunciaRelatorioProfissional(continuaEmNovaPagina = false) {
    const resultado = window.resultadoAtualizacaoRenuncia || {};
    const houveRenuncia = Number(resultado.valorBase) > 0;
    const limitaAoTeto = document.getElementById('limitarAoTeto')?.value !== 'nao';
    const semLimite = v => rpTextoOuTraco(v) === '—' && !limitaAoTeto ? 'Não se aplica' : v;

    // Coeficientes saem do motor com ponto decimal; aqui só a vírgula é aplicada.
    const memoria = rpLinhasDaTabela('corpoAtualizacaoRenuncia').map(tr =>
        Array.from(tr.cells).map((td, i) => {
            const v = relatorioValorTabelaSemMoeda(relatorioExtrairCelulaTabela(td));
            return i === 2 ? rpNumeroBR(v) : v;
        })).filter(l => l.length === 9);
    let memoriaHtml = '';
    if (houveRenuncia && memoria.length) {
        memoriaHtml = `<h3>MEMÓRIA DA ATUALIZAÇÃO DO VALOR RENUNCIADO</h3>
            ${rpTabela([
                { t: 'Base', tipo: 'txt' }, { t: 'Valor renunciado' }, { t: 'Coeficiente' }, { t: 'Principal corrigido' },
                { t: '% juros' }, { t: 'Juros' }, { t: '% SELIC' }, { t: 'SELIC' }, { t: 'Total', forte: true }
            ], memoria, { legenda: RP_VALORES_EM_REAIS })}`;
    } else if (!houveRenuncia) {
        memoriaHtml = rpNota('Não houve valor renunciado a atualizar.');
    }

    const coeficiente = rpNumeroBR(document.getElementById('coeficienteRenunciaAtualizacao')?.textContent?.trim()
        || Number(resultado.coeficiente || 1).toFixed(6));

    return rpSecao('Resultado da Renúncia', `
        ${rpCartoes([
            ['Data do ajuizamento', relatorioTextoCampo('dataAjuizamentoGuia6', relatorioCampo('dataAjuizamento', '-'))],
            ['Método de vincendas', rpTextoOpcao('metodoVincendas')],
            ['Tratamento do mês', rpTextoOpcao('tratamentoMesAjuizamento')],
            ['Incluir 13º nas vincendas', rpTextoOpcao('incluir13Vincendas')],
            ['Limitar ao teto do Juizado', rpTextoOpcao('limitarAoTeto')],
            ['Salário mínimo do ajuizamento', semLimite(relatorioTextoCampo('salarioMinimoAjuizamento', '-'))],
            ['Parcelas vencidas', relatorioTextoCampo('valorVencidasAjuizamento', 'R$ 0,00')],
            ['Parcelas vincendas', relatorioTextoCampo('valorVincendasAjuizamento', 'R$ 0,00')]
        ])}
        ${rpTotais([
            ['Demanda no ajuizamento', relatorioTextoCampo('valorDemandaAjuizamento', 'R$ 0,00')],
            ['Limite do Juizado', semLimite(relatorioTextoCampo('limiteJuizado', '-'))],
            ['Renúncia no ajuizamento', relatorioTextoCampo('renunciaAjuizamento', 'R$ 0,00')],
            ['Valor após renúncia', relatorioTextoCampo('valorAposRenuncia', 'R$ 0,00')]
        ])}
        ${houveRenuncia ? rpCartoes([
            ['Valor renunciado atualizado', relatorioTextoCampo('abatimentoRenunciaAtualizado', 'R$ 0,00')],
            ['Coeficiente de atualização', coeficiente]
        ]) : ''}
        ${memoriaHtml}
        ${resultado.acordoAtivo === true ? `<h3>ACORDO</h3>${rpTotais([
            ['Após acordo — principal', relatorioTextoCampo('totalAposAcordoPrincipal', 'R$ 0,00')],
            ['Após acordo — juros', relatorioTextoCampo('totalAposAcordoJuros', 'R$ 0,00')],
            ['Após acordo — SELIC', relatorioTextoCampo('totalAposAcordoSelic', 'R$ 0,00')],
            [relatorioTextoCampo('rotuloTotalAposAcordo', 'Total após acordo'), relatorioTextoCampo('totalAposAcordo', 'R$ 0,00')]
        ])}` : ''}
        ${document.getElementById('relatorioIncluirParcelasRenuncia')?.checked
            ? gerarTabelaParcelasVincendasRenunciaRelatorio() + gerarTabelaParcelasVencidasRenunciaRelatorio() : ''}`, continuaEmNovaPagina);
}

function gerarTabelaRequisitorioRelatorio(titulo, tbodyId) {
    const rows = rpLinhasDaTabela(tbodyId);
    if (!rows.length) return '';
    const linhas = rows.map(tr => {
        const celulas = Array.from(tr.cells);
        const ehSucumbencia = /^sucumbência/i.test(celulas[0]?.textContent?.trim() || '');
        return `<tr class="${ehSucumbencia ? 'rp-linha-total' : ''}">${celulas.map((td, i) => {
            const texto = relatorioValorTabelaSemMoeda(td.textContent);
            // Aviso em linha única (honorários não aplicados) ocupa a tabela toda.
            if (td.colSpan > 1) return `<td colspan="${td.colSpan}" class="rp-aviso-linha">${relatorioEscaparHtml(texto)}</td>`;
            return `<td class="${i === 0 ? '' : 'rp-num'} ${i === 4 || i === 8 ? 'rp-forte' : ''}">${relatorioEscaparHtml(texto)}</td>`;
        }).join('')}</tr>`;
    }).join('');
    return `<div class="rp-manter-junto"><h3>${relatorioEscaparHtml(titulo)}</h3>
        <div class="rp-tabela-wrap"><table class="rp-tabela rp-tabela-densa">
            <thead>
                <tr><th rowspan="2">% contratual</th><th colspan="4" class="rp-grupo">Honorários</th><th colspan="4" class="rp-grupo">Parte autora</th><th colspan="2" class="rp-grupo">NME</th></tr>
                <tr>${['Principal', 'Juros', 'SELIC', 'Total', 'Principal', 'Juros', 'SELIC', 'Total', 'Ant.', 'Atual'].map(t => `<th class="rp-num">${t}</th>`).join('')}</tr>
            </thead>
            <tbody>${linhas}</tbody>
        </table><div class="rp-legenda">${RP_VALORES_EM_REAIS}</div></div></div>`;
}

function gerarSecaoRequisitorioRelatorioProfissional(continuaEmNovaPagina = false) {
    // Ajustes exclusivamente de apresentação: não alteram os valores nem o motor do requisitório.
    const temSucumbencia = document.getElementById('temSucumbencia')?.value === 'sim';
    const limite = document.getElementById('limitarAoTeto')?.value === 'nao'
        ? 'Não se aplica'
        : relatorioTextoCampo('limite60SalariosRequisitorio', 'R$ 0,00');

    // O relatório deve respeitar a seleção feita na Guia 7.
    // A interface já oculta o bloco não selecionado; aqui aplicamos a mesma
    // regra ao documento para impedir que dados ocultos reapareçam no relatório.
    const tipoAtual = document.getElementById('tipoRequisitorio')?.value || 'ambos';
    const incluirRpv = tipoAtual === 'rpv' || tipoAtual === 'ambos';
    // Com "RPV / Precatório", vale o que a Guia 7 concluiu: se só o bloco de RPV está
    // disponível, o valor cabe em RPV e a tabela de Precatório não é impressa.
    const blocoVisivel = id => document.getElementById(id)?.classList.contains('hidden') === false;
    const cabeSomenteEmRpv = blocoVisivel('blocoCalculoRpvRequisitorio') && !blocoVisivel('blocoCalculoPrecatorioRequisitorio');
    const incluirPrecatorio = tipoAtual === 'precatorio' || (tipoAtual === 'ambos' && !cabeSomenteEmRpv);

    return rpSecao('Resultado do Requisitório', `
        ${rpCartoes([
            ['Data-base', relatorioTextoCampo('dataBaseRequisitorio', relatorioCampo('dataAtualizacao', '-'))],
            ['Tipo de requisitório', relatorioObterTipoRequisitorio()],
            tipoAtual !== 'precatorio' && ['Salário mínimo', relatorioTextoCampo('salarioMinimoRequisitorio', 'R$ 0,00')],
            tipoAtual !== 'precatorio' && ['Limite de 60 salários mínimos', limite]
        ])}
        ${rpTotais([
            ['Principal da base', relatorioTextoCampo('reqInfoPrincipalBase', 'R$ 0,00')],
            ['Juros da base', relatorioTextoCampo('reqInfoJurosBase', 'R$ 0,00')],
            ['SELIC da base', relatorioTextoCampo('reqInfoSelicBase', 'R$ 0,00')],
            ['Total da base', relatorioTextoCampo('reqInfoTotalBase', 'R$ 0,00')]
        ])}
        ${incluirRpv ? rpTotais([
            ['RPV — principal', relatorioTextoCampo('rpvPrincipalRequisitorio', 'R$ 0,00')],
            ['RPV — juros', relatorioTextoCampo('rpvJurosRequisitorio', 'R$ 0,00')],
            ['RPV — SELIC', relatorioTextoCampo('rpvSelicRequisitorio', 'R$ 0,00')],
            ['RPV — total', relatorioTextoCampo('rpvTotalRequisitorio', 'R$ 0,00')]
        ]) : ''}
        <h3>HONORÁRIOS</h3>
        ${rpCartoes([
            ['Honorários contratuais', rpTextoOpcao('aplicarHonorariosContratuais')],
            ['Sucumbência', rpTextoOpcao('temSucumbencia')],
            ['Base da sucumbência', temSucumbencia ? rpTextoOpcao('criterioSucumbencia') : 'Não se aplica'],
            ['Percentual aplicado', temSucumbencia ? relatorioTextoCampo('percentualAplicadoSucumbencia', '0,00%') : 'Não se aplica']
        ])}
        ${rpDestaque('Valor da sucumbência', relatorioTextoCampo('valorSucumbenciaRequisitorio', 'R$ 0,00'))}
        ${incluirRpv ? gerarTabelaRequisitorioRelatorio('CÁLCULO — RPV', 'tabelaCalculoRpvRequisitorio') : ''}
        ${incluirPrecatorio ? gerarTabelaRequisitorioRelatorio('CÁLCULO — PRECATÓRIO', 'tabelaCalculoPrecatorioRequisitorio') : ''}`, continuaEmNovaPagina);
}

/**
 * Alterações manuais da Guia 4, uma linha por célula editada.
 * Justificativas só entram quando marcadas para constar no relatório; as internas não são impressas.
 */
function obterAlteracoesManuaisParaRelatorio() {
    const editadas = dadosDiferencas?.celulasEditadas || {};
    const beneficios = window.coletarBeneficiosRecebidosSimplificado ? window.coletarBeneficiosRecebidosSimplificado() : [];
    const nomeBeneficio = id => {
        const ben = beneficios.find(b => String(b.id) === String(id));
        return ben?.nb ? `NB ${ben.nb}` : `Benefício ${id}`;
    };
    return Object.keys(editadas).map(chave => {
        const partes = chave.split('|');
        const eh13 = partes[0] === '13';
        const ehDevido = partes[0] === 'devido' || (eh13 && partes.length === 2);
        const comp = eh13 ? `13º/${partes[1]}` : partes[0] === 'devido' ? partes[1] : partes[0];
        const benId = eh13 ? partes[2] : partes[1];
        let original = null; // O valor calculado do 13º não é recomposto aqui.
        if (!eh13) {
            const ben = beneficios.find(b => String(b.id) === String(benId));
            original = ehDevido ? obterValorOriginalDevido(comp) : ben ? obterValorOriginalRecebido(comp, ben.id) : null;
        }
        const just = dadosDiferencas.justificativas?.[comp];
        const justificativa = just && typeof just === 'object' && just.incluirNoRelatorio ? String(just.texto || '').trim() : '';
        return { comp, campo: ehDevido ? 'Benefício devido' : nomeBeneficio(benId), original, utilizado: editadas[chave], justificativa };
    }).sort((a, b) => rpNumeroCompetencia(a.comp) - rpNumeroCompetencia(b.comp));
}

function gerarSecaoInformacoesComplementaresRelatorioProfissional(continuaEmNovaPagina = false) {
    const alteracoes = obterAlteracoesManuaisParaRelatorio();
    const conteudo = alteracoes.length
        ? `<h3>ALTERAÇÕES MANUAIS NO DEMONSTRATIVO DAS DIFERENÇAS</h3>
            ${rpTabela([
                { t: 'Comp.', tipo: 'txt' }, { t: 'Campo', tipo: 'txt' }, { t: 'Valor calculado' }, { t: 'Valor utilizado', forte: true }, { t: 'Justificativa', tipo: 'txt' }
            ], alteracoes.map(a => [a.comp, a.campo, a.original === null ? '-' : relatorioValorMoeda(a.original), relatorioValorMoeda(a.utilizado), a.justificativa || '-']),
            { classe: 'rp-tabela-alteracoes', legenda: RP_VALORES_EM_REAIS })}`
        : rpNota('Não há alterações manuais registradas no demonstrativo das diferenças.');
    return rpSecao('Informações Complementares', conteudo, continuaEmNovaPagina);
}

function gerarRelatorioFinal() {
    atualizarNavegacaoPorTipoAcao();
    const selecoes = obterSelecaoRelatorios();
    const preview = document.getElementById('previewRelatorio');
    if (!preview) return;

    if (!selecoes.length) {
        preview.innerHTML = '<div class="relatorio-placeholder">Nenhuma seção foi selecionada.</div>';
        return;
    }

    const temEvolucao = selecoes.includes('evolucao-devida');
    const temBeneficios = selecoes.includes('beneficios-recebidos');
    const temDiferencas = selecoes.includes('diferencas');
    const temAtualizacao = selecoes.includes('atualizacao');
    const tipoRequisitorioSelecionado = document.getElementById('tipoRequisitorio')?.value || 'ambos';
    // A seção de renúncia trata exclusivamente da lógica de RPV. Quando a
    // Guia 7 estiver configurada somente como Precatório, ela não deve
    // aparecer em nenhum modelo de relatório.
    const temRenuncia = selecoes.includes('renuncia') && tipoRequisitorioSelecionado !== 'precatorio';
    const temRequisitorio = selecoes.includes('requisitorio');
    const temComplementares = selecoes.includes('relatorios');

    const resumo = gerarResumoRelatorioProfissional({ temDiferencas, temAtualizacao, temRenuncia, temRequisitorio });
    let html = montarCabecalhoRelatorioProfissional() + resumo;

    // Guia 3 em nova página quando a Guia 2 também estiver selecionada (Padrão Oficial, item 7).
    if (temEvolucao) html += gerarSecaoEvolucaoRelatorioProfissional();
    if (temBeneficios) html += gerarSecaoBeneficiosRecebidosRelatorioProfissional(temEvolucao);
    if (temDiferencas) html += gerarSecaoDiferencasRelatorioProfissional();
    if (temAtualizacao) html += gerarSecaoAtualizacaoRelatorioProfissional(temEvolucao || temBeneficios || temDiferencas);
    if (temRenuncia) html += gerarSecaoRenunciaRelatorioProfissional(temAtualizacao);
    if (temRequisitorio) html += gerarSecaoRequisitorioRelatorioProfissional(temAtualizacao || temRenuncia);
    if (temComplementares) html += gerarSecaoInformacoesComplementaresRelatorioProfissional();

    preview.className = 'rp-doc';
    preview.innerHTML = html;
    preview.querySelectorAll(':scope > section.rp-secao > h2').forEach((h2, i) => {
        h2.textContent = `${i + 1}. ${h2.textContent}`;
    });
    aplicarContainersRecolhiveisRelatorio(preview);
}

function aplicarContainersRecolhiveisRelatorio(preview) {
    if (!preview) return;
    // Na tela, o título da seção também abre e fecha o conteúdo. Na impressão o recurso é removido.
    preview.querySelectorAll(':scope > section.rp-secao').forEach(secao => {
        const details = document.createElement('details');
        details.className = 'rp-recolhivel';
        details.open = true;
        const summary = document.createElement('summary');
        summary.textContent = secao.querySelector(':scope > h2')?.textContent || 'Seção do relatório';
        details.appendChild(summary);
        secao.replaceWith(details);
        details.appendChild(secao);
    });
}

let modeloVisualRelatorioSelecionado = 'padrao';

// ---------------------------------------------------------------------
// Terceiro modelo: Demonstrativo de Liquidação (A4 paisagem).
// Trabalha sobre a cópia do relatório preparada para impressão: reorganiza o que
// já foi gerado, sem ler nem alterar os motores e sem tocar nos outros modelos.
// ---------------------------------------------------------------------
const RP_CHAVE_TIMBRE = 'contadjus.relatorio.timbre';

function rpLerTimbre() {
    try {
        const valor = localStorage.getItem(RP_CHAVE_TIMBRE) || '';
        return /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(valor) ? valor : '';
    } catch (e) {
        return '';
    }
}

// O timbre fica somente neste navegador; não é publicado com o sistema.
async function rpGuardarTimbre(arquivo) {
    const url = URL.createObjectURL(arquivo);
    try {
        const img = new Image();
        img.src = url;
        await img.decode();
        const escala = Math.min(1, 1600 / img.naturalWidth);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.naturalWidth * escala));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * escala));
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        localStorage.setItem(RP_CHAVE_TIMBRE, canvas.toDataURL('image/png'));
        return '';
    } catch (e) {
        return 'Não foi possível usar esta imagem. Escolha um arquivo PNG ou JPG menor.';
    } finally {
        URL.revokeObjectURL(url);
    }
}

function instalarOpcaoModeloLiquidacao(modal) {
    if (modal.querySelector('input[name="modeloVisualRelatorio"][value="liquidacao"]')) return;
    const opcoes = modal.querySelectorAll('.modelo-relatorio-opcao');
    const ultima = opcoes[opcoes.length - 1];
    if (!ultima) return;
    ultima.insertAdjacentHTML('afterend', `
        <label class="modelo-relatorio-opcao">
            <input type="radio" name="modeloVisualRelatorio" value="liquidacao">
            <span><strong>Demonstrativo de Liquidação</strong><small>Folha A4 deitada, em preto e cinza, com memórias resumidas e totalizador no final.</small></span>
        </label>
        <div class="rp-timbre-opcoes" hidden>
            <img alt="Timbre escolhido" hidden>
            <button type="button" class="relatorio-btn relatorio-btn-secundario" data-acao="escolher">Escolher timbre</button>
            <button type="button" class="relatorio-btn relatorio-btn-secundario" data-acao="remover" hidden>Remover timbre</button>
            <input type="file" accept="image/png,image/jpeg" hidden>
            <span role="status"></span>
        </div>`);
    const painel = modal.querySelector('.rp-timbre-opcoes');
    const arquivo = painel.querySelector('input[type="file"]');
    const remover = painel.querySelector('[data-acao="remover"]');
    const escolher = painel.querySelector('[data-acao="escolher"]');
    const miniatura = painel.querySelector('img');
    const status = painel.querySelector('[role="status"]');
    const atualizar = (mensagem = '') => {
        const timbre = rpLerTimbre();
        miniatura.hidden = remover.hidden = !timbre;
        if (timbre) miniatura.src = timbre; else miniatura.removeAttribute('src');
        escolher.textContent = timbre ? 'Trocar timbre' : 'Escolher timbre';
        status.textContent = mensagem || (timbre ? '' : 'Opcional. A imagem fica salva só neste navegador.');
    };
    escolher.addEventListener('click', () => arquivo.click());
    arquivo.addEventListener('change', async () => {
        if (arquivo.files[0]) atualizar(await rpGuardarTimbre(arquivo.files[0]));
        arquivo.value = '';
    });
    remover.addEventListener('click', () => {
        try { localStorage.removeItem(RP_CHAVE_TIMBRE); } catch (e) { /* armazenamento indisponível */ }
        atualizar();
    });
    modal.addEventListener('change', e => {
        if (e.target.name === 'modeloVisualRelatorio') painel.hidden = e.target.value !== 'liquidacao';
    });
    atualizar();
}

function montarCabecalhoLiquidacao() {
    const previdenciaria = (document.getElementById('tipoAcao')?.value || 'previdenciaria') === 'previdenciaria';
    const timbre = rpLerTimbre();
    const campos = [
        ['Processo', relatorioCampo('processo', 'Não informado')],
        ['Data-base', relatorioCampo('dataAtualizacao', 'Não informado')],
        ['Parte autora', relatorioCampo('autor', 'Não informado')],
        ['Réu(s)', relatorioCampo('reu', 'Não informado')],
        ['Juízo', relatorioCampo('vara')],
        ['Data do cálculo', relatorioCampo('dataCalculo')],
        ['Ajuizamento', relatorioCampo('dataAjuizamento')],
        ['Tipo de ação', rpTextoOpcao('tipoAcao', '')]
    ].filter(([, valor]) => valor);
    return `<div class="rp-liq-cabecalho">
            ${timbre ? `<img class="rp-timbre" alt="Timbre" src="${timbre}">` : ''}
            <div class="rp-liq-titulo">Demonstrativo de liquidação ${previdenciaria ? 'previdenciária' : 'cível'}</div>
            <div class="rp-liq-subtitulo">Memórias resumidas e totalização · Documento para conferência técnica</div>
        </div>
        <div class="rp-liq-identificacao">${campos.map(([rotulo, valor]) =>
            `<div><b>${relatorioEscaparHtml(rotulo)}:</b> ${relatorioEscaparHtml(valor)}</div>`).join('')}</div>`;
}

function aplicarModeloLiquidacao(portal) {
    portal.classList.add('rp-liquidacao');
    const textoDe = el => String(el?.textContent ?? '').replace(/\s+/g, ' ').trim();
    const numero = t => Number(String(t).replace(/[^\d,-]/g, '').replace(',', '.')) || 0;

    const temp = document.createElement('div');
    temp.innerHTML = montarCabecalhoLiquidacao();
    portal.querySelector('.rp-identificacao')?.remove();
    portal.querySelector('.rp-cabecalho')?.replaceWith(...temp.childNodes);

    // As memórias seguem em sequência, sem forçar página nova por seção.
    portal.querySelectorAll('.rp-nova-pagina').forEach(el => el.classList.remove('rp-nova-pagina'));
    portal.querySelectorAll('section.rp-secao > h2').forEach(h2 => {
        h2.textContent = textoDe(h2).replace(/^\d+\.\s*/, '').replace(/^Resultado d[aoe]s? /, 'Memória resumida — ');
    });
    portal.querySelectorAll('h3').forEach(h3 => {
        const t = textoDe(h3).toLowerCase().replace(/\brpv\b/g, 'RPV');
        h3.textContent = t.charAt(0).toUpperCase() + t.slice(1);
    });

    const atualizacao = portal.querySelector('.rp-sec-atualizacao');
    if (atualizacao) {
        // Critérios em texto corrido, depois da tabela.
        const criterios = atualizacao.querySelector('.rp-tabela-criterios');
        const grupos = [];
        criterios?.querySelectorAll('tbody tr').forEach(tr => {
            const [rubrica, indice, vigencia] = Array.from(tr.cells).map(textoDe);
            if (rubrica) grupos.push([rubrica, []]);
            grupos[grupos.length - 1]?.[1].push(`${indice} de ${vigencia}`.replace(/^(.*) de (\S+) em diante$/, '$1 de $2 em diante'));
        });

        // Colunas do demonstrativo a partir da memória já formatada:
        // 0 comp., 1 original, 2 coeficiente, 3 corrigido, 6 % juros total, 7 juros, 8 % SELIC, 9 SELIC, 10 total.
        const memoria = atualizacao.querySelector('.rp-tabela-densa');
        if (memoria) {
            const converter = tr => {
                const c = Array.from(tr.cells).map(textoDe);
                return [c[0], c[1], c[2], relatorioValorMoeda(numero(c[3]) - numero(c[1])), c[3], c[6], c[7], c[8], c[9], c[10]];
            };
            const linhas = Array.from(memoria.tBodies[0].rows);
            const total = linhas.find(tr => tr.classList.contains('rp-linha-total'));
            temp.innerHTML = rpTabela([
                { t: 'Competência', tipo: 'txt' }, { t: 'Principal' }, { t: 'Fator correção' }, { t: 'Correção (R$)' }, { t: 'Valor atualizado' },
                { t: 'Juros mora (%)' }, { t: 'Juros mora (R$)' }, { t: 'SELIC (%)' }, { t: 'SELIC (R$)' }, { t: 'Total', forte: true }
            ], linhas.filter(tr => tr !== total).map(converter), { total: total ? converter(total) : null, legenda: RP_VALORES_EM_REAIS })
            + (grupos.length ? `<div class="rp-criterios-texto">${grupos.map(([rubrica, itens]) =>
                `<p><b>${relatorioEscaparHtml(rubrica)}:</b> ${relatorioEscaparHtml(itens.join('; '))}</p>`).join('')}</div>` : '');
            memoria.closest('.rp-tabela-wrap').replaceWith(...temp.childNodes);
            if (criterios) {
                const wrap = criterios.closest('.rp-tabela-wrap');
                wrap.previousElementSibling?.remove();
                wrap.remove();
            }
        }
    }

    // O resumo de abertura dos outros modelos passa a ser o totalizador, no fim.
    const resumo = portal.querySelector('.rp-resumo');
    if (resumo) {
        const linhas = Array.from(resumo.querySelectorAll('.rp-tabela-resumo tr')).map(tr => Array.from(tr.cells).map(textoDe));
        const destaque = [textoDe(resumo.querySelector('.rp-destaque span')), textoDe(resumo.querySelector('.rp-destaque strong'))];
        resumo.classList.remove('rp-resumo');
        resumo.classList.add('rp-manter-junto');
        resumo.innerHTML = `<h2>Memória do totalizador</h2>${rpCartoes(linhas)}${rpDestaque(destaque[0], destaque[1])}`;
        portal.appendChild(resumo);
    }
    portal.insertAdjacentHTML('beforeend', '<div class="rp-encerramento">ContadJus · Demonstrativo gerado a partir dos dados e critérios registrados no sistema.</div>');
}

function abrirModalModeloRelatorio() {
    const preview = document.getElementById('previewRelatorio');
    if (!preview || preview.querySelector('.relatorio-placeholder')) {
        gerarRelatorioFinal();
    }
    const modal = document.getElementById('modalModeloRelatorio');
    if (!modal) return;
    instalarOpcaoModeloLiquidacao(modal);
    const radio = modal.querySelector(`input[name="modeloVisualRelatorio"][value="${modeloVisualRelatorioSelecionado}"]`);
    if (radio) radio.checked = true;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-relatorio-aberto');
}

function fecharModalModeloRelatorio() {
    const modal = document.getElementById('modalModeloRelatorio');
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-relatorio-aberto');
}

function confirmarModeloRelatorioEImprimir() {
    const radio = document.querySelector('input[name="modeloVisualRelatorio"]:checked');
    modeloVisualRelatorioSelecionado = radio?.value || 'padrao';
    fecharModalModeloRelatorio();
    imprimirRelatorioProfissional(modeloVisualRelatorioSelecionado);
}

/**
 * Rodapé e cabeçalho corridos do PDF (Chrome e Edge atuais).
 * Navegadores sem suporte a caixas de margem imprimem o documento sem essas linhas.
 */
function rpCssPaginaImpressao(modelo) {
    const liquidacao = modelo === 'liquidacao';
    const css = texto => `"${String(texto).replace(/[\\"<>\n\r]/g, ' ')}"`;
    const processo = relatorioCampo('processo');
    const destaque = liquidacao ? '#777' : modelo === 'calculo-jus' ? '#b06447' : '#00a8b5';
    const base = `font: 7pt Arial, Helvetica, sans-serif; color: #475569;`;
    const rodape = `${base} border-top: 0.75pt solid ${destaque}; padding-top: 2mm; vertical-align: top;`;
    const instituicao = liquidacao ? 'Demonstrativo de liquidação' : modelo === 'calculo-jus' ? 'Relatório de Cálculo Judicial' : 'ContadJus • Liquidação de Sentenças e Cálculos Judiciais';
    return `@page {
        size: A4 ${liquidacao ? 'landscape' : 'portrait'}; margin: 15mm 12mm 17mm;
        @top-right { ${base} vertical-align: middle; content: ${css(processo ? `Processo nº ${processo}` : '')}; }
        @bottom-left { ${rodape} text-align: left; width: 70%; content: ${css(instituicao)}; }
        @bottom-right { ${rodape} text-align: right; width: 30%; content: "Página " counter(page) " de " counter(pages); }
    }
    @page :first { margin-top: 10mm; @top-right { content: ""; } }`;
}

function imprimirRelatorioProfissional(modelo = modeloVisualRelatorioSelecionado) {
    const preview = document.getElementById('previewRelatorio');
    if (!preview || preview.querySelector('.relatorio-placeholder')) {
        gerarRelatorioFinal();
    }
    const atual = document.getElementById('previewRelatorio');
    if (!atual) return;
    document.getElementById('relatorioProPortal')?.remove();
    const portal = document.createElement('div');
    portal.id = 'relatorioProPortal';
    portal.className = 'rp-doc';
    portal.innerHTML = atual.innerHTML;
    portal.querySelectorAll('details.rp-recolhivel').forEach(details => {
        details.replaceWith(details.querySelector('section.rp-secao'));
    });

    if (modelo === 'calculo-jus') {
        portal.classList.add('rp-calculo-jus');
        const temp = document.createElement('div');
        temp.innerHTML = montarCabecalhoRelatorioProfissional('calculo-jus');
        portal.querySelector('.rp-cabecalho')?.replaceWith(temp.querySelector('.rp-cabecalho'));
    }

    if (modelo === 'liquidacao') aplicarModeloLiquidacao(portal);

    const estiloPagina = document.createElement('style');
    estiloPagina.textContent = rpCssPaginaImpressao(modelo);
    portal.prepend(estiloPagina);

    document.body.appendChild(portal);
    const imprimir = () => {
        window.print();
        setTimeout(() => portal.remove(), 1000);
    };
    const timbre = portal.querySelector('.rp-timbre');
    if (timbre) timbre.decode().then(imprimir, imprimir); // imagem pronta antes de abrir a impressão
    else imprimir();
}

// Atualiza a disponibilidade sem interferir nos cálculos.
document.addEventListener('DOMContentLoaded', () => {
    atualizarNavegacaoPorTipoAcao();
    atualizarLetreiroIndices();
});

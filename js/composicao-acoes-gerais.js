// =====================================================================
// CONTADJUS 2.0A — COMPOSIÇÃO DAS PARCELAS (AÇÕES CONDENATÓRIAS)
// Isolado do motor previdenciário.
// =====================================================================

// Tipos de ação que preenchem a Guia 4 pela composição das parcelas.
function tipoUsaComposicao(tipo = document.getElementById('tipoAcao')?.value) {
    return tipo === 'condenatoria' || tipo === 'tributaria';
}

(function () {
    const MAX_COLUNAS = 6;
    let estado = {
        colunas: [{ id: 'valor-1', nome: 'Valor', tipo: 'credito' }],
        linhas: [{ competencia: '', valores: { 'valor-1': '' }, fontes: { 'valor-1': null } }]
    };
    let faixasLote = [{ id: novoId('faixa'), de: '', ate: '', colunaId: 'valor-1', valor: '' }];
    let linhasSelecionadas = new Set();
    let selecaoAnchor = null;
    let selecaoArrastando = false;

    function novoId(prefixo) {
        return prefixo + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
    }

    function parseNumero(valor) {
        if (typeof valor === 'number') return isFinite(valor) ? valor : 0;
        let s = String(valor ?? '').trim().replace(/\u2212/g, '-');
        if (!s) return 0;
        // Negativo contábil: (200,00) e 200,00-
        const negativo = /\(.*\d.*\)/.test(s) || /^[^\d]*-/.test(s) || /\d\s*-$/.test(s);
        s = s.replace(/[^0-9.,]/g, '').replace(/^[.,]+(?=\d+[.,])|[.,]+$/g, '');
        const virgula = s.lastIndexOf(',');
        const ponto = s.lastIndexOf('.');
        if (virgula >= 0 && ponto >= 0) {
            // Com os dois sinais, o último é o decimal: 1.234,56 e 1,234.56
            s = virgula > ponto ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
        } else if (virgula >= 0) {
            s = s.replace(',', '.');
        } else if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(s)) {
            // Só ponto, em grupos de três algarismos: milhar (1.234 = 1234)
            s = s.replace(/\./g, '');
        }
        const n = Number(s);
        if (!isFinite(n)) return 0;
        return negativo ? -n : n;
    }

    function formatarMoeda(valor) {
        return Number(valor || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    function valorLinha(linha) {
        return estado.colunas.reduce((total, coluna) => {
            const valor = parseNumero(linha.valores?.[coluna.id]);
            return total + (coluna.tipo === 'debito' ? -valor : valor);
        }, 0);
    }

    // Diz se a linha entra na conta e, se não entra, por quê.
    function situacaoLinha(linha, termoNumero) {
        if (!String(linha.competencia || '').trim()) return 'sem-competencia';
        const n = competenciaParaNumero(linha.competencia);
        if (n === null) return 'invalida';
        return termoNumero !== null && n < termoNumero ? 'anterior' : 'considerada';
    }

    function obterTermoNumero() {
        return competenciaParaNumero(document.getElementById('termoInicialDiferencas')?.value || '');
    }

    function resumirSituacao() {
        const termo = obterTermoNumero();
        const grupos = {};
        ['considerada', 'anterior', 'sem-competencia', 'invalida'].forEach(g => { grupos[g] = { quantidade: 0, total: 0 }; });
        estado.linhas.forEach(linha => {
            const valor = Number(valorLinha(linha).toFixed(2));
            if (valor === 0) return;
            const grupo = grupos[situacaoLinha(linha, termo)];
            grupo.quantidade++;
            grupo.total += valor;
        });
        return grupos;
    }

    // Primeira competência com valor. É o termo automático quando a prescrição
    // não se aplica (ver calcularTermoInicial, em app.js).
    function primeiraCompetencia() {
        let menor = null;
        estado.linhas.forEach(linha => {
            const n = competenciaParaNumero(linha.competencia);
            if (n === null || Number(valorLinha(linha).toFixed(2)) === 0) return;
            if (menor === null || n < menor) menor = n;
        });
        if (menor === null) return '';
        return `${String((menor % 12) + 1).padStart(2, '0')}/${Math.floor(menor / 12)}`;
    }

    function acompanharTermoSemPrescricao() {
        if (!tipoUsaComposicao()) return;
        if (document.getElementById('aplicarPrescricao')?.value !== 'nao') return;
        if (typeof calcularTermoInicial === 'function') calcularTermoInicial();
    }

    function colunaTemValor(id) {
        return estado.linhas.some(linha => String(linha.valores?.[id] ?? '').trim() !== '');
    }

    function obterTermoInicialInfo() {
        const termo = normalizarCompetencia(document.getElementById('termoInicialDiferencas')?.value || '');
        const tipo = document.getElementById('tipoAcao')?.value || '';
        const aplicar = document.getElementById('aplicarPrescricao')?.value === 'sim';
        const prazo = parseInt(document.getElementById('prazoPrescricional')?.value, 10) || 5;
        const ajuizamento = document.getElementById('dataAjuizamento')?.value || '';
        const origemManual = typeof termoInicialManual !== 'undefined' && termoInicialManual;
        return { termo, tipo, aplicar, prazo, ajuizamento, origemManual };
    }

    function atualizarPainelTermoInicial() {
        const painel = document.getElementById('cagTermoInicialPainel');
        if (!painel) return;
        const info = obterTermoInicialInfo();
        if (!tipoUsaComposicao(info.tipo)) {
            painel.classList.add('hidden');
            return;
        }
        painel.classList.remove('hidden');
        const termoEl = painel.querySelector('[data-cag-termo]');
        const criterioEl = painel.querySelector('[data-cag-criterio]');
        const avisoEl = painel.querySelector('[data-cag-aviso]');
        if (termoEl) termoEl.textContent = info.termo || 'Não definido';
        if (criterioEl) {
            if (info.origemManual) {
                criterioEl.textContent = 'Termo informado manualmente para este caso específico.';
            } else if (info.aplicar && info.ajuizamento) {
                criterioEl.textContent = `Prescrição de ${info.prazo} anos, considerada a partir do ajuizamento (${info.ajuizamento}).`;
            } else if (!info.aplicar) {
                criterioEl.textContent = 'Prescrição não aplicada: o termo acompanha a primeira competência informada.';
            } else {
                criterioEl.textContent = 'Informe o ajuizamento na Guia 1 para calcular o termo automaticamente.';
            }
        }
        if (avisoEl) avisoEl.textContent = !info.aplicar && !info.origemManual
            ? 'Todas as competências informadas entram na atualização e no relatório das diferenças.'
            : info.termo
            ? `As competências anteriores a ${info.termo} permanecem disponíveis para conferência, mas serão desconsideradas na atualização e no relatório das diferenças.`
            : 'Defina o termo inicial na Guia 1 para que o sistema aplique o limite das diferenças.';
        atualizarResumo();
    }

    function renderizar() {
        const container = document.getElementById('composicaoAcoesGerais');
        if (!container) return;
        atualizarPainelTermoInicial();
        const tabela = container.querySelector('#tabelaComposicaoAcoesGerais');
        if (!tabela) return;
        const thead = tabela.querySelector('thead');
        const tbody = tabela.querySelector('tbody');

        const selecionadasValidas = new Set([...linhasSelecionadas].filter(i => Number.isInteger(i) && i >= 0 && i < estado.linhas.length));
        linhasSelecionadas = selecionadasValidas;
        const todasSelecionadas = estado.linhas.length > 0 && linhasSelecionadas.size === estado.linhas.length;
        thead.innerHTML = `
            <tr>
                <th class="cag-th cag-select-col" title="Selecionar todas as competências">
                    <input type="checkbox" class="cag-select-all" ${todasSelecionadas ? 'checked' : ''} aria-label="Selecionar todas as competências">
                </th>
                <th class="cag-th cag-comp-col">${document.getElementById('tipoAcao')?.value === 'tributaria' ? 'Mês do recolhimento' : 'Competência'}</th>
                ${estado.colunas.map(col => `
                    <th class="cag-th cag-value-col">
                        <div class="cag-header-editor">
                            <input class="cag-column-name" data-col-id="${col.id}" value="${escapeHtml(col.nome)}" title="Clique para mudar o nome da coluna" aria-label="Nome da coluna">
                            <button type="button" class="cag-column-edit" title="Mudar o nome da coluna" aria-label="Mudar o nome da coluna">✎</button>
                            <select class="cag-column-type" data-col-id="${col.id}" title="Crédito soma no total devido; débito subtrai" aria-label="Tipo da coluna">
                                <option value="credito" ${col.tipo === 'credito' ? 'selected' : ''}>Crédito (+)</option>
                                <option value="debito" ${col.tipo === 'debito' ? 'selected' : ''}>Débito (−)</option>
                            </select>
                            ${estado.colunas.length > 1 ? `<button type="button" class="cag-remove-col" data-col-id="${col.id}" title="Excluir coluna" aria-label="Excluir coluna">×</button>` : ''}
                        </div>
                    </th>`).join('')}
                <th class="cag-th cag-total-col">Total devido</th>
                <th class="cag-th cag-row-actions-col"></th>
            </tr>`;

        tbody.innerHTML = estado.linhas.map((linha, idx) => `
            <tr data-row-index="${idx}">
                <td class="cag-td cag-select-col">
                    <input type="checkbox" class="cag-row-select" data-row="${idx}" ${linhasSelecionadas.has(idx) ? 'checked' : ''} aria-label="Selecionar competência ${escapeHtml(linha.competencia || idx + 1)}">
                </td>
                <td class="cag-td cag-comp-col">
                    <input class="cag-cell cag-competencia" value="${escapeHtml(linha.competencia || '')}" placeholder="MM/AAAA" maxlength="8" title="MM/AAAA. Para o 13º, use 13º/AAAA" data-row="${idx}">
                </td>
                ${estado.colunas.map(col => `
                    <td class="cag-td cag-value-col">
                        <input class="cag-cell cag-valor ${col.tipo === 'debito' ? 'cag-cell-debito' : 'cag-cell-credito'}" inputmode="decimal" value="${escapeHtml(linha.valores?.[col.id] ?? '')}" placeholder="0,00" data-row="${idx}" data-col-id="${col.id}">
                    </td>`).join('')}
                <td class="cag-td cag-total-col cag-total-cell">R$ ${formatarMoeda(valorLinha(linha))}</td>
                <td class="cag-td cag-row-actions-col">
                    <button type="button" class="cag-remove-row" data-row="${idx}" title="Excluir esta competência" aria-label="Excluir esta competência">×</button>
                </td>
            </tr>`).join('');

        atualizarResumo();
        atualizarControlesSelecao();
    }

    function atualizarResumo() {
        const el = document.getElementById('cagResumo');
        if (!el) return;
        const situacao = resumirSituacao();
        const preenchidas = estado.linhas.filter(l => l.competencia || estado.colunas.some(c => String(l.valores?.[c.id] ?? '').trim() !== '')).length;
        el.textContent = `${preenchidas} competência(s) • ${estado.colunas.length}/6 colunas • Total considerado `;
        const totalEl = document.createElement('strong');
        totalEl.textContent = `R$ ${formatarMoeda(situacao.considerada.total)}`;
        el.appendChild(totalEl);

        const motivos = [
            ['anterior', 'anterior(es) ao termo inicial'],
            ['sem-competencia', 'sem competência'],
            ['invalida', 'com competência inválida, corrija para calcular']
        ].filter(([g]) => situacao[g].quantidade > 0);
        if (motivos.length) {
            const fora = document.createElement('span');
            fora.id = 'cagForaDaConta';
            fora.style.cssText = 'display:block;color:#b91c1c;font-weight:600;';
            fora.textContent = 'Fora da conta: ' + motivos.map(([g, texto]) =>
                `R$ ${formatarMoeda(situacao[g].total)} (${situacao[g].quantidade} linha(s) ${texto})`).join(' • ');
            el.appendChild(fora);
        }
    }

    let notificacaoPendente = null;
    function notificarAlteracaoGuia4() {
        clearTimeout(notificacaoPendente);
        notificacaoPendente = setTimeout(() => {
            acompanharTermoSemPrescricao();
            document.dispatchEvent(new CustomEvent('contadjus:guia4-composicao-alterada'));
        }, 120);
    }

    function atualizarLinha(rowIndex) {
        const tr = document.querySelector(`#tabelaComposicaoAcoesGerais tbody tr[data-row-index="${rowIndex}"]`);
        if (!tr) return;
        const celula = tr.querySelector('.cag-total-cell');
        if (celula) celula.textContent = 'R$ ' + formatarMoeda(valorLinha(estado.linhas[rowIndex]));
        atualizarResumo();
    }

    function escapeHtml(v) {
        return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
    }

    function formatarCompetenciaDigitada(valor) {
        const original = String(valor ?? '');
        const texto = original.trim();
        if (!texto) return '';
        // Permite digitar apenas 6 números: 012024 → 01/2024.
        // Se já houver letras ou separador, preserva o conteúdo para permitir
        // formatos como jan/24 na importação/edição.
        const digitos = texto.replace(/\D/g, '');
        // 13/2023, 132023 e 13º/2023 são o 13º salário do ano.
        if (/^13\d{4}$/.test(digitos) && !/[a-z]/i.test(texto)) return '13º/' + digitos.slice(2);
        if (/^\d{6}$/.test(texto)) return texto.slice(0, 2) + '/' + texto.slice(2);
        if (/^\d{6}$/.test(digitos) && !/[a-z]/i.test(texto)) return digitos.slice(0, 2) + '/' + digitos.slice(2);
        return texto;
    }

    function adicionarLinha() {
        const valores = {};
        estado.colunas.forEach(col => valores[col.id] = '');
        const fontes = {}; estado.colunas.forEach(col => fontes[col.id] = null);
        estado.linhas.push({ competencia: '', valores, fontes });
        renderizar();
        notificarAlteracaoGuia4();
        const inputs = document.querySelectorAll('#tabelaComposicaoAcoesGerais .cag-competencia');
        inputs[inputs.length - 1]?.focus();
    }

    function removerLinha() {
        if (estado.linhas.length <= 1) {
            estado.linhas[0] = { competencia: '', valores: Object.fromEntries(estado.colunas.map(c => [c.id, ''])), fontes: Object.fromEntries(estado.colunas.map(c => [c.id, null])) };
        } else {
            estado.linhas.pop();
        }
        renderizar();
        notificarAlteracaoGuia4();
    }

    function removerLinhaIndividual(idx) {
        if (!Number.isInteger(idx) || idx < 0 || idx >= estado.linhas.length) return;
        estado.linhas.splice(idx, 1);
        linhasSelecionadas = new Set([...linhasSelecionadas].filter(i => i !== idx).map(i => i > idx ? i - 1 : i));
        if (selecaoAnchor === idx) selecaoAnchor = null;
        else if (selecaoAnchor !== null && selecaoAnchor > idx) selecaoAnchor--;
        if (!estado.linhas.length) {
            estado.linhas.push({ competencia: '', valores: Object.fromEntries(estado.colunas.map(c => [c.id, ''])), fontes: Object.fromEntries(estado.colunas.map(c => [c.id, null])) });
        }
        renderizar();
        notificarAlteracaoGuia4();
    }

    function removerLinhasSelecionadas() {
        const indices = [...linhasSelecionadas].filter(i => i >= 0 && i < estado.linhas.length).sort((a, b) => b - a);
        if (!indices.length) return;
        const temDados = indices.some(i => {
            const l = estado.linhas[i];
            return String(l.competencia || '').trim() || estado.colunas.some(c => String(l.valores?.[c.id] ?? '').trim() !== '');
        });
        const mensagem = indices.length === 1 ? 'Excluir a competência selecionada?' : `Excluir as ${indices.length} competências selecionadas?`;
        if (temDados && !confirm(mensagem + '\n\nOs dados dessas linhas serão removidos da composição.')) return;
        indices.forEach(i => estado.linhas.splice(i, 1));
        linhasSelecionadas.clear();
        selecaoAnchor = null;
        if (!estado.linhas.length) {
            estado.linhas.push({ competencia: '', valores: Object.fromEntries(estado.colunas.map(c => [c.id, ''])), fontes: Object.fromEntries(estado.colunas.map(c => [c.id, null])) });
        }
        renderizar();
        notificarAlteracaoGuia4();
    }

    function adicionarColuna() {
        if (estado.colunas.length >= MAX_COLUNAS) {
            alert('O limite é de 6 colunas de composição.');
            return;
        }
        const id = novoId('valor');
        estado.colunas.push({ id, nome: `Valor ${estado.colunas.length + 1}`, tipo: 'credito' });
        estado.linhas.forEach(linha => { linha.valores[id] = ''; if (!linha.fontes) linha.fontes = {}; linha.fontes[id] = null; });
        renderizar();
        renderizarFaixasLote();
        notificarAlteracaoGuia4();
    }

    function removerColuna(id) {
        if (estado.colunas.length <= 1) {
            alert('A tabela precisa manter pelo menos uma coluna de composição.');
            return;
        }
        estado.colunas = estado.colunas.filter(col => col.id !== id);
        estado.linhas.forEach(linha => { if (linha.valores) delete linha.valores[id]; if (linha.fontes) delete linha.fontes[id]; });
        faixasLote.forEach(faixa => { if (faixa.colunaId === id) faixa.colunaId = estado.colunas[0]?.id || ''; });
        renderizar();
        renderizarFaixasLote();
        notificarAlteracaoGuia4();
    }

    function obterDados() {
        return JSON.parse(JSON.stringify(estado));
    }

    function definirDados(dados) {
        if (!dados || !Array.isArray(dados.colunas) || !Array.isArray(dados.linhas) || !dados.colunas.length) return;
        const colunas = dados.colunas.slice(0, MAX_COLUNAS).map((c, i) => ({
            id: c.id || novoId('valor'),
            nome: c.nome || `Valor ${i + 1}`,
            tipo: c.tipo === 'debito' ? 'debito' : 'credito'
        }));
        const ids = new Set(colunas.map(c => c.id));
        const linhas = dados.linhas.map(l => ({
            competencia: l.competencia || '',
            valores: Object.fromEntries(colunas.map(c => [c.id, ids.has(c.id) ? (l.valores?.[c.id] ?? '') : ''])),
            fontes: Object.fromEntries(colunas.map(c => [c.id, l.fontes?.[c.id] ?? null]))
        }));
        estado = { colunas, linhas: linhas.length ? linhas : [{ competencia: '', valores: Object.fromEntries(colunas.map(c => [c.id, ''])) }] };
        linhasSelecionadas.clear();
        faixasLote = [{ id: novoId('faixa'), de: '', ate: '', colunaId: colunas[0].id, valor: '' }];
        acompanharTermoSemPrescricao();
        renderizar();
        renderizarFaixasLote();
    }

    function coletarParaAtualizacao() {
        acompanharTermoSemPrescricao();
        const termoNumero = obterTermoNumero();
        return estado.linhas.map(linha => ({
            // Competência não reconhecida segue entre aspas: a Guia 5 recusa o
            // cálculo e mostra qual é, em vez de calcular a parcela sem correção.
            competencia: normalizarCompetencia(linha.competencia) ||
                (String(linha.competencia || '').trim() ? `“${String(linha.competencia).trim()}”` : ''),
            diferenca: Number(valorLinha(linha).toFixed(2))
        })).filter(item => {
            if (!item.competencia || item.diferenca === 0) return false;
            const compNumero = competenciaParaNumero(item.competencia);
            // O termo inicial é o limite mínimo das diferenças.
            // A composição permanece visível para conferência, mas parcelas anteriores
            // não são encaminhadas à atualização.
            return termoNumero === null || compNumero === null || compNumero >= termoNumero;
        });
    }

    function obterLinhasElegiveisParaCalculo() {
        const termoNumero = obterTermoNumero();
        return estado.linhas.filter(linha => situacaoLinha(linha, termoNumero) === 'considerada');
    }

    function normalizarCompetencia(valor) {
        let s = String(valor ?? '').trim().toLowerCase();
        if (!s) return null;

        // 13º salário: 13º/2023, 13/2023, 13o/23, 13º salário/2023, 13º 2023.
        let m = s.match(/^13\s*[ºª°oa]?\s*(?:sal[aá]rio)?\s*(?:[\/\-]|\s)\s*(\d{4}|\d{2})$/);
        if (m) {
            const ano = m[1].length === 2 ? Number(m[1]) + (Number(m[1]) >= 50 ? 1900 : 2000) : Number(m[1]);
            return `13º/${ano}`;
        }

        // Formatos numéricos comuns: MM/AAAA, MM/AA, MM-AAAA, MM-AA.
        m = s.match(/^(\d{1,2})\s*[\/\-]\s*(\d{2}|\d{4})$/);
        if (m) {
            const mes = Number(m[1]);
            let ano = Number(m[2]);
            if (mes < 1 || mes > 12) return null;
            if (String(m[2]).length === 2) ano += ano >= 50 ? 1900 : 2000;
            return `${String(mes).padStart(2, '0')}/${ano}`;
        }

        // Datas completas eventualmente copiadas do Excel.
        m = s.match(/^(\d{1,2})\s*[\/\-]\s*(\d{1,2})\s*[\/\-]\s*(\d{2}|\d{4})$/);
        if (m) {
            const mes = Number(m[2]);
            let ano = Number(m[3]);
            if (mes < 1 || mes > 12) return null;
            if (String(m[3]).length === 2) ano += ano >= 50 ? 1900 : 2000;
            return `${String(mes).padStart(2, '0')}/${ano}`;
        }

        // Meses abreviados em português, como "jan/18", "fev/2019", etc.
        const meses = {
            jan: 1, janeiro: 1, fev: 2, fevereiro: 2, mar: 3, marco: 3, março: 3,
            abr: 4, abril: 4, mai: 5, maio: 5, jun: 6, junho: 6,
            jul: 7, julho: 7, ago: 8, agosto: 8, set: 9, setembro: 9,
            out: 10, outubro: 10, nov: 11, novembro: 11, dez: 12, dezembro: 12
        };
        m = s.match(/^([a-zçãõ]+)\.?(?:\s*[\/\-]\s*|\s+de\s+|\s+)(\d{2}|\d{4})$/);
        if (m && meses[m[1]]) {
            let ano = Number(m[2]);
            if (String(m[2]).length === 2) ano += ano >= 50 ? 1900 : 2000;
            return `${String(meses[m[1]]).padStart(2, '0')}/${ano}`;
        }

        return null;
    }

    function competenciaParaNumero(comp) {
        const c = normalizarCompetencia(comp);
        if (!c) return null;
        const [mes, ano] = c.split('/');
        // O 13º vence em dezembro, a mesma regra usada pela Guia 5.
        return Number(ano) * 12 + (mes === '13º' ? 11 : Number(mes) - 1);
    }

    // Ordem cronológica, com o 13º logo depois de dezembro e linhas sem
    // competência reconhecida no fim.
    function compararLinhas(a, b) {
        const chave = l => {
            const n = competenciaParaNumero(l.competencia);
            return n === null ? Number.MAX_SAFE_INTEGER : n + (/^13º/.test(normalizarCompetencia(l.competencia)) ? 0.5 : 0);
        };
        return chave(a) - chave(b);
    }

    function gerarCompetencias(de, ate) {
        const inicio = competenciaParaNumero(de);
        const fim = competenciaParaNumero(ate);
        if (inicio === null || fim === null || inicio > fim) return [];
        const resultado = [];
        for (let n = inicio; n <= fim; n++) {
            const ano = Math.floor(n / 12);
            const mes = (n % 12) + 1;
            resultado.push(`${String(mes).padStart(2, '0')}/${ano}`);
        }
        return resultado;
    }

    function renderizarFaixasLote() {
        const container = document.getElementById('cagFaixasLote');
        if (!container) return;
        container.innerHTML = faixasLote.map((faixa, idx) => `
            <div class="cag-lote-row" data-lote-index="${idx}">
                <div class="cag-lote-field cag-lote-periodo">
                    <label>De</label>
                    <input type="text" class="cag-lote-input cag-lote-de" placeholder="MM/AAAA" maxlength="7" value="${escapeHtml(faixa.de)}" data-lote-index="${idx}">
                </div>
                <div class="cag-lote-field cag-lote-periodo">
                    <label>Até</label>
                    <input type="text" class="cag-lote-input cag-lote-ate" placeholder="MM/AAAA" maxlength="7" value="${escapeHtml(faixa.ate)}" data-lote-index="${idx}">
                </div>
                <div class="cag-lote-field cag-lote-coluna">
                    <label>Coluna</label>
                    <select class="cag-lote-input cag-lote-coluna-select" data-lote-index="${idx}">
                        ${estado.colunas.map(col => `<option value="${escapeHtml(col.id)}" ${faixa.colunaId === col.id ? 'selected' : ''}>${escapeHtml(col.nome)} ${col.tipo === 'debito' ? '−' : '+'}</option>`).join('')}
                    </select>
                </div>
                <div class="cag-lote-field cag-lote-sinal">
                    <label>Sinal</label>
                    <select class="cag-lote-input cag-lote-tipo" data-lote-index="${idx}">
                        <option value="credito" ${estado.colunas.find(c => c.id === faixa.colunaId)?.tipo !== 'debito' ? 'selected' : ''}>Crédito (+)</option>
                        <option value="debito" ${estado.colunas.find(c => c.id === faixa.colunaId)?.tipo === 'debito' ? 'selected' : ''}>Débito (−)</option>
                    </select>
                </div>
                <div class="cag-lote-field cag-lote-valor">
                    <label>Valor mensal</label>
                    <input type="text" class="cag-lote-input cag-lote-valor-input" inputmode="decimal" placeholder="0,00" value="${escapeHtml(faixa.valor)}" data-lote-index="${idx}">
                </div>
                <button type="button" class="cag-lote-remover" data-lote-index="${idx}" title="Remover faixa" ${faixasLote.length === 1 ? 'disabled' : ''}>×</button>
            </div>
        `).join('');
    }

    function adicionarFaixaLote() {
        faixasLote.push({ id: novoId('faixa'), de: '', ate: '', colunaId: estado.colunas[0]?.id || '', valor: '' });
        renderizarFaixasLote();
        const inputs = document.querySelectorAll('.cag-lote-de');
        inputs[inputs.length - 1]?.focus();
    }

    function removerFaixaLote(idx) {
        if (faixasLote.length <= 1) return;
        const faixa = faixasLote[idx];
        if (!faixa) return;
        const teveAplicacao = estado.linhas.some(l => Object.values(l.fontes || {}).some(origem => origem === faixa.id));
        if (teveAplicacao) {
            const confirmar = confirm('Esta faixa já foi aplicada. Excluir a faixa e também remover os valores que foram preenchidos por ela?\n\nValores que você alterou manualmente serão preservados.');
            if (!confirmar) return;
            estado.linhas.forEach(linha => {
                if (!linha.fontes) linha.fontes = {};
                if (linha.fontes[faixa.colunaId] === faixa.id) {
                    linha.valores[faixa.colunaId] = '';
                    linha.fontes[faixa.colunaId] = null;
                }
            });
            renderizar();
            notificarAlteracaoGuia4();
        }
        faixasLote.splice(idx, 1);
        renderizarFaixasLote();
    }

    function aplicarPreenchimentoLote() {
        const regrasValidas = [];
        for (let i = 0; i < faixasLote.length; i++) {
            const faixa = faixasLote[i];
            const de = normalizarCompetencia(faixa.de);
            const ate = normalizarCompetencia(faixa.ate);
            if (!de && !ate && String(faixa.valor).trim() === '') continue;
            if (!de || !ate) {
                alert(`Preenchimento em lote — faixa ${i + 1}: informe corretamente as competências inicial e final.`);
                return;
            }
            if (/^13º/.test(de) || /^13º/.test(ate)) {
                alert(`Preenchimento em lote — faixa ${i + 1}: use competências mensais. O 13º é digitado direto na tabela, como 13º/AAAA.`);
                return;
            }
            const competencias = gerarCompetencias(de, ate);
            if (!competencias.length) {
                alert(`Preenchimento em lote — faixa ${i + 1}: a competência inicial deve ser anterior ou igual à final.`);
                return;
            }
            if (!faixa.colunaId || !estado.colunas.some(c => c.id === faixa.colunaId)) {
                alert(`Preenchimento em lote — faixa ${i + 1}: selecione uma coluna válida.`);
                return;
            }
            if (String(faixa.valor).trim() === '') {
                alert(`Preenchimento em lote — faixa ${i + 1}: informe o valor mensal.`);
                return;
            }
            regrasValidas.push({ id: faixa.id, de, ate, competencias, colunaId: faixa.colunaId, valor: String(faixa.valor).trim() });
        }
        if (!regrasValidas.length) {
            alert('Informe pelo menos uma faixa para o preenchimento em lote.');
            return;
        }

        // Cria as competências necessárias sem apagar dados já digitados.
        const mapa = new Map();
        estado.linhas.forEach(linha => {
            const c = normalizarCompetencia(linha.competencia);
            if (c) mapa.set(c, linha);
        });
        regrasValidas.forEach(regra => {
            regra.competencias.forEach(comp => {
                if (!mapa.has(comp)) {
                    const valores = {};
                    estado.colunas.forEach(col => valores[col.id] = '');
                    const linha = { competencia: comp, valores, fontes: Object.fromEntries(estado.colunas.map(col => [col.id, null])) };
                    estado.linhas.push(linha);
                    mapa.set(comp, linha);
                }
                mapa.get(comp).competencia = comp;
                mapa.get(comp).valores[regra.colunaId] = regra.valor;
                if (!mapa.get(comp).fontes) mapa.get(comp).fontes = {};
                mapa.get(comp).fontes[regra.colunaId] = regra.id;
            });
        });

        // Mantém a tabela em ordem cronológica, deixando a linha vazia por último.
        estado.linhas.sort(compararLinhas);

        renderizar();
        renderizarFaixasLote();
        notificarAlteracaoGuia4();
    }

    // ================================================================
    // Importação por colagem de planilha — prévia + mapeamento + confirmação
    // ================================================================
    let importacaoPlanilha = null;

    function normalizarCabecalho(v) {
        return String(v ?? '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }

    function analisarColagem(texto) {
        const linhasBrutas = String(texto ?? '').replace(/\r/g, '').split('\n').filter(l => l.trim() !== '');
        if (!linhasBrutas.length) return null;
        const matriz = linhasBrutas.map(l => l.split('\t'));
        const qtd = Math.max(...matriz.map(l => l.length));
        matriz.forEach(l => { while (l.length < qtd) l.push(''); });
        const primeira = matriz[0];
        const pareceCabecalho = primeira.some(v => {
            const n = String(v).trim();
            return n !== '' && !normalizarCompetencia(n) && !/^[-+(]*\s*R?\$?\s*[-(]?\s*[\d.,]+\s*[-)]?$/.test(n);
        });
        const cabecalhos = pareceCabecalho ? primeira : primeira.map((_, i) => `Coluna ${i + 1}`);
        const dados = pareceCabecalho ? matriz.slice(1) : matriz;
        if (!dados.length) return null;
        return { qtdColunas: qtd, cabecalhos, dados, temCabecalho: pareceCabecalho };
    }

    function sugerirMapeamentos(info) {
        return info.cabecalhos.map((nome, i) => {
            const h = normalizarCabecalho(nome);
            const valores = info.dados.map(l => l[i] ?? '');
            const qtdCompetencias = valores.filter(v => !!normalizarCompetencia(v)).length;

            if (h.includes('compet') || qtdCompetencias >= Math.max(1, Math.ceil(valores.length * 0.7))) return 'competencia';

            // Total Devido é calculado pelo ContadJus e nunca deve ser importado
            // como uma coluna de composição.
            if ((h.includes('total') && h.includes('devido')) || h === 'total') return 'ignorar-total';

            const existente = estado.colunas.find(c => normalizarCabecalho(c.nome) === h);
            if (existente) return `coluna:${existente.id}`;

            // Tentativa conservadora de identificar colunas que representam
            // descontos/deduções. O usuário continua podendo revisar o destino.
            const pareceDebito = /(desconto|descontar|deducao|deduzir|abatimento|retencao|debito|a descontar)/.test(h);
            return pareceDebito ? 'novo:debito' : 'novo:credito';
        });
    }

    function obterOpcoesMapeamento(mapeamento) {
        const opcoesColunas = estado.colunas.map((c, idx) =>
            `<option value="coluna:${escapeHtml(c.id)}" ${mapeamento === `coluna:${c.id}` ? 'selected' : ''}>${idx + 1}. ${escapeHtml(c.nome)} ${c.tipo === 'debito' ? '−' : '+'}</option>`
        ).join('');
        return `
            <option value="ignorar" ${mapeamento === 'ignorar' ? 'selected' : ''}>Não importar</option>
            <option value="ignorar-total" ${mapeamento === 'ignorar-total' ? 'selected' : ''}>Total Devido — automático (não importar)</option>
            <option value="competencia" ${mapeamento === 'competencia' ? 'selected' : ''}>Competência</option>
            ${opcoesColunas}
            <option value="novo:credito" ${mapeamento === 'novo:credito' ? 'selected' : ''}>Criar nova coluna — Crédito (+)</option>
            <option value="novo:debito" ${mapeamento === 'novo:debito' ? 'selected' : ''}>Criar nova coluna — Débito (−)</option>`;
    }

    // Aponta, antes de aplicar, as linhas coladas que não entram ou que se repetem.
    function conferirImportacao(info, destinos) {
        const idxComp = destinos.indexOf('competencia');
        const naoReconhecidas = [];
        const contagem = new Map();
        if (idxComp >= 0) info.dados.forEach((reg, i) => {
            const comp = normalizarCompetencia(reg[idxComp]);
            if (comp) contagem.set(comp, (contagem.get(comp) || 0) + 1);
            else naoReconhecidas.push(`linha ${i + 1 + (info.temCabecalho ? 1 : 0)}: "${String(reg[idxComp]).trim() || 'em branco'}"`);
        });
        const repetidas = [...contagem].filter(([, n]) => n > 1).map(([c, n]) => `${c} (${n} vezes)`);
        const listar = l => l.slice(0, 8).join('; ') + (l.length > 8 ? `; e mais ${l.length - 8}` : '');
        const avisos = [];
        if (naoReconhecidas.length) avisos.push(`${naoReconhecidas.length} linha(s) NÃO serão importadas, porque a competência não foi reconhecida: ${listar(naoReconhecidas)}.`);
        if (repetidas.length) avisos.push(`Competência(s) repetida(s), que terão os valores SOMADOS: ${listar(repetidas)}.`);
        return { avisos, reconhecidas: contagem.size };
    }

    function mostrarAvisosImportacao() {
        const el = document.getElementById('cagImportAvisos');
        if (!el || !importacaoPlanilha) return;
        const { avisos } = conferirImportacao(importacaoPlanilha.info, importacaoPlanilha.mapeamentos);
        el.innerHTML = avisos.map(a => `<p style="margin:0 0 6px;color:#b91c1c;font-size:12px;font-weight:600;">${escapeHtml(a)}</p>`).join('');
    }

    function abrirImportacaoPlanilha() {
        const modal = document.getElementById('modalImportarPlanilhaAcoesGerais');
        if (!modal) return;
        modal.classList.remove('hidden');
        const ta = document.getElementById('cagPlanilhaTexto');
        const body = modal.querySelector('.cag-import-body');
        if (body) body.scrollTop = 0;

        // O rascunho da importação permanece enquanto não for efetivamente
        // aplicado. Assim, fechar e abrir o modal não destrói o trabalho.
        if (importacaoPlanilha && importacaoPlanilha.texto) {
            if (ta) ta.value = importacaoPlanilha.texto;
            renderizarPreviaImportacao(false);
        } else {
            if (ta) { ta.value = ''; ta.focus(); }
            limparPreviaImportacao();
        }
    }

    function fecharImportacaoPlanilha() {
        const modal = document.getElementById('modalImportarPlanilhaAcoesGerais');
        modal?.classList.add('hidden');
        // Não limpar importacaoPlanilha: ela é um rascunho deliberado e será
        // restaurada na próxima abertura.
    }

    function limparPreviaImportacao() {
        const area = document.getElementById('cagPlanilhaPrevia');
        const acao = document.getElementById('btnCagAplicarImportacao');
        if (area) area.innerHTML = '<p class="cag-import-empty">Cole os dados acima para visualizar a estrutura encontrada.</p>';
        if (acao) acao.disabled = true;
    }

    function renderizarPreviaImportacao(recalcularMapeamentos = true) {
        const ta = document.getElementById('cagPlanilhaTexto');
        const area = document.getElementById('cagPlanilhaPrevia');
        const acao = document.getElementById('btnCagAplicarImportacao');
        if (!ta || !area || !acao) return;
        const info = analisarColagem(ta.value);
        if (!info) { importacaoPlanilha = null; limparPreviaImportacao(); return; }
        const mapeamentos = (!recalcularMapeamentos && importacaoPlanilha && importacaoPlanilha.texto === ta.value)
            ? importacaoPlanilha.mapeamentos.slice()
            : sugerirMapeamentos(info);
        importacaoPlanilha = { info, mapeamentos, texto: ta.value };
        area.innerHTML = `
            <div class="cag-import-summary"><strong>${info.dados.length} linha(s)</strong> • <strong>${info.qtdColunas} coluna(s)</strong> reconhecida(s)${info.temCabecalho ? ' • cabeçalho identificado' : ' • sem cabeçalho'} • revise o destino antes de aplicar</div>
            <div id="cagImportAvisos" role="status"></div>
            <div class="cag-import-map">${info.cabecalhos.map((nome, i) => `
                <div class="cag-import-map-row">
                    <div class="cag-import-col-source"><strong>Coluna ${i + 1}</strong><span>${escapeHtml(nome)}</span></div>
                    <select class="cag-import-destino" data-import-col="${i}">
                        ${obterOpcoesMapeamento(mapeamentos[i])}
                    </select>
                </div>`).join('')}</div>
            <div class="cag-import-table-wrap"><table class="cag-import-table"><thead><tr>${info.cabecalhos.map(h => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead><tbody>${info.dados.slice(0, 8).map(l => `<tr>${l.map(v => `<td>${escapeHtml(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>${info.dados.length > 8 ? '<small>Prévia limitada às primeiras 8 linhas.</small>' : ''}</div>`;
        acao.disabled = false;
        mostrarAvisosImportacao();
    }

    function aplicarImportacaoPlanilha() {
        if (!importacaoPlanilha) return;
        const selects = [...document.querySelectorAll('#cagPlanilhaPrevia .cag-import-destino')];
        const destinos = selects.map(s => s.value);
        const competenciaCount = destinos.filter(v => v === 'competencia').length;
        if (competenciaCount !== 1) { alert('Selecione exatamente uma coluna como Competência.'); return; }
        const colunasRepetidas = destinos.filter((d, i) => d.startsWith('coluna:') && destinos.indexOf(d) !== i);
        if (colunasRepetidas.length) { alert('Duas colunas coladas apontam para a mesma coluna da composição. Escolha um destino para cada uma.'); return; }
        const novos = destinos.filter(v => v === 'novo:credito' || v === 'novo:debito').length;
        if (estado.colunas.length + novos > MAX_COLUNAS) { alert(`A importação criaria ${novos} nova(s) coluna(s), mas o limite é de 6 colunas de composição.`); return; }
        const conferencia = conferirImportacao(importacaoPlanilha.info, destinos);
        if (!conferencia.reconhecidas) { alert('Nenhuma competência foi reconhecida nos dados colados. Use MM/AAAA ou 13º/AAAA.'); return; }
        if (conferencia.avisos.length && !confirm(conferencia.avisos.join('\n\n') + '\n\nImportar assim mesmo?')) return;

        const nomesNovos = {};
        let novaColunaIndex = 0;
        destinos.forEach((d, i) => {
            if (d === 'novo:credito' || d === 'novo:debito') {
                const base = importacaoPlanilha.info.cabecalhos[i] || `Valor ${estado.colunas.length + novaColunaIndex + 1}`;
                const id = novoId('valor');
                estado.colunas.push({ id, nome: base.trim() || `Valor ${estado.colunas.length + 1}`, tipo: d === 'novo:debito' ? 'debito' : 'credito' });
                nomesNovos[i] = id;
                novaColunaIndex++;
            }
        });
        estado.linhas = estado.linhas.filter(l => l.competencia || estado.colunas.some(c => String(l.valores?.[c.id] ?? '').trim() !== ''));
        if (!estado.linhas.length) estado.linhas.push({ competencia: '', valores: {}, fontes: {} });
        estado.linhas.forEach(l => { if (!l.valores) l.valores = {}; if (!l.fontes) l.fontes = {}; estado.colunas.forEach(c => { if (!(c.id in l.valores)) l.valores[c.id] = ''; if (!(c.id in l.fontes)) l.fontes[c.id] = null; }); });

        const idxComp = destinos.indexOf('competencia');
        const mapa = new Map(estado.linhas.map(l => [normalizarCompetencia(l.competencia), l]).filter(([k]) => k));
        const jaImportadas = new Set();
        importacaoPlanilha.info.dados.forEach(reg => {
            const comp = normalizarCompetencia(reg[idxComp]);
            if (!comp) return;
            let linha = mapa.get(comp);
            if (!linha) {
                linha = { competencia: comp, valores: {}, fontes: {} };
                estado.colunas.forEach(c => { linha.valores[c.id] = ''; linha.fontes[c.id] = null; });
                estado.linhas.push(linha); mapa.set(comp, linha);
            }
            destinos.forEach((d, i) => {
                const colId = d.startsWith('coluna:') ? d.slice(7) : ((d === 'novo:credito' || d === 'novo:debito') ? nomesNovos[i] : null);
                if (!colId || d === 'competencia' || d === 'ignorar' || d === 'ignorar-total') return;
                const colado = String(reg[i] ?? '').trim();
                if (!jaImportadas.has(comp)) linha.valores[colId] = colado;
                else if (colado !== '') linha.valores[colId] = formatarMoeda(parseNumero(linha.valores[colId]) + parseNumero(colado));
                linha.fontes[colId] = 'planilha';
            });
            jaImportadas.add(comp);
        });
        estado.linhas.sort(compararLinhas);
        renderizar();
        renderizarFaixasLote();
        notificarAlteracaoGuia4();
        importacaoPlanilha = null;
        const ta = document.getElementById('cagPlanilhaTexto');
        if (ta) ta.value = '';
        fecharImportacaoPlanilha();
    }

    function mostrarTutorial() {
        const modal = document.getElementById('modalTutorialAcoesGerais');
        if (modal) modal.classList.remove('hidden');
    }

    function atualizarControlesSelecao() {
        const btn = document.getElementById('btnCagRemoverSelecionadas');
        if (!btn) return;
        const n = linhasSelecionadas.size;
        btn.disabled = n === 0;
        btn.textContent = n ? `Excluir selecionadas (${n})` : 'Excluir selecionadas';
    }

    function selecionarIntervalo(inicio, fim, adicionar = false) {
        const a = Math.min(inicio, fim);
        const b = Math.max(inicio, fim);
        if (!adicionar) linhasSelecionadas.clear();
        for (let i = a; i <= b; i++) linhasSelecionadas.add(i);
    }

    function atualizarSelecaoVisual() {
        document.querySelectorAll('#tabelaComposicaoAcoesGerais tbody tr[data-row-index]').forEach(tr => {
            const idx = Number(tr.dataset.rowIndex);
            const selecionada = linhasSelecionadas.has(idx);
            tr.classList.toggle('cag-row-selected', selecionada);
            const cb = tr.querySelector('.cag-row-select');
            if (cb) cb.checked = selecionada;
        });
        const all = document.querySelector('.cag-select-all');
        if (all) {
            all.checked = estado.linhas.length > 0 && linhasSelecionadas.size === estado.linhas.length;
            all.indeterminate = linhasSelecionadas.size > 0 && linhasSelecionadas.size < estado.linhas.length;
        }
        atualizarControlesSelecao();
    }

    function selecionarLinhaPorClique(idx, event) {
        if (!Number.isInteger(idx)) return;
        const adicionar = event.ctrlKey || event.metaKey;
        if (event.shiftKey && selecaoAnchor !== null) {
            selecionarIntervalo(selecaoAnchor, idx, adicionar);
        } else if (adicionar) {
            if (linhasSelecionadas.has(idx)) linhasSelecionadas.delete(idx);
            else linhasSelecionadas.add(idx);
            selecaoAnchor = idx;
        } else {
            linhasSelecionadas.clear();
            linhasSelecionadas.add(idx);
            selecaoAnchor = idx;
        }
        atualizarSelecaoVisual();
    }

    function inicializar() {
        const container = document.getElementById('composicaoAcoesGerais');
        if (!container || container.dataset.iniciado === '1') return;
        container.dataset.iniciado = '1';

        container.addEventListener('input', e => {
            const row = e.target.dataset.row;
            if (e.target.classList.contains('cag-competencia')) {
                const formatado = formatarCompetenciaDigitada(e.target.value);
                if (formatado !== e.target.value) {
                    e.target.value = formatado;
                    try { e.target.setSelectionRange(formatado.length, formatado.length); } catch (_) {}
                }
                estado.linhas[row].competencia = e.target.value;
            }
            if (e.target.classList.contains('cag-valor')) {
                estado.linhas[row].valores[e.target.dataset.colId] = e.target.value;
                if (!estado.linhas[row].fontes) estado.linhas[row].fontes = {};
                estado.linhas[row].fontes[e.target.dataset.colId] = 'manual';
            }
            if (row !== undefined) atualizarLinha(Number(row));
            atualizarResumo();
            notificarAlteracaoGuia4();
        });
        container.addEventListener('change', e => {
            if (e.target.classList.contains('cag-column-name')) {
                const col = estado.colunas.find(c => c.id === e.target.dataset.colId);
                if (col) col.nome = e.target.value.trim() || 'Valor';
            }
            if (e.target.classList.contains('cag-column-type')) {
                const col = estado.colunas.find(c => c.id === e.target.dataset.colId);
                if (col) col.tipo = e.target.value === 'debito' ? 'debito' : 'credito';
                renderizar();
            }
            if (e.target.classList.contains('cag-column-name') || e.target.classList.contains('cag-column-type')) {
                notificarAlteracaoGuia4();
            }
        });
        container.addEventListener('mousedown', e => {
            const tr = e.target.closest('tr[data-row-index]');
            if (!tr || e.button !== 0) return;
            // Campos editáveis, selects e botões continuam com sua função normal.
            if (e.target.closest('input, select, button')) return;
            const handle = e.target.closest('.cag-select-col, .cag-comp-col');
            if (!handle) return;
            const idx = Number(tr.dataset.rowIndex);
            if (!Number.isInteger(idx)) return;
            selecaoArrastando = true;
            selecionarLinhaPorClique(idx, e);
            e.preventDefault();
        });
        container.addEventListener('mouseenter', e => {
            if (!selecaoArrastando) return;
            const handle = e.target.closest('.cag-select-col');
            if (!handle || !handle.closest('tbody')) return;
            const tr = handle.closest('tr[data-row-index]');
            if (!tr) return;
            const idx = Number(tr.dataset.rowIndex);
            if (!Number.isInteger(selecaoAnchor)) return;
            selecionarIntervalo(selecaoAnchor, idx, false);
            atualizarSelecaoVisual();
        }, true);
        document.addEventListener('mouseup', () => { selecaoArrastando = false; }, { passive: true });

        container.addEventListener('click', e => {
            const trSelecao = e.target.closest('tr[data-row-index]');
            if (trSelecao && !e.target.closest('input, select, button') && e.target.closest('.cag-select-col, .cag-comp-col')) {
                selecionarLinhaPorClique(Number(trSelecao.dataset.rowIndex), e);
                return;
            }
            const btnNome = e.target.closest('.cag-column-edit');
            if (btnNome) { btnNome.parentElement.querySelector('.cag-column-name').select(); return; }
            const btnCol = e.target.closest('.cag-remove-col');
            if (btnCol) removerColuna(btnCol.dataset.colId);
            const btnFaixa = e.target.closest('.cag-lote-remover');
            if (btnFaixa) removerFaixaLote(Number(btnFaixa.dataset.loteIndex));
            const btnRow = e.target.closest('.cag-remove-row');
            if (btnRow) removerLinhaIndividual(Number(btnRow.dataset.row));
        });
        container.addEventListener('change', e => {
            if (e.target.classList.contains('cag-row-select')) {
                const idx = Number(e.target.dataset.row);
                if (e.target.checked) linhasSelecionadas.add(idx);
                else linhasSelecionadas.delete(idx);
                selecaoAnchor = idx;
                // Não renderizar a tabela aqui: renderizar() recria os checkboxes
                // e pode destruir a seleção que acabou de ser feita.
                atualizarSelecaoVisual();
                return;
            }
            if (e.target.classList.contains('cag-select-all')) {
                linhasSelecionadas.clear();
                if (e.target.checked) estado.linhas.forEach((_, idx) => linhasSelecionadas.add(idx));
                selecaoAnchor = e.target.checked && estado.linhas.length ? 0 : null;
                atualizarSelecaoVisual();
            }
        });

        const lote = document.getElementById('cagFaixasLote');
        lote?.addEventListener('input', e => {
            const idx = Number(e.target.dataset.loteIndex);
            if (!Number.isInteger(idx) || !faixasLote[idx]) return;
            if (e.target.classList.contains('cag-lote-de') || e.target.classList.contains('cag-lote-ate')) {
                const formatado = formatarCompetenciaDigitada(e.target.value);
                if (formatado !== e.target.value) {
                    e.target.value = formatado;
                    try { e.target.setSelectionRange(formatado.length, formatado.length); } catch (_) {}
                }
                if (e.target.classList.contains('cag-lote-de')) faixasLote[idx].de = e.target.value;
                else faixasLote[idx].ate = e.target.value;
            }
            if (e.target.classList.contains('cag-lote-valor-input')) faixasLote[idx].valor = e.target.value;
        });
        lote?.addEventListener('change', e => {
            const idx = Number(e.target.dataset.loteIndex);
            if (!Number.isInteger(idx) || !faixasLote[idx]) return;
            if (e.target.classList.contains('cag-lote-coluna-select')) {
                faixasLote[idx].colunaId = e.target.value;
                renderizarFaixasLote();
            }
            if (e.target.classList.contains('cag-lote-tipo')) {
                const colId = faixasLote[idx].colunaId;
                const col = estado.colunas.find(c => c.id === colId);
                if (col) {
                    col.tipo = e.target.value === 'debito' ? 'debito' : 'credito';
                    renderizar();
                    renderizarFaixasLote();
                    notificarAlteracaoGuia4();
                }
            }
        });

        document.getElementById('btnCagAdicionarLinha')?.addEventListener('click', adicionarLinha);
        document.getElementById('btnCagRemoverLinha')?.addEventListener('click', removerLinha);
        document.getElementById('btnCagRemoverSelecionadas')?.addEventListener('click', removerLinhasSelecionadas);
        document.getElementById('btnCagAdicionarColuna')?.addEventListener('click', adicionarColuna);
        document.getElementById('btnCagAdicionarFaixa')?.addEventListener('click', adicionarFaixaLote);
        document.getElementById('btnCagAplicarLote')?.addEventListener('click', aplicarPreenchimentoLote);
        document.getElementById('btnCagImportarPlanilha')?.addEventListener('click', abrirImportacaoPlanilha);
        document.getElementById('fecharImportacaoPlanilhaAcoesGerais')?.addEventListener('click', fecharImportacaoPlanilha);
        document.getElementById('cancelarImportacaoPlanilhaAcoesGerais')?.addEventListener('click', fecharImportacaoPlanilha);
        document.getElementById('btnCagAnalisarPlanilha')?.addEventListener('click', renderizarPreviaImportacao);
        document.getElementById('btnCagAplicarImportacao')?.addEventListener('click', aplicarImportacaoPlanilha);
        document.getElementById('cagPlanilhaTexto')?.addEventListener('paste', () => setTimeout(() => renderizarPreviaImportacao(true), 30));
        document.getElementById('cagPlanilhaTexto')?.addEventListener('input', () => renderizarPreviaImportacao(true));
        document.getElementById('cagPlanilhaPrevia')?.addEventListener('change', e => {
            if (e.target.classList.contains('cag-import-destino') && importacaoPlanilha) {
                importacaoPlanilha.mapeamentos[Number(e.target.dataset.importCol)] = e.target.value;
                mostrarAvisosImportacao();
            }
        });
        document.getElementById('btnCagTutorial')?.addEventListener('click', mostrarTutorial);
        document.getElementById('fecharTutorialAcoesGerais')?.addEventListener('click', () => document.getElementById('modalTutorialAcoesGerais')?.classList.add('hidden'));
        document.getElementById('fecharTutorialAcoesGerais2')?.addEventListener('click', () => document.getElementById('modalTutorialAcoesGerais')?.classList.add('hidden'));
        renderizar();
        renderizarFaixasLote();
        atualizarControlesSelecao();
    }

    window.contadjusAcoesGerais = {
        inicializar,
        renderizar,
        obterDados,
        definirDados,
        coletarParaAtualizacao,
        obterLinhasElegiveisParaCalculo,
        lerValor: parseNumero,
        primeiraCompetencia,
        acompanharTermoSemPrescricao,
        atualizarPainelTermoInicial,
        temDados: () => estado.linhas.some(l => l.competencia || Object.values(l.valores || {}).some(v => String(v).trim() !== '')),
        obterColunasComDados: () => estado.colunas.filter(c => colunaTemValor(c.id))
    };
})();

// Ponte de navegação da Guia 4. Mantém o motor previdenciário intacto.
function atualizarModoGuia4AcoesGerais() {
    const tipo = document.getElementById('tipoAcao')?.value || 'previdenciaria';
    const geral = tipoUsaComposicao(tipo);
    const novo = document.getElementById('composicaoAcoesGerais');
    if (!novo) return;

    const blocosPrevidenciarios = [
        document.getElementById('resumoDiferencas'),
        document.getElementById('blocoCompetenciasModificadas'),
        document.querySelector('#guia-diferencas > .flex.flex-wrap.items-center.justify-between.gap-4.mb-4'),
        document.querySelector('#guia-diferencas > .tabela-wrapper')
    ];
    novo.classList.toggle('hidden', !geral);
    blocosPrevidenciarios.forEach(el => { if (el) el.classList.toggle('hidden', geral); });

    if (geral && window.contadjusAcoesGerais) {
        window.contadjusAcoesGerais.inicializar();
        window.contadjusAcoesGerais.acompanharTermoSemPrescricao();
        window.contadjusAcoesGerais.renderizar();
    }
}

window.atualizarModoGuia4AcoesGerais = atualizarModoGuia4AcoesGerais;

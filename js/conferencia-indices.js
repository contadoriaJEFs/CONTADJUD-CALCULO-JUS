// =====================================================================
// GUIA 9 – CONFERÊNCIA DE ÍNDICES (B120)
//
// Somente leitura. Mostra os índices e os reajustes gravados na pasta data/
// e gera um PDF próprio com os itens selecionados. Não altera nenhum dado,
// não participa dos cálculos e não usa nada da Guia 8 (js/relatorios.js).
//
// O estilo fica neste arquivo para que a guia e o PDF sejam sempre
// publicados na mesma versão.
// =====================================================================
(function () {
    'use strict';

    // Valores que estão na base mas ainda não foram publicados pela fonte.
    // Ao atualizar os índices, retire daqui o mês que for confirmado.
    const VALORES_CALCULADOS = {
        TAXA_LEGAL_PREVIDENCIARIA: {
            '2026-12': 'calculada pelo sistema com a fórmula do CJF; falta confirmar quando o CJF publicar o mês.'
        }
    };

    // Um valor neutro (fator 1,0000 ou taxa 0,00) no fim da série é tratado
    // como mês pendente. Se a fonte publicar de fato variação zero no último
    // mês, inclua-o aqui. Exemplo: INPC: ['2027-01']
    const ZEROS_CONFIRMADOS = {};

    const CORRECAO = window.BASE_INDEXADORES_ATUALIZACAO || {};
    const JUROS = window.BASE_INDEXADORES_JUROS || {};
    const REAJUSTES = typeof BASE_INTERNA !== 'undefined' ? BASE_INTERNA : {};
    const LIMITES = typeof VIGENCIAS !== 'undefined' ? VIGENCIAS : [];

    const correcao = (chave, nome, fonte, nota) =>
        ({ id: 'c-' + chave, chave, nome, fonte, nota, serie: CORRECAO[chave], fator: true });
    const juros = (chave, nome, fonte, nota) =>
        ({ id: 'j-' + chave, chave, nome, fonte, nota, serie: JUROS[chave], fator: false });
    const HISTORICA = 'base histórica do sistema';

    const GRUPOS = [
        {
            titulo: 'Previdência',
            itens: [
                { id: 'reajustes', nome: 'Reajuste dos benefícios', tipo: 'reajustes' },
                { id: 'prorata', nome: 'Reajuste proporcional pela DIB', tipo: 'prorata' },
                { id: 'limites', nome: 'Salário mínimo e teto', tipo: 'limites' }
            ]
        },
        {
            titulo: 'Correção monetária',
            itens: [
                correcao('INPC', 'INPC', 'IBGE (Banco Central, série SGS 188)'),
                correcao('IPCAE', 'IPCA-E', 'IBGE (Banco Central, série SGS 7478, IPCA-15)'),
                correcao('IPCA', 'IPCA', 'IBGE (Banco Central, série SGS 433)'),
                correcao('IGPDI', 'IGP-DI', 'FGV (Banco Central, série SGS 190)'),
                correcao('TR', 'TR', 'Banco Central (série SGS 7811)',
                    'O sistema usa o fator da TR com 4 casas, sem arredondar para cima. Por isso o percentual aqui pode ter menos casas que o publicado.')
            ]
        },
        {
            titulo: 'Juros e SELIC',
            itens: [
                juros('SELIC', 'SELIC', 'Banco Central (série SGS 4390)'),
                juros('TAXA_LEGAL', 'Taxa Legal', 'Banco Central (série SGS 29543)'),
                juros('TAXA_LEGAL_PREVIDENCIARIA', 'Taxa Legal Previdenciária', 'CJF, Manual de Cálculos, Capítulo 4, item 4.3.2'),
                juros('JUROS_POUPANCA', 'Poupança', 'regra legal, conforme a meta SELIC (Banco Central, série SGS 432)')
            ]
        },
        {
            titulo: 'Séries encerradas',
            itens: [
                correcao('IPCAE_CJF_2000', 'IPCA-E de transição', 'CJF, Manual de Cálculos'),
                correcao('UFIR', 'UFIR', HISTORICA),
                correcao('IPC_R', 'IPC-R', HISTORICA),
                correcao('URV', 'URV', HISTORICA),
                correcao('IRSM', 'IRSM', HISTORICA),
                correcao('IPC', 'IPC', HISTORICA),
                correcao('BTN', 'BTN', HISTORICA),
                correcao('OTN', 'OTN', HISTORICA)
            ].map(item => Object.assign(item, { encerrada: true }))
        }
    ].map(grupo => ({
        titulo: grupo.titulo,
        itens: grupo.itens.filter(i => i.tipo || (i.serie && Object.keys(i.serie).length))
    }));

    const ITENS = GRUPOS.flatMap(g => g.itens);

    // ---------------------------------------------------------------------
    // Leitura e formatação
    // ---------------------------------------------------------------------

    const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    const doisDigitos = n => String(n).padStart(2, '0');
    const paraIso = mmaaaa => { const [m, a] = mmaaaa.split('/'); return `${a}-${m}`; };
    const paraBR = iso => { const [a, m] = iso.split('-'); return `${m}/${a}`; };
    const esc = v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const numero = (v, casas) => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
    const reais = v => 'R$ ' + numero(v, 2);
    const casasDe = v => (String(v).split('.')[1] || '').length;
    const mesesDaSerie = serie => Object.keys(serie).filter(k => /^\d{4}-\d{2}$/.test(k)).sort();

    // Só muda a apresentação: 1,0041 e 0,41% são o mesmo valor da base.
    // As casas acompanham a base, para não esconder nem inventar precisão.
    function formatarFator(fator, modo) {
        return modo === 'fator'
            ? numero(fator, Math.max(4, casasDe(fator)))
            : numero((fator - 1) * 100, Math.max(2, casasDe(fator) - 2));
    }

    function mesesPendentes(item) {
        const neutro = item.fator ? 1 : 0;
        const confirmados = ZEROS_CONFIRMADOS[item.chave] || [];
        const pendentes = new Set();
        if (item.encerrada) return pendentes;
        const meses = mesesDaSerie(item.serie);
        for (let i = meses.length - 1; i >= 0; i--) {
            if (Number(item.serie[meses[i]]) !== neutro || confirmados.includes(meses[i])) break;
            pendentes.add(meses[i]);
        }
        return pendentes;
    }

    const calculadosDe = item => VALORES_CALCULADOS[item.chave] || {};

    function formatarValorSerie(item, mes, modo) {
        const v = item.serie[mes];
        if (item.fator) return formatarFator(v, modo);
        // Mesma quantidade de casas em toda a série de juros.
        item.casas = item.casas || Math.max(2, ...Object.values(item.serie).map(casasDe));
        return numero(v, item.casas);
    }

    const listaReajustes = () => Object.values(REAJUSTES)
        .map(r => ({ comp: paraIso(r.competencia), integral: r.integral, proRata: r.pro_rata || {}, dibLimite: r.dib_limite }))
        .sort((a, b) => a.comp.localeCompare(b.comp));

    const listaLimites = () => LIMITES
        .map(v => ({ inicio: paraIso(v.inicio), fim: paraIso(v.fim), minimo: v.salarioMinimo, teto: v.teto }))
        .sort((a, b) => a.inicio.localeCompare(b.inicio));

    // Último mês existente em qualquer base: ponto de partida do período.
    const FIM_DA_BASE = ITENS.filter(i => i.serie && !i.encerrada)
        .flatMap(i => mesesDaSerie(i.serie).slice(-1))
        .concat(listaReajustes().map(r => r.comp)).sort().pop() || '2026-12';
    const INICIO_DA_BASE = ITENS.filter(i => i.serie)
        .map(i => mesesDaSerie(i.serie)[0])
        .concat(listaReajustes().map(r => r.comp), listaLimites().map(v => v.inicio)).sort()[0] || '1964-02';

    const estado = {
        selecionados: new Set(),
        de: `${Number(FIM_DA_BASE.slice(0, 4)) - 4}-01`,
        ate: FIM_DA_BASE,
        modo: 'percentual'
    };

    // ---------------------------------------------------------------------
    // Tabelas (as mesmas na tela e no PDF)
    // ---------------------------------------------------------------------

    const noPeriodo = mes => mes >= estado.de && mes <= estado.ate;
    const cabecalhoMeses = MESES.map(m => `<th class="ci-num">${m}</th>`).join('');
    const tabela = (cabecalho, linhas, classe = '') =>
        `<div class="ci-rolagem"><table class="ci-tabela ${classe}"><thead><tr>${cabecalho}</tr></thead><tbody>${linhas}</tbody></table></div>`;
    const semRegistros = texto => `<p class="ci-vazio">Sem registros no período escolhido. ${esc(texto)}</p>`;
    const listarMeses = meses => meses.map(paraBR).join(', ').replace(/, ([^,]*)$/, ' e $1');

    function blocoSerie(item) {
        const todos = mesesDaSerie(item.serie);
        const alcance = `Dados de ${paraBR(todos[0])} a ${paraBR(todos[todos.length - 1])}.`;
        const meses = todos.filter(noPeriodo);
        const unidade = item.fator
            ? (estado.modo === 'fator' ? 'Fator mensal' : 'Variação mensal, em %')
            : 'Taxa mensal, em %';
        const info = `${unidade}. Fonte: ${item.fonte}. ${alcance}`;
        if (!meses.length) return { info, corpo: semRegistros(alcance), notas: [] };

        const pendentes = mesesPendentes(item);
        const calculados = calculadosDe(item);
        const anos = [...new Set(meses.map(m => m.slice(0, 4)))];
        const linhas = anos.map(ano => `<tr><td class="ci-chave">${ano}</td>${MESES.map((_, i) => {
            const mes = `${ano}-${doisDigitos(i + 1)}`;
            if (!noPeriodo(mes) || !(mes in item.serie)) return '<td class="ci-num ci-sem">–</td>';
            if (pendentes.has(mes)) return '<td class="ci-num ci-pendente">pendente</td>';
            return `<td class="ci-num">${formatarValorSerie(item, mes, estado.modo)}${calculados[mes] ? '*' : ''}</td>`;
        }).join('')}</tr>`).join('');

        const notas = [];
        const pendentesVisiveis = meses.filter(m => pendentes.has(m));
        if (pendentesVisiveis.length) {
            notas.push(`Pendente (${listarMeses(pendentesVisiveis)}): índice ainda não informado na base. Até lá, o cálculo trata o mês como ${item.fator ? 'sem correção' : 'taxa zero'}.`);
        }
        meses.filter(m => calculados[m]).forEach(m => notas.push(`* ${paraBR(m)}: ${calculados[m]}`));
        if (item.nota) notas.push(item.nota);
        return { info, corpo: tabela(`<th>Ano</th>${cabecalhoMeses}`, linhas, 'ci-matriz'), notas };
    }

    // Reajustes que só valem para benefícios iniciados até certo mês.
    const notasDibLimite = lista => lista.filter(r => r.dibLimite)
        .map(r => `O reajuste de ${paraBR(r.comp)} só se aplica a benefícios com DIB até ${r.dibLimite}.`);

    function blocoReajustes() {
        const todos = listaReajustes();
        const lista = todos.filter(r => noPeriodo(r.comp));
        const alcance = todos.length ? `Dados de ${paraBR(todos[0].comp)} a ${paraBR(todos[todos.length - 1].comp)}.` : '';
        const info = `Reajuste integral dos benefícios acima do salário mínimo. ${alcance}`;
        if (!lista.length) return { info, corpo: semRegistros(alcance), notas: [] };
        const linhas = lista.map(r => `<tr><td class="ci-chave">${paraBR(r.comp)}</td>
            <td class="ci-num">${formatarFator(r.integral, 'percentual')}%</td>
            <td class="ci-num">${formatarFator(r.integral, 'fator')}</td></tr>`).join('');
        return { info, corpo: tabela('<th>Competência</th><th class="ci-num">Reajuste</th><th class="ci-num">Fator</th>', linhas, 'ci-estreita'), notas: notasDibLimite(lista) };
    }

    function blocoProRata() {
        const todos = listaReajustes().filter(r => Object.keys(r.proRata).length);
        const lista = todos.filter(r => noPeriodo(r.comp));
        const alcance = todos.length ? `Dados dos reajustes de ${paraBR(todos[0].comp)} a ${paraBR(todos[todos.length - 1].comp)}.` : '';
        const info = `Primeiro reajuste do benefício, conforme o mês da DIB. ${estado.modo === 'fator' ? 'Em fator' : 'Em %'}. ${alcance}`;
        if (!lista.length) return { info, corpo: semRegistros(alcance), notas: [] };
        const linhas = lista.map(r => {
            const porDib = {};
            Object.keys(r.proRata).forEach(k => { porDib[paraIso(k)] = r.proRata[k]; });
            const anos = [...new Set(Object.keys(porDib).map(k => k.slice(0, 4)))].sort();
            return anos.map((ano, n) => `<tr class="${n ? '' : 'ci-inicio'}"><td class="ci-chave">${n ? '' : paraBR(r.comp)}</td><td>${ano}</td>${MESES.map((_, i) => {
                const v = porDib[`${ano}-${doisDigitos(i + 1)}`];
                return v === undefined ? '<td class="ci-num ci-sem">–</td>' : `<td class="ci-num">${formatarFator(v, estado.modo)}</td>`;
            }).join('')}</tr>`).join('');
        }).join('');
        return {
            info,
            corpo: tabela(`<th>Reajuste</th><th>DIB</th>${cabecalhoMeses}`, linhas, 'ci-matriz'),
            notas: ['DIB: data de início do benefício. O traço indica que a base não tem índice proporcional para aquele mês.', ...notasDibLimite(lista)]
        };
    }

    function blocoLimites() {
        const todos = listaLimites();
        const lista = todos.filter(v => v.inicio <= estado.ate && v.fim >= estado.de);
        const alcance = todos.length ? `Dados de ${paraBR(todos[0].inicio)} a ${paraBR(todos[todos.length - 1].fim)}.` : '';
        const info = `Piso e limite máximo usados na evolução dos benefícios. ${alcance}`;
        if (!lista.length) return { info, corpo: semRegistros(alcance), notas: [] };
        const linhas = lista.map(v => `<tr><td class="ci-chave">${paraBR(v.inicio)} a ${paraBR(v.fim)}</td>
            <td class="ci-num">${reais(v.minimo)}</td><td class="ci-num">${reais(v.teto)}</td></tr>`).join('');
        return { info, corpo: tabela('<th>Vigência</th><th class="ci-num">Salário mínimo</th><th class="ci-num">Teto</th>', linhas, 'ci-estreita'), notas: [] };
    }

    function montarBloco(item) {
        const b = item.tipo === 'reajustes' ? blocoReajustes()
            : item.tipo === 'prorata' ? blocoProRata()
            : item.tipo === 'limites' ? blocoLimites()
            : blocoSerie(item);
        return `<section class="ci-bloco"><h3>${esc(item.nome)}</h3><p class="ci-info">${esc(b.info)}</p>${b.corpo}${
            b.notas.map(n => `<p class="ci-nota">${esc(n)}</p>`).join('')}</section>`;
    }

    const itensSelecionados = () => ITENS.filter(i => estado.selecionados.has(i.id));
    // O arquivo externo de reajustes (Guia 1) não está na base mostrada aqui.
    const usaReajusteExterno = () => typeof fonteIndices !== 'undefined' && fonteIndices === 'externa';
    const avisoExterno = () => usaReajusteExterno() && itensSelecionados().some(i => i.tipo === 'reajustes' || i.tipo === 'prorata')
        ? '<p class="ci-alerta">O caso aberto usa um arquivo externo de reajustes, escolhido na Guia 1. As tabelas abaixo mostram a base interna do sistema.</p>'
        : '';

    // ---------------------------------------------------------------------
    // Tela
    // ---------------------------------------------------------------------

    function resumoBotao(item) {
        if (item.tipo === 'reajustes' || item.tipo === 'prorata') {
            const ultimo = listaReajustes().pop();
            if (!ultimo) return { valor: 'sem dados', quando: '' };
            return item.tipo === 'reajustes'
                ? { valor: formatarFator(ultimo.integral, 'percentual') + '%', quando: paraBR(ultimo.comp) }
                : { valor: 'Tabela por mês', quando: `último: ${paraBR(ultimo.comp)}` };
        }
        if (item.tipo === 'limites') {
            const ultimo = listaLimites().pop();
            if (!ultimo) return { valor: 'sem dados', quando: '' };
            return { valor: reais(ultimo.minimo), quando: `teto ${reais(ultimo.teto)}` };
        }
        const meses = mesesDaSerie(item.serie);
        if (item.encerrada) {
            const [a, b] = [paraBR(meses[0]), paraBR(meses[meses.length - 1])];
            return { valor: a === b ? a : `${a} a ${b}`, quando: '' };
        }
        const pendentes = mesesPendentes(item);
        const ultimo = meses.filter(m => !pendentes.has(m)).pop();
        if (!ultimo) return { valor: 'pendente', quando: '' };
        return {
            valor: formatarValorSerie(item, ultimo, 'percentual') + '%' + (calculadosDe(item)[ultimo] ? '*' : ''),
            quando: paraBR(ultimo),
            aviso: calculadosDe(item)[ultimo] ? '* a confirmar'
                : pendentes.size ? `${listarMeses([...pendentes].sort())} pendente` : ''
        };
    }

    function montarTela(raiz) {
        raiz.innerHTML = `
            <h2 class="text-lg font-bold text-slate-800">🔎 Conferência de índices</h2>
            <p class="text-sm text-slate-500 mt-1">Clique nos índices que quer conferir. O PDF sai com os itens marcados e o período escolhido. Esta consulta não altera o caso aberto nem os cálculos.</p>
            ${GRUPOS.map(g => `<div class="ci-grupo"><h3>${esc(g.titulo)}</h3><div class="ci-botoes">${g.itens.map(i => {
                const r = resumoBotao(i);
                return `<button type="button" class="ci-botao" data-ci-item="${i.id}" aria-pressed="false">
                    <span class="ci-nome">${esc(i.nome)}</span><strong>${esc(r.valor)}</strong>
                    ${r.quando ? `<span class="ci-quando">${esc(r.quando)}</span>` : ''}${r.aviso ? `<span class="ci-aviso">${esc(r.aviso)}</span>` : ''}</button>`;
            }).join('')}</div></div>`).join('')}
            <div class="ci-barra">
                <label>De <input type="text" data-ci="de" inputmode="numeric" maxlength="7" placeholder="MM/AAAA" value="${paraBR(estado.de)}"></label>
                <label>Até <input type="text" data-ci="ate" inputmode="numeric" maxlength="7" placeholder="MM/AAAA" value="${paraBR(estado.ate)}"></label>
                <button type="button" class="ci-acao" data-ci-periodo="12">Últimos 12 meses</button>
                <button type="button" class="ci-acao" data-ci-periodo="60">Últimos 5 anos</button>
                <button type="button" class="ci-acao" data-ci-periodo="tudo">Período completo</button>
                <label>Mostrar em <select data-ci="modo"><option value="percentual">percentual</option><option value="fator">fator</option></select></label>
            </div>
            <p class="ci-erro" data-ci="erro" role="alert" hidden></p>
            <div class="ci-barra ci-barra-acoes">
                <button type="button" class="ci-acao" data-ci-selecao="atuais">Marcar índices atuais</button>
                <button type="button" class="ci-acao" data-ci-selecao="nenhum">Desmarcar todos</button>
                <span data-ci="contagem" aria-live="polite"></span>
                <button type="button" class="ci-acao ci-pdf" data-ci="pdf">Gerar PDF</button>
            </div>
            <div class="ci-doc" data-ci="resultado"></div>`;

        const el = nome => raiz.querySelector(`[data-ci="${nome}"]`);

        function atualizar() {
            raiz.querySelectorAll('[data-ci-item]').forEach(b =>
                b.setAttribute('aria-pressed', String(estado.selecionados.has(b.dataset.ciItem))));
            const itens = itensSelecionados();
            const periodoValido = el('erro').hidden;
            el('contagem').textContent = itens.length === 1 ? '1 item marcado' : `${itens.length} itens marcados`;
            el('pdf').disabled = !itens.length || !periodoValido;
            el('resultado').innerHTML = !periodoValido ? ''
                : itens.length ? avisoExterno() + itens.map(montarBloco).join('')
                : '<p class="ci-vazio">Nenhum índice marcado. Clique em um dos botões acima para ver os valores.</p>';
        }

        function lerPeriodo() {
            const ler = nome => {
                const texto = el(nome).value.trim();
                return /^(0[1-9]|1[0-2])\/\d{4}$/.test(texto) ? paraIso(texto) : null;
            };
            const de = ler('de');
            const ate = ler('ate');
            const erro = !de || !ate ? 'Informe o período no formato MM/AAAA.'
                : de > ate ? 'O início do período deve ser anterior ao fim.' : '';
            el('erro').textContent = erro;
            el('erro').hidden = !erro;
            if (!erro) Object.assign(estado, { de, ate });
            atualizar();
        }

        function escolherPeriodo(opcao) {
            const [ano, mes] = FIM_DA_BASE.split('-').map(Number);
            const inicio = new Date(ano, mes - Number(opcao), 1);
            el('de').value = paraBR(opcao === 'tudo' ? INICIO_DA_BASE
                : `${inicio.getFullYear()}-${doisDigitos(inicio.getMonth() + 1)}`);
            el('ate').value = paraBR(FIM_DA_BASE);
            lerPeriodo();
        }

        raiz.addEventListener('click', e => {
            const botao = e.target.closest('button');
            if (!botao) return;
            const { ciItem, ciPeriodo, ciSelecao, ci } = botao.dataset;
            if (ciItem) {
                if (!estado.selecionados.delete(ciItem)) estado.selecionados.add(ciItem);
                atualizar();
            } else if (ciPeriodo) {
                escolherPeriodo(ciPeriodo);
            } else if (ciSelecao) {
                estado.selecionados = new Set(ciSelecao === 'atuais' ? ITENS.filter(i => !i.encerrada).map(i => i.id) : []);
                atualizar();
            } else if (ci === 'pdf') {
                gerarPdf();
            }
        });
        raiz.addEventListener('input', e => {
            const campo = e.target.dataset.ci;
            if (campo !== 'de' && campo !== 'ate') return;
            const d = e.target.value.replace(/\D/g, '').slice(0, 6);
            e.target.value = d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
            if (d.length === 6) lerPeriodo();
        });
        raiz.addEventListener('change', e => {
            const campo = e.target.dataset.ci;
            if (campo === 'de' || campo === 'ate') lerPeriodo();
            if (campo === 'modo') { estado.modo = e.target.value; atualizar(); }
        });
        // A fonte dos reajustes pode ter mudado na Guia 1 desde a última visita.
        document.querySelector('#navGuias [data-guia="conferencia-indices"]')?.addEventListener('click', atualizar);

        atualizar();
    }

    // ---------------------------------------------------------------------
    // PDF próprio (impressão do navegador, como nos demais relatórios)
    // ---------------------------------------------------------------------

    function gerarPdf() {
        const itens = itensSelecionados();
        if (!itens.length) return;
        document.getElementById('ciPortal')?.remove();

        const agora = new Date();
        const emissao = `${agora.toLocaleDateString('pt-BR')} às ${agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
        const fonteRodape = 'font: 7pt Arial, Helvetica, sans-serif; color: #475569; border-top: 0.75pt solid #00a8b5; padding-top: 2mm; vertical-align: top;';
        const portal = document.createElement('div');
        portal.id = 'ciPortal';
        portal.className = 'ci-doc';
        portal.innerHTML = `
            <style>@page { size: A4 portrait; margin: 12mm 12mm 17mm;
                @bottom-left { ${fonteRodape} text-align: left; width: 70%; content: "ContadJus • Conferência de Índices"; }
                @bottom-right { ${fonteRodape} text-align: right; width: 30%; content: "Página " counter(page) " de " counter(pages); } }</style>
            <div class="ci-cabecalho">
                <img src="assets/contadjus-logo-relatorio.png" alt="ContadJus">
                <div><div class="ci-titulo">CONFERÊNCIA DE ÍNDICES</div>
                <div>Índices e reajustes gravados no sistema</div>
                <div>Emissão: ${esc(emissao)}</div></div>
            </div>
            <div class="ci-ficha">
                <div><span>Período</span>${paraBR(estado.de)} a ${paraBR(estado.ate)}</div>
                <div><span>Itens selecionados</span>${esc(itens.map(i => i.nome).join(', '))}</div>
            </div>
            ${avisoExterno()}${itens.map(montarBloco).join('')}
            <p class="ci-nota">Documento de consulta. Reproduz os valores usados pelo ContadJus na data da emissão e não contém dados de processo.</p>`;
        document.body.appendChild(portal);

        // O navegador sugere o título da página como nome do arquivo.
        const tituloOriginal = document.title;
        const limpar = () => {
            window.removeEventListener('afterprint', limpar);
            document.title = tituloOriginal;
            portal.remove();
        };
        const imprimir = () => {
            document.title = `ContadJus - Conferência de índices - ${agora.getFullYear()}-${doisDigitos(agora.getMonth() + 1)}-${doisDigitos(agora.getDate())}`;
            window.addEventListener('afterprint', limpar);
            window.print();
        };
        // Espera o logo, para ele não faltar no primeiro PDF.
        const logo = portal.querySelector('img');
        logo.decode().catch(() => logo.remove()).then(imprimir);
    }

    // ---------------------------------------------------------------------
    // Estilo
    // ---------------------------------------------------------------------

    const CSS = `
.ci-grupo { margin-top: 1.25rem; }
.ci-grupo h3 { font-size: .95rem; font-weight: 700; color: #1e3a8a; margin: 0 0 .5rem; }
.ci-botoes { display: grid; grid-template-columns: repeat(auto-fill, minmax(145px, 1fr)); gap: .6rem; }
.ci-botao { display: flex; flex-direction: column; align-items: flex-start; gap: .1rem; padding: .65rem .8rem; text-align: left; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: .5rem; color: #334155; cursor: pointer; transition: border-color .2s, background .2s; }
.ci-botao:hover { border-color: #2563eb; }
.ci-botao[aria-pressed="true"] { background: #eff6ff; border-color: #2563eb; box-shadow: inset 0 0 0 1px #2563eb; }
.ci-botao:focus-visible, .ci-acao:focus-visible { outline: 3px solid #93c5fd; outline-offset: 2px; }
.ci-botao .ci-nome { font-size: .8rem; font-weight: 600; }
.ci-botao[aria-pressed="true"] .ci-nome::before { content: "✓ "; color: #1d4ed8; }
.ci-botao strong { font-size: 1rem; color: #0f172a; font-variant-numeric: tabular-nums; }
.ci-botao .ci-quando { font-size: .75rem; color: #475569; }
.ci-botao .ci-aviso { font-size: .72rem; color: #92400e; }
.ci-barra { display: flex; flex-wrap: wrap; align-items: center; gap: .6rem; margin-top: 1.25rem; font-size: .85rem; color: #475569; }
.ci-barra-acoes { margin-top: .75rem; padding-bottom: 1rem; border-bottom: 1px solid #e2e8f0; }
.ci-barra input, .ci-barra select { margin-left: .25rem; padding: .4rem .55rem; border: 1px solid #cbd5e1; border-radius: .375rem; background: #fff; color: #1e293b; }
.ci-barra input { width: 6rem; }
.ci-acao { padding: .45rem .8rem; border: 1px solid #cbd5e1; border-radius: .375rem; background: #fff; color: #334155; font-weight: 600; cursor: pointer; }
.ci-acao:hover { border-color: #2563eb; color: #1d4ed8; }
.ci-acao.ci-pdf { margin-left: auto; padding: .55rem 1.2rem; background: #002b66; border-color: #002b66; color: #fff; }
.ci-acao.ci-pdf:hover { background: #1e3a8a; color: #fff; }
.ci-acao:disabled { opacity: .45; cursor: not-allowed; }
.ci-erro { margin-top: .5rem; font-size: .85rem; color: #b91c1c; }

.ci-doc { color: #1e293b; font-family: Arial, Helvetica, sans-serif; font-size: 13px; line-height: 1.35; }
.ci-doc .ci-bloco { margin-top: 1.5em; }
.ci-doc .ci-bloco h3 { margin: 0; padding-bottom: .2em; font-size: 1.15em; font-weight: 700; color: #002b66; border-bottom: 1.5px solid #00a8b5; }
.ci-doc .ci-info { margin: .4em 0 .5em; color: #475569; font-size: .92em; }
.ci-doc .ci-nota { margin: .35em 0 0; color: #475569; font-size: .88em; }
.ci-doc .ci-vazio { margin: .8em 0; color: #475569; }
.ci-doc .ci-alerta { margin: 1em 0 0; padding: .6em .8em; background: #fffbeb; border: 1px solid #fcd34d; color: #78350f; }
.ci-doc .ci-rolagem { overflow-x: auto; }
.ci-doc .ci-tabela { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
.ci-doc .ci-estreita { max-width: 460px; }
.ci-doc .ci-matriz { table-layout: fixed; min-width: 800px; }
.ci-doc .ci-tabela th { padding: .4em .5em; background: #002b66; color: #fff; font-weight: 700; text-align: left; white-space: nowrap; }
.ci-doc .ci-tabela td { padding: .32em .5em; border-bottom: 1px solid #cbd5e1; white-space: nowrap; }
.ci-doc .ci-tabela tbody tr:nth-child(even) td { background: #f1f5f9; }
.ci-doc .ci-tabela .ci-inicio td { border-top: 1.5px solid #94a3b8; }
.ci-doc .ci-tabela .ci-num { text-align: right; }
.ci-doc .ci-tabela .ci-chave { font-weight: 700; color: #002b66; }
.ci-doc .ci-tabela .ci-sem { color: #94a3b8; }
.ci-doc .ci-tabela .ci-pendente { color: #92400e; font-style: italic; }
.ci-doc .ci-cabecalho { display: flex; justify-content: space-between; align-items: center; padding-bottom: 3mm; border-bottom: 1.5pt solid #00a8b5; }
.ci-doc .ci-cabecalho img { height: 17mm; width: auto; }
.ci-doc .ci-cabecalho > div { margin-left: auto; text-align: right; color: #475569; }
.ci-doc .ci-titulo { font-size: 1.6em; font-weight: 700; color: #002b66; }
.ci-doc .ci-ficha { margin-top: 3mm; padding: 2mm 3mm; background: #f8fafc; border: 1px solid #cbd5e1; }
.ci-doc .ci-ficha span { display: inline-block; min-width: 32mm; font-weight: 700; color: #002b66; }

@media screen { #ciPortal { position: absolute; left: -10000px; width: 186mm; } }
@media print {
    body > #ciPortal { display: block !important; font-size: 8.5pt; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    #ciPortal .ci-rolagem { overflow: visible; }
    #ciPortal .ci-matriz { font-size: 7pt; min-width: 0; }
    #ciPortal .ci-matriz th, #ciPortal .ci-matriz td { padding-left: .3em; padding-right: .3em; }
    #ciPortal thead { display: table-header-group; }
    #ciPortal tr, #ciPortal .ci-ficha { break-inside: avoid; }
    #ciPortal h3, #ciPortal .ci-info { break-after: avoid; }
    #ciPortal .ci-nota { break-before: avoid; }
}
`;

    function iniciar() {
        const raiz = document.getElementById('guia-conferencia-indices');
        if (!raiz) return;
        const estilo = document.createElement('style');
        estilo.id = 'ciEstilos';
        estilo.textContent = CSS;
        document.head.appendChild(estilo);
        montarTela(raiz);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
    else iniciar();
})();

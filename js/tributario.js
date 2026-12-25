// =====================================================================
// AÇÕES TRIBUTÁRIAS: LIGAÇÃO COM AS GUIAS (B136)
//
// Com o tipo de ação "Ações Tributárias", os botões das Guias 5, 6 e 7 passam
// a usar js/motor-tributario.js. Para isso, as funções abaixo são envolvidas
// aqui, sem alterar js/admin-encadeamentos.js nem js/requisitorio.js. Nos
// outros tipos de ação a chamada segue direto para a função original.
//
// Precisa ser carregado depois desses dois arquivos.
// =====================================================================
(function () {
    'use strict';

    const motor = window.MotorTributario;
    const porId = id => document.getElementById(id);
    const ativo = () => porId('tipoAcao')?.value === 'tributaria';
    const doMotor = p => p?.motor === 'tributario';
    const termoSelic = () => porId('tributarioTermoSelic')?.value || 'competencia';
    const ajuizamentoISO = () => guia6ObterCompetenciaAjuizamentoISO();
    const original = {};
    let parametrosAnteriores = null;

    function envolver(nome, substituta, condicao = ativo) {
        original[nome] = window[nome];
        window[nome] = function (...args) {
            return (condicao(...args) ? substituta : original[nome]).apply(this, args);
        };
    }

    // ------------------------------ Guia 4 → 5 ------------------------------

    envolver('coletarDiferencasParaAtualizacao', () =>
        window.contadjusAcoesGerais.coletarParaAtualizacao().map(item => {
            const iso = motor.lerISO(item.competencia);
            const m = iso ? motor.moeda(iso) : { divisor: 1 };
            if (m.divisor === 1) return item;
            // Sem arredondar: em R$ o valor antigo pode ser fração de centavo.
            return { competencia: item.competencia, diferenca: item.diferenca / m.divisor, valorNaMoeda: item.diferenca, moeda: m.simbolo };
        }));

    envolver('importarDiferencasGuia4ParaAtualizacao', () => {
        const dados = coletarDiferencasParaAtualizacao();
        if (!dados.length) {
            limparDiferencasAtualizacao('⚠️ Nenhum recolhimento com valor encontrado na Guia 4.');
            return;
        }
        window.diferencasAtualizacaoAtual = dados;
        renderizarTabelaCorrigida(dados);
    });

    // --------------------------------- Guia 5 --------------------------------

    envolver('calcularAtualizacaoGuia5', () => {
        const avisar = (texto, cor) => {
            const el = porId('statusAtualizacao');
            if (el) { el.textContent = texto; el.className = 'text-sm ' + cor; }
        };
        limparResultadosAtualizacaoPreservandoDiferencas();
        try {
            const parcelas = window.diferencasAtualizacaoAtual || [];
            if (!parcelas.length) throw new Error('Informe os recolhimentos na Guia 4.');
            const dataBR = porId('dataAtualizacao2').value.trim();
            const conta = motor.lerISO(dataBR);
            if (!conta) throw new Error('Informe a data de atualização no formato MM/AAAA.');
            const transitoBR = porId('inicioJuros2').value.trim();
            const transito = motor.lerISO(transitoBR);
            if (transitoBR && !transito) throw new Error('Informe o trânsito em julgado no formato MM/AAAA ou deixe em branco.');

            const r = motor.calcular({ parcelas, conta, transito, termoSelic: termoSelic() });
            if (!r.itens.length) throw new Error('Nenhum recolhimento é anterior à data de atualização.');
            const p = motor.parametros();
            window.resultadosAtualizacao = Object.assign(r, {
                dataAtualizacao: dataBR, dataAtualizacaoISO: conta, limiteCompetenciaCalculada: dataBR,
                parametrosCorrecao: p.correcao, parametrosJuros: null, parametrosSelic: p.selic,
                termoSelic: termoSelic()
            });
            renderizarTabelaCorrigida(r.itens);
            const fora = parcelas.length - r.itens.length;
            avisar((r.termoSelic === 'competencia'
                ? '✅ Atualização calculada pela tabela de Selic do CJF, na linha do mês da parcela.'
                : '✅ Atualização calculada pelo item 4.4 do Manual.') +
                (fora ? ` ${fora} recolhimento(s) posterior(es) à data de atualização ficaram de fora.` : ''), 'text-green-700');
        } catch (erro) {
            window.resultadosAtualizacao = null;
            avisar('❌ ' + erro.message, 'text-red-700');
        }
    });

    // A tabela é desenhada pela função de sempre; aqui só se mostra o valor na
    // moeda da época e se escondem as colunas de juros quando não há juros.
    const desenharTabela = window.renderizarTabelaCorrigida;
    window.renderizarTabelaCorrigida = function (dados) {
        desenharTabela(dados);
        const container = porId('containerTabelaDiferencas');
        container?.classList.toggle('sem-juros', ativo() && !(dados || []).some(i => i.valorJuros));
        if (!ativo()) return;
        const antigos = new Map((dados || []).filter(i => i.moeda).map(i => [i.competencia, i]));
        if (!antigos.size) return;
        const iguais = {};
        document.querySelectorAll('#corpoDiferencasAtualizacao tr').forEach(tr => {
            const comp = tr.cells[0].textContent;
            // Dois recolhimentos no mesmo mês saem na ordem em que foram dados.
            const doMes = dados.filter(i => i.moeda && i.competencia === comp);
            const item = doMes[iguais[comp] = (iguais[comp] ?? -1) + 1];
            if (item) tr.cells[1].textContent = valorNaMoeda(item);
        });
    };

    const valorNaMoeda = item => item.moeda + ' ' +
        item.valorNaMoeda.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    // --------------------------------- Guia 6 --------------------------------

    // Usadas pela Guia 6 para atualizar o valor renunciado, que nasce no
    // ajuizamento e já inclui o 1% desse mês: a Selic segue do mês seguinte.
    // Reconhecidas pelos parâmetros, e não pela tela.
    envolver('guia5CalcularCoeficienteMensal', iso => ({ coeficiente: motor.coeficiente(iso), criterio: motor.NOME }),
        (iso, conta, parametros) => doMotor(parametros));
    envolver('guia5CalcularSelic', (item, conta) => {
        const r = motor.selic(item.competenciaISO, conta, 'recolhimento');
        return {
            inicioSelicEfetivoISO: r.inicio, fimSelicISO: conta, quantidadeMesesSelic: r.detalhamento.length,
            percentualSelic: r.percentual, valorSelic: item.valorCorrigido * r.percentual / 100, detalhamentoSelic: r.detalhamento
        };
    }, (item, conta, parametros) => doMotor(parametros));

    envolver('calcularAtualizacaoAteAjuizamento', () => {
        const conta = ajuizamentoISO();
        if (!conta) throw new Error('Informe uma Data do Ajuizamento válida no formato DD/MM/AAAA.');
        const r = motor.calcular({
            parcelas: window.diferencasAtualizacaoAtual || [], conta,
            transito: motor.lerISO(porId('inicioJuros2').value), termoSelic: termoSelic()
        });
        if (!r.itens.length) throw new Error('Nenhum recolhimento é anterior ao ajuizamento.');
        r.itens.forEach(i => {
            i.total = i.valorCorrigido + i.valorJuros + i.valorSelic;
            i.fracaoAplicada = 1;
            i.competenciaAjuizamento = i.competenciaISO === conta;
        });
        const p = motor.parametros();
        window.resultadosAjuizamentoAtualizacao = Object.assign(r, {
            dataFinal: motor.paraBR(conta), competenciaFinal: conta,
            dataBaseAtualizacaoISO: conta, dataBaseAtualizacao: motor.paraBR(conta),
            tratamentoMesAjuizamento: 'integral',
            parametrosCorrecao: p.correcao, parametrosJuros: null, parametrosSelic: p.selic,
            totalAtualizado: r.totalCorrigido + r.totalJuros + r.totalSelic
        });
        renderizarMemoriaAjuizamento();
        const nota = porId('notaDataBaseRenuncia');
        if (nota) nota.textContent = `Valores atualizados até o mês do ajuizamento (${motor.paraBR(conta)}) pelo item 4.4 do Manual: Selic até o mês anterior e 1% no mês.`;
        return window.resultadosAjuizamentoAtualizacao;
    });

    // --------------------------------- Guia 7 --------------------------------

    // Honorários sobre o valor da causa seguem as ações condenatórias em geral
    // (Manual, itens 4.1.4.1 e 4.2.1), com juros só a partir do trânsito.
    envolver('reqCalcularAtualizacaoValorCausa', () => {
        const antes = [window.parametrosCorrecaoAtual, window.parametrosJurosAtual, window.parametrosSelicAtual];
        const geral = ENCADEAMENTOS_OFICIAIS['MC-ACOES-GERAL-2026'];
        try {
            window.parametrosCorrecaoAtual = geral.correcao;
            window.parametrosJurosAtual = motor.lerISO(porId('inicioJuros2').value) ? geral.juros : null;
            window.parametrosSelicAtual = geral.selic;
            return original.reqCalcularAtualizacaoValorCausa();
        } finally {
            [window.parametrosCorrecaoAtual, window.parametrosJurosAtual, window.parametrosSelicAtual] = antes;
        }
    });

    // Honorários até a sentença: os recolhimentos anteriores a ela, já
    // atualizados na Guia 5, com a mesma proporção do mês da sentença.
    envolver('reqCalcularBaseAteSentenca', () => {
        const limite = reqObterDataLimiteSucumbencia();
        const g5 = window.resultadosAtualizacao;
        const total = { principal: 0, juros: 0, selic: 0 };
        const detalhe = window.ultimoDetalhamentoAteSentenca = {
            data: limite.valida ? limite.descricao : (limite.valor || ''), dataIso: limite.valida ? limite.iso : null, itens: []
        };
        if (!limite.valida || !g5) return total;
        detalhe.dataAtualizacao = g5.dataAtualizacao;
        detalhe.dataAtualizacaoIso = g5.dataAtualizacaoISO;
        g5.itens.filter(i => i.competenciaISO <= limite.iso).forEach(i => {
            const parcial = i.competenciaISO === limite.iso && limite.dia !== null;
            const f = parcial ? limite.dia / limite.diasMes : 1;
            const linha = {
                competencia: i.competencia, valorOriginalIntegral: i.diferenca, valorOriginal: i.diferenca * f,
                diasConsiderados: parcial ? limite.dia : null, diasMes: parcial ? limite.diasMes : null, fatorProRata: f,
                coeficiente: i.coeficiente, valorCorrigido: i.valorCorrigido * f, valorJuros: i.valorJuros * f, valorSelic: i.valorSelic * f
            };
            linha.total = linha.valorCorrigido + linha.valorJuros + linha.valorSelic;
            detalhe.itens.push(linha);
            total.principal += linha.valorCorrigido;
            total.juros += linha.valorJuros;
            total.selic += linha.valorSelic;
        });
        detalhe.totais = Object.assign({ total: total.principal + total.juros + total.selic }, total);
        return total;
    });

    // ------------------------------- Tela e caso ------------------------------

    function usarParametros() {
        const p = motor.parametros();
        window.parametrosCorrecaoAtual = p.correcao;
        window.parametrosJurosAtual = null;
        window.parametrosSelicAtual = p.selic;
        atualizarEncadeamentosVisuais();
        atualizarBotoesAtualizacao();
    }

    // O critério tributário é sempre o do Manual, mesmo que o arquivo do caso
    // traga outro.
    function garantirParametros() {
        if (ativo()) usarParametros();
    }

    function apagarResultados() {
        limparDiferencasAtualizacao('Diferenças sincronizadas automaticamente com a Guia 4.');
        if (window.resultadoAjuizamento) zerarDemandaCondenatoria();
        sincronizarRequisitorio();
    }

    function aoMudarTipo() {
        const tributaria = ativo();
        document.documentElement.classList.toggle('acao-tributaria', tributaria);
        ['inicioJuros', 'inicioJuros2'].forEach(id => {
            const rotulo = porId(id)?.parentElement.querySelector('label');
            if (!rotulo) return;
            rotulo.dataset.textoOriginal = rotulo.dataset.textoOriginal || rotulo.textContent;
            rotulo.textContent = tributaria ? 'Trânsito em julgado (opcional)' : rotulo.dataset.textoOriginal;
        });
        const usando = doMotor(window.parametrosCorrecaoAtual);
        if (tributaria && !usando) {
            parametrosAnteriores = [window.parametrosCorrecaoAtual, window.parametrosJurosAtual, window.parametrosSelicAtual];
            apagarResultados();
            usarParametros();
        } else if (!tributaria && usando) {
            [window.parametrosCorrecaoAtual, window.parametrosJurosAtual, window.parametrosSelicAtual] = parametrosAnteriores || [null, null, null];
            apagarResultados();
            atualizarEncadeamentosVisuais();
            atualizarBotoesAtualizacao();
        }
        if (!tributaria) parametrosAnteriores = null;
        avisarMoeda();
    }

    function temMoedaAntiga() {
        return ativo() && window.contadjusAcoesGerais.coletarParaAtualizacao().some(i => {
            const iso = motor.lerISO(i.competencia);
            return iso && motor.moeda(iso).divisor > 1;
        });
    }

    function avisarMoeda() {
        porId('tributarioAvisoMoeda')?.classList.toggle('hidden', !temMoedaAntiga());
    }

    document.addEventListener('contadjus:guia4-composicao-alterada', () => {
        if (!ativo()) return;
        window.diferencasAtualizacaoAtual = coletarDiferencasParaAtualizacao();
        atualizarBotoesAtualizacao();
        avisarMoeda();
    });

    document.addEventListener('DOMContentLoaded', () => {
        document.querySelector('.nav-guia button[data-guia="atualizacao"]')?.addEventListener('click', () => {
            if (!ativo()) return;
            // Ao reabrir a guia, mantém na tela o cálculo já feito.
            const calculado = window.resultadosAtualizacao;
            importarDiferencasGuia4ParaAtualizacao();
            if (calculado && window.diferencasAtualizacaoAtual) calcularAtualizacaoGuia5();
        });
    });

    window.contadjusTributario = { aoMudarTipo, garantirParametros, valorNaMoeda, temMoedaAntiga };
})();

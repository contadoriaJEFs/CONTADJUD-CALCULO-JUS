// =====================================================================
// MOTOR TRIBUTÁRIO (B136)
// Repetição de indébito tributário: Manual de Cálculos da Justiça Federal,
// dezembro de 2026, Capítulo 4, itens 4.4.1.1 (indexadores) e 4.4.2 (juros).
//
// Separado dos demais motores: não chama nenhuma função deles e não mexe na
// tela. Só lê as séries da pasta data/.
//
// Regras:
// - até 12/1995: correção pelos indexadores da tabela do item 4.4.1.1,
//   levada até 01/1996;
// - a partir de 01/1996: só a Selic, somada mês a mês (capitalização
//   simples) até o mês anterior ao da conta, mais 1% no mês da conta;
// - início da Selic, à escolha do usuário:
//   'competencia'  o próprio mês da parcela: o percentual é o da linha desse
//                  mês na tabela de Selic acumulada do CJF (padrão);
//   'recolhimento' o mês seguinte ao recolhimento (Nota 1 do item 4.4.1.1 e
//                  observação 3 da tabela);
//   'ajuste'       IRPF sujeito a ajuste anual: o mês seguinte ao do prazo
//                  final de entrega da declaração, e não o da retenção;
// - juros de 1% ao mês antes de 1996 só se o trânsito em julgado for
//   anterior a 1996.
// =====================================================================
window.MotorTributario = (function () {
    'use strict';

    const NOME = 'Manual de Cálculos 12/2026: repetição de indébito tributário (item 4.4)';
    const INICIO_SELIC = '1996-01';
    const PRIMEIRO_MES = '1986-03';

    // Valor da OTN em 01/1989, em cruzados novos (tabela do item 4.4.1.1).
    const OTN_JAN_1989 = 6.17;
    // IPCA série especial de 12/1991. Resulta da própria Ufir de 01/1992 (Lei
    // 8.383/1991, art. 2º): 597,06 = 126,8621 x INPC de 02 a 11/1991 x 1,2288.
    const IPCA_ESPECIAL_DEZ_1991 = 1.2288;

    // Encadeamento só para exibição na Guia 5 e no relatório.
    const PERIODOS_CORRECAO = [
        ['OTN', '03/1986', '12/1988'], ['IPC', '01/1989', '02/1989'], ['BTN', '03/1989', '02/1990'],
        ['IPC', '03/1990', '02/1991'], ['INPC', '03/1991', '11/1991'], ['IPCA série especial', '12/1991', '12/1991'],
        ['UFIR', '01/1992', '01/1996']
    ];

    const numero = iso => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1;
    const paraISO = n => Math.floor(n / 12) + '-' + String(n % 12 + 1).padStart(2, '0');
    const paraBR = iso => iso.slice(5, 7) + '/' + iso.slice(0, 4);
    const seguinte = iso => paraISO(numero(iso) + 1);

    function lerISO(texto) {
        const m = String(texto || '').trim().match(/^(\d{2}|13º)\/(\d{4})$/);
        if (!m) return null;
        const mes = m[1] === '13º' ? 12 : Number(m[1]);
        return mes >= 1 && mes <= 12 ? m[2] + '-' + String(mes).padStart(2, '0') : null;
    }

    function serie(base, codigo, iso) {
        const valor = base && base[codigo] && base[codigo][iso];
        if (!(valor > 0)) throw new Error(`Falta o índice ${codigo} de ${paraBR(iso)} na base.`);
        return valor;
    }
    const fator = (codigo, iso) => serie(window.BASE_INDEXADORES_ATUALIZACAO, codigo, iso);
    const nominal = (codigo, iso) => serie(window.VALORES_NOMINAIS_INDEXADORES, codigo, iso);

    // Moeda do mês do recolhimento e quantas unidades formam R$ 1,00.
    function moeda(iso) {
        if (iso >= '1994-07') return { simbolo: 'R$', divisor: 1 };
        if (iso >= '1993-08') return { simbolo: 'CR$', divisor: 2750 };
        if (iso >= '1990-03') return { simbolo: 'Cr$', divisor: 2750000 };
        if (iso >= '1989-01') return { simbolo: 'NCz$', divisor: 2750000 };
        return { simbolo: 'Cz$', divisor: 2750000000 };
    }

    // Correção do mês do recolhimento até 01/1996, sem o corte de zeros das
    // trocas de moeda (tratado em moeda()).
    function coeficiente(iso) {
        if (iso < PRIMEIRO_MES) {
            throw new Error(`Recolhimento de ${paraBR(iso)}: a base não tem a ORTN. O cálculo tributário começa em ${paraBR(PRIMEIRO_MES)}.`);
        }
        if (iso >= INICIO_SELIC) return 1;
        let valor = 1;
        let mes = iso;
        if (mes < '1989-01') {
            valor *= OTN_JAN_1989 * 1000 / nominal('OTN', mes);
            mes = '1989-01';
        }
        for (; mes < '1989-03'; mes = seguinte(mes)) valor *= fator('IPC', mes);
        if (mes < '1990-03') {
            valor *= nominal('BTN', '1990-03') / nominal('BTN', mes);
            mes = '1990-03';
        }
        for (; mes < '1991-03'; mes = seguinte(mes)) valor *= fator('IPC', mes);
        for (; mes < '1991-12'; mes = seguinte(mes)) valor *= fator('INPC', mes);
        if (mes === '1991-12') {
            valor *= IPCA_ESPECIAL_DEZ_1991;
            mes = '1992-01';
        }
        return valor * nominal('UFIR_NOMINAL', INICIO_SELIC) / nominal('UFIR_NOMINAL', mes) * moeda(mes).divisor;
    }

    // Mês do prazo final de entrega da declaração do exercício.
    function prazoDeclaracao(exercicio) {
        const mes = exercicio === 2020 ? '06' : exercicio >= 2021 ? '05' : '04';
        return `${exercicio}-${mes}`;
    }

    function inicioSelic(iso, termo) {
        const ano = Number(iso.slice(0, 4));
        if (termo === 'ajuste' && ano >= 1995) return seguinte(prazoDeclaracao(ano + 1));
        if (iso < INICIO_SELIC) return INICIO_SELIC;
        return termo === 'competencia' ? iso : seguinte(iso);
    }

    function selic(iso, conta, termo) {
        const inicio = inicioSelic(iso, termo);
        const detalhamento = [];
        if (inicio > conta) return { percentual: 0, inicio: null, detalhamento };
        let soma = 0;
        for (let mes = inicio; mes < conta; mes = seguinte(mes)) {
            const taxa = window.BASE_INDEXADORES_JUROS?.SELIC?.[mes];
            // Zero na base é mês ainda não publicado, não taxa zero.
            if (!(taxa > 0)) throw new Error(`A Selic de ${paraBR(mes)} ainda não está na base de índices.`);
            soma += taxa;
            detalhamento.push({ competenciaISO: mes, indice: 'SELIC', taxaPercentual: taxa });
        }
        soma += 1;
        detalhamento.push({ competenciaISO: conta, indice: 'SELIC', taxaPercentual: 1 });
        return { percentual: Number(soma.toFixed(4)), inicio, detalhamento };
    }

    // 1% ao mês, simples, do mês seguinte ao trânsito até 12/1995.
    function mesesJurosAte1995(iso, transito) {
        if (!transito || transito >= INICIO_SELIC || iso >= INICIO_SELIC) return 0;
        return numero('1995-12') - numero(transito > iso ? transito : iso);
    }

    // parcelas: [{ competencia: 'MM/AAAA' ou '13º/AAAA', diferenca: valor em R$ }]
    function calcular({ parcelas, conta, transito = null, termoSelic = 'competencia' }) {
        if (!conta || conta < INICIO_SELIC) throw new Error('A data de atualização deve ser 01/1996 ou posterior.');
        const itens = [];
        const totais = { totalOriginal: 0, totalCorrigido: 0, totalJuros: 0, totalSelic: 0 };
        parcelas.forEach(parcela => {
            const iso = lerISO(parcela.competencia);
            if (!iso) throw new Error('Mês inválido: ' + parcela.competencia);
            if (iso > conta) return;
            const coef = coeficiente(iso);
            // O IRPF do 13º é retido em definitivo e não vai ao ajuste anual.
            const termo = termoSelic === 'ajuste' && parcela.competencia.startsWith('13º') ? 'recolhimento' : termoSelic;
            const taxa = selic(iso, conta, termo);
            const meses = mesesJurosAte1995(iso, transito);
            const valorCorrigido = parcela.diferenca * coef;
            const item = Object.assign({}, parcela, {
                competenciaISO: iso,
                criterio: iso < INICIO_SELIC ? 'Item 4.4.1.1 até 01/1996' : 'Selic',
                coeficiente: coef,
                valorCorrigido,
                percentualJurosAntesSelic: meses,
                percentualJurosTotal: meses,
                quantidadeMesesJuros: meses,
                valorJuros: valorCorrigido * meses / 100,
                criteriosJuros: meses ? ['JUROS_1_AM'] : [],
                detalhamentoJuros: [],
                inicioSelicISO: taxa.inicio,
                percentualSelic: taxa.percentual,
                valorSelic: valorCorrigido * taxa.percentual / 100,
                detalhamentoSelic: taxa.detalhamento
            });
            itens.push(item);
            totais.totalOriginal += parcela.diferenca;
            totais.totalCorrigido += item.valorCorrigido;
            totais.totalJuros += item.valorJuros;
            totais.totalSelic += item.valorSelic;
        });
        return Object.assign({ itens }, totais);
    }

    function parametros() {
        return {
            correcao: {
                tipoArquivo: 'parametros_atualizacao', tipoParametro: 'correcao_monetaria', motor: 'tributario', nome: NOME,
                periodos: PERIODOS_CORRECAO.map(([indice, inicio, fim]) => ({ indice, inicio, fim }))
            },
            selic: { tipoParametro: 'selic', motor: 'tributario', periodos: [{ indice: 'SELIC', inicio: '01/1996', fim: '' }] }
        };
    }

    return { NOME, calcular, coeficiente, selic, moeda, lerISO, paraBR, parametros };
})();

// =====================================================================
// CÁLCULO RÁPIDO (B127)
// ---------------------------------------------------------------------
// Lê a planilha preenchida pela parte, confere e preenche o caso.
// Não contém regra de cálculo: usa limparCaso() e aplicarDadosCaso(), os
// mesmos do Importar, e o recálculo que a tela já faz.
// A planilha é lida no próprio navegador; nada é enviado para a internet.
// =====================================================================

(function () {
    const FORM = window.FORMULARIO_CALCULO_RAPIDO;
    const MODELO = 'MC-PREVID-2026';
    const TAMANHO_MAXIMO = 5 * 1024 * 1024;
    const porId = id => document.getElementById(id);

    const CAMPOS = [
        ...FORM.secoes.flatMap(s => s.campos),
        ...Array.from({ length: FORM.limiteRecebidos }, (_, i) => FORM.camposRecebido.map(c =>
            Object.assign({}, c, { id: `r${i + 1}.${c.id}`, rotulo: `Recebido ${i + 1}: ${c.rotulo}` }))).flat()
    ];

    // --------------------------- Leitura do xlsx -----------------------

    // O xlsx é um zip com arquivos XML dentro.
    async function abrirZip(buffer) {
        const v = new DataView(buffer);
        let fim = buffer.byteLength - 22;
        while (fim >= 0 && v.getUint32(fim, true) !== 0x06054b50) fim--;
        if (fim < 0) throw new Error('zip');
        const arquivos = {};
        let p = v.getUint32(fim + 16, true);
        for (let n = v.getUint16(fim + 10, true); n > 0; n--) {
            if (v.getUint32(p, true) !== 0x02014b50) throw new Error('zip');
            const tamNome = v.getUint16(p + 28, true);
            const nome = new TextDecoder().decode(new Uint8Array(buffer, p + 46, tamNome));
            arquivos[nome] = { metodo: v.getUint16(p + 10, true), tamanho: v.getUint32(p + 20, true), inicio: v.getUint32(p + 42, true) };
            p += 46 + tamNome + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
        }
        return async nome => {
            const a = arquivos[nome];
            if (!a) return null;
            const inicio = a.inicio + 30 + v.getUint16(a.inicio + 26, true) + v.getUint16(a.inicio + 28, true);
            const dados = new Blob([new Uint8Array(buffer, inicio, a.tamanho)]);
            if (a.metodo !== 0 && a.metodo !== 8) throw new Error('zip');
            const fluxo = a.metodo === 8 ? dados.stream().pipeThrough(new DecompressionStream('deflate-raw')) : dados.stream();
            // Limite contra arquivo que cresce sem fim ao ser aberto.
            const leitor = fluxo.getReader();
            const partes = [];
            let total = 0;
            for (;;) {
                const { done, value } = await leitor.read();
                if (done) break;
                total += value.length;
                if (total > 40 * 1024 * 1024) throw new Error('grande');
                partes.push(value);
            }
            const xml = new DOMParser().parseFromString(await new Blob(partes).text(), 'application/xml');
            if (xml.getElementsByTagName('parsererror').length) throw new Error('xml');
            return xml;
        };
    }

    const tags = (no, nome) => Array.from(no.getElementsByTagNameNS('*', nome));
    // Ignora <rPh>, a leitura fonética que alguns programas guardam junto.
    const textoDe = no => tags(no, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');

    // Devolve as abas como listas de linhas: { numero, celulas: { A: valor } }.
    async function lerPlanilha(arquivo) {
        if (arquivo.size > TAMANHO_MAXIMO) throw new Error('O arquivo é grande demais para ser um formulário. Confira se escolheu a planilha certa.');
        const ler = await abrirZip(await arquivo.arrayBuffer());
        const livro = await ler('xl/workbook.xml');
        const relacoes = await ler('xl/_rels/workbook.xml.rels');
        if (!livro || !relacoes) throw new Error('zip');
        const base1904 = /^(1|true)$/.test(tags(livro, 'workbookPr')[0]?.getAttribute('date1904') || '');
        const textos = await ler('xl/sharedStrings.xml');
        const compartilhados = textos ? tags(textos, 'si').map(textoDe) : [];
        const caminhos = {};
        tags(relacoes, 'Relationship').forEach(r => {
            const alvo = r.getAttribute('Target');
            caminhos[r.getAttribute('Id')] = alvo.startsWith('/') ? alvo.slice(1) : 'xl/' + alvo.replace(/^\.\//, '');
        });
        const abas = [];
        for (const s of tags(livro, 'sheet')) {
            const id = Array.from(s.attributes).find(a => a.localName === 'id' && a.name !== 'id')?.value;
            const xml = caminhos[id] && await ler(caminhos[id]);
            if (!xml) continue;
            abas.push(tags(xml, 'row').map((linha, i) => {
                const celulas = {};
                tags(linha, 'c').forEach(c => {
                    const tipo = c.getAttribute('t');
                    const v = tags(c, 'v')[0]?.textContent;
                    let valor = '';
                    if (tipo === 's') valor = compartilhados[Number(v)] ?? '';
                    else if (tipo === 'inlineStr') valor = textoDe(c);
                    else if (tipo === 'e') valor = '';
                    else if (v === undefined || v === '') valor = '';
                    else if (!tipo || tipo === 'n') valor = Number(v);
                    else valor = v;
                    if (typeof valor === 'string') valor = valor.replace(/[\u00a0\s]+/g, ' ').trim();
                    if (valor !== '') celulas[(c.getAttribute('r') || '').replace(/\d/g, '')] = valor;
                });
                return { numero: Number(linha.getAttribute('r')) || i + 1, celulas };
            }));
        }
        // Data em que o arquivo foi salvo, para quando o formulário não traz a de preenchimento.
        let salvoEm = '';
        try {
            const propriedades = await ler('docProps/core.xml');
            const d = new Date(propriedades ? tags(propriedades, 'modified')[0]?.textContent : NaN);
            if (!isNaN(d)) salvoEm = dataBR({ dia: d.getDate(), mes: d.getMonth() + 1, ano: d.getFullYear() });
        } catch (e) { /* o arquivo não informa */ }
        return { abas, base1904, salvoEm };
    }

    const semAcento = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const chaveRotulo = t => semAcento(t).replace(/[^a-z0-9]/g, '');
    const CAMPO_POR_ROTULO = new Map(CAMPOS.map(c => [chaveRotulo(c.rotulo), c]));

    // Aceita dois formatos com os mesmos rótulos: o modelo do Excel (um campo por
    // linha) e a planilha de respostas de um formulário on-line (uma pessoa por linha).
    function localizarRespostas(abas) {
        for (const linhas of abas) {
            for (const linha of linhas) {
                const colunas = Object.entries(linha.celulas).filter(([, v]) => CAMPO_POR_ROTULO.has(chaveRotulo(v)));
                if (colunas.length < 5) continue;
                // Formulário on-line: a data da resposta é a de preenchimento.
                const carimbo = Object.keys(linha.celulas).find(c => /^(carimbodedatahora|timestamp)$/.test(chaveRotulo(linha.celulas[c])));
                return linhas.filter(l => l.numero > linha.numero && colunas.some(([c]) => c in l.celulas)).map(l => {
                    const brutos = {};
                    colunas.forEach(([c, rotulo]) => {
                        if (c in l.celulas) brutos[CAMPO_POR_ROTULO.get(chaveRotulo(rotulo)).id] = l.celulas[c];
                    });
                    if (carimbo in l.celulas && !('preenchimento' in brutos)) brutos.preenchimento = l.celulas[carimbo];
                    return brutos;
                });
            }
            const brutos = {};
            let achados = 0;
            linhas.forEach(l => {
                const campo = CAMPO_POR_ROTULO.get(chaveRotulo(l.celulas.A ?? ''));
                if (!campo) return;
                achados++;
                if ('B' in l.celulas) brutos[campo.id] = l.celulas.B;
            });
            if (achados >= 5) return Object.keys(brutos).length ? [brutos] : [];
        }
        return null;
    }

    // ------------------------- Conversão dos valores --------------------

    const dois = n => String(n).padStart(2, '0');
    const dataBR = d => `${dois(d.dia)}/${dois(d.mes)}/${d.ano}`;
    const numeroData = d => d.ano * 10000 + d.mes * 100 + (d.dia || 1);

    function deSerial(n, base1904) {
        const d = new Date(Date.UTC(1899, 11, 30) + (Math.floor(n) + (base1904 ? 1462 : 0)) * 86400000);
        return { dia: d.getUTCDate(), mes: d.getUTCMonth() + 1, ano: d.getUTCFullYear() };
    }

    function lerData(bruto, base1904, soMes) {
        let d = null;
        const digitos = String(bruto).replace(/\D/g, '');
        if (typeof bruto === 'number' && bruto > 366 && bruto < 100000) {
            d = deSerial(bruto, base1904);
        } else if (typeof bruto === 'number') {
            // Digitada sem barras: 15032022, ou 5032022 quando o Excel tira o zero.
            const t = digitos.length === 7 || (soMes && digitos.length === 5) ? '0' + digitos : digitos;
            if (t.length === 8) d = { dia: +t.slice(0, 2), mes: +t.slice(2, 4), ano: +t.slice(4) };
            else if (soMes && t.length === 6) d = { dia: 1, mes: +t.slice(0, 2), ano: +t.slice(2) };
        } else {
            const t = bruto.replace(/\s*[/.\-]\s*/g, '/').replace(/ \d{1,2}:.*$/, '');
            let m;
            if ((m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t))) d = { dia: +m[1], mes: +m[2], ano: +m[3] };
            else if ((m = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(t))) d = { dia: +m[3], mes: +m[2], ano: +m[1] };
            else if ((m = /^(\d{2})(\d{2})(\d{4})$/.exec(t))) d = { dia: +m[1], mes: +m[2], ano: +m[3] };
            else if (soMes && (m = /^(\d{1,2})\/(\d{4})$/.exec(t))) d = { dia: 1, mes: +m[1], ano: +m[2] };
        }
        if (d) {
            const t = new Date(d.ano, d.mes - 1, d.dia);
            if (d.ano < 1900 || d.ano > 2100 || t.getMonth() !== d.mes - 1 || t.getDate() !== d.dia) d = null;
        }
        if (!d) throw new Error(soMes ? 'mês não reconhecido; use MM/AAAA' : 'data não reconhecida; use dia, mês e ano, como 15/03/2022');
        return soMes ? { mes: d.mes, ano: d.ano } : d;
    }

    function lerNumero(bruto) {
        if (typeof bruto === 'number') return bruto;
        let t = bruto.replace(/R\$|%|\s/g, '');
        if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t) || /^\d+(,\d+)?$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
        else if (/^\d{1,3}(,\d{3})+\.\d+$/.test(t)) t = t.replace(/,/g, '');
        else if (!/^\d+\.\d{1,2}$/.test(t)) return NaN;
        return Number(t);
    }

    const emReais = n => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    // Devolve { valor, texto }: o valor já no formato do sistema e o que aparece na conferência.
    function converter(campo, bruto, base1904) {
        switch (campo.tipo) {
            case 'data': { const d = lerData(bruto, base1904); return { valor: d, texto: dataBR(d) }; }
            case 'mes': { const d = lerData(bruto, base1904, true); return { valor: d, texto: `${dois(d.mes)}/${d.ano}` }; }
            case 'moeda': {
                const n = Math.round(lerNumero(bruto) * 100) / 100;
                if (!(n > 0)) throw new Error('valor não reconhecido; use o formato 2.345,67');
                return { valor: emReais(n), numero: n, texto: 'R$ ' + emReais(n) };
            }
            case 'percentual': {
                let n = lerNumero(bruto);
                if (typeof bruto === 'number' && n > 0 && n <= 1) n *= 100; // célula em formato de porcentagem
                if (!(n > 0 && n <= 100)) throw new Error('percentual precisa ficar entre 0 e 100');
                return { valor: emReais(n), texto: emReais(n) + '%' };
            }
            case 'simnao': {
                const t = chaveRotulo(bruto);
                if (t !== 's' && t !== 'sim' && t !== 'n' && t !== 'nao') throw new Error('responda Sim ou Não');
                return { valor: t[0] === 's', texto: t[0] === 's' ? 'Sim' : 'Não' };
            }
            case 'lista': {
                const t = chaveRotulo(bruto);
                const opcao = campo.opcoes.find(o => chaveRotulo(o) === t) ||
                    (/^(assistencial|bpc|loas|bpcloas)$/.test(t) ? campo.opcoes[1] : null);
                if (!opcao) throw new Error('escolha uma das opções: ' + campo.opcoes.join(' ou '));
                return { valor: opcao === campo.opcoes[1] ? 'assistencial' : 'previdenciario', texto: opcao };
            }
            case 'cpf': {
                let t = String(bruto).replace(/\D/g, '');
                if (typeof bruto === 'number') t = t.padStart(11, '0');
                if (t.length !== 11) throw new Error('CPF precisa ter 11 números');
                const f = t.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
                return { valor: f, texto: f };
            }
            case 'digitos': {
                const t = String(bruto).replace(/\D/g, '');
                if (!t || t.length > campo.maximo) throw new Error(`use só números, até ${campo.maximo}`);
                return { valor: t, texto: t };
            }
            default: {
                const t = String(bruto).slice(0, 200);
                return { valor: t, texto: t };
            }
        }
    }

    function cpfValido(cpf) {
        const n = cpf.replace(/\D/g, '').split('').map(Number);
        if (new Set(n).size === 1) return false;
        return [9, 10].every(k => {
            const soma = n.slice(0, k).reduce((s, d, i) => s + d * (k + 1 - i), 0);
            return (soma * 10) % 11 % 10 === n[k];
        });
    }

    // Mês anterior ao de hoje, em MM/AAAA.
    function mesAnterior() {
        const h = new Date();
        const d = new Date(h.getFullYear(), h.getMonth() - 1, 1);
        return { mes: d.getMonth() + 1, ano: d.getFullYear() };
    }
    const mesBR = d => `${dois(d.mes)}/${d.ano}`;

    // ----------------------------- Conferência --------------------------

    function conferir(brutos, base1904) {
        const lidos = {}, erros = {}, avisos = {};
        const erro = (id, texto) => { if (!erros[id]) erros[id] = texto; };
        const avisar = (id, texto) => { avisos[id] = avisos[id] ? avisos[id] + ' ' + texto : texto; };

        CAMPOS.forEach(c => {
            if (!(c.id in brutos)) return;
            try { lidos[c.id] = converter(c, brutos[c.id], base1904); }
            catch (e) { erro(c.id, `"${String(brutos[c.id]).slice(0, 60)}": ${e.message}.`); }
        });
        FORM.secoes.forEach(s => s.campos.forEach(c => {
            if (c.obrigatorio && !(c.id in brutos)) erro(c.id, 'Falta preencher.');
        }));

        const val = id => lidos[id]?.valor;
        const antes = (a, b) => val(a) && val(b) && numeroData(val(a)) < numeroData(val(b));
        const hoje = new Date();
        const hojeNum = hoje.getFullYear() * 10000 + (hoje.getMonth() + 1) * 100 + hoje.getDate();
        const atualizacao = mesAnterior();
        const atualizacaoNum = atualizacao.ano * 100 + atualizacao.mes;

        CAMPOS.filter(c => c.tipo === 'data').forEach(c => {
            if (val(c.id) && numeroData(val(c.id)) > hojeNum) erro(c.id, `A data ${lidos[c.id].texto} ainda não chegou.`);
        });

        // Regras do benefício, iguais para o reconhecido e os recebidos.
        function conferirBeneficio(prefixo) {
            const id = c => prefixo + c;
            const dib = val(id('dib'));
            const sm = val(id('salarioMinimo')) || val(id('tipo')) === 'assistencial';
            if (!sm && !(id('rmi') in brutos)) erro(id('rmi'), 'Falta preencher.');
            if (val(id('tipo')) === 'assistencial' && val(id('salarioMinimo')) === false) {
                avisar(id('salarioMinimo'), 'BPC/LOAS é sempre de um salário mínimo; o sistema vai usar Sim.');
            }
            if (dib) {
                if (dib.ano * 100 + dib.mes < 199407) erro(id('dib'), 'O sistema só evolui benefícios a partir de 07/1994.');
                else if (dib.ano * 100 + dib.mes > atualizacaoNum) erro(id('dib'), `É posterior à data de atualização (${mesBR(atualizacao)}).`);
                const lim = obterLimitadores(mesBR(dib));
                const rmi = lidos[id('rmi')]?.numero;
                if (lim && rmi && sm && Math.abs(rmi - lim.salarioMinimo) > 0.005) {
                    avisar(id('rmi'), `Benefício de salário mínimo: o sistema vai usar R$ ${emReais(lim.salarioMinimo)}, e não este valor.`);
                } else if (lim && rmi && !sm) {
                    if (rmi > lim.teto) avisar(id('rmi'), `Está acima do teto da época, R$ ${emReais(lim.teto)}.`);
                    if (rmi < lim.salarioMinimo) avisar(id('rmi'), `Está abaixo do salário mínimo da época, R$ ${emReais(lim.salarioMinimo)}.`);
                }
            }
            if (antes(id('dip'), id('dib'))) erro(id('dip'), 'A DIP não pode ser anterior à DIB.');
        }

        conferirBeneficio('');
        if (val('cpf') && !cpfValido(val('cpf'))) avisar('cpf', 'Os números verificadores não conferem. Veja se o CPF está certo.');
        if (antes('citacao', 'ajuizamento')) avisar('citacao', 'É anterior ao ajuizamento. Confira as duas datas.');
        if (antes('ajuizamento', 'dib')) avisar('dib', 'É posterior ao ajuizamento. Confira.');
        if (!('preenchimento' in brutos)) {
            avisar('preenchimento', salvoEm
                ? `Não foi informada. O relatório vai mostrar a data em que a planilha foi salva, ${salvoEm}.`
                : 'Não foi informada. O relatório vai dizer que os dados vieram de formulário, sem a data.');
        }
        if (!('processo' in brutos)) avisar('processo', 'Não foi informado. O cálculo sai sem o número.');
        if (val('transformado') && !('dibAnterior' in brutos)) erro('dibAnterior', 'Falta preencher, porque a resposta anterior foi Sim.');
        if (!val('transformado') && val('dibAnterior')) erro('transformado', 'Há DIB do benefício anterior, mas a resposta não é Sim.');
        if (val('transformado') && antes('dib', 'dibAnterior')) erro('dibAnterior', 'Não pode ser posterior à DIB.');
        if (val('tipo') === 'assistencial') {
            if (val('abono')) avisar('abono', 'BPC/LOAS não tem 13º; o sistema vai usar Não.');
            if (val('transformado')) erro('transformado', 'O sistema não aceita transformação em BPC/LOAS.');
        }
        const ultimo = val('ultimoMes');
        if (ultimo) {
            const n = ultimo.ano * 100 + ultimo.mes;
            if (val('dib') && n < val('dib').ano * 100 + val('dib').mes) erro('ultimoMes', 'É anterior à DIB.');
            if (n > atualizacaoNum) erro('ultimoMes', `É posterior à data de atualização (${mesBR(atualizacao)}).`);
        }

        const recebidos = [];
        for (let i = 1; i <= FORM.limiteRecebidos; i++) {
            const p = `r${i}.`;
            if (!CAMPOS.some(c => c.id.startsWith(p) && c.id in brutos)) continue;
            recebidos.push(p);
            if (!((p + 'dib') in brutos)) erro(p + 'dib', 'Falta preencher.');
            conferirBeneficio(p);
            if (antes(p + 'dcb', p + 'dib')) erro(p + 'dcb', 'A DCB não pode ser anterior à DIB.');
            if (antes(p + 'dcb', p + 'dip')) erro(p + 'dcb', 'A DCB não pode ser anterior à DIP.');
        }
        if (val('recebeu') === true && !recebidos.length) erro('recebeu', 'A resposta foi Sim, mas nenhum benefício recebido foi preenchido.');
        if (val('recebeu') === false && recebidos.length) erro('recebeu', 'A resposta foi Não, mas há benefício recebido preenchido.');

        return { lidos, erros, avisos, recebidos, brutos, atualizacao };
    }

    // ------------------------- Preenchimento do caso --------------------

    // Usa como base o caso em branco do próprio sistema, para os campos que o
    // formulário não traz ficarem no padrão da tela.
    function montarDados(c) {
        const v = id => c.lidos[id]?.valor;
        const data = id => v(id) ? dataBR(v(id)) : '';
        const dados = coletarDadosCaso();
        const atualizacao = mesBR(c.atualizacao);
        const inicioJuros = mesBR(v('citacao'));
        const assistencial = v('tipo') === 'assistencial';

        Object.assign(dados.entradas.processo, {
            autor: v('autor'), cpf: v('cpf') || '', numero: v('processo') || '',
            vara: v('vara') || '', varaOrigem: v('varaOrigem') || '', valorCausa: v('valorCausa') || ''
        });
        dados.origemFormulario = v('preenchimento')
            ? { data: data('preenchimento'), fonte: 'preenchimento' }
            : { data: salvoEm, fonte: 'arquivo' };
        dados.entradas.tipoAcao = 'previdenciaria';
        Object.assign(dados.entradas.datas, { ajuizamento: data('ajuizamento'), atualizacao, inicioJuros });
        Object.assign(dados.entradas.prescricao, { termoInicial: '', termoInicialManual: false });
        Object.assign(dados.entradas.beneficioDevido, {
            nb: v('nb') || '', especie: v('especie') || '', tipo: v('tipo'),
            dib: data('dib'), rmi: v('rmi') || '', dipDevido: data('dip'),
            transformado: !!v('transformado'), dibAntecedente: data('dibAnterior'),
            percentualDesdobramento: v('cota') || '100,00',
            adicionalTipo: v('adicional25') ? '25' : '0', adicionalPercentual: '',
            dataFinalEvolucao: v('ultimoMes') ? mesBR(v('ultimoMes')) : atualizacao,
            possuiAbono: !assistencial && v('abono') !== false,
            baseadoSalarioMinimo: assistencial || !!v('salarioMinimo')
        });
        // Só números, datas e opções fixas: a Guia 3 monta estes campos como HTML.
        dados.beneficiosRecebidos = c.recebidos.map((p, i) => {
            const bpc = v(p + 'tipo') === 'assistencial';
            return {
                identificador: 'Recebido ' + (i + 1), nb: v(p + 'nb') || '', especie: v(p + 'especie') || '',
                tipo: bpc ? 'assistencial' : 'previdenciario',
                dib: data(p + 'dib'), dip: data(p + 'dip'), dcb: data(p + 'dcb'), rmi: v(p + 'rmi') || '',
                possuiAbono: !bpc, baseadoSalarioMinimo: bpc || !!v(p + 'salarioMinimo'),
                tratamentoDip: 'inicio_dip', transformado: 'nao', percentualDesdobramento: '100,00', adicional: '0'
            };
        });
        Object.assign(dados.atualizacao, { dataAtualizacao: atualizacao, inicioJuros });
        Object.assign(dados.formacaoDemanda.parametros, {
            metodoVincendas: '1_parcela_anual', tratamentoMesAjuizamento: 'integral', incluir13: false,
            limitarAoTeto: true, quantidadeSalariosMinimos: 60
        });
        Object.assign(dados.requisitorio, { tipo: 'ambos', dataBase: atualizacao });
        return dados;
    }

    function preencherECalcular(c) {
        const casoAberto = window.contadjusGuardarCaso();
        try {
            limparCaso();
            aplicarDadosCaso(montarDados(c));
            dataFinalAlteradaManualmente = 'ultimoMes' in c.lidos;
            // Mesmo caminho de quem escolhe o critério na Guia 5.
            porId('modeloSelect').value = MODELO;
            porId('modeloSelect').dispatchEvent(new Event('change'));
            clearTimeout(recalculoGlobalTimer);
            recalcularTudoAutomaticamente();
            // A limpeza devolve a tela à Guia 1.
            ativarGuia('calculo-rapido');
        } catch (e) {
            limparCaso();
            window.contadjusReporCaso(casoAberto);
            throw e;
        }
    }

    // O recálculo automático é silencioso: aqui se verifica se cada etapa terminou.
    function problemasDoCalculo() {
        const lista = [];
        if (!window.memoriaEvolucaoDevida) lista.push('A evolução do benefício não foi calculada. Confira a Guia 1 e clique em Calcular Evolução.');
        document.querySelectorAll('.beneficio-recebido-bloco').forEach((b, i) => {
            if (b.querySelector('[data-campo="dib"]').value && !b.dataset.resultado) lista.push(`O benefício recebido ${i + 1} não foi calculado e não está sendo descontado. Confira a Guia 3.`);
        });
        if (!lista.length && !window.resultadosAtualizacao) lista.push('Não há diferença a atualizar neste caso. Confira a Guia 4.');
        else if (!lista.length && !window.resultadoAjuizamento) lista.push('A renúncia não foi calculada: ' + porId('statusFormacaoDemanda').textContent);
        const limite = obterLimiteBaseDosIndexadores(window.parametrosCorrecaoAtual, window.parametrosJurosAtual, window.parametrosSelicAtual);
        const data = porId('dataAtualizacao').value;
        if (limite && competenciaParaNumero(limite.ultimaCompetencia) < competenciaParaNumero(data)) {
            lista.push(`A base de índices vai só até ${limite.ultimaCompetencia}, e a atualização é ${data}. Atualize os índices antes de usar este cálculo.`);
        }
        return lista;
    }

    // -------------------------------- Tela ------------------------------

    let respostas = [], base1904 = false, salvoEm = '', conferencia = null, nomeArquivo = '', leitura = 0;

    function criar(tag, classe, texto) {
        const el = document.createElement(tag);
        if (classe) el.className = classe;
        if (texto !== undefined) el.textContent = texto;
        return el;
    }

    function mensagem(texto) {
        porId('crMensagem').textContent = texto || '';
        porId('crMensagem').hidden = !texto;
    }

    const temCasoAberto = () => ['autor', 'processo', 'dib', 'rmi'].some(id => porId(id).value.trim());

    function mostrarConferencia() {
        conferencia = conferir(respostas[Number(porId('crPessoa').value) || 0], base1904);
        const { lidos, erros, avisos, brutos } = conferencia;
        const corpo = porId('crCorpo');
        corpo.textContent = '';
        // Primeiro o que precisa de atenção, depois o restante na ordem do formulário.
        const peso = c => erros[c.id] ? 0 : avisos[c.id] ? 1 : 2;
        CAMPOS.filter(c => c.id in brutos || erros[c.id] || avisos[c.id])
            .map((c, i) => [peso(c), i, c]).sort((a, b) => a[0] - b[0] || a[1] - b[1])
            .forEach(([p, , c]) => {
                const tr = criar('tr', ['cr-erro', 'cr-aviso', ''][p]);
                tr.append(criar('td', '', c.rotulo), criar('td', '', lidos[c.id]?.texto || '—'),
                    criar('td', '', erros[c.id] || avisos[c.id] || 'Certo'));
                corpo.appendChild(tr);
            });
        const nErros = Object.keys(erros).length, nAvisos = Object.keys(avisos).filter(id => !erros[id]).length;
        const partes = [];
        if (nErros) partes.push(nErros === 1 ? '1 campo impede o cálculo.' : `${nErros} campos impedem o cálculo.`, 'Corrija na planilha e escolha o arquivo de novo.');
        if (nAvisos) partes.push(nAvisos === 1 ? '1 ponto para conferir.' : `${nAvisos} pontos para conferir.`);
        if (!partes.length) partes.push('Todos os campos foram lidos sem pendência.');
        porId('crResumo').textContent = partes.join(' ');
        porId('crResumo').className = 'cr-resumo ' + (nErros ? 'cr-erro' : nAvisos ? 'cr-aviso' : 'cr-certo');
        porId('crArquivo').textContent = nomeArquivo;
        porId('crCalcular').disabled = nErros > 0;
        porId('crSubstitui').hidden = nErros > 0 || !temCasoAberto();
        porId('crConferencia').hidden = false;
        porId('crResultado').hidden = true;
    }

    async function receberArquivo(arquivo) {
        if (!arquivo) return;
        const minha = ++leitura;
        mensagem('');
        porId('crConferencia').hidden = true;
        porId('crResultado').hidden = true;
        try {
            if (/\.(xls|ods|csv)$/i.test(arquivo.name)) throw new Error('Este formato não é aceito. Abra o arquivo no Excel e salve como "Pasta de Trabalho do Excel (.xlsx)".');
            const planilha = await lerPlanilha(arquivo);
            if (minha !== leitura) return;
            const achadas = localizarRespostas(planilha.abas);
            if (!achadas) throw new Error('Não encontrei os campos do formulário nesta planilha. Use o modelo baixado aqui, sem mudar o texto das perguntas.');
            if (!achadas.length) throw new Error('O formulário está em branco.');
            respostas = achadas;
            base1904 = planilha.base1904;
            salvoEm = planilha.salvoEm;
            nomeArquivo = arquivo.name;
            const lista = porId('crPessoa');
            lista.textContent = '';
            respostas.forEach((r, i) => lista.add(new Option(`${i + 1}. ${r.autor ?? 'sem nome'}`, String(i))));
            // Em planilha de respostas, a mais recente costuma ser a última.
            lista.value = String(respostas.length - 1);
            porId('crEscolhaPessoa').hidden = respostas.length < 2;
            mostrarConferencia();
        } catch (e) {
            if (minha !== leitura) return;
            console.warn('[CÁLCULO RÁPIDO]', e);
            const conhecida = e instanceof Error && /[ .]/.test(e.message) && e.constructor === Error;
            mensagem(conhecida ? e.message : 'Não consegui abrir este arquivo. Confira se é uma planilha .xlsx e se ela não tem senha.');
        }
    }

    function mostrarDataAtualizacao() {
        porId('crDataAtualizacao').textContent = mesBR(mesAnterior());
    }

    function mostrarResultado() {
        const g5 = window.resultadosAtualizacao, aj = window.resultadoAjuizamento, ren = window.resultadoAtualizacaoRenuncia;
        const problemas = problemasDoCalculo();
        const lista = porId('crProblemas');
        lista.textContent = '';
        problemas.forEach(p => lista.appendChild(criar('li', '', p)));
        lista.hidden = !problemas.length;
        porId('crTituloResultado').textContent = problemas.length ? 'Caso preenchido, com pendências' : 'Cálculo pronto';
        mostrarDataAtualizacao();
        const grade = porId('crValores');
        grade.textContent = '';
        const item = (rotulo, valor, destaque) => {
            const d = criar('div', destaque ? 'cr-total' : '');
            d.append(criar('dt', '', rotulo), criar('dd', '', valor));
            grade.appendChild(d);
        };
        if (g5 && aj && ren) {
            const limite = reqObterSalarioMinimo(porId('dataBaseRequisitorio').value) * 60;
            item(`Total atualizado até ${porId('dataAtualizacao2').value}`, formatarMoeda(g5.totalCorrigido + g5.totalJuros + g5.totalSelic));
            item('Valor da demanda no ajuizamento', formatarMoeda(aj.valorDemandaAjuizamento));
            item('Renúncia no ajuizamento', formatarMoeda(aj.renunciaAjuizamento));
            item('Requisitório', !limite ? 'A conferir na Guia 7' : ren.totalAposAcordo <= limite ? 'Cabe em RPV' : 'Acima de 60 salários: RPV ou precatório');
            item('Total após renúncia', formatarMoeda(ren.totalAposRenuncia), true);
        }
        porId('crCaso').textContent = [porId('autor').value, porId('processo').value, relatorioOrigemDosDados()].filter(Boolean).join(' · ');
        porId('crResultado').hidden = false;
    }

    function aoCalcular() {
        if (!conferencia || Object.keys(conferencia.erros).length) return;
        // A data de atualização é a do dia do cálculo, não a do dia da leitura.
        if (mesBR(conferencia.atualizacao) !== mesBR(mesAnterior())) { mostrarConferencia(); return; }
        if (temCasoAberto() && !confirm('O caso que está aberto será substituído pelo da planilha. Continuar?')) return;
        mensagem('');
        try {
            preencherECalcular(conferencia);
            porId('crConferencia').hidden = true;
            mostrarResultado();
            porId('crResultado').focus();
        } catch (e) {
            console.error('[CÁLCULO RÁPIDO]', e);
            mensagem('Não foi possível preencher o caso: ' + e.message + '. O caso que estava aberto foi mantido.');
        }
    }

    // --------------------------- Palavra-chave (B130) -------------------

    // Enquanto está em desenvolvimento, a guia só aparece depois da palavra-chave e
    // fica visível até sair da conta. O código guarda só o resumo da palavra: ela não
    // está escrita aqui, mas isto esconde a guia, não protege o acesso.
    const CHAVE_LIBERACAO = 'contadjus.calculoRapido';
    const RESUMO = '836ab394afdac03dac1683949a4d4bba11ee95e6ee238351b3c06fc128b9c531';

    async function palavraCerta(palavra) {
        const texto = semAcento(palavra).replace(/\s/g, '');
        const bytes = t => new TextEncoder().encode(t);
        const chave = await crypto.subtle.importKey('raw', bytes(texto), 'PBKDF2', false, ['deriveBits']);
        const bits = await crypto.subtle.deriveBits(
            { name: 'PBKDF2', hash: 'SHA-256', salt: bytes('contadjus-calculo-rapido'), iterations: 600000 }, chave, 256);
        return Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2, '0')).join('') === RESUMO;
    }

    function prepararPalavraChave() {
        const raiz = document.documentElement, guia = porId('guia-calculo-rapido'), overlay = porId('authOverlay');
        const janela = porId('crChave'), palavra = porId('crPalavra'), erro = porId('crChaveErro'), entrar = porId('crChaveEntrar');
        const visivel = () => raiz.classList.contains('com-calculo-rapido');
        const logado = () => overlay.classList.contains('auth-hidden');
        const usuario = async () => (await CONTADJUS.supabase.auth.getSession()).data?.session?.user?.id;

        function esconder() {
            localStorage.removeItem(CHAVE_LIBERACAO);
            esconderNaTela();
        }
        function esconderNaTela() {
            raiz.classList.remove('com-calculo-rapido');
            if (guia.classList.contains('ativo')) ativarGuia('entradas');
        }

        // Rascunho salvo nesta guia, reaberto com ela escondida: volta para a Guia 1.
        new MutationObserver(() => { if (guia.classList.contains('ativo') && !visivel()) ativarGuia('entradas'); })
            .observe(guia, { attributes: true, attributeFilter: ['class'] });

        // Ctrl+Shift+F. Sem Alt, porque AltGr equivale a Ctrl+Alt.
        document.addEventListener('keydown', e => {
            if (e.code !== 'KeyF' || !e.ctrlKey || !e.shiftKey || e.altKey || e.metaKey) return;
            e.preventDefault();
            if (e.repeat || !logado() || janela.open) return;
            if (visivel()) { esconder(); return; }
            palavra.value = '';
            erro.textContent = '';
            janela.showModal();
            palavra.focus();
        });
        porId('crChaveCancelar').addEventListener('click', () => janela.close());
        porId('crChaveForm').addEventListener('submit', async e => {
            e.preventDefault();
            if (entrar.disabled) return;
            erro.textContent = '';
            entrar.disabled = true;
            try {
                const certa = await palavraCerta(palavra.value);
                if (!janela.open || !logado()) return;
                if (!certa) {
                    erro.textContent = 'Palavra-chave incorreta.';
                    palavra.select();
                    return;
                }
                const id = await usuario();
                if (!id || !janela.open || !logado()) return;
                localStorage.setItem(CHAVE_LIBERACAO, id);
                raiz.classList.add('com-calculo-rapido');
                janela.close();
                document.querySelector('#navGuias [data-guia="calculo-rapido"]').click();
            } catch (falha) {
                console.warn('[CÁLCULO RÁPIDO]', falha);
                erro.textContent = window.isSecureContext
                    ? 'Não foi possível conferir a palavra-chave. Tente de novo.'
                    : 'Abra o site pelo endereço com https:// para usar a palavra-chave.';
            } finally {
                entrar.disabled = false;
            }
        });

        // Ao sair da conta, a guia volta a ficar escondida. Ao entrar, confere se a
        // liberação é da mesma conta.
        let estava = false;
        const conferirConta = async () => {
            const agora = logado();
            if (agora === estava) return;
            estava = agora;
            if (!agora) {
                if (janela.open) janela.close();
                esconder();
                return;
            }
            const id = await usuario();
            const liberada = localStorage.getItem(CHAVE_LIBERACAO);
            if (id && liberada && liberada !== id) esconder();
        };
        new MutationObserver(conferirConta).observe(overlay, { attributes: true, attributeFilter: ['class'] });
        conferirConta();
        // Escondida em outra janela do navegador.
        window.addEventListener('storage', e => {
            if (e.key === CHAVE_LIBERACAO && !e.newValue) esconderNaTela();
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        prepararPalavraChave();

        const area = porId('crArea'), entrada = porId('crEntrada');
        mostrarDataAtualizacao();
        entrada.addEventListener('change', () => {
            const arquivo = entrada.files[0];
            receberArquivo(arquivo).finally(() => { entrada.value = ''; });
        });
        ['dragenter', 'dragover'].forEach(t => area.addEventListener(t, e => { e.preventDefault(); area.classList.add('cr-solta'); }));
        ['dragleave', 'drop'].forEach(t => area.addEventListener(t, e => { e.preventDefault(); area.classList.remove('cr-solta'); }));
        area.addEventListener('drop', e => receberArquivo(e.dataTransfer.files[0]));
        porId('crPessoa').addEventListener('change', mostrarConferencia);
        porId('crCalcular').addEventListener('click', aoCalcular);
        document.querySelectorAll('#guia-calculo-rapido [data-ir]').forEach(b =>
            b.addEventListener('click', () => { document.querySelector(`#navGuias [data-guia="${b.dataset.ir}"]`).click(); window.scrollTo(0, 0); }));
        // Ao voltar à guia, os totais acompanham o que foi alterado nas outras.
        document.querySelector('#navGuias [data-guia="calculo-rapido"]').addEventListener('click', () => {
            mostrarDataAtualizacao();
            if (!porId('crResultado').hidden) mostrarResultado();
            if (!porId('crConferencia').hidden) porId('crSubstitui').hidden = porId('crCalcular').disabled || !temCasoAberto();
        });
    });
})();

// =====================================================================
// JSON – EXPORTAR E IMPORTAR DADOS DO CASO (FASE 1.7D2 – incluir13FinalAberto)
// =====================================================================

function coletarDadosCaso() {
    const dados = {
        versao: "3.4",
        tipoArquivo: "calculo_judicial_previdenciario",
        dataExportacao: new Date().toLocaleDateString('pt-BR'),
        entradas: {
            processo: {
                vara: document.getElementById('vara').value,
                varaOrigem: document.getElementById('varaOrigem')?.value || '',
                valorCausa: document.getElementById('valorCausa')?.value || '',
                numero: document.getElementById('processo').value,
                autor: document.getElementById('autor').value,
                reu: document.getElementById('reu').value,
                cpf: document.getElementById('cpf').value,
                dataCalculo: document.getElementById('dataCalculo').value,
                observacoes: document.getElementById('observacoes').value
            },
            tipoAcao: document.getElementById('tipoAcao').value,
            datas: {
                ajuizamento: document.getElementById('dataAjuizamento').value,
                atualizacao: document.getElementById('dataAtualizacao').value,
                inicioJuros: document.getElementById('inicioJuros').value,
            },
            prescricao: {
                aplicar: document.getElementById('aplicarPrescricao').value === 'sim',
                prazoAnos: parseInt(document.getElementById('prazoPrescricional').value) || 5,
                termoInicial: estadoTermoInicial.valor,
                termoInicialManual: estadoTermoInicial.manual
            },
            beneficioDevido: {
                nb: document.getElementById('nb').value,
                especie: document.getElementById('especie').value,
                tipo: document.getElementById('tipoBeneficio').value,
                dib: document.getElementById('dib').value,
                rmi: document.getElementById('rmi').value,
                transformado: document.querySelector('input[name="transformado"]:checked').value === 'sim',
                dibAntecedente: document.getElementById('dibAnterior').value,
                percentualDesdobramento: document.getElementById('percentualDesdobramento').value,
                adicionalTipo: document.getElementById('adicionalRenda').value,
                adicionalPercentual: document.getElementById('adicionalPercentual').value,
                dataFinalEvolucao: document.getElementById('dataFinal').value,
                dipDevido: document.getElementById('dipDevido').value,
                possuiAbono: document.getElementById('possuiAbonoDevido').checked,
                baseadoSalarioMinimo: document.getElementById('baseadoSalarioMinimoDevido').checked,
                incluir13FinalAberto: document.getElementById('incluir13FinalAberto').checked
            }
        },
        origemFormulario: window.contadjusOrigemFormulario || null,
        evolucaoDevida: {},
        beneficiosRecebidos: coletarBeneficiosRecebidos(),
        diferencas: {
            modoCompensacao: dadosDiferencas.modoCompensacao,
            celulasEditadas: dadosDiferencas.celulasEditadas,
            idsBeneficios: idsBeneficiosNaTela(),
            justificativas: dadosDiferencas.justificativas
        },
        acoesGerais: {
            composicaoParcelas: (window.contadjusAcoesGerais && typeof window.contadjusAcoesGerais.obterDados === 'function')
                ? window.contadjusAcoesGerais.obterDados()
                : null
        },
        tributario: { termoSelic: document.getElementById('tributarioTermoSelic').value },
        atualizacao: {
            dataAtualizacao: document.getElementById('dataAtualizacao2').value,
            inicioJuros: document.getElementById('inicioJuros2').value,
            criterioCorrecao: document.getElementById('criterioCorrecao').value,
            criterioJuros: document.getElementById('criterioJuros').value,
            observacoes: document.getElementById('obsAtualizacao').value
        },
        formacaoDemanda: {
            parametros: {
                dataAjuizamento: document.getElementById('dataAjuizamento').value,
                competenciaAjuizamento: (window.parametrosFormacaoDemanda && window.parametrosFormacaoDemanda.competenciaAjuizamento) || '',
                metodoVincendas: document.getElementById('metodoVincendas').value,
                tratamentoMesAjuizamento: document.getElementById('tratamentoMesAjuizamento').value,
                incluir13: document.getElementById('incluir13Vincendas').value === 'sim',
                limitarAoTeto: document.getElementById('limitarAoTeto').value === 'sim',
                quantidadeSalariosMinimos: Number(document.getElementById('quantidadeSalariosMinimos').value) || 60,
                acordoAtivo: document.getElementById('acordoAtivo').value === 'sim',
                percentualAcordo: window.parametrosFormacaoDemanda
                    ? Number(window.parametrosFormacaoDemanda.percentualAcordo)
                    : 100
            },
            resultado: window.resultadoAjuizamento || null
        },
        // Estrutura legada preservada para compatibilidade com arquivos antigos.
        acordoRenuncia: {
            acordo: {
                ativo: document.getElementById('acordoAtivo').value === 'sim',
                percentual: (window.parametrosFormacaoDemanda
                    ? Number(window.parametrosFormacaoDemanda.percentualAcordo)
                    : 100) + '%',
                observacoes: document.getElementById('obsAcordo').value
            },
            renuncia: {
                ativo: document.getElementById('limitarAoTeto').value === 'sim',
                tipoLimite: 'salarios',
                qtdSalarios: document.getElementById('quantidadeSalariosMinimos').value,
                valorLimite: window.resultadoAjuizamento && window.resultadoAjuizamento.limiteJuizado !== null
                    ? formatarMoedaAtualizacao(window.resultadoAjuizamento.limiteJuizado)
                    : '',
                dataReferencia: document.getElementById('dataAjuizamento').value,
                observacoes: ''
            }
        },
        requisitorio: (window.estadoRequisitorio || {
            tipo: document.getElementById('tipoRequisitorio')?.value || 'ambos',
            dataBase: document.getElementById('dataBaseRequisitorio')?.value || '',
            aplicarHonorariosContratuais: document.getElementById('aplicarHonorariosContratuais')?.value !== 'nao',
            calcularHonorariosContratuais: document.getElementById('aplicarHonorariosContratuais')?.value !== 'nao',
            percentuaisContratuais: [0, 10, 20, 30],
            percentualContratual: Number(document.getElementById('percentualContratualRequisitorio')?.value || 0),
            temSucumbencia: document.getElementById('temSucumbencia')?.value === 'sim',
            criterioSucumbencia: document.getElementById('criterioSucumbencia')?.value || 'data',
            dataCalculoSucumbencia: document.getElementById('dataCalculoSucumbencia')?.value || '',
            percentualSucumbencia: Number(document.getElementById('percentualSucumbencia')?.value || 0),
            houveMajoracao: document.getElementById('houveMajoracaoSucumbencia')?.value === 'sim',
            percentualMajoracao: Number(document.getElementById('percentualMajoracaoSucumbencia')?.value || 0),
            formaMajoracao: document.getElementById('formaMajoracaoSucumbencia')?.value || 'aditiva'
        }),
        parametros: {
            correcao: window.parametrosCorrecaoAtual || null,
            juros: window.parametrosJurosAtual || null,
            selic: window.parametrosSelicAtual || null
        }
    };
    return dados;
}

// =====================================================================
// AUXILIARES PARA NOME DO ARQUIVO JSON
// =====================================================================

function sanitizarNomeArquivo(nome) {
    if (!nome || nome.trim() === '') return 'SEM-AUTOR';
    var semAcentos = nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    // Substitui apóstrofos e similares por hífen
    var comHifens = semAcentos.replace(/['’`´]/g, '-');
    var sanitizado = comHifens
        .toUpperCase()
        .replace(/\s+/g, '-')
        .replace(/[^A-Z0-9-]/g, '')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
    return sanitizado || 'SEM-AUTOR';
}

function extrairIdentificadorProcesso(processo) {
    if (!processo) return 'SEM-PROCESSO';
    // Primeiro bloco antes do primeiro hífen
    var primeiroBloco = processo.split('-')[0] || '';
    var numeros = primeiroBloco.replace(/\D/g, '');
    if (numeros.length === 0) return 'SEM-PROCESSO';
    // Últimos 6 dígitos
    var ultimosSeis = numeros.slice(-6);
    // Completar com zeros à esquerda se necessário
    while (ultimosSeis.length < 6) {
        ultimosSeis = '0' + ultimosSeis;
    }
    return ultimosSeis;
}

function formatarDataHoraArquivo() {
    const agora = new Date();
    const dia = String(agora.getDate()).padStart(2, '0');
    const mes = String(agora.getMonth() + 1).padStart(2, '0');
    const ano = agora.getFullYear();
    const horas = String(agora.getHours()).padStart(2, '0');
    const minutos = String(agora.getMinutes()).padStart(2, '0');
    const segundos = String(agora.getSeconds()).padStart(2, '0');
    return `${dia}${mes}${ano}-${horas}-${minutos}-${segundos}`;
}

// =====================================================================
// EXPORTAR
// =====================================================================

function exportarCaso() {
    // Sincroniza os parâmetros visíveis da Guia 6 antes de montar o JSON.
    // Assim, alterações feitas na tela não ficam atrás do estado global.
    if (typeof guia6ColetarParametrosFormacaoDemanda === 'function') {
        guia6ColetarParametrosFormacaoDemanda();
    }

    const dados = coletarDadosCaso();
    const json = JSON.stringify(dados, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    const autor = document.getElementById('autor')?.value?.trim() || '';
    const processo = document.getElementById('processo')?.value?.trim() || '';

    const autorSanitizado = sanitizarNomeArquivo(autor);
    const identificador = extrairIdentificadorProcesso(processo);

    const nomeArquivo = `DADOS-${autorSanitizado}-${identificador}.contadjus`;

    link.href = url;
    link.download = nomeArquivo;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

// =====================================================================
// EDIÇÕES MANUAIS DA GUIA 4
// A chave de uma célula editada termina com o número do benefício na tela
// ("04/2018|1"), e esse número muda quando o caso é reaberto. Sem religar
// as chaves, a edição do valor recebido deixava de valer.
// =====================================================================

function idsBeneficiosNaTela() {
    return Array.from(document.querySelectorAll('.beneficio-recebido-bloco')).map(b => b.dataset.id);
}

function religarCelulasEditadas(celulas, idsSalvos) {
    const idDaChave = chave => chave.startsWith('devido|') ? null : chave.split('|').pop();
    const idsAtuais = idsBeneficiosNaTela();

    // Arquivos antigos não trazem os números; só dá para deduzi-los quando
    // há a mesma quantidade de benefícios editados e de benefícios no caso.
    if (!Array.isArray(idsSalvos)) {
        const usados = new Set(Object.keys(celulas).map(idDaChave).filter(id => id !== null));
        if (!usados.size) return celulas;
        idsSalvos = Array.from(usados).sort((a, b) => Number(a) - Number(b));
        if (idsSalvos.length !== idsAtuais.length) {
            alert('Este caso tem valores recebidos editados à mão na Guia 4, mas o arquivo antigo não informa ' +
                'a qual benefício eles pertencem. Confira os valores recebidos na Guia 4 antes de usar o cálculo.');
            return celulas;
        }
    }

    const religadas = {};
    Object.keys(celulas).forEach(chave => {
        const id = idDaChave(chave);
        if (id === null) {
            religadas[chave] = celulas[chave];
            return;
        }
        const posicao = idsSalvos.indexOf(id);
        // Edição de um benefício que já tinha sido removido: não se aplica a nenhum outro.
        if (posicao < 0 || !idsAtuais[posicao]) return;
        religadas[chave.slice(0, chave.lastIndexOf('|') + 1) + idsAtuais[posicao]] = celulas[chave];
    });
    return religadas;
}

// =====================================================================
// APLICAR DADOS DO CASO NA TELA
// Usado por importarCaso() e pelo rascunho automático (fim do arquivo).
// =====================================================================

// Caso preenchido pela planilha do Cálculo Rápido (B131): { data, fonte }.
// fonte: 'preenchimento' (informada no formulário) ou 'arquivo' (quando a planilha foi salva).
function lerOrigemFormulario(origem) {
    if (!origem || typeof origem !== 'object') return null;
    const data = /^\d{2}\/\d{2}\/\d{4}$/.test(origem.data) ? origem.data : '';
    return { data, fonte: origem.fonte === 'arquivo' ? 'arquivo' : 'preenchimento' };
}

function aplicarDadosCaso(dados) {
    window.contadjusOrigemFormulario = lerOrigemFormulario(dados.origemFormulario);
    const ent = dados.entradas || {};
    const proc = ent.processo || {};
    const datas = ent.datas || {};
    const presc = ent.prescricao || { aplicar: true, prazoAnos: 5, termoInicial: '', termoInicialManual: false };
    const bene = ent.beneficioDevido || {};

    document.getElementById('vara').value = proc.vara || '';
    const varaOrigemEl = document.getElementById('varaOrigem');
    if (varaOrigemEl) varaOrigemEl.value = proc.varaOrigem || '';
    const valorCausaEl = document.getElementById('valorCausa');
    if (valorCausaEl) valorCausaEl.value = proc.valorCausa || '';
    document.getElementById('processo').value = proc.numero || '';
    document.getElementById('autor').value = proc.autor || '';
    document.getElementById('reu').value = proc.reu || 'INSS';
    document.getElementById('cpf').value = proc.cpf || '';
    document.getElementById('dataCalculo').value = proc.dataCalculo || '';
    document.getElementById('observacoes').value = proc.observacoes || '';

    document.getElementById('tipoAcao').value = ent.tipoAcao || 'previdenciaria';
    onTipoAcaoChange();
    document.getElementById('tributarioTermoSelic').value =
        ['ajuste', 'recolhimento'].includes(dados.tributario?.termoSelic) ? dados.tributario.termoSelic : 'competencia';

    document.getElementById('dataAjuizamento').value = datas.ajuizamento || '';
    if (typeof guia6SincronizarDataAjuizamento === 'function') {
        guia6SincronizarDataAjuizamento(document.getElementById('dataAjuizamento'));
    }
    document.getElementById('dataAtualizacao').value = datas.atualizacao || '';
    document.getElementById('inicioJuros').value = datas.inicioJuros || '';
    document.getElementById('aplicarPrescricao').value = presc.aplicar ? 'sim' : 'nao';
    document.getElementById('prazoPrescricional').value = presc.prazoAnos || 5;

    const termoValor = presc.termoInicial || '';
    const termoManual = presc.termoInicialManual || false;
    if (termoManual) {
        termoInicialManual = true;
        document.querySelectorAll('.cadeado').forEach(el => {
            el.classList.remove('fechado');
            el.classList.add('aberto');
            el.textContent = '🔓';
        });
        document.querySelectorAll('#termoInicialDiferencas, #termoInicialDiferencas2').forEach(el => {
            if (el) {
                el.readOnly = false;
                el.classList.remove('bg-slate-50');
                el.classList.add('bg-white');
            }
        });
        definirTermoInicial(termoValor, 'manual');
    } else {
        termoInicialManual = false;
        document.querySelectorAll('.cadeado').forEach(el => {
            el.classList.remove('aberto');
            el.classList.add('fechado');
            el.textContent = '🔒';
        });
        document.querySelectorAll('#termoInicialDiferencas, #termoInicialDiferencas2').forEach(el => {
            if (el) {
                el.readOnly = true;
                el.classList.remove('bg-white');
                el.classList.add('bg-slate-50');
            }
        });
        definirTermoInicial(termoValor, 'automatico');
    }

    document.getElementById('nb').value = bene.nb || '';
    document.getElementById('especie').value = bene.especie || '';
    document.getElementById('tipoBeneficio').value = bene.tipo || 'previdenciario';
    document.getElementById('dib').value = bene.dib || '';
    document.getElementById('rmi').value = bene.rmi || '';
    
    const transformado = bene.transformado ? 'sim' : 'nao';
    document.querySelector(`input[name="transformado"][value="${transformado}"]`).checked = true;
    toggleTransformacao(transformado === 'sim');
    
    document.getElementById('dibAnterior').value = bene.dibAntecedente || '';
    document.getElementById('percentualDesdobramento').value = bene.percentualDesdobramento || '100,00';
    document.getElementById('adicionalRenda').value = bene.adicionalTipo || '0';
    toggleAdicionalPercentual(document.getElementById('adicionalRenda'));
    document.getElementById('adicionalPercentual').value = bene.adicionalPercentual || '';
    document.getElementById('dataFinal').value = bene.dataFinalEvolucao || '';

    const dipDevido = document.getElementById('dipDevido');
    if (dipDevido) {
        dipDevido.value = bene.dipDevido || '';
        dipDevido.dataset.ultimoValor = bene.dipDevido || '';
    }

    const checkboxAbono = document.getElementById('possuiAbonoDevido');
    if (checkboxAbono) {
        const tipoAtual = document.getElementById('tipoBeneficio').value;
        if (bene.possuiAbono !== undefined) {
            checkboxAbono.checked = bene.possuiAbono;
        } else {
            checkboxAbono.checked = (tipoAtual === 'previdenciario');
        }
    }

    const checkboxSM = document.getElementById('baseadoSalarioMinimoDevido');
    if (checkboxSM) {
        const tipoAtual = document.getElementById('tipoBeneficio').value;
        if (bene.baseadoSalarioMinimo !== undefined) {
            checkboxSM.checked = bene.baseadoSalarioMinimo;
        } else {
            checkboxSM.checked = (tipoAtual === 'assistencial');
        }
    }

    const incluir13FinalAberto = document.getElementById('incluir13FinalAberto');
    if (incluir13FinalAberto) {
        incluir13FinalAberto.checked = (bene.incluir13FinalAberto !== undefined) ? bene.incluir13FinalAberto : false;
    }

    if (typeof atualizarEstadoBaseadoSalarioMinimo === 'function') {
        atualizarEstadoBaseadoSalarioMinimo();
    }

    const atu = dados.atualizacao || {};
    document.getElementById('dataAtualizacao2').value = atu.dataAtualizacao || '';
    document.getElementById('inicioJuros2').value = atu.inicioJuros || '';
    document.getElementById('criterioCorrecao').value = atu.criterioCorrecao || '';
    document.getElementById('criterioJuros').value = atu.criterioJuros || '';
    document.getElementById('obsAtualizacao').value = atu.observacoes || '';

    // Guia 7 – Requisitório
    const req = dados.requisitorio || {};
    const reqSet = (id, value) => { const el = document.getElementById(id); if (el && value !== undefined && value !== null) el.value = value; };
    reqSet('tipoRequisitorio', req.tipo || 'precatorio');
    reqSet('dataBaseRequisitorio', req.dataBase || '');
    const calcContrEl = document.getElementById('aplicarHonorariosContratuais');
    if (calcContrEl) calcContrEl.value = req.aplicarHonorariosContratuais !== undefined
        ? (req.aplicarHonorariosContratuais ? 'sim' : 'nao')
        : (req.calcularHonorariosContratuais === false ? 'nao' : 'sim');
    reqSet('percentualContratualRequisitorio', Number(req.percentualContratual || 0).toLocaleString('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2}));
    if (Array.isArray(req.percentuaisContratuais) && req.percentuaisContratuais.length) {
        window.estadoRequisitorio = Object.assign(window.estadoRequisitorio || {}, { percentuaisContratuais: req.percentuaisContratuais.map(v => Number(v) || 0) });
    }
    reqSet('temSucumbencia', req.temSucumbencia ? 'sim' : 'nao');
    reqSet('criterioSucumbencia', req.criterioSucumbencia || 'data');
    reqSet('dataCalculoSucumbencia', req.dataCalculoSucumbencia || '');
    reqSet('percentualSucumbencia', Number(req.percentualSucumbencia || 0).toLocaleString('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2}));
    reqSet('houveMajoracaoSucumbencia', req.houveMajoracao ? 'sim' : 'nao');
    reqSet('percentualMajoracaoSucumbencia', Number(req.percentualMajoracao || 0).toLocaleString('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2}));
    reqSet('formaMajoracaoSucumbencia', req.formaMajoracao || 'aditiva');
    window.estadoRequisitorio = Object.assign(window.estadoRequisitorio || {}, req);
    if (typeof sincronizarRequisitorio === 'function') sincronizarRequisitorio();

    // Fase 1.9A: restaura a nova estrutura; se ausente, migra
    // os dados da estrutura legada acordoRenuncia.
    const fd = dados.formacaoDemanda || {};
    const fp = fd.parametros || {};
    const ar = dados.acordoRenuncia || {};
    const ac = ar.acordo || {};
    const ren = ar.renuncia || {};

    document.getElementById('metodoVincendas').value = fp.metodoVincendas || '1_parcela_anual';
    document.getElementById('tratamentoMesAjuizamento').value = fp.tratamentoMesAjuizamento || 'integral';
    document.getElementById('incluir13Vincendas').value = fp.incluir13 ? 'sim' : 'nao';
    document.getElementById('limitarAoTeto').value =
        fp.limitarAoTeto !== undefined
            ? (fp.limitarAoTeto ? 'sim' : 'nao')
            : (ren.ativo ? 'sim' : 'nao');
    document.getElementById('quantidadeSalariosMinimos').value =
        fp.quantidadeSalariosMinimos !== undefined
            ? fp.quantidadeSalariosMinimos
            : (parseFloat(String(ren.qtdSalarios || '').replace(',', '.')) || 60);

    document.getElementById('acordoAtivo').value =
        fp.acordoAtivo !== undefined
            ? (fp.acordoAtivo ? 'sim' : 'nao')
            : (ac.ativo ? 'sim' : 'nao');

    var percentualImportado = fp.percentualAcordo;
    if (percentualImportado === undefined || percentualImportado === null || isNaN(Number(percentualImportado))) {
        percentualImportado = parseFloat(String(ac.percentual || '100').replace('%', '').replace(',', '.')) || 100;
    }
    percentualImportado = Number(percentualImportado);

    var presets = [100, 95, 90, 80];
    if (presets.indexOf(percentualImportado) >= 0) {
        document.getElementById('percentualAcordoPreset').value = String(percentualImportado);
    } else {
        document.getElementById('percentualAcordoPreset').value = 'personalizado';
    }
    document.getElementById('percentualAcordo').value = percentualImportado;
    document.getElementById('obsAcordo').value = ac.observacoes || '';

    if (typeof guia6AtualizarEstadoAcordo === 'function') {
        guia6AtualizarEstadoAcordo();
    }

    if (typeof guia6ColetarParametrosFormacaoDemanda === 'function') {
        guia6ColetarParametrosFormacaoDemanda();
    }

    if (fd.resultado) {
        window.resultadoAjuizamento = fd.resultado;
    } else {
        window.resultadoAjuizamento = null;
    }

    if (typeof renderizarFormacaoDemanda === 'function' && window.resultadoAjuizamento) {
        renderizarFormacaoDemanda();
    }

    if (dados.beneficiosRecebidos) {
        restaurarBeneficiosRecebidos(dados.beneficiosRecebidos);
    } else {
        restaurarBeneficiosRecebidos([]);
    }

    if (dados.acoesGerais && dados.acoesGerais.composicaoParcelas && window.contadjusAcoesGerais) {
        window.contadjusAcoesGerais.definirDados(dados.acoesGerais.composicaoParcelas);
    }

    if (dados.diferencas) {
        dadosDiferencas.modoCompensacao = dados.diferencas.modoCompensacao || 'limite';
        dadosDiferencas.celulasEditadas = religarCelulasEditadas(
            dados.diferencas.celulasEditadas || {}, dados.diferencas.idsBeneficios);
        if (dados.diferencas.justificativas) {
            const just = dados.diferencas.justificativas;
            for (const comp in just) {
                if (typeof just[comp] === 'string') {
                    just[comp] = { texto: just[comp], incluirNoRelatorio: false };
                }
            }
            dadosDiferencas.justificativas = just;
        } else {
            dadosDiferencas.justificativas = {};
        }
        const radio = document.querySelector(`input[name="modoCompensacao"][value="${dadosDiferencas.modoCompensacao}"]`);
        if (radio) radio.checked = true;
        montarTabelaDiferencas();
    }

    // =============================================================
    // Restauração dos parâmetros (Fase 1.8F-A2)
    // =============================================================
    const params = dados.parametros || {};

    // Atribuição direta (sempre sobrescreve com o que está no arquivo)
    window.parametrosCorrecaoAtual = params.correcao || null;
    window.parametrosJurosAtual = params.juros || null;
    window.parametrosSelicAtual = params.selic || null;
    window.contadjusTributario?.garantirParametros();

    // Atualizar status visuais
    // Correção
    const statusCorrecao = document.getElementById('statusCorrecao');
    if (statusCorrecao) {
        if (window.parametrosCorrecaoAtual) {
            const obj = window.parametrosCorrecaoAtual;
            if (typeof adminAtualizarStatusDetalhado === 'function') {
                adminAtualizarStatusDetalhado('correcao_monetaria', obj, '✅ Correção restaurada.');
            } else {
                // Fallback: usa classes flexíveis
                statusCorrecao.innerHTML = '';
                statusCorrecao.className = 'flex-1 min-w-0 text-sm p-3 rounded-md bg-green-100 text-green-700';
                let msg = '✅ Correção restaurada: ' + obj.nome;
                msg += ' (' + (obj.periodos ? obj.periodos.length : 0) + ' períodos)';
                const p = document.createElement('p');
                p.textContent = msg;
                statusCorrecao.appendChild(p);
            }
        } else {
            statusCorrecao.innerHTML = '';
            statusCorrecao.className = 'flex-1 min-w-0 text-sm p-3 rounded-md bg-slate-100 text-slate-600';
            const p = document.createElement('p');
            p.textContent = 'Nenhum arquivo carregado.';
            statusCorrecao.appendChild(p);
        }
    }

    // Juros e SELIC (status unificado)
    const statusJurosSelic = document.getElementById('statusJurosSelic');
    if (statusJurosSelic) {
        if (window.parametrosJurosAtual || window.parametrosSelicAtual) {
            var pacote = {
                nome: '',
                descricao: '',
                juros: window.parametrosJurosAtual,
                selic: window.parametrosSelicAtual
            };
            if (window.parametrosJurosAtual) {
                pacote.nome = window.parametrosJurosAtual.nomePacote || window.parametrosJurosAtual.nome || 'Juros';
                pacote.descricao = window.parametrosJurosAtual.descricaoPacote || window.parametrosJurosAtual.descricao || '';
            } else if (window.parametrosSelicAtual) {
                pacote.nome = window.parametrosSelicAtual.nomePacote || window.parametrosSelicAtual.nome || 'SELIC';
                pacote.descricao = window.parametrosSelicAtual.descricaoPacote || window.parametrosSelicAtual.descricao || '';
            }
            if (typeof adminAtualizarStatusDetalhado === 'function') {
                adminAtualizarStatusDetalhado('juros_selic', pacote, '✅ Parâmetros restaurados.');
            } else {
                statusJurosSelic.innerHTML = '';
                statusJurosSelic.className = 'flex-1 min-w-0 text-sm p-3 rounded-md bg-green-100 text-green-700';
                let msg = '✅ Parâmetros restaurados:\n';
                if (window.parametrosJurosAtual) {
                    const j = window.parametrosJurosAtual;
                    msg += 'Juros: ' + (j.nomePacote || j.nome || 'sem nome') +
                           ' (' + (j.periodos ? j.periodos.length : 0) + ' períodos)\n';
                } else {
                    msg += 'Juros: não definido\n';
                }
                if (window.parametrosSelicAtual) {
                    const s = window.parametrosSelicAtual;
                    msg += 'SELIC: ' + (s.nomePacote || s.nome || 'sem nome') +
                           ' (' + (s.periodos ? s.periodos.length : 0) + ' períodos)';
                } else {
                    msg += 'SELIC: não definido';
                }
                const p = document.createElement('p');
                p.textContent = msg;
                statusJurosSelic.appendChild(p);
            }
        } else {
            statusJurosSelic.innerHTML = '';
            statusJurosSelic.className = 'flex-1 min-w-0 text-sm p-3 rounded-md bg-slate-100 text-slate-600';
            const p = document.createElement('p');
            p.textContent = 'Nenhum arquivo carregado.';
            statusJurosSelic.appendChild(p);
        }
    }

    // Atualizar botão de cálculo (se necessário)
    if (typeof atualizarBotoesAtualizacao === 'function') {
        atualizarBotoesAtualizacao();
    }

    if (!termoManual) calcularTermoInicial();
}

// =====================================================================
// IMPORTAR
// =====================================================================

function importarCaso(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const dados = JSON.parse(e.target.result);
            if (dados.tipoArquivo !== 'calculo_judicial_previdenciario') {
                alert('O arquivo selecionado não corresponde a um caso previdenciário.');
                return;
            }
            if (!['3.1', '3.2', '3.3', '3.4'].includes(dados.versao)) {
                alert('Versão do arquivo não suportada. Versões aceitas: 3.1, 3.2, 3.3 ou 3.4');
                return;
            }
            if (!dados.entradas || typeof dados.entradas !== 'object') {
                alert('O arquivo está incompleto: não traz os dados do caso. O caso aberto não foi alterado.');
                return;
            }

            substituirCasoAberto(dados);

            alert('Dados do caso importados com sucesso!');
        } catch (error) {
            alert('Erro ao importar o arquivo: ' + error.message);
        }
    };
    reader.readAsText(file);
    event.target.value = '';
}

// Limpa o caso aberto antes de carregar o importado, para nada do anterior
// se misturar. Se o arquivo falhar no meio do caminho, devolve o caso aberto.
function substituirCasoAberto(dados) {
    const guia = document.querySelector('.nav-guia button.ativo')?.dataset.guia || 'entradas';
    const casoAberto = window.contadjusGuardarCaso();
    try {
        limparCaso();
        aplicarDadosCaso(dados);
        ativarGuia(guia);
    } catch (erro) {
        limparCaso();
        window.contadjusReporCaso(casoAberto);
        throw new Error(erro.message + '. O caso que estava aberto foi mantido.');
    }
}

// =====================================================================
// NOVO CASO
// =====================================================================

// "Novo caso / Limpar" devolve o sistema ao estado de quando a página abre.
// Em vez de limpar campo por campo, guarda a tela original no carregamento
// (antes de qualquer preenchimento) e a repõe. Não contém regra de cálculo.
// Ficam de fora a Guia 9, que é consulta e não pertence ao caso, e os blocos
// montados por função própria (Guia 3 e composição da Guia 4).
var telaOriginal = null;

function pertenceAoCaso(el) {
    return !el.closest('#guia-conferencia-indices, #containerBeneficiosRecebidos, #composicaoAcoesGerais') ||
        !!el.closest('#cagTermoInicialPainel');
}

function guardarTelaOriginal() {
    const raizes = 'main, .modal-overlay';
    const elementos = Array.from(document.querySelectorAll(raizes))
        .flatMap(raiz => [raiz, ...raiz.querySelectorAll('[id], thead, #cagTermoInicialPainel *')])
        .filter(pertenceAoCaso);
    telaOriginal = {
        elementos: elementos.map(el => ({
            el,
            atributos: Array.from(el.attributes, a => [a.name, a.value]),
            // Só o conteúdo de quem não abriga outros elementos controlados.
            html: el.matches('input, select, textarea') || el.querySelector('[id], input, select, textarea, button')
                ? null : el.innerHTML
        })),
        requisitorio: JSON.stringify(window.estadoRequisitorio),
        formacaoDemanda: JSON.stringify(window.parametrosFormacaoDemanda)
    };
}
document.addEventListener('DOMContentLoaded', guardarTelaOriginal);

function reporTelaOriginal() {
    telaOriginal.elementos.forEach(({ el, atributos, html }) => {
        const nomes = atributos.map(a => a[0]);
        Array.from(el.attributes).forEach(a => {
            // As marcas data-* dizem que o campo já tem o seu evento; não são dados do caso.
            if (!nomes.includes(a.name) && !a.name.startsWith('data-')) el.removeAttribute(a.name);
        });
        atributos.forEach(([nome, valor]) => {
            if (el.getAttribute(nome) !== valor) el.setAttribute(nome, valor);
        });
        if (html !== null) el.innerHTML = html;
    });
    document.querySelectorAll('main input, main select, main textarea, .modal-overlay input, .modal-overlay textarea').forEach(el => {
        if (!pertenceAoCaso(el)) return;
        if (el.type === 'checkbox' || el.type === 'radio') el.checked = el.defaultChecked;
        else if (el.tagName === 'SELECT') {
            const padrao = Array.from(el.options).findIndex(o => o.defaultSelected);
            el.selectedIndex = Math.max(0, padrao);
        } else el.value = el.type === 'file' ? '' : el.defaultValue;
    });
}

function novoCaso() {
    if (!confirm('Limpar todos os dados do caso atual?')) return;
    limparCaso();
    ativarGuia('entradas');
    window.scrollTo(0, 0);
    window.contadjusDescartarRascunho();
}

// Usado por novoCaso() e pela importação. Não mexe no rascunho gravado.
function limparCaso() {
    clearTimeout(recalculoGlobalTimer);

    // Dados e resultados guardados em memória.
    [
        'memoriaEvolucaoDevida', 'diferencasAtualizacaoAtual', 'resultadosAtualizacao',
        'parametrosCorrecaoAtual', 'parametrosJurosAtual', 'parametrosSelicAtual',
        'resultadosAjuizamentoAtualizacao', 'resultadoAjuizamento',
        'resultadoAtualizacaoRenuncia', 'ultimoDetalhamentoAteSentenca',
        'contadjusOrigemFormulario'
    ].forEach(nome => { window[nome] = null; });
    window.estadoRequisitorio = JSON.parse(telaOriginal.requisitorio);
    window.parametrosFormacaoDemanda = JSON.parse(telaOriginal.formacaoDemanda);
    dadosDiferencas.modoCompensacao = 'limite';
    dadosDiferencas.celulasEditadas = {};
    dadosDiferencas.justificativas = {};
    competenciaModalAtual = null;
    termoInicialManual = false;
    estadoTermoInicial.valor = '';
    estadoTermoInicial.manual = false;
    estadoTermoInicial.origem = 'automatico';

    reporTelaOriginal();
    // Aviso que a Guia 6 cria durante o cálculo.
    document.getElementById('notaDataBaseRenuncia')?.remove();

    // Mesmos preparativos feitos quando a página abre.
    limparFormulario();
    restaurarBeneficiosRecebidos([]);
    window.contadjusAcoesGerais.definirDados({
        colunas: [{ id: 'valor-1', nome: 'Valor', tipo: 'credito' }],
        linhas: [{ competencia: '', valores: { 'valor-1': '' } }]
    });
    onTipoAcaoChange();
    guia6SincronizarDataAjuizamento(document.getElementById('dataAjuizamento'));
    guia6AtualizarEstadoAcordo();
    document.getElementById('houveMajoracaoSucumbencia').dispatchEvent(new Event('change'));
    clearTimeout(recalculoGlobalTimer);
}

// =====================================================================
// RASCUNHO AUTOMÁTICO DO CASO (B113)
// ---------------------------------------------------------------------
// Guarda o caso no próprio navegador (localStorage) enquanto a pessoa
// digita e o devolve quando a página é atualizada. Nada é enviado para a
// internet. Usa coletarDadosCaso() e aplicarDadosCaso(), os mesmos do
// Exportar/Importar; não contém nenhuma regra de cálculo.
//
// - Cada aba tem o próprio rascunho, para dois casos abertos ao mesmo
//   tempo não se misturarem.
// - Cada rascunho pertence ao usuário que fez o login.
// - Este bloco fica em json.js de propósito: assim não depende de uma
//   nova linha <script> no index.html.
// =====================================================================

(function () {
    const PREFIXO = 'contadjus.rascunho.';
    const CHAVE_ABA = 'contadjus.aba';
    const DIAS_VALIDADE = 30;
    const ESPERA_DIGITACAO = 800;
    // Segunda gravação, para alcançar o recálculo automático e a leitura de arquivos.
    const ESPERA_RECALCULO = 4000;

    let usuarioAtual = null;
    let iniciando = false;
    let ativo = false;
    let abaId = '';
    let conteudoInicial = '';
    let timerDigitacao = null;
    let timerRecalculo = null;
    let saidaConfirmada = false;

    const porId = id => document.getElementById(id);
    const chaveAtual = () => PREFIXO + abaId;
    const novoIdAba = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

    // ----------------------------- Leitura -----------------------------

    function lerRascunho(chave) {
        try {
            const r = JSON.parse(localStorage.getItem(chave));
            return r && r.dados && r.salvoEm ? r : null;
        } catch (e) {
            return null;
        }
    }

    function listarRascunhos() {
        const lista = [];
        for (let i = 0; i < localStorage.length; i++) {
            const chave = localStorage.key(i);
            if (!chave || !chave.startsWith(PREFIXO)) continue;
            const rascunho = lerRascunho(chave);
            if (rascunho) lista.push({ chave, rascunho });
        }
        return lista.sort((a, b) => b.rascunho.salvoEm - a.rascunho.salvoEm);
    }

    const rascunhosDoUsuario = () => listarRascunhos().filter(r => r.rascunho.usuario === usuarioAtual);

    function apagarVencidos() {
        const limite = Date.now() - DIAS_VALIDADE * 24 * 60 * 60 * 1000;
        listarRascunhos().forEach(r => {
            if (r.rascunho.salvoEm < limite) localStorage.removeItem(r.chave);
        });
    }

    // ------------------------------ Coleta -----------------------------

    // Campos da tela, incluindo os que o arquivo exportado não guarda
    // (modelo predefinido da Guia 5, opções do relatório, redutor da RPV).
    function camposDaTela() {
        return Array.from(document.querySelectorAll('main input[id], main select[id], main textarea[id]'))
            .filter(el => el.type !== 'file' && !/^(modal|cag)/.test(el.id));
    }

    function coletarTela() {
        const campos = {};
        camposDaTela().forEach(el => {
            campos[el.id] = (el.type === 'checkbox' || el.type === 'radio') ? el.checked : el.value;
        });
        return {
            campos,
            guia: document.querySelector('.nav-guia button.ativo')?.dataset.guia || 'entradas',
            rmiManual: porId('rmi')?.dataset.originalManual || '',
            dataFinalManual: dataFinalAlteradaManualmente,
            atualizacaoCalculada: !!window.resultadosAtualizacao,
            demandaCalculada: !!window.resultadoAjuizamento
        };
    }

    // Só o que a pessoa preencheu, sem resultados: diz se há algo a guardar.
    function assinaturaConteudo(dados, tela) {
        const digitados = {};
        camposDaTela().forEach(el => {
            if (!el.readOnly && !el.disabled) digitados[el.id] = tela.campos[el.id];
        });
        const beneficios = dados.beneficiosRecebidos.map(b =>
            Object.assign({}, b, { resultado: null, memoriaExpandida: null }));
        return JSON.stringify([
            digitados, beneficios, dados.diferencas, dados.acoesGerais,
            dados.parametros, dados.requisitorio.percentuaisContratuais
        ]);
    }

    const assinaturaAtual = () => assinaturaConteudo(coletarDadosCaso(), coletarTela());

    // ----------------------------- Gravação ----------------------------

    function salvarRascunho() {
        if (!ativo) return;
        clearTimeout(timerDigitacao);
        try {
            const dados = coletarDadosCaso();
            const tela = coletarTela();
            const existe = localStorage.getItem(chaveAtual()) !== null;
            if (!existe && assinaturaConteudo(dados, tela) === conteudoInicial) return;

            const agora = new Date();
            localStorage.setItem(chaveAtual(), JSON.stringify({
                usuario: usuarioAtual,
                salvoEm: agora.getTime(),
                dados,
                tela
            }));
            mostrarStatus('Rascunho salvo neste computador às ' +
                agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
        } catch (e) {
            console.warn('[RASCUNHO] Não foi possível salvar.', e);
            mostrarStatus('⚠️ Rascunho não salvo. Use Exportar para não perder os dados.', true);
        }
    }

    function agendarSalvamento() {
        if (!ativo) return;
        clearTimeout(timerDigitacao);
        clearTimeout(timerRecalculo);
        timerDigitacao = setTimeout(salvarRascunho, ESPERA_DIGITACAO);
        timerRecalculo = setTimeout(salvarRascunho, ESPERA_RECALCULO);
    }

    // Esquece o rascunho desta aba e só volta a gravar quando algo for preenchido.
    function recomecarDoEstadoAtual() {
        clearTimeout(timerDigitacao);
        clearTimeout(timerRecalculo);
        conteudoInicial = assinaturaAtual();
        mostrarStatus('');
    }

    // Chamado por novoCaso(), depois da limpeza dos campos.
    window.contadjusDescartarRascunho = function () {
        if (!ativo) return;
        localStorage.removeItem(chaveAtual());
        recomecarDoEstadoAtual();
    };

    // ---------------------------- Restauração --------------------------

    function restaurarRascunho(rascunho) {
        const tela = rascunho.tela || {};
        const campos = tela.campos || {};
        aplicarDadosCaso(rascunho.dados);

        camposDaTela().forEach(el => {
            if (!(el.id in campos)) return;
            if (el.type === 'checkbox' || el.type === 'radio') el.checked = campos[el.id];
            else el.value = campos[el.id];
        });

        // Textos com aspas não sobrevivem à montagem do bloco em HTML; reaplica os valores.
        const beneficios = rascunho.dados.beneficiosRecebidos || [];
        document.querySelectorAll('.beneficio-recebido-bloco').forEach((bloco, i) => {
            bloco.querySelectorAll('[data-campo]').forEach(el => {
                const valor = beneficios[i]?.[el.getAttribute('data-campo')];
                if (typeof valor === 'string' && el.type !== 'checkbox') el.value = valor;
            });
        });

        const rmi = porId('rmi');
        if (rmi) rmi.dataset.originalManual = tela.rmiManual || '';
        dataFinalAlteradaManualmente = !!tela.dataFinalManual;

        const modelo = porId('modeloSelect');
        if (modelo) {
            modelo.classList.toggle('preset-selecionado-2026', modelo.value.includes('2026'));
            modelo.classList.toggle('preset-selecionado-2022', modelo.value.includes('2022'));
        }

        // Reabre os campos de sucumbência que dependem das opções escolhidas.
        porId('houveMajoracaoSucumbencia')?.dispatchEvent(new Event('change'));

        ativarGuia(tela.guia || 'entradas');
        refazerResultados(tela);
    }

    // Usados pela importação, para devolver o caso aberto se o arquivo falhar.
    window.contadjusGuardarCaso = () =>
        JSON.parse(JSON.stringify({ dados: coletarDadosCaso(), tela: coletarTela() }));
    window.contadjusReporCaso = restaurarRascunho;

    // Os resultados não são lidos do rascunho: são refeitos pelas mesmas
    // funções que a tela já usa.
    function refazerResultados(tela) {
        if (porId('tipoAcao').value === 'previdenciaria') {
            recalcularTudoAutomaticamente();
            return;
        }
        if (!tela.atualizacaoCalculada || !window.parametrosCorrecaoAtual) return;
        importarDiferencasGuia4ParaAtualizacao();
        calcularAtualizacaoGuia5();
        if (tela.demandaCalculada) calcularFormacaoDemanda();
        sincronizarRequisitorio();
    }

    // Devolve false, sem apagar nada, se o rascunho não puder ser aberto.
    function tentarRestaurar(rascunho) {
        try {
            restaurarRascunho(rascunho);
            return true;
        } catch (e) {
            console.error('[RASCUNHO] Falha ao restaurar.', e);
            alert('Não foi possível recuperar o rascunho: ' + e.message);
            return false;
        }
    }

    // ------------------------------- Abas ------------------------------

    // A trava dura enquanto a aba estiver aberta. Serve para reconhecer uma
    // aba duplicada e para não oferecer um caso que já está aberto em outra.
    function travarAba(id) {
        if (!navigator.locks) return Promise.resolve(true);
        return new Promise(resolve => {
            const desistir = new AbortController();
            const prazo = setTimeout(() => desistir.abort(), 1500);
            navigator.locks.request(PREFIXO + id, { signal: desistir.signal }, () => {
                clearTimeout(prazo);
                resolve(true);
                return new Promise(() => {});
            }).catch(() => resolve(false));
        });
    }

    function trocarIdAba() {
        abaId = novoIdAba();
        sessionStorage.setItem(CHAVE_ABA, abaId);
        return travarAba(abaId);
    }

    async function identificarAba() {
        abaId = sessionStorage.getItem(CHAVE_ABA) || '';
        if (!abaId || !(await travarAba(abaId))) await trocarIdAba();
    }

    async function rascunhosDeAbasFechadas() {
        let abertas = [];
        if (navigator.locks) {
            abertas = (await navigator.locks.query()).held.map(t => t.name);
        }
        return rascunhosDoUsuario().filter(r => r.chave !== chaveAtual() && !abertas.includes(r.chave));
    }

    // ------------------------------- Tela ------------------------------

    function criar(tag, estilo, texto) {
        const el = document.createElement(tag);
        el.style.cssText = estilo || '';
        if (texto) el.textContent = texto;
        return el;
    }

    function criarBotao(texto, principal, acao) {
        const cores = principal
            ? 'background:#1e3a8a;color:#fff;border:1px solid #1e3a8a;'
            : 'background:#fff;color:#334155;border:1px solid #cbd5e1;';
        const botao = criar('button', cores +
            'padding:8px 14px;border-radius:6px;font-size:13px;font-weight:600;cursor:pointer;', texto);
        botao.type = 'button';
        botao.addEventListener('click', acao);
        return botao;
    }

    function mostrarStatus(texto, alerta) {
        const barra = porId('acoesCasoGlobal');
        if (!barra) return;
        let status = porId('statusRascunho');
        if (!status) {
            status = criar('span', '');
            status.id = 'statusRascunho';
            status.setAttribute('role', 'status');
            barra.insertBefore(status, barra.querySelector('.acoes-caso-botoes'));
        }
        status.style.cssText = 'font-size:12px;margin:0 12px;color:' + (alerta ? '#b45309' : '#64748b') + ';';
        status.textContent = texto;
    }

    function abrirJanela(titulo, explicacao) {
        const fundo = criar('div', 'position:fixed;inset:0;z-index:9000;background:rgba(15,23,42,.55);' +
            'display:flex;align-items:center;justify-content:center;padding:16px;');
        fundo.className = 'no-print';
        fundo.id = 'janelaRascunho';
        const caixa = criar('div', 'background:#fff;border-radius:12px;max-width:560px;width:100%;max-height:90vh;' +
            'overflow:auto;padding:22px;box-shadow:0 20px 50px rgba(0,0,0,.25);');
        caixa.setAttribute('role', 'dialog');
        caixa.setAttribute('aria-modal', 'true');
        caixa.setAttribute('aria-label', titulo);
        caixa.append(
            criar('h3', 'margin:0 0 6px;font-size:17px;font-weight:700;color:#1e293b;', titulo),
            criar('p', 'margin:0 0 16px;font-size:13px;line-height:1.5;color:#64748b;', explicacao)
        );
        fundo.append(caixa);
        document.body.append(fundo);
        return { fundo, caixa };
    }

    function perguntarQualContinuar(lista) {
        return new Promise(resolve => {
            const { fundo, caixa } = abrirJanela('Continuar de onde parou?',
                'Estes casos ficaram guardados neste computador. Rascunhos sem uso são apagados após ' +
                DIAS_VALIDADE + ' dias.');
            const fechar = escolha => { fundo.remove(); resolve(escolha); };

            lista.forEach(item => {
                const proc = item.rascunho.dados.entradas.processo;
                const linha = criar('div', 'display:flex;flex-wrap:wrap;gap:10px;align-items:center;' +
                    'border:1px solid #e2e8f0;border-radius:8px;padding:12px;margin-bottom:10px;');
                const texto = criar('div', 'flex:1 1 220px;min-width:0;overflow-wrap:anywhere;');
                const quando = new Date(item.rascunho.salvoEm)
                    .toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
                texto.append(
                    criar('div', 'font-size:14px;font-weight:600;color:#1e293b;', proc.autor || 'Autor não informado'),
                    criar('div', 'font-size:12px;color:#64748b;',
                        (proc.numero ? 'Processo ' + proc.numero : 'Processo não informado') + ' • salvo em ' + quando)
                );
                linha.append(texto,
                    criarBotao('Continuar', true, () => fechar(item)),
                    criarBotao('Apagar', false, () => {
                        localStorage.removeItem(item.chave);
                        linha.remove();
                        if (!caixa.querySelector('[data-rascunho]')) fechar(null);
                    }));
                linha.dataset.rascunho = '1';
                caixa.append(linha);
            });

            const rodape = criar('div', 'display:flex;justify-content:flex-end;margin-top:14px;');
            rodape.append(criarBotao('Começar um caso novo', false, () => fechar(null)));
            caixa.append(rodape);
            caixa.querySelector('button').focus();
        });
    }

    // ------------------------------- Saída -----------------------------

    function aoClicarEmSair(evento) {
        const botao = evento.target.closest?.('#authLogoutBtn');
        if (!botao || !ativo) return;
        if (saidaConfirmada) {
            saidaConfirmada = false;
            return;
        }
        salvarRascunho();
        if (!rascunhosDoUsuario().length) return;

        evento.preventDefault();
        evento.stopPropagation();
        if (porId('janelaRascunho')) return;

        const { fundo, caixa } = abrirJanela('Sair do ContadJus',
            'Há dados de casos guardados neste computador, como nome, CPF e número do processo. ' +
            'Se outras pessoas usam este computador, apague antes de sair.');
        const sair = () => {
            fundo.remove();
            saidaConfirmada = true;
            botao.click();
        };
        const rodape = criar('div', 'display:flex;flex-wrap:wrap;gap:10px;justify-content:flex-end;');
        rodape.append(
            criarBotao('Cancelar', false, () => fundo.remove()),
            criarBotao('Apagar e sair', false, () => {
                ativo = false;
                clearTimeout(timerDigitacao);
                clearTimeout(timerRecalculo);
                rascunhosDoUsuario().forEach(r => localStorage.removeItem(r.chave));
                // Os campos ainda estão preenchidos atrás da tela de login: recarrega para esvaziá-los.
                aoMudarLogin(logado => { if (!logado) location.reload(); });
                sair();
            }),
            criarBotao('Manter e sair', true, sair)
        );
        caixa.append(rodape);
    }

    // --------------------------- Inicialização -------------------------

    const estaLogado = () => porId('authOverlay').classList.contains('auth-hidden');

    function aoMudarLogin(acao) {
        new MutationObserver(() => acao(estaLogado()))
            .observe(porId('authOverlay'), { attributes: true, attributeFilter: ['class'] });
    }

    async function iniciar() {
        if (iniciando || !estaLogado()) return;
        iniciando = true;
        try {
            const { data } = await CONTADJUS.supabase.auth.getSession();
            const usuario = data?.session?.user?.id;
            if (!usuario) return;

            if (usuarioAtual && usuarioAtual !== usuario) {
                // Outra pessoa entrou sem recarregar: o caso anterior continua guardado para o dono dele.
                salvarRascunho();
                ativo = false;
                location.reload();
                return;
            }
            if (usuarioAtual) return;
            usuarioAtual = usuario;

            apagarVencidos();
            await identificarAba();
            conteudoInicial = assinaturaAtual();

            const desta = lerRascunho(chaveAtual());
            if (desta && desta.usuario === usuarioAtual) {
                if (tentarRestaurar(desta)) mostrarStatus('✅ Dados recuperados após a atualização da página');
                else await trocarIdAba();
                ativo = true;
                return;
            }
            if (desta) await trocarIdAba();

            const outros = await rascunhosDeAbasFechadas();
            const escolhido = outros.length ? await perguntarQualContinuar(outros) : null;
            const restaurado = escolhido && tentarRestaurar(escolhido.rascunho);
            ativo = true;
            if (restaurado) {
                salvarRascunho();
                // O antigo só sai depois que a cópia desta aba estiver gravada.
                if (lerRascunho(chaveAtual())) localStorage.removeItem(escolhido.chave);
            }
        } catch (e) {
            console.warn('[RASCUNHO] Rascunho automático indisponível.', e);
        } finally {
            iniciando = false;
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        if (!porId('authOverlay')) return;
        ['input', 'change', 'click', 'focusout'].forEach(tipo =>
            document.addEventListener(tipo, agendarSalvamento, true));
        document.addEventListener('click', aoClicarEmSair, true);
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') salvarRascunho();
        });
        window.addEventListener('pagehide', () => {
            // Confirma a célula da Guia 4 que ainda estava em edição.
            if (document.activeElement?.closest?.('#corpoDiferencas')) document.activeElement.blur();
            salvarRascunho();
        });
        // O rascunho desta aba foi apagado em outra: não o recria sozinho.
        window.addEventListener('storage', e => {
            if (ativo && e.key === chaveAtual() && e.newValue === null) recomecarDoEstadoAtual();
        });
        aoMudarLogin(iniciar);
        // Depois que app.js e as demais guias terminarem de se inicializar.
        setTimeout(iniciar, 0);
    });
})();

# B121: teto de 08/2006 e DIBs que davam erro na evolução

## O que mudou

**1. Teto (dado).** De 08/2006 a 03/2007, passou de R$ 2.801,56 para R$ 2.801,82 (Portaria MPS 342/2006, art. 2º). De 04 a 07/2006 continua R$ 2.801,56.

**2. Índices que faltavam (dado).** São as linhas "até o mês tal" dos anexos, que recebem o reajuste integral.

| DIB | Primeiro reajuste | Índice | Fonte |
|---|---|---|---|
| 05/1996 | 06/1997 | 7,76% | Portaria MPAS 3.971/1997 |
| 06/2003 | 05/2004 | 4,53% | Portaria MPS 479/2004 |
| 05/2005 | 08/2006 | 5,01% | Portaria MPS 342/2006, Anexo I |
| 04/2007 | 03/2008 | 5,00% | Portaria MPS/MF 77/2008 |
| 03/2008 | 02/2009 | 5,92% | Decreto 6.765/2009 |
| 02/2009 | 01/2010 | 7,72% | Portaria MPS/MF 333/2010 |

Observação sobre 05/2005: o art. 1º da Portaria 342/2006 fala em DIB até 30/04/2005, e o Anexo I, em "até maio de 2005". O índice é o mesmo, 5,01%.

**3. DIBs de 04 a 07/2006 (motor).** O reajuste de 08/2006 só vale para benefícios mantidos em 31/03/2006 (Lei 11.430/2006, art. 3º). O motor passou a pular esse reajuste para DIB posterior, e o primeiro reajuste fica sendo o de 04/2007, com o índice da Portaria MPS 142/2007.

| DIB | Antes | Agora, em 04/2007 | RMI de R$ 1.500,00 em 04/2007 |
|---|---|---|---|
| 04/2006 | erro | 3,30% | R$ 1.549,49 |
| 05/2006 | erro | 3,17% | R$ 1.547,55 |
| 06/2006 | erro | 3,04% | R$ 1.545,60 |
| 07/2006 | erro | 3,11% | R$ 1.546,65 |

## Trecho alterado no motor

Em `js/motor-evolucao.js`, na função `calcularEvolucao`, etapa 4. Nenhuma fórmula mudou; só foi incluído um filtro na lista de reajustes:

```js
            dibLimite: item.dib_limite
        };
    }).filter(tab => {
        if (!tab.dibLimite) return true;
        const [mesLimite, anoLimite] = tab.dibLimite.split('/').map(Number);
        return chaveDibRef <= getChaveCronologica(mesLimite, anoLimite);
    })
```

O limite fica no dado: em `data/indices.js`, o reajuste de 2006 ganhou `"dib_limite":"03/2006"`. Nenhum outro reajuste tem esse campo.

Em benefício transformado, vale a DIB do benefício anterior, como o motor já fazia.

## Comparação do motor antigo com o novo

69.120 cálculos: DIB em todos os meses de 07/1994 a 12/2026, seis valores de RMI (do piso ao teto), benefício comum, com adicional e desdobramento, auxílio-acidente, vinculado ao salário mínimo e transformado, e seis datas finais. Foram comparados o resultado e a memória inteira.

- Motor novo com os dados antigos: nenhuma diferença.
- Motor e dados novos, sem a mudança do teto: só mudaram as dez DIBs que davam erro.
- Tudo junto: além dessas DIBs, mudou só o efeito do teto. O valor do benefício muda no máximo R$ 0,26 por mês, de 08/2006 a 03/2007, para quem estava no teto. A partir de 04/2007 o valor do benefício é o mesmo; na memória, o valor teórico e o índice-teto de quem estava no teto podem variar na casa dos centavos (até R$ 1,29 no valor teórico).
- Nenhuma DIB do período dá mais o erro "Índice Pro Rata não encontrado".

## Como voltar

No GitHub Desktop, em **History**, clique com o botão direito no commit da v121, escolha **Revert changes in commit** e faça o **Push origin**. Outra forma é copiar da v120 os arquivos `js/motor-evolucao.js` e `data/indices.js`, os dois juntos.

## Arquivos

`js/motor-evolucao.js`, `data/indices.js`, `js/conferencia-indices.js` (nota sobre o reajuste de 08/2006) e `index.html` (só a versão no endereço dos arquivos).

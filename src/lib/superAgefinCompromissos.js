/**
 * SUPERAGEFIN — compromissos sintéticos (sócios aos sábados, folha dia 05)
 * e Provisões no papel.
 *
 * - Sócios com retirada semanal: um compromisso em cada sábado do mês
 *   (aparece na consulta e no relatório impresso).
 * - Prestadores de serviço: compromissos conforme frequência (semanal = sábados, etc.).
 * - Folha de funcionários CLT: um compromisso no dia 05 (consulta + PDF; prestadores ficam de fora).
 * - Provisões: secção analógica por centro de custo, após as contas do mês.
 */

import {
  isPrestador,
  isSocio,
  modeloEstaAtivoNaCompetencia,
  PAGAMENTO_PRESTADOR_FREQUENCIA,
  parseDataIso,
  RETIRADA_FREQUENCIA,
} from '@/lib/folhaPrevisaoCalculos';
import { vencimentoComMesmoDiaNoMes } from '@/components/utils/dateUtils';
import { dataDia5DoMes } from '@/lib/superAgefinFolhaRelatorio';
import { listarModelos as listarModelosFolha } from '@/lib/folhaPrevisaoService';
import {
  formatCurrency as formatCurrencyBudget,
  montarVisoesBudgets,
} from '@/lib/budgetCalculos';
import {
  listarCompetencias as listarCompetenciasBudget,
  listarModelos as listarModelosBudget,
} from '@/lib/budgetService';

/** Sábados (getDay === 6) do mês civil YYYY-MM. */
export function sabadosNoMes(ymOrDate) {
  let y;
  let m;
  if (typeof ymOrDate === 'string' && /^\d{4}-\d{2}/.test(ymOrDate)) {
    [y, m] = ymOrDate.slice(0, 7).split('-').map(Number);
  } else {
    const d = ymOrDate instanceof Date ? ymOrDate : new Date();
    y = d.getFullYear();
    m = d.getMonth() + 1;
  }
  if (!y || !m) return [];
  const last = new Date(y, m, 0).getDate();
  const out = [];
  for (let day = 1; day <= last; day += 1) {
    if (new Date(y, m - 1, day).getDay() === 6) {
      out.push(`${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
    }
  }
  return out;
}

export function competenciaDoMes(dateOrYm) {
  if (typeof dateOrYm === 'string' && /^\d{4}-\d{2}/.test(dateOrYm)) {
    return dateOrYm.slice(0, 7);
  }
  const d = dateOrYm instanceof Date ? dateOrYm : new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function modeloSocioRetiradaSemanal(modelo) {
  if (!modelo || modelo.ativo === false) return false;
  if (!isSocio(modelo)) return false;
  const freq = modelo.retirada_frequencia || RETIRADA_FREQUENCIA.MENSAL;
  if (freq !== RETIRADA_FREQUENCIA.SEMANAL) return false;
  return Number(modelo.retirada_valor_fixo) > 0;
}

export function nomeSocioModelo(modelo) {
  return (
    String(modelo?.colaborador_nome || modelo?.nome || '').trim() || 'Sócio'
  );
}

/**
 * Contas sintéticas: um lançamento por sócio × cada sábado do mês.
 * Marcadas com `_superagefin_socio` (não editáveis no drawer).
 */
export function montarContasSinteticasSociosSabado(currentMonth, modelosFolha) {
  const sabados = sabadosNoMes(currentMonth);
  const socios = (modelosFolha || []).filter(modeloSocioRetiradaSemanal);
  if (!sabados.length || !socios.length) return [];

  const contas = [];
  for (const sabado of sabados) {
    for (const modelo of socios) {
      const nome = nomeSocioModelo(modelo);
      const valor = Number(modelo.retirada_valor_fixo) || 0;
      const colaboradorId = modelo.colaborador_id || modelo.id || 'x';
      contas.push({
        id: `superagefin-socio-${colaboradorId}-${sabado}`,
        // Prefixo "-" para a ordenação alfabética colocar as retiradas dos sócios antes dos demais nomes.
        descricao: `- ${nome}`,
        valor,
        data_vencimento: sabado,
        status: 'Em Aberto',
        tipo: 'Despesa',
        tags: ['conta_pagar', 'folha_socio', 'superagefin_sintetico'],
        terceiro_nome: nome,
        categoria: 'Pró-labore / sócios',
        natureza: 'Recorrente',
        is_recorrente: true,
        frequencia_recorrencia: 'Semanal',
        _superagefin_socio: true,
        _superagefin_sintetico: true,
      });
    }
  }

  return contas.sort((a, b) => {
    const c = String(a.data_vencimento).localeCompare(String(b.data_vencimento));
    if (c !== 0) return c;
    return String(a.descricao).localeCompare(String(b.descricao), 'pt-BR', { sensitivity: 'base' });
  });
}

export function nomePrestadorModelo(modelo) {
  return (
    String(modelo?.colaborador_nome || modelo?.nome || '').trim() || 'Prestador'
  );
}

export function modeloPrestadorComPagamento(modelo) {
  if (!modelo || modelo.ativo === false) return false;
  if (!isPrestador(modelo)) return false;
  return Number(modelo.retirada_valor_fixo) > 0;
}

/** Data YYYY-MM-DD dentro do período de entrada/desligamento do modelo. */
export function dataDentroVigenciaModelo(modelo, isoDate) {
  const data = String(isoDate || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return false;
  const entrada = parseDataIso(modelo?.data_entrada);
  const fim = parseDataIso(modelo?.data_desligamento);
  if (entrada && data < entrada) return false;
  if (fim && data > fim) return false;
  return true;
}

/** Dias do mês civil (1..último) em ISO, opcionalmente só dias úteis (seg–sex). */
export function diasCivisNoMes(ymOrDate, { apenasDiasUteis = false } = {}) {
  let y;
  let m;
  if (typeof ymOrDate === 'string' && /^\d{4}-\d{2}/.test(ymOrDate)) {
    [y, m] = ymOrDate.slice(0, 7).split('-').map(Number);
  } else {
    const d = ymOrDate instanceof Date ? ymOrDate : new Date();
    y = d.getFullYear();
    m = d.getMonth() + 1;
  }
  if (!y || !m) return [];
  const last = new Date(y, m, 0).getDate();
  const ym = `${y}-${String(m).padStart(2, '0')}`;
  const out = [];
  for (let day = 1; day <= last; day += 1) {
    if (apenasDiasUteis) {
      const dow = new Date(y, m - 1, day).getDay();
      if (dow === 0 || dow === 6) continue;
    }
    out.push(`${ym}-${String(day).padStart(2, '0')}`);
  }
  return out;
}

/**
 * Dias do mês civil com o mesmo dia da semana que `referenciaIso` (0=dom … 6=sáb).
 * Sem referência, mantém o comportamento legado de prestador semanal = sábados.
 */
export function diasSemanaNoMes(currentMonth, referenciaIso, { diaSemanaLegado = 6 } = {}) {
  const ref = parseDataIso(referenciaIso);
  const diaSemana =
    ref != null
      ? (() => {
          const [y, m, d] = ref.split('-').map(Number);
          return new Date(y, m - 1, d).getDay();
        })()
      : diaSemanaLegado;

  let y;
  let m;
  if (typeof currentMonth === 'string' && /^\d{4}-\d{2}/.test(currentMonth)) {
    [y, m] = currentMonth.slice(0, 7).split('-').map(Number);
  } else {
    const dt = currentMonth instanceof Date ? currentMonth : new Date();
    y = dt.getFullYear();
    m = dt.getMonth() + 1;
  }
  if (!y || !m) return [];

  const ym = `${y}-${String(m).padStart(2, '0')}`;
  const last = new Date(y, m, 0).getDate();
  const out = [];
  for (let day = 1; day <= last; day += 1) {
    if (new Date(y, m - 1, day).getDay() === diaSemana) {
      out.push(`${ym}-${String(day).padStart(2, '0')}`);
    }
  }
  return out;
}

/** Vencimento mensal do prestador: dia do início do contrato ou dia 05 (folha) se vazio. */
export function vencimentoMensalPrestadorNoMes(currentMonth, modelo) {
  const competencia = competenciaDoMes(currentMonth);
  const entrada = parseDataIso(modelo?.data_entrada);
  if (entrada) {
    return vencimentoComMesmoDiaNoMes(entrada, `${competencia}-01`);
  }
  return dataDia5DoMes(currentMonth);
}

/**
 * Datas de vencimento de um prestador no mês civil (valor = retirada_valor_fixo por ocorrência).
 * A série ancora em `data_entrada` (primeiro vencimento); ocorrências anteriores ao início são filtradas.
 */
export function datasVencimentoPrestadorNoMes(currentMonth, modelo) {
  if (!modeloPrestadorComPagamento(modelo)) return [];
  const competencia = competenciaDoMes(currentMonth);
  if (!modeloEstaAtivoNaCompetencia(modelo, competencia)) return [];

  const freq = modelo.retirada_frequencia || PAGAMENTO_PRESTADOR_FREQUENCIA.MENSAL;
  const entrada = parseDataIso(modelo?.data_entrada);
  let candidatas = [];

  if (freq === PAGAMENTO_PRESTADOR_FREQUENCIA.SEMANAL) {
    candidatas = diasSemanaNoMes(currentMonth, entrada);
  } else if (freq === PAGAMENTO_PRESTADOR_FREQUENCIA.QUINZENAL) {
    const ym = competencia;
    const [y, m] = ym.split('-').map(Number);
    const last = new Date(y, m, 0).getDate();
    candidatas = [
      `${ym}-15`,
      `${y}-${String(m).padStart(2, '0')}-${String(last).padStart(2, '0')}`,
    ];
  } else if (freq === PAGAMENTO_PRESTADOR_FREQUENCIA.MENSAL) {
    candidatas = [vencimentoMensalPrestadorNoMes(currentMonth, modelo)];
  } else if (freq === PAGAMENTO_PRESTADOR_FREQUENCIA.DIARIO) {
    candidatas = diasCivisNoMes(currentMonth, { apenasDiasUteis: true });
  } else {
    candidatas = [vencimentoMensalPrestadorNoMes(currentMonth, modelo)];
  }

  return candidatas.filter((data) => dataDentroVigenciaModelo(modelo, data));
}

/**
 * Contas sintéticas: prestador × cada vencimento do mês (semanal = mesmo dia da semana do início).
 */
export function montarContasSinteticasPrestadores(currentMonth, modelosFolha) {
  const prestadores = (modelosFolha || []).filter(modeloPrestadorComPagamento);
  if (!prestadores.length) return [];

  const contas = [];
  for (const modelo of prestadores) {
    const nome = nomePrestadorModelo(modelo);
    const valor = Number(modelo.retirada_valor_fixo) || 0;
    const colaboradorId = modelo.colaborador_id || modelo.id || 'x';
    const freq = modelo.retirada_frequencia || PAGAMENTO_PRESTADOR_FREQUENCIA.MENSAL;
    const datas = datasVencimentoPrestadorNoMes(currentMonth, modelo);
    for (const dataVencimento of datas) {
      contas.push({
        id: `superagefin-prestador-${colaboradorId}-${dataVencimento}`,
        descricao: `- ${nome}`,
        valor,
        data_vencimento: dataVencimento,
        status: 'Em Aberto',
        tipo: 'Despesa',
        tags: ['conta_pagar', 'folha_prestador', 'superagefin_sintetico'],
        terceiro_nome: nome,
        categoria: 'Prestador de serviço',
        natureza: 'Recorrente',
        is_recorrente: true,
        frequencia_recorrencia:
          freq === PAGAMENTO_PRESTADOR_FREQUENCIA.SEMANAL
            ? 'Semanal'
            : freq === PAGAMENTO_PRESTADOR_FREQUENCIA.QUINZENAL
              ? 'Quinzenal'
              : freq === PAGAMENTO_PRESTADOR_FREQUENCIA.DIARIO
                ? 'Diária'
                : 'Mensal',
        _superagefin_prestador: true,
        _superagefin_sintetico: true,
      });
    }
  }

  return contas.sort((a, b) => {
    const c = String(a.data_vencimento).localeCompare(String(b.data_vencimento));
    if (c !== 0) return c;
    return String(a.descricao).localeCompare(String(b.descricao), 'pt-BR', { sensitivity: 'base' });
  });
}

export async function carregarModelosFolhaParaSuperAgefin() {
  try {
    return await listarModelosFolha();
  } catch (err) {
    console.error('SUPERAGEFIN: falha ao carregar modelos de folha', err);
    return [];
  }
}

/**
 * Conta sintética «Folha de pagamento» no dia 05 — total dos funcionários
 * (sócios ficam nos sábados). Usada na consulta Agefin e no PDF.
 *
 * @param {{ dataPagamento?: string, linhas?: unknown[], totalLiquido?: number, totalSalarios?: number } | null} folhaRelatorio
 * @returns {object | null}
 */
export function montarContaSinteticaFolhaDia5(folhaRelatorio) {
  if (!folhaRelatorio?.linhas?.length) return null;
  const dataPagamento = String(folhaRelatorio.dataPagamento || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataPagamento)) return null;
  const totalLiquido = Number(folhaRelatorio.totalLiquido) || 0;
  const totalSalarios = Number(folhaRelatorio.totalSalarios) || 0;
  // No papel os cards somam salário base; a linha «FOLHA DE PAGAMENTO» deve bater com essa soma.
  const valor = totalSalarios > 0 ? totalSalarios : totalLiquido;
  if (!(valor > 0)) return null;

  return {
    id: `superagefin-folha-${dataPagamento}`,
    descricao: 'FOLHA DE PAGAMENTO',
    valor,
    data_vencimento: dataPagamento,
    status: 'Em Aberto',
    tipo: 'Despesa',
    tags: ['conta_pagar', 'folha_previsao', 'superagefin_sintetico'],
    terceiro_nome: 'Folha',
    categoria: 'Folha de pagamento',
    natureza: 'Recorrente',
    is_recorrente: true,
    frequencia_recorrencia: 'Mensal',
    _superagefin_folha: true,
    _superagefin_sintetico: true,
  };
}

/** Já existe linha de folha (real ou sintética) neste conjunto? */
export function listaJaTemFolhaPagamento(contas) {
  return (contas || []).some(
    (c) =>
      c?._superagefin_folha ||
      /folha\s+de\s+pagamento/i.test(String(c?.descricao || '')),
  );
}

export function contaSuperAgefinSomenteLeitura(conta) {
  return Boolean(
    conta?._superagefin_sintetico ||
      conta?._superagefin_socio ||
      conta?._superagefin_prestador ||
      conta?._superagefin_folha ||
      conta?._superagefin_parcela_planejamento ||
      conta?._superagefin_previsao_planejamento,
  );
}

/**
 * Provisões activas do mês, agrupadas por centro de custo.
 */
export async function carregarBudgetsAgrupadosParaRelatorio(currentMonth) {
  const competencia = competenciaDoMes(currentMonth);
  try {
    const [modelos, comps] = await Promise.all([
      listarModelosBudget(),
      listarCompetenciasBudget(competencia),
    ]);
    const visoes = montarVisoesBudgets(modelos, competencia, comps, []);
    return agruparVisoesBudgetPorCentro(visoes);
  } catch (err) {
    console.error('SUPERAGEFIN: falha ao carregar budgets para relatório', err);
    return { competencia, grupos: [], totalOrcado: 0 };
  }
}

export function agruparVisoesBudgetPorCentro(visoes) {
  const map = new Map();
  for (const v of visoes || []) {
    if (!v?.modelo || v.modelo.ativo === false) continue;
    const centro = String(v.modelo.centro_custo || '').trim() || 'Sem centro de custo';
    if (!map.has(centro)) map.set(centro, []);
    map.get(centro).push(v);
  }

  const grupos = [...map.entries()]
    .sort((a, b) => a[0].localeCompare(b[0], 'pt-BR', { sensitivity: 'base' }))
    .map(([centro, itens]) => {
      const ordenados = [...itens].sort((a, b) =>
        String(a.modelo?.nome || '').localeCompare(String(b.modelo?.nome || ''), 'pt-BR', {
          sensitivity: 'base',
        }),
      );
      const totalOrcado = ordenados.reduce((acc, v) => acc + (Number(v.orcado) || 0), 0);
      return { centro, itens: ordenados, totalOrcado };
    });

  const totalOrcado = grupos.reduce((acc, g) => acc + g.totalOrcado, 0);
  const competencia = visoes?.[0]?.competencia || '';
  return { competencia, grupos, totalOrcado };
}

/**
 * HTML: Provisões em **1 coluna** (bloco a bloco),
 * com espaço para anotações à mão. Quebra de página só no artigo
 * (não no centro de custo inteiro) — evita grandes vazios no papel.
 */
export function montarHtmlSecaoBudgetsAnaloga({
  budgetsAgrupados,
  spx,
  escapeHtml,
  formatCurrency,
}) {
  const grupos = budgetsAgrupados?.grupos || [];
  if (!grupos.length) return '';

  const formatFn = formatCurrency || formatCurrencyBudget;
  const secoes = grupos
    .map((grupo) => {
      const qtdItens = grupo.itens.length;
      const labelQtd = qtdItens === 1 ? '1 PROVISÃO' : `${qtdItens} PROVISÕES`;
      const blocos = grupo.itens
        .map((v) => {
          const nome = v.modelo?.nome || v.modelo?.categoria_nome || 'PROVISÃO';
          const catLabel = String(v.modelo?.categoria_nome || '').trim();
          const valor = Number(v.orcado) || 0;
          return `<article style="break-inside:avoid;page-break-inside:avoid;border:1px solid #cbd5e1;border-radius:8px;background:#fff;padding:10px 12px 14px;min-height:196px;box-sizing:border-box">
            <div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px">
              <p style="margin:0;flex:1;min-width:0;font-size:${spx(12)};line-height:1.2;font-weight:700;color:#000;text-transform:uppercase;letter-spacing:0.01em">${escapeHtml(nome)}</p>
              <p style="margin:0;flex-shrink:0;font-size:${spx(13)};line-height:1.2;font-weight:700;color:#000">${escapeHtml(formatFn(valor))}</p>
            </div>
            ${catLabel ? `<p style="margin:3px 0 0;font-size:${spx(10)};line-height:1.2;color:#475569">${escapeHtml(catLabel)}</p>` : ''}
            <p style="margin:12px 0 0;font-size:${spx(9)};line-height:1.1;color:#64748b;text-transform:uppercase;letter-spacing:0.06em">Anotações / rascunhos</p>
          </article>`;
        })
        .join('');

      return `<section style="margin-top:14px;break-inside:auto;page-break-inside:auto">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:8px 4px 6px;border-bottom:1px solid #94a3b8">
          <p style="margin:0;font-size:${spx(13)};line-height:1.2;font-weight:700;color:#000;text-transform:uppercase;letter-spacing:0.04em">${escapeHtml(grupo.centro)}</p>
          <p style="margin:0;font-size:${spx(12)};line-height:1.2;color:#000">${escapeHtml(formatFn(grupo.totalOrcado))} · ${labelQtd}</p>
        </div>
        <div style="margin-top:8px;display:flex;flex-direction:column;gap:10px">
          ${blocos}
        </div>
      </section>`;
    })
    .join('');

  return `<section style="margin-top:${spx(18)};border-radius:10px;overflow:visible;background:#f1f5f9;break-inside:auto;page-break-inside:auto">
    <div style="padding:10px 6px;background:#e2e8f0;border-bottom:1px solid #cbd5e1">
      <p style="margin:0;font-size:${spx(14)};line-height:1.25;font-weight:700;color:#000">PROVISÕES — anotações por centro de custo</p>
      <p style="margin:4px 0 0;font-size:${spx(11)};line-height:1.25;color:#334155">
        Após as contas obrigatórias do mês · Competência ${escapeHtml(budgetsAgrupados.competencia || '')} · 1 coluna · Cada bloco: nome, valor orçado e espaço para rascunhos
      </p>
      <p style="margin:4px 0 0;font-size:${spx(12)};line-height:1.25;color:#000">
        Total orçado: ${escapeHtml(formatFn(budgetsAgrupados.totalOrcado || 0))}
      </p>
    </div>
    <div style="padding:8px 2px 12px;background:#f8fafc">${secoes}</div>
  </section>`;
}

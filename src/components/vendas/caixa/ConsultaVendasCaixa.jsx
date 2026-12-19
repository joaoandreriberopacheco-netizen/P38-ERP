import React, { useMemo, useState } from 'react';
import { Receipt } from 'lucide-react';
import { P38MobileLineList } from '@/components/ui/p38-mobile-line';
import { cn } from '@/components/utils';
import { p38Table } from '@/lib/p38TableSurfaces';
import CaixaValorDisplay, { formatCaixaR } from '@/components/vendas/caixa/CaixaValorDisplay';
import { caixaConsultaCard, caixaChipActive, caixaChipInactive, caixaChipTrack, caixaTypo } from '@/lib/caixaP38Theme';
import { roundToTwoDecimals } from '@/lib/financialUtils';
import { formatarDataHora } from '@/components/utils/dateUtils';
import FormaPagamentoBadges from '@/components/vendas/FormaPagamentoBadges';
import TrocaCaixaCard from '@/components/vendas/caixa/TrocaCaixaCard';
import ConsultaSubstituicaoPainel from '@/components/vendas/caixa/ConsultaSubstituicaoPainel';
import { ConsultaProdutoRow } from '@/components/vendas/caixa/ConsultaProdutoRow';
import VendaValorResumo from '@/components/vendas/caixa/VendaValorResumo';
import VendasGestaoMargemKpiSuffix from '@/components/vendas/VendasGestaoMargemKpiSuffix';
import { montarConsultaComprovantePosMovimentacao, aggregateProdutosConsulta } from '@/lib/consultaVendaPosMovimentacao';
import {
  partitionVendasConsultaCaixa,
} from '@/lib/substituicoesVendaCaixa';
import {
  isPagamentoMistoParaForma,
  valorFormaPagamentoNoPedido,
} from '@/lib/formasPagamentoCaixa';
import {
  linhaVendaEhCffp,
  resumoVendasEstoqueCffpPorProduto,
  somarEstoqueCffpNasVendas,
  somarReceitaLojaNasVendas,
} from '@/lib/vendaEstoqueCffp';
import CffpVendasResumoEye from '@/components/vendas/CffpVendasResumoEye';

function horaDaVenda(venda) {
  if (!venda?.created_date) return '';
  return formatarDataHora(venda.created_date).split(' ')[1] || '';
}

function parseNumeroComprovante(numero) {
  const digits = String(numero || '').replace(/\D/g, '');
  return digits ? parseInt(digits, 10) : 0;
}

function sortByComprovante(vendas) {
  return [...(vendas || [])].sort((a, b) => {
    const na = parseNumeroComprovante(a.numero);
    const nb = parseNumeroComprovante(b.numero);
    if (na !== nb) return na - nb;
    return String(a.numero || '').localeCompare(String(b.numero || ''), 'pt-BR');
  });
}

function TrocaResumoLinha({ venda, meta }) {
  return <TrocaCaixaCard venda={venda} meta={meta} />;
}

export default function ConsultaVendasCaixa({
  vendasFinalizadas = [],
  metaPorPedidoId = {},
  indiceDevolucoes = { porPedidoId: new Map(), porPedidoNumero: new Map() },
  contextLabel = 'Consulta do turno',
  emptyMessage = 'Nenhuma venda finalizada no turno',
  formaPagamentoKey = null,
  formaPagamentoLabel = null,
  totalFormaPagamento = null,
  forcarModoComprovante = false,
  margemKpi = null,
  cffpVendasCtx = null,
  produtoEstoqueCffpMap = null,
}) {
  const ctxCffp = cffpVendasCtx?.produtoMap
    ? cffpVendasCtx
    : produtoEstoqueCffpMap
      ? { produtoMap: produtoEstoqueCffpMap }
      : null;
  const [modo, setModo] = useState('comprovante');
  const modoEfetivo = forcarModoComprovante || formaPagamentoKey ? 'comprovante' : modo;

  const { trocas, normais } = useMemo(
    () => partitionVendasConsultaCaixa(vendasFinalizadas, metaPorPedidoId),
    [vendasFinalizadas, metaPorPedidoId]
  );

  const produtosAgregados = useMemo(
    () => aggregateProdutosConsulta(normais, indiceDevolucoes),
    [normais, indiceDevolucoes],
  );
  const vendasOrdenadas = useMemo(() => sortByComprovante(normais), [normais]);
  const trocasOrdenadas = useMemo(() => sortByComprovante(trocas), [trocas]);

  const totalGeral = useMemo(() => {
    if (formaPagamentoKey && totalFormaPagamento != null) {
      return roundToTwoDecimals(totalFormaPagamento);
    }
    if (ctxCffp) {
      return somarReceitaLojaNasVendas(vendasFinalizadas, ctxCffp);
    }
    return roundToTwoDecimals(vendasFinalizadas.reduce((acc, v) => acc + (Number(v.valor_total) || 0), 0));
  }, [vendasFinalizadas, formaPagamentoKey, totalFormaPagamento, ctxCffp]);

  const totalEstoqueCffp = useMemo(() => {
    if (!ctxCffp) return 0;
    return somarEstoqueCffpNasVendas(vendasFinalizadas, ctxCffp);
  }, [vendasFinalizadas, ctxCffp]);

  const resumoCffp = useMemo(() => {
    if (!ctxCffp) return [];
    return resumoVendasEstoqueCffpPorProduto(vendasFinalizadas, ctxCffp);
  }, [vendasFinalizadas, ctxCffp]);

  const totalTrocas = useMemo(
    () => roundToTwoDecimals(trocas.reduce((acc, v) => acc + (Number(v.valor_total) || 0), 0)),
    [trocas]
  );

  if (vendasFinalizadas.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <Receipt className="w-10 h-10 text-muted-foreground mb-3" />
        <p className={caixaTypo.meta}>{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className={caixaTypo.labelSm}>{contextLabel}</p>
          <div className="flex flex-wrap items-baseline gap-x-1 gap-y-0.5">
            <CaixaValorDisplay valor={totalGeral} tone="success" size="lg" />
            {totalEstoqueCffp > 0.009 ? (
              <CffpVendasResumoEye resumo={resumoCffp} valorTotal={totalEstoqueCffp} />
            ) : null}
            <VendasGestaoMargemKpiSuffix kpi={margemKpi} className="text-sm sm:text-base" />
          </div>
          <p className={`${caixaTypo.meta} mt-1`}>
            {normais.length} venda{normais.length === 1 ? '' : 's'}
            {trocas.length > 0
              ? ` · ${trocas.length} troca${trocas.length === 1 ? '' : 's'} (${formatCaixaR(totalTrocas)} no caixa)`
              : ''}
            {totalEstoqueCffp > 0.009
              ? ` · estoque CFFP ${formatCaixaR(totalEstoqueCffp)} (fora do total da loja)`
              : ''}
          </p>
        </div>
        {!forcarModoComprovante && (
          <div className={`flex rounded-2xl p-1 gap-1 ${caixaChipTrack}`}>
            <button
              type="button"
              onClick={() => setModo('produto')}
              className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl ${caixaTypo.tab} transition-colors ${modo === 'produto' ? caixaChipActive : caixaChipInactive}`}
            >
              Por produto
            </button>
            <button
              type="button"
              onClick={() => setModo('comprovante')}
              className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl ${caixaTypo.tab} transition-colors ${modo === 'comprovante' ? caixaChipActive : caixaChipInactive}`}
            >
              Por comprovante
            </button>
          </div>
        )}
      </div>

      {modoEfetivo === 'produto' ? (
        <div className="space-y-4">
          {trocasOrdenadas.length > 0 && (
            <div className="space-y-2">
              <p className={`${caixaTypo.labelSm} px-1`}>
                Trocas ({trocasOrdenadas.length})
              </p>
              <div className="space-y-2">
                {trocasOrdenadas.map((venda) => (
                  <TrocaResumoLinha
                    key={venda.id}
                    venda={venda}
                    meta={metaPorPedidoId[venda.id]}
                  />
                ))}
              </div>
            </div>
          )}
          {produtosAgregados.length > 0 ? (
            <div className="space-y-2">
              {trocasOrdenadas.length > 0 && (
                <p className={`${caixaTypo.labelSm} px-1`}>Vendas por produto</p>
              )}
              <P38MobileLineList allViewports className="rounded-lg">
                {produtosAgregados.map((p, index) => (
                  <ConsultaProdutoRow
                    key={p.key}
                    quantidade={p.quantidade}
                    unidade={p.unidade}
                    nome={p.nome}
                    valorTotal={p.total}
                    striped={index % 2 === 1}
                  />
                ))}
              </P38MobileLineList>
            </div>
          ) : trocasOrdenadas.length > 0 ? (
            <p className={`${caixaTypo.meta} px-1`}>Sem vendas normais no turno — apenas trocas.</p>
          ) : null}
        </div>
      ) : (
        <div className="space-y-4">
          {trocasOrdenadas.length > 0 && (
            <div className="space-y-3">
              <p className={`${caixaTypo.labelSm} px-1`}>
                Trocas ({trocasOrdenadas.length})
              </p>
              {trocasOrdenadas.map((venda) => (
                <TrocaCaixaCard
                  key={venda.id}
                  venda={venda}
                  meta={metaPorPedidoId[venda.id]}
                />
              ))}
            </div>
          )}
          {vendasOrdenadas.length > 0 && (
            <div className="space-y-3">
              {trocasOrdenadas.length > 0 && (
                <p className={`${caixaTypo.labelSm} px-1`}>Vendas ({vendasOrdenadas.length})</p>
              )}
              {vendasOrdenadas.map((venda) => {
                const pagamentoMisto = formaPagamentoKey
                  ? isPagamentoMistoParaForma(venda, formaPagamentoKey)
                  : false;
                const valorForma = formaPagamentoKey && pagamentoMisto
                  ? valorFormaPagamentoNoPedido(venda, formaPagamentoKey)
                  : null;
                const hora = horaDaVenda(venda);
                const posMovimentacao = montarConsultaComprovantePosMovimentacao(venda, indiceDevolucoes);
                const itensExibir = posMovimentacao?.itensAjustados?.length
                  ? posMovimentacao.itensAjustados
                  : venda.itens || [];

                return (
                <div key={venda.id} className={caixaConsultaCard}>
                  <div className="w-full flex items-start justify-between gap-2 px-4 py-3 border-b border-border/40 dark:border-white/10 overflow-visible">
                    <div className="min-w-0 flex-1">
                      <p className={`${p38Table.mobileLineTitle} flex items-center gap-1.5 min-w-0`}>
                        <span className="truncate">{venda.numero}</span>
                        {hora ? (
                          <span className={`${p38Table.mobileLineSubtitle} shrink-0`}>
                            · {hora}
                          </span>
                        ) : null}
                      </p>
                      <p className={`${p38Table.mobileLineSubtitle} truncate`}>
                        {venda.cliente_nome || 'Avulso'}
                      </p>
                      <FormaPagamentoBadges pagamentos={venda.pagamentos} className="mt-1.5" size="xs" palette="caixa" />
                    </div>
                    <VendaValorResumo
                      venda={venda}
                      size="sm"
                      valorDestaque={valorForma}
                      formaPagamentoLabel={formaPagamentoLabel}
                      pagamentoMisto={pagamentoMisto}
                      cffpVendasCtx={ctxCffp}
                    />
                  </div>
                  <P38MobileLineList allViewports className="rounded-none border-0 overflow-hidden">
                    {itensExibir.map((item, idx) => (
                      <ConsultaProdutoRow
                        key={`${venda.id}-${item.produto_id || idx}`}
                        quantidade={item.quantidade}
                        unidade={item.unidade_medida}
                        nome={item.produto_nome}
                        valorTotal={item.total || (Number(item.preco_unitario_praticado) || 0) * (Number(item.quantidade) || 0)}
                        precoLista={item.preco_unitario_praticado}
                        descontoUnitario={item.desconto_unitario}
                        striped={idx % 2 === 1}
                        accent={posMovimentacao ? 'info' : 'muted'}
                        linhaCffp={ctxCffp ? linhaVendaEhCffp(item, ctxCffp) : false}
                      />
                    ))}
                  </P38MobileLineList>
                  {posMovimentacao ? (
                    <ConsultaSubstituicaoPainel
                      substituicoes={posMovimentacao.substituicoes}
                      saldoOperacao={posMovimentacao.saldoOperacao}
                    />
                  ) : null}
                </div>
              );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

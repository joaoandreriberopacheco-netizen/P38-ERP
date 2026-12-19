import { memo, useState, useRef, useMemo, useEffect } from 'react';
import { useCompactShell } from '@/hooks/use-breakpoint';
import { MOBILE_LIST_CHROME_OPTIONS, useScrollChromeVisibility } from '@/hooks/useScrollChromeVisibility';
import { cn } from '@/lib/utils';
import { P38ScrollChromeCollapse } from '@/components/layout/P38ScrollChromeCollapse';
import { useVirtualizer } from '@tanstack/react-virtual';
import { base44 } from '@/api/base44Client';
import {
  usePedidosVendaGestaoQuery,
  useRascunhosPedidoVendaGestaoQuery,
  useOrcamentosGestaoQuery,
  useP38QueryInvalidation,
} from '@/hooks/useP38Entities';
import { hydratePedidosVendaItensFromSql } from '@/lib/fetchPedidoVendaItens';
import { isValidGestaoDateKey } from '@/lib/fetchPedidosVendaGestao';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { P38PageHeader } from '@/components/layout/P38PageHeader';
import VendasRelatorisFAB from '@/components/vendas/VendasRelatorisFAB';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, P38TableShell } from '@/components/ui/table';
import { P38MobileLine, P38MobileLineList, P38StatusLabel, p38StatusTone, p38AccentKeyFromTone } from '@/components/ui/p38-mobile-line';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Search, Edit, ShoppingCart, Eye, FileText, MoreHorizontal, RotateCcw, RefreshCw, CreditCard, Printer, SlidersHorizontal, Ban, Ticket, Receipt, UserRoundPen, ScrollText } from 'lucide-react';
import DetalhesPedidoVenda from '@/components/vendas/DetalhesPedidoVenda';
import AlterarPagamentoDialog from '@/components/vendas/AlterarPagamentoDialog';
import AlterarClientePedidoDialog from '@/components/vendas/AlterarClientePedidoDialog';
import ComprovantePreVenda from '@/components/vendas/ComprovantePreVenda';
import ComprovanteCompra from '@/components/vendas/ComprovanteCompra';

import { createPageUrl } from '@/components/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import {
  listarFormasPagamentoParaFiltro,
  pedidoMatchesFormasPagamento,
} from '@/lib/formasPagamentoVenda';
import { GlacialTabsList, GlacialTabsTrigger } from '@/components/ui/GlacialTabs';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import VendasPeriodoFiltro from '@/components/vendas/VendasPeriodoFiltro';
import { getVendasGestaoPeriodoPadrao } from '@/lib/vendasPeriodoFiltro';
import ValesTrocaTab from '@/components/vendas/ValesTrocaTab';
import ConsultaVendasCaixa from '@/components/vendas/caixa/ConsultaVendasCaixa';
import FormaPagamentoBadges from '@/components/vendas/FormaPagamentoBadges';
import VendasGestaoMargemKpiSuffix from '@/components/vendas/VendasGestaoMargemKpiSuffix';
import { fetchAllProdutosCatalogo } from '@/lib/fetchProdutosAtivos';
import { fetchPedidosOrigemTrocaMargem } from '@/lib/fetchPedidosVenda90d';
import { calcularMargemKpiVendasGestaoFiltradas } from '@/lib/vendasGestaoMargemKpi';
import { STATUS_PEDIDO_CONTA_NO_TURNO_CAIXA } from '@/lib/pdvCaixaTurnoVendas';
import {
  getVirtualPadding,
  measureVirtualItem,
  P38_VIRTUAL_OVERSCAN,
} from '@/lib/p38VirtualList';
import { formatarDataHora, formatarSoData, toLocalDateKey } from '@/components/utils/dateUtils';
import { filterPedidosVendaElegiblesKpi, isPedidoOrcamento } from '@/lib/pedidoVendaEligibility';
import { resolveValorPedidoVendaGestao } from '@/lib/financialUtils';
import { buildCffpVendasContextFromProdutos } from '@/lib/produtoEstoqueCffpFlags';
import { fetchCffpVendasContextForPedidos } from '@/lib/fetchProdutosAtivos';
import {
  resumoVendasEstoqueCffpPorProduto,
  somarEstoqueCffpNasVendas,
  somarReceitaLojaNasVendas,
} from '@/lib/vendaEstoqueCffp';
import CffpVendasResumoEye from '@/components/vendas/CffpVendasResumoEye';
import { buildIndiceDevolucaoPorPedido } from '@/lib/consultaVendaPosMovimentacao';
const fmtDtHora = (d) => d ? formatarDataHora(d) : '-';
const fmtDataCurta = (d) => d ? formatarSoData(d) : '';

function devolucaoTrocaPageUrl(tipo) {
  return `${createPageUrl('DevolucaoTroca')}?tipo=${encodeURIComponent(tipo)}`;
}

const dateRangeMatches = (valor, inicio, fim) => {
  const chave = toLocalDateKey(valor);
  if (!chave) return false;
  if (inicio && chave < inicio) return false;
  if (fim && chave > fim) return false;
  return true;
};

/** Evita crash do Radix Select quando o status não existe nas opções da aba ativa. */
const STATUS_OPCOES_POR_ABA = {
  rascunhos: ['Criado', 'Em Edição', 'Aguardando Caixa', 'Convertido', 'Cancelado'],
  pedidos: ['Aguardando Caixa', 'Financeiro OK', 'Em Separação', 'Pedido Concluído', 'Cancelado'],
  orcamentos: ['Orçamento'],
  consulta: ['Financeiro OK', 'Em Separação', 'Em Rota de Entrega', 'Pedido Concluído'],
  vales: ['Ativo', 'Utilizado Parcialmente', 'Utilizado', 'Expirado', 'Cancelado'],
};

const STATUS_LABEL_CURTO = {
  'Aguardando Caixa': 'Ag. Caixa',
  'Pedido Concluído': 'Concluído',
};

function statusOpcoesParaAba(activeTab) {
  return STATUS_OPCOES_POR_ABA[activeTab] || STATUS_OPCOES_POR_ABA.pedidos;
}

function resolveStatusFiltroParaAba(statusFiltro, activeTab) {
  if (statusFiltro === 'todos') return 'todos';
  const opcoes = statusOpcoesParaAba(activeTab);
  return opcoes.includes(statusFiltro) ? statusFiltro : 'todos';
}

/** Acima do Drawer (z-310) para o dropdown não ficar atrás do painel de filtros. */
const FILTRO_SELECT_CONTENT =
  'z-[320] max-h-[min(50vh,20rem)] border border-border/40 bg-popover shadow-lg dark:border-white/10 dark:bg-card';

const VIRTUAL_LIST_STYLE = { maxHeight: 'calc(100vh - 260px)' };
/** Lista virtual embutida no scroll da página (mobile viewport shell). */
const PAGE_EMBED_LIST_CLASS =
  'overflow-visible max-h-none border-0 shadow-none rounded-none bg-transparent dark:border-0 desktop-layout:hidden';
/** Altura inicial por card mobile (pedido: título + nº + status/pagamento/vendedor). */
const PEDIDO_MOBILE_ESTIMATE = 104;
const RASCUNHO_MOBILE_ESTIMATE = 96;

function PedidoActionsMenu({
  pedido,
  align = 'end',
  triggerClassName = 'h-8 w-8 text-muted-foreground',
  onVerDetalhes,
  onEdit,
  onReimprimir,
  onCorrigirCliente,
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className={triggerClassName}>
          <MoreHorizontal className="w-4 h-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="dark:bg-muted">
        <DropdownMenuItem onClick={() => onVerDetalhes(pedido)}>
          <Eye className="w-4 h-4 mr-2" /> Ver Detalhes
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onEdit(pedido)}>
          <Edit className="w-4 h-4 mr-2" /> Editar
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onCorrigirCliente(pedido)}>
          <UserRoundPen className="w-4 h-4 mr-2" /> Corrigir cliente
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onReimprimir(pedido)}>
          <Printer className="w-4 h-4 mr-2" /> Reimprimir
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function PedidoMobileLine({ pedido, onVerDetalhes, onEdit, onReimprimir, onCorrigirCliente, striped }) {
  const tone = p38StatusTone(pedido.status);

  return (
    <P38MobileLine
      striped={striped}
      accent={p38AccentKeyFromTone(tone)}
      title={pedido.cliente_nome || 'Cliente não informado'}
      subtitle={pedido.numero}
      meta={
        <>
          <P38StatusLabel tone={tone}>{pedido.status}</P38StatusLabel>
          <FormaPagamentoBadges pagamentos={pedido.pagamentos} size="xs" />
          {pedido.vendedor_nome ? <span className="truncate">{pedido.vendedor_nome}</span> : null}
        </>
      }
      value={`R$ ${resolveValorPedidoVendaGestao(pedido).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
      valueSub={fmtDataCurta(pedido.created_date)}
      trailing={
        <PedidoActionsMenu
          pedido={pedido}
          triggerClassName="h-8 w-8 text-muted-foreground shrink-0"
          onVerDetalhes={onVerDetalhes}
          onEdit={onEdit}
          onReimprimir={onReimprimir}
          onCorrigirCliente={onCorrigirCliente}
        />
      }
    />
  );
}

function VirtualizedPedidoCards({ pedidos, onVerDetalhes, onEdit, onReimprimir, onCorrigirCliente, pageScrollEl = null }) {
  const innerRef = useRef(null);
  const rowVirtualizer = useVirtualizer({
    count: pedidos.length,
    getScrollElement: () => pageScrollEl ?? innerRef.current,
    estimateSize: () => PEDIDO_MOBILE_ESTIMATE,
    getItemKey: (index) => pedidos[index]?.id ?? index,
    measureElement: measureVirtualItem,
    overscan: P38_VIRTUAL_OVERSCAN,
  });
  const virtualItems = rowVirtualizer.getVirtualItems();
  const embedInPageScroll = Boolean(pageScrollEl);

  useEffect(() => {
    if (pageScrollEl) rowVirtualizer.measure();
  }, [pageScrollEl, rowVirtualizer]);

  return (
    <P38MobileLineList
      ref={embedInPageScroll ? null : innerRef}
      className={cn('pr-1', embedInPageScroll && PAGE_EMBED_LIST_CLASS)}
      style={embedInPageScroll ? undefined : VIRTUAL_LIST_STYLE}
    >
      <div className="relative w-full" style={{ height: `${rowVirtualizer.getTotalSize()}px` }}>
        {virtualItems.map((virtualRow) => {
          const pedido = pedidos[virtualRow.index];

          return (
            <div
              key={virtualRow.key}
              data-index={virtualRow.index}
              ref={rowVirtualizer.measureElement}
              className="absolute left-0 top-0 w-full"
              style={{ transform: `translateY(${virtualRow.start}px)` }}
            >
              <PedidoMobileLine
                pedido={pedido}
                striped={virtualRow.index % 2 === 1}
                onVerDetalhes={onVerDetalhes}
                onEdit={onEdit}
                onReimprimir={onReimprimir}
                onCorrigirCliente={onCorrigirCliente}
              />
            </div>
          );
        })}
      </div>
    </P38MobileLineList>
  );
}

function VirtualizedPedidosTable({ pedidos, onVerDetalhes, onEdit, onReimprimir, onCorrigirCliente }) {
  const parentRef = useRef(null);
  const rowVirtualizer = useVirtualizer({
    count: pedidos.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 74,
    getItemKey: (index) => pedidos[index]?.id ?? index,
    overscan: P38_VIRTUAL_OVERSCAN,
  });
  const virtualItems = rowVirtualizer.getVirtualItems();
  const { paddingTop, paddingBottom } = getVirtualPadding(virtualItems, rowVirtualizer.getTotalSize());

  return (
    <div ref={parentRef} className="hidden desktop-layout:block min-w-0 overflow-auto" style={VIRTUAL_LIST_STYLE}>
      <P38TableShell className="overflow-visible">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8"></TableHead>
              <TableHead>Pedido</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Vendedor</TableHead>
              <TableHead>Data</TableHead>
              <TableHead className="text-right">Valor</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paddingTop > 0 && (
              <TableRow aria-hidden="true" className="border-0">
                <TableCell colSpan={6} style={{ height: `${paddingTop}px`, padding: 0 }} />
              </TableRow>
            )}
            {virtualItems.map((virtualRow) => {
              const pedido = pedidos[virtualRow.index];
              const tone = p38StatusTone(pedido.status);

              return (
                <TableRow
                  key={virtualRow.key}
                  data-index={virtualRow.index}
                >
                  <TableCell>
                    <PedidoActionsMenu
                      pedido={pedido}
                      align="start"
                      onVerDetalhes={onVerDetalhes}
                      onEdit={onEdit}
                      onReimprimir={onReimprimir}
                      onCorrigirCliente={onCorrigirCliente}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-foreground">{pedido.cliente_nome || '-'}</div>
                    <div className="text-xs text-muted-foreground">{pedido.numero}</div>
                    <FormaPagamentoBadges pagamentos={pedido.pagamentos} className="mt-1" size="xs" />
                  </TableCell>
                  <TableCell>
                    <P38StatusLabel tone={tone}>{pedido.status}</P38StatusLabel>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{pedido.vendedor_nome}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {fmtDtHora(pedido.created_date)}
                  </TableCell>
                  <TableCell className="text-right font-semibold text-foreground tabular-nums">
                    R$ {resolveValorPedidoVendaGestao(pedido).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </TableCell>
                </TableRow>
              );
            })}
            {paddingBottom > 0 && (
              <TableRow aria-hidden="true" className="border-0">
                <TableCell colSpan={6} style={{ height: `${paddingBottom}px`, padding: 0 }} />
              </TableRow>
            )}
          </TableBody>
        </Table>
      </P38TableShell>
    </div>
  );
}

function RascunhoInutilizarButton({ rascunho, onInutilizar }) {
  const pedidoVendaVinculado = rascunho.pedido_venda_final_id || rascunho.pedido_venda_id;
  const podeInutilizar = !pedidoVendaVinculado && !['Cancelado','Convertido'].includes(rascunho.status);

  if (!podeInutilizar) {
    return null;
  }

  return (
    <button onClick={() => onInutilizar(rascunho)}
      className="flex items-center gap-1 text-xs text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 px-2 py-1 rounded-lg transition-colors whitespace-nowrap">
      <Ban className="w-3 h-3" /> Inutilizar
    </button>
  );
}

function RascunhoMobileLine({ rascunho, onInutilizar, striped }) {
  const tone = p38StatusTone(rascunho.status);
  const accentClass = p38AccentKeyFromTone(tone);

  return (
    <P38MobileLine
      striped={striped}
      accent={accentClass}
      title={rascunho.cliente_nome || 'Cliente não informado'}
      subtitle={
        <>
          <span className="font-mono font-semibold text-foreground">{rascunho.senha_atendimento?.slice(-4)}</span>
          {rascunho.senha_atendimento ? (
            <span className="text-muted-foreground"> · {rascunho.senha_atendimento}</span>
          ) : null}
        </>
      }
      meta={
        <>
          <P38StatusLabel tone={tone}>{rascunho.status}</P38StatusLabel>
          {rascunho.vendedor_nome ? <span className="truncate">{rascunho.vendedor_nome}</span> : null}
          <RascunhoInutilizarButton rascunho={rascunho} onInutilizar={onInutilizar} />
        </>
      }
      value={`R$ ${(rascunho.valor_total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
      valueSub={fmtDataCurta(rascunho.created_date)}
    />
  );
}

function VirtualizedRascunhoLines({ rascunhos, onInutilizar, pageScrollEl = null }) {
  const innerRef = useRef(null);
  const rowVirtualizer = useVirtualizer({
    count: rascunhos.length,
    getScrollElement: () => pageScrollEl ?? innerRef.current,
    estimateSize: () => RASCUNHO_MOBILE_ESTIMATE,
    getItemKey: (index) => rascunhos[index]?.id ?? index,
    measureElement: measureVirtualItem,
    overscan: P38_VIRTUAL_OVERSCAN,
  });
  const virtualItems = rowVirtualizer.getVirtualItems();
  const embedInPageScroll = Boolean(pageScrollEl);

  useEffect(() => {
    if (pageScrollEl) rowVirtualizer.measure();
  }, [pageScrollEl, rowVirtualizer]);

  return (
    <P38MobileLineList
      ref={embedInPageScroll ? null : innerRef}
      className={cn('pr-1', embedInPageScroll && PAGE_EMBED_LIST_CLASS)}
      style={embedInPageScroll ? undefined : VIRTUAL_LIST_STYLE}
    >
      <div className="relative w-full" style={{ height: `${rowVirtualizer.getTotalSize()}px` }}>
        {virtualItems.map((virtualRow) => {
          const rascunho = rascunhos[virtualRow.index];

          return (
            <div
              key={virtualRow.key}
              data-index={virtualRow.index}
              ref={rowVirtualizer.measureElement}
              className="absolute left-0 top-0 w-full"
              style={{ transform: `translateY(${virtualRow.start}px)` }}
            >
              <RascunhoMobileLine
                rascunho={rascunho}
                striped={virtualRow.index % 2 === 1}
                onInutilizar={onInutilizar}
              />
            </div>
          );
        })}
      </div>
    </P38MobileLineList>
  );
}

function VirtualizedRascunhosTable({ rascunhos, onInutilizar }) {
  const parentRef = useRef(null);
  const rowVirtualizer = useVirtualizer({
    count: rascunhos.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 92,
    getItemKey: (index) => rascunhos[index]?.id ?? index,
    overscan: P38_VIRTUAL_OVERSCAN,
  });
  const virtualItems = rowVirtualizer.getVirtualItems();
  const { paddingTop, paddingBottom } = getVirtualPadding(virtualItems, rowVirtualizer.getTotalSize());

  return (
    <div ref={parentRef} className="hidden desktop-layout:block min-w-0 overflow-auto" style={VIRTUAL_LIST_STYLE}>
      <Table>
        <TableHeader>
          <TableRow className="border-b border-border/40">
            <TableHead>Senha</TableHead>
            <TableHead>Cliente</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Vendedor</TableHead>
            <TableHead>Data</TableHead>
            <TableHead className="text-right">Valor</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {paddingTop > 0 && (
            <TableRow aria-hidden="true" className="border-0">
              <TableCell colSpan={7} style={{ height: `${paddingTop}px`, padding: 0 }} />
            </TableRow>
          )}
          {virtualItems.map((virtualRow) => {
            const rascunho = rascunhos[virtualRow.index];

            return (
              <TableRow
                key={virtualRow.key}
                data-index={virtualRow.index}
                className="border-b border-border/40 hover:bg-muted/40 dark:hover:bg-muted/50"
              >
                <TableCell>
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-muted rounded-lg">
                    <span className="text-2xl font-bold text-foreground font-mono">
                      {rascunho.senha_atendimento?.slice(-4)}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">{rascunho.senha_atendimento}</div>
                </TableCell>
                <TableCell>
                  <div className="font-medium text-foreground">{rascunho.cliente_nome || '-'}</div>
                </TableCell>
                <TableCell>
                  <span className={`text-xs ${rascunho.status === 'Cancelado' ? 'text-red-500' : 'text-green-600'}`}>● {rascunho.status}</span>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{rascunho.vendedor_nome}</TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {fmtDtHora(rascunho.created_date)}
                </TableCell>
                <TableCell className="text-right font-semibold text-foreground">
                  R$ {(rascunho.valor_total || 0).toLocaleString('pt-BR', {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                </TableCell>
                <TableCell>
                  <RascunhoInutilizarButton rascunho={rascunho} onInutilizar={onInutilizar} />
                </TableCell>
              </TableRow>
            );
          })}
          {paddingBottom > 0 && (
            <TableRow aria-hidden="true" className="border-0">
              <TableCell colSpan={7} style={{ height: `${paddingBottom}px`, padding: 0 }} />
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}

function VendasGestaoPage() {
  // PULSE-TEST: quebra só quando NEXT_PUBLIC_PULSE_TEST_BREAK_VENDAS_GESTAO=true (workflow Pulso diário)
  if (process.env.NEXT_PUBLIC_PULSE_TEST_BREAK_VENDAS_GESTAO === 'true') {
    throw new Error('[PULSE-TEST] Gestão de vendas quebrada de propósito');
  }

  const isPhone = useCompactShell();
  const { chromeVisible, scrollRef, scrollEl } = useScrollChromeVisibility(isPhone, MOBILE_LIST_CHROME_OPTIONS);
  const { invalidateHomeKpis } = useP38QueryInvalidation();
  const [dataInicio, setDataInicio] = useState(() => getVendasGestaoPeriodoPadrao().start);
  const [dataFim, setDataFim] = useState(() => getVendasGestaoPeriodoPadrao().end);
  const [periodoPreset, setPeriodoPreset] = useState(() => getVendasGestaoPeriodoPadrao().preset);
  const {
    data: pedidos = [],
    isLoading: pedidosLoading,
    refetch: refetchPedidos,
  } = usePedidosVendaGestaoQuery({ dataInicio, dataFim });
  const {
    data: rascunhos = [],
    isLoading: rascunhosLoading,
    refetch: refetchRascunhos,
  } = useRascunhosPedidoVendaGestaoQuery({ dataInicio, dataFim });
  const {
    data: orcamentosEntidade = [],
    isLoading: orcamentosLoading,
    refetch: refetchOrcamentos,
  } = useOrcamentosGestaoQuery({ dataInicio, dataFim });
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFiltro, setStatusFiltro] = useState('todos');
  const [formasPagamentoFiltro, setFormasPagamentoFiltro] = useState([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pedidosConsultaComItens, setPedidosConsultaComItens] = useState([]);
  const [consultaHydrating, setConsultaHydrating] = useState(false);
  const [devolucoesConsulta, setDevolucoesConsulta] = useState([]);
  const [produtosMargem, setProdutosMargem] = useState([]);
  const [pedidosOrigemTrocaMargem, setPedidosOrigemTrocaMargem] = useState({});
  const [devolucoesMargem, setDevolucoesMargem] = useState([]);
  const [pedidosTabComItens, setPedidosTabComItens] = useState([]);

  const [showDetalhes, setShowDetalhes] = useState(false);
  const [pedidoDetalhes, setPedidoDetalhes] = useState(null);
  const [activeTab, setActiveTab] = useState('pedidos');
  const [showDevolucao, setShowDevolucao] = useState(false); // unused, kept for safety
  const [showTroca, setShowTroca] = useState(false); // unused, kept for safety
  const [showAlterarPagamento, setShowAlterarPagamento] = useState(false);
  const [showAlterarCliente, setShowAlterarCliente] = useState(false);
  const [pedidoParaAlterarCliente, setPedidoParaAlterarCliente] = useState(null);
  const [showComprovante, setShowComprovante] = useState(false);
  const [pedidoParaImprimir, setPedidoParaImprimir] = useState(null);
  const [showFiltros, setShowFiltros] = useState(false);

  const isLoading = pedidosLoading || rascunhosLoading || orcamentosLoading || isRefreshing;

  const formasPagamentoOpcoes = useMemo(
    () => listarFormasPagamentoParaFiltro(pedidos),
    [pedidos],
  );

  const statusFiltroResolvido = useMemo(
    () => resolveStatusFiltroParaAba(statusFiltro, activeTab),
    [statusFiltro, activeTab],
  );

  const statusOpcoesAtivas = useMemo(
    () => statusOpcoesParaAba(activeTab),
    [activeTab],
  );

  const handleActiveTabChange = (tab) => {
    setActiveTab(tab);
    setStatusFiltro((prev) => resolveStatusFiltroParaAba(prev, tab));
    if (tab !== 'pedidos' && tab !== 'consulta') {
      setFormasPagamentoFiltro([]);
    }
  };

  const toggleFormaPagamentoFiltro = (forma) => {
    setFormasPagamentoFiltro((prev) =>
      prev.includes(forma) ? prev.filter((f) => f !== forma) : [...prev, forma],
    );
  };

  const loadPedidos = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([refetchPedidos(), refetchRascunhos(), refetchOrcamentos()]);
      await invalidateHomeKpis();
    } finally {
      setIsRefreshing(false);
    }
  };

  const pedidosVenda = useMemo(
    () => pedidos.filter((p) => !isPedidoOrcamento(p)),
    [pedidos],
  );
  const pedidosOrcamento = useMemo(() => {
    const fromPedido = pedidos.filter(isPedidoOrcamento);
    const byId = new Map();
    for (const row of [...orcamentosEntidade, ...fromPedido]) {
      if (row?.id) byId.set(row.id, row);
    }
    return [...byId.values()].sort((a, b) =>
      String(b.created_date || b.created_at || '').localeCompare(String(a.created_date || a.created_at || '')),
    );
  }, [pedidos, orcamentosEntidade]);

  const pedidosFiltrados = useMemo(() => {
    let currentFiltered = pedidosVenda;

    if (searchTerm) {
      currentFiltered = currentFiltered.filter(p =>
        p.numero?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.cliente_nome?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFiltroResolvido !== 'todos') {
      currentFiltered = currentFiltered.filter(p => p.status === statusFiltroResolvido);
    }

    if (dataInicio || dataFim) {
      currentFiltered = currentFiltered.filter(p => dateRangeMatches(p.created_date, dataInicio, dataFim));
    }

    if (formasPagamentoFiltro.length > 0) {
      currentFiltered = currentFiltered.filter((p) =>
        pedidoMatchesFormasPagamento(p, formasPagamentoFiltro),
      );
    }

    return currentFiltered;
  }, [pedidosVenda, searchTerm, statusFiltroResolvido, dataInicio, dataFim, formasPagamentoFiltro]);

  const orcamentosFiltrados = useMemo(() => {
    let currentFiltered = pedidosOrcamento;

    if (searchTerm) {
      currentFiltered = currentFiltered.filter(p =>
        p.numero?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.cliente_nome?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFiltroResolvido !== 'todos') {
      currentFiltered = currentFiltered.filter(p => p.status === statusFiltroResolvido);
    }

    if (dataInicio || dataFim) {
      currentFiltered = currentFiltered.filter(p => dateRangeMatches(p.created_date, dataInicio, dataFim));
    }

    return currentFiltered;
  }, [pedidosOrcamento, searchTerm, statusFiltroResolvido, dataInicio, dataFim]);

  const rascunhosFiltrados = useMemo(() => {
    let currentFiltered = rascunhos;

    if (searchTerm) {
      currentFiltered = currentFiltered.filter(r =>
        r.senha_atendimento?.includes(searchTerm) ||
        r.cliente_nome?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFiltroResolvido !== 'todos') {
      currentFiltered = currentFiltered.filter(r => r.status === statusFiltroResolvido);
    }

    if (dataInicio || dataFim) {
      currentFiltered = currentFiltered.filter(r => dateRangeMatches(r.created_date, dataInicio, dataFim));
    }

    return currentFiltered;
  }, [rascunhos, searchTerm, statusFiltroResolvido, dataInicio, dataFim]);

  const vendasConsulta = useMemo(() => {
    let list = pedidos.filter((p) => STATUS_PEDIDO_CONTA_NO_TURNO_CAIXA.includes(p.status));

    if (searchTerm) {
      list = list.filter(
        (p) =>
          p.numero?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.cliente_nome?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFiltroResolvido !== 'todos') {
      list = list.filter((p) => p.status === statusFiltroResolvido);
    }

    if (dataInicio || dataFim) {
      list = list.filter((p) => dateRangeMatches(p.created_date, dataInicio, dataFim));
    }

    if (formasPagamentoFiltro.length > 0) {
      list = list.filter((p) => pedidoMatchesFormasPagamento(p, formasPagamentoFiltro));
    }

    return list;
  }, [pedidos, searchTerm, statusFiltroResolvido, dataInicio, dataFim, formasPagamentoFiltro]);

  useEffect(() => {
    if (activeTab !== 'consulta') {
      setPedidosConsultaComItens([]);
      return undefined;
    }
    if (!vendasConsulta.length) {
      setPedidosConsultaComItens([]);
      return undefined;
    }
    const precisaHidratar = vendasConsulta.some(
      (pedido) => !Array.isArray(pedido.itens) || pedido.itens.length === 0,
    );
    if (!precisaHidratar) {
      setPedidosConsultaComItens(vendasConsulta);
      return undefined;
    }
    let cancelled = false;
    setConsultaHydrating(true);
    hydratePedidosVendaItensFromSql(base44, vendasConsulta)
      .then((hydrated) => {
        if (!cancelled) setPedidosConsultaComItens(hydrated);
      })
      .catch(() => {
        if (!cancelled) setPedidosConsultaComItens(vendasConsulta);
      })
      .finally(() => {
        if (!cancelled) setConsultaHydrating(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, vendasConsulta]);

  useEffect(() => {
    if (activeTab !== 'consulta') return undefined;
    let cancelled = false;
    base44.entities.DevolucaoTroca.list('-created_date', 1000)
      .then((rows) => {
        if (!cancelled) setDevolucoesConsulta(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {
        if (!cancelled) setDevolucoesConsulta([]);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab]);

  const indiceDevolucoesConsulta = useMemo(
    () => buildIndiceDevolucaoPorPedido(devolucoesConsulta),
    [devolucoesConsulta],
  );

  const pedidosFiltradosParaSoma = useMemo(
    () => filterPedidosVendaElegiblesKpi(pedidosFiltrados),
    [pedidosFiltrados],
  );

  useEffect(() => {
    if (activeTab !== 'consulta' && activeTab !== 'pedidos') {
      setProdutosMargem([]);
      setPedidosOrigemTrocaMargem({});
      setDevolucoesMargem([]);
      return undefined;
    }
    let cancelled = false;
    (async () => {
      try {
        const prods = await fetchAllProdutosCatalogo();
        if (cancelled) return;
        setProdutosMargem(Array.isArray(prods) ? prods : []);
        let devolucoes = devolucoesConsulta;
        if (activeTab === 'pedidos') {
          const rows = await base44.entities.DevolucaoTroca.list('-created_date', 1000);
          devolucoes = Array.isArray(rows) ? rows : [];
        }
        if (!cancelled) setDevolucoesMargem(devolucoes);
        const origem = await fetchPedidosOrigemTrocaMargem(devolucoes);
        if (!cancelled) setPedidosOrigemTrocaMargem(origem || {});
      } catch {
        if (!cancelled) {
          setProdutosMargem([]);
          setPedidosOrigemTrocaMargem({});
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeTab, devolucoesConsulta]);

  useEffect(() => {
    if (activeTab !== 'pedidos') {
      setPedidosTabComItens([]);
      return undefined;
    }
    if (!pedidosFiltradosParaSoma.length) {
      setPedidosTabComItens([]);
      return undefined;
    }
    const precisaHidratar = pedidosFiltradosParaSoma.some(
      (pedido) => !Array.isArray(pedido.itens) || pedido.itens.length === 0,
    );
    setPedidosTabComItens(pedidosFiltradosParaSoma);
    if (!precisaHidratar) {
      return undefined;
    }
    let cancelled = false;
    hydratePedidosVendaItensFromSql(base44, pedidosFiltradosParaSoma)
      .then((hydrated) => {
        if (!cancelled) setPedidosTabComItens(hydrated);
      })
      .catch(() => {
        if (!cancelled) setPedidosTabComItens(pedidosFiltradosParaSoma);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, pedidosFiltradosParaSoma]);

  const pedidosFonteMargemKpi = useMemo(() => {
    if (activeTab === 'consulta') return pedidosConsultaComItens;
    if (activeTab === 'pedidos') return pedidosTabComItens;
    return [];
  }, [activeTab, pedidosConsultaComItens, pedidosTabComItens]);

  const margemKpiFiltrado = useMemo(
    () =>
      calcularMargemKpiVendasGestaoFiltradas({
        pedidos: pedidosFonteMargemKpi,
        produtos: produtosMargem,
        devolucoesTroca: activeTab === 'consulta' ? devolucoesConsulta : devolucoesMargem,
        pedidosOrigemTroca: pedidosOrigemTrocaMargem,
      }),
    [pedidosFonteMargemKpi, produtosMargem, devolucoesConsulta, devolucoesMargem, activeTab, pedidosOrigemTrocaMargem],
  );

  const [cffpVendasCtx, setCffpVendasCtx] = useState(() => buildCffpVendasContextFromProdutos([]));

  const pedidosParaSubtotalLoja = activeTab === 'pedidos'
    ? pedidosTabComItens
    : activeTab === 'consulta'
      ? pedidosConsultaComItens
      : [];

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const ctx = await fetchCffpVendasContextForPedidos(pedidosParaSubtotalLoja);
        if (!cancelled) setCffpVendasCtx(ctx);
      } catch {
        if (!cancelled) {
          setCffpVendasCtx(buildCffpVendasContextFromProdutos(produtosMargem || []));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pedidosParaSubtotalLoja, produtosMargem]);

  const subtotalEstoqueCffpFiltrado = useMemo(() => {
    if (!pedidosParaSubtotalLoja.length) return 0;
    return somarEstoqueCffpNasVendas(pedidosParaSubtotalLoja, cffpVendasCtx);
  }, [pedidosParaSubtotalLoja, cffpVendasCtx]);

  const resumoCffpFiltrado = useMemo(() => {
    if (!pedidosParaSubtotalLoja.length) return [];
    return resumoVendasEstoqueCffpPorProduto(pedidosParaSubtotalLoja, cffpVendasCtx);
  }, [pedidosParaSubtotalLoja, cffpVendasCtx]);

  // Calcular subtotal dos pedidos filtrados (orçamentos listados mas não somam)
  const subtotalFiltrado = activeTab === 'orcamentos'
    ? orcamentosFiltrados.reduce((acc, p) => acc + resolveValorPedidoVendaGestao(p), 0)
    : activeTab === 'pedidos' || activeTab === 'consulta'
      ? somarReceitaLojaNasVendas(pedidosParaSubtotalLoja, cffpVendasCtx)
    : rascunhosFiltrados.reduce((acc, r) => acc + (r.valor_total || 0), 0);
  const quantidadeFiltrada = activeTab === 'orcamentos'
    ? orcamentosFiltrados.length
    : activeTab === 'pedidos'
    ? pedidosFiltradosParaSoma.length
    : activeTab === 'consulta'
      ? pedidosConsultaComItens.length
      : rascunhosFiltrados.length;

  const handleEdit = (pedido) => {
    // Navegar para edição ou abrir modal conforme necessário
    console.log('Editar pedido:', pedido);
  };

  const handleVerDetalhes = async (pedido) => {
    let enriched = pedido;
    if (!Array.isArray(pedido?.itens) || pedido.itens.length === 0) {
      const [hydrated] = await hydratePedidosVendaItensFromSql(base44, [pedido]);
      enriched = hydrated || pedido;
    }
    setPedidoDetalhes(enriched);
    setShowDetalhes(true);
  };

  const handleReimprimir = async (pedido) => {
    let enriched = pedido;
    if (!Array.isArray(pedido?.itens) || pedido.itens.length === 0) {
      const [hydrated] = await hydratePedidosVendaItensFromSql(base44, [pedido]);
      enriched = hydrated || pedido;
    }
    setPedidoParaImprimir(enriched);
    setShowComprovante(true);
  };

  const handleCorrigirCliente = (pedido) => {
    setPedidoParaAlterarCliente(pedido);
    setShowAlterarCliente(true);
  };

  const handleInutilizarRascunho = async (rascunho) => {
    const pedidoVendaVinculado = rascunho.pedido_venda_final_id || rascunho.pedido_venda_id;
    if (pedidoVendaVinculado) {
      alert('Esta senha já está vinculada a um pedido de venda e não pode ser inutilizada.');
      return;
    }
    if (!confirm(`Inutilizar a senha ${rascunho.senha_atendimento?.slice(-4)}? Ela será marcada como Cancelado.`)) return;
    await base44.entities.RascunhoPedidoVenda.update(rascunho.id, { status: 'Cancelado' });
    loadPedidos();
  };

  // getStatusBadge function is no longer used due to direct inline styling, but kept here for completeness
  // if Badge component was to be reintroduced. For this exact change, it could be removed.
  const getStatusBadge = (status) => {
    const variants = {
      "Orçamento": "bg-muted text-foreground",
      "Aguardando Caixa": "bg-yellow-100 text-yellow-800",
      "Aguardando Aprovação": "bg-orange-100 text-orange-800",
      "Aguardando Pagamento": "bg-yellow-100 text-yellow-800",
      "Aprovado": "bg-blue-100 text-blue-800",
      "Pronto para Expedição": "bg-purple-100 text-purple-800",
      "Finalizado": "bg-green-100 text-green-800",
      "Cancelado": "bg-red-100 text-red-800",
    };
    return variants[status] || "bg-muted text-foreground";
  };

  const formatValor = (valor) => {
    const num = parseFloat(valor) || 0;
    return num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const limparFiltros = () => {
    setSearchTerm('');
    setStatusFiltro('todos');
    setFormasPagamentoFiltro([]);
    const { start, end, preset } = getVendasGestaoPeriodoPadrao();
    setDataInicio(start);
    setDataFim(end);
    setPeriodoPreset(preset);
  };

  return (
    <>
    <div
      className={cn(
        'w-full min-w-0 max-w-full flex flex-col h-full min-h-0 overflow-hidden',
        !isPhone && 'max-w-7xl mx-auto',
      )}
    >
      {isPhone ? (
        <>
          <P38ScrollChromeCollapse visible={chromeVisible} enabled scrollEl={scrollEl} className="shrink-0">
            <div className="space-y-4 px-4">
              <div className="flex flex-col gap-3">
                <P38PageHeader
                  title="Gestão de Vendas"
                  description="Orçamentos, pedidos e acompanhamento"
                />
                <div className="grid grid-cols-4 gap-1.5 flex-shrink-0 w-full">
                  <Button variant="ghost" size="icon" className="h-11 w-full rounded-2xl bg-muted dark:bg-muted" title="Devolução" onClick={() => { window.location.href = devolucaoTrocaPageUrl('Devolução'); }}>
                    <RotateCcw className="w-4 h-4 text-muted-foreground" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-11 w-full rounded-2xl bg-muted dark:bg-muted" title="Troca" onClick={() => { window.location.href = devolucaoTrocaPageUrl('Troca'); }}>
                    <RefreshCw className="w-4 h-4 text-muted-foreground" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-11 w-full rounded-2xl bg-muted dark:bg-muted" title="Alterar Pagamento" onClick={() => setShowAlterarPagamento(true)}>
                    <CreditCard className="w-4 h-4 text-muted-foreground" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-11 w-full rounded-2xl bg-muted dark:bg-muted"
                    onClick={() => setShowFiltros(true)}
                  >
                    <SlidersHorizontal className="w-4 h-4 text-muted-foreground" />
                  </Button>
                </div>
              </div>

              <GlacialTabsList className="w-full" scrollable>
                <GlacialTabsTrigger value="rascunhos" activeValue={activeTab} onSelect={handleActiveTabChange} label="Senhas" icon={FileText} />
                <GlacialTabsTrigger value="pedidos" activeValue={activeTab} onSelect={handleActiveTabChange} label="Pedidos" icon={ShoppingCart} />
                <GlacialTabsTrigger value="orcamentos" activeValue={activeTab} onSelect={handleActiveTabChange} label="Orçamentos" icon={ScrollText} />
                <GlacialTabsTrigger value="consulta" activeValue={activeTab} onSelect={handleActiveTabChange} label="Consulta" icon={Receipt} />
                <GlacialTabsTrigger value="vales" activeValue={activeTab} onSelect={handleActiveTabChange} label="Vales" icon={Ticket} />
              </GlacialTabsList>
            </div>
          </P38ScrollChromeCollapse>

          <div className="shrink-0 z-10 border-b border-border/25 bg-background/95 px-4 pb-2 backdrop-blur-sm">
            <div className="flex items-center gap-2 min-w-0">
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  data-pulse-sensor="vendas-gestao.busca"
                  variant="search"
                  placeholder="Buscar por número, cliente..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 h-12 bg-card dark:bg-muted border-0 rounded-2xl min-w-0 shadow-sm"
                />
              </div>
            </div>
          </div>
        </>
      ) : (
      <div className="shrink-0 space-y-4 px-4 md:px-6 pt-4 md:pt-6">
      {/* Header limpo */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <P38PageHeader
          title="Gestão de Vendas"
          description="Orçamentos, pedidos e acompanhamento"
        />
        <div className="grid grid-cols-4 gap-1.5 sm:flex sm:flex-wrap sm:justify-end flex-shrink-0 w-full sm:w-auto">
          <Button variant="ghost" size="icon" className="h-11 w-full sm:w-10 rounded-2xl bg-muted dark:bg-muted" title="Devolução" onClick={() => { window.location.href = devolucaoTrocaPageUrl('Devolução'); }}>
            <RotateCcw className="w-4 h-4 text-muted-foreground" />
          </Button>
          <Button variant="ghost" size="icon" className="h-11 w-full sm:w-10 rounded-2xl bg-muted dark:bg-muted" title="Troca" onClick={() => { window.location.href = devolucaoTrocaPageUrl('Troca'); }}>
            <RefreshCw className="w-4 h-4 text-muted-foreground" />
          </Button>
          <Button variant="ghost" size="icon" className="h-11 w-full sm:w-10 rounded-2xl bg-muted dark:bg-muted" title="Alterar Pagamento" onClick={() => setShowAlterarPagamento(true)}>
            <CreditCard className="w-4 h-4 text-muted-foreground" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-11 w-full sm:hidden rounded-2xl bg-muted dark:bg-muted"
            onClick={() => setShowFiltros(true)}
          >
            <SlidersHorizontal className="w-4 h-4 text-muted-foreground" />
          </Button>
        </div>
      </div>

      {/* Barra de Busca com Filtro */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              data-pulse-sensor="vendas-gestao.busca"
              variant="search"
              placeholder="Buscar por número, cliente..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 h-12 bg-card dark:bg-muted border-0 rounded-2xl min-w-0 shadow-sm"
            />
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="hidden sm:flex h-12 w-12 rounded-2xl bg-muted dark:bg-muted shrink-0"
            onClick={() => setShowFiltros(true)}
          >
            <SlidersHorizontal className="w-4 h-4 text-muted-foreground" />
          </Button>
        </div>
      </div>

      <GlacialTabsList className="w-full" scrollable>
        <GlacialTabsTrigger value="rascunhos" activeValue={activeTab} onSelect={handleActiveTabChange} label="Senhas" icon={FileText} />
        <GlacialTabsTrigger value="pedidos" activeValue={activeTab} onSelect={handleActiveTabChange} label="Pedidos" icon={ShoppingCart} />
        <GlacialTabsTrigger value="orcamentos" activeValue={activeTab} onSelect={handleActiveTabChange} label="Orçamentos" icon={ScrollText} />
        <GlacialTabsTrigger value="consulta" activeValue={activeTab} onSelect={handleActiveTabChange} label="Consulta" icon={Receipt} />
        <GlacialTabsTrigger value="vales" activeValue={activeTab} onSelect={handleActiveTabChange} label="Vales" icon={Ticket} />
      </GlacialTabsList>
      </div>
      )}

      <Drawer open={showFiltros} onOpenChange={setShowFiltros}>
        {showFiltros ? (
        <DrawerContent className="border-0 rounded-t-[28px] bg-card dark:bg-card px-4 pb-6">
          <DrawerHeader className="px-0 pb-2 text-left">
            <DrawerTitle className="font-glacial text-foreground">Filtros</DrawerTitle>
          </DrawerHeader>

          <div className="space-y-4">
            <div>
              <label className="block text-xs text-muted-foreground mb-2">Tipo</label>
              <GlacialTabsList className="w-full" scrollable>
                <GlacialTabsTrigger value="rascunhos" activeValue={activeTab} onSelect={handleActiveTabChange} label="Senhas" icon={FileText} />
                <GlacialTabsTrigger value="pedidos" activeValue={activeTab} onSelect={handleActiveTabChange} label="Pedidos" icon={ShoppingCart} />
                <GlacialTabsTrigger value="orcamentos" activeValue={activeTab} onSelect={handleActiveTabChange} label="Orçamentos" icon={ScrollText} />
                <GlacialTabsTrigger value="consulta" activeValue={activeTab} onSelect={handleActiveTabChange} label="Consulta" icon={Receipt} />
                <GlacialTabsTrigger value="vales" activeValue={activeTab} onSelect={handleActiveTabChange} label="Vales" icon={Ticket} />
              </GlacialTabsList>
            </div>

            <div>
              <label className="block text-xs text-muted-foreground mb-2">Status</label>
              <Select
                key={`status-filtro-${activeTab}`}
                value={statusFiltroResolvido}
                onValueChange={setStatusFiltro}
              >
                <SelectTrigger className="h-12 rounded-2xl bg-muted dark:bg-muted border-0">
                  <SelectValue placeholder="Todos" />
                </SelectTrigger>
                <SelectContent className={FILTRO_SELECT_CONTENT}>
                  <SelectItem value="todos">Todos</SelectItem>
                  {statusOpcoesAtivas.map((status) => (
                    <SelectItem key={status} value={status}>
                      {STATUS_LABEL_CURTO[status] || status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {(activeTab === 'pedidos' || activeTab === 'consulta') && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs text-muted-foreground">Forma de pagamento</label>
                  {formasPagamentoFiltro.length > 0 && (
                    <button
                      type="button"
                      className="text-xs text-primary hover:underline"
                      onClick={() => setFormasPagamentoFiltro([])}
                    >
                      Limpar seleção
                    </button>
                  )}
                </div>
                <div className="rounded-2xl bg-muted dark:bg-muted p-3 space-y-2 max-h-48 p38-stage-panel-scroll overflow-y-auto">
                  {formasPagamentoOpcoes.map((forma) => {
                    const checked = formasPagamentoFiltro.includes(forma);
                    return (
                      <label
                        key={forma}
                        className="flex items-center gap-3 py-1.5 cursor-pointer"
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => toggleFormaPagamentoFiltro(forma)}
                        />
                        <span className="text-sm text-foreground">{forma}</span>
                      </label>
                    );
                  })}
                </div>
                {formasPagamentoFiltro.length > 0 && (
                  <p className="text-[11px] text-muted-foreground mt-2">
                    Mostrando pedidos com pelo menos uma das formas selecionadas.
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs text-muted-foreground mb-2">Período</label>
              <VendasPeriodoFiltro
                periodoPreset={periodoPreset}
                onPeriodoPresetChange={setPeriodoPreset}
                dataInicio={dataInicio}
                dataFim={dataFim}
                onDateRangeChange={(inicio, fim) => {
                  if (!isValidGestaoDateKey(inicio) || !isValidGestaoDateKey(fim)) return;
                  setDataInicio(inicio);
                  setDataFim(fim);
                  setPeriodoPreset('personalizado');
                }}
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                variant="ghost"
                size="sm"
                className="flex-1 h-11 rounded-2xl"
                onClick={limparFiltros}
              >
                Limpar
              </Button>
              <Button
                size="sm"
                className="flex-1 h-11 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground border border-primary/80 dark:border-transparent"
                onClick={() => setShowFiltros(false)}
              >
                Aplicar
              </Button>
            </div>
          </div>
        </DrawerContent>
        ) : null}
      </Drawer>

      <div
        ref={scrollRef}
        className={cn(
          'flex-1 min-h-0 min-w-0 p38-stage-panel-scroll overflow-x-hidden touch-pan-y p38-scroll-pad-fab',
          isPhone ? 'px-4' : 'px-4 md:px-6 pb-4 md:pb-6',
        )}
      >

        {activeTab === 'rascunhos' && (
        <div className="space-y-4 min-w-0">
          {/* Total no topo */}
          <div className="flex items-start justify-between gap-3 text-sm min-w-0">
            <span className="text-muted-foreground min-w-0">{quantidadeFiltrada} pedido(s)</span>
            <span className="text-base sm:text-lg font-semibold text-foreground text-right break-words leading-tight">
              R$ {formatValor(subtotalFiltrado)}
              {(activeTab === 'pedidos' || activeTab === 'consulta') ? (
                <VendasGestaoMargemKpiSuffix kpi={margemKpiFiltrado} className="text-sm sm:text-base" />
              ) : null}
            </span>
          </div>

          {/* Lista de Rascunhos */}
          <div>
        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-border/40"></div>
          </div>
        ) : rascunhosFiltrados.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <ShoppingCart className="w-10 h-10 mx-auto mb-3 text-muted-foreground dark:text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Nenhum pedido encontrado</p>
          </div>
        ) : (
          <>
            <VirtualizedRascunhoLines
              rascunhos={rascunhosFiltrados}
              onInutilizar={handleInutilizarRascunho}
              pageScrollEl={isPhone ? scrollEl : null}
            />
            <VirtualizedRascunhosTable
              rascunhos={rascunhosFiltrados}
              onInutilizar={handleInutilizarRascunho}
            />


          </>
        )}
        </div>
        </div>
        )}

        {activeTab === 'pedidos' && (
        <div className="space-y-4 min-w-0">
          {/* Total no topo */}
          <div className="flex items-start justify-between gap-3 text-sm min-w-0">
            <span className="text-muted-foreground min-w-0">{quantidadeFiltrada} pedido(s)</span>
            <span className="text-base sm:text-lg font-semibold text-foreground text-right break-words leading-tight inline-flex items-baseline justify-end gap-1 flex-wrap">
              <span>R$ {formatValor(subtotalFiltrado)}</span>
              {(activeTab === 'pedidos' || activeTab === 'consulta') && subtotalEstoqueCffpFiltrado > 0.009 ? (
                <CffpVendasResumoEye
                  resumo={resumoCffpFiltrado}
                  valorTotal={subtotalEstoqueCffpFiltrado}
                />
              ) : null}
              {(activeTab === 'pedidos' || activeTab === 'consulta') ? (
                <VendasGestaoMargemKpiSuffix kpi={margemKpiFiltrado} className="text-sm sm:text-base" />
              ) : null}
            </span>
          </div>

          {/* Lista de Pedidos */}
          <div>
        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-border/40"></div>
          </div>
        ) : pedidosFiltrados.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <ShoppingCart className="w-10 h-10 mx-auto mb-3 text-muted-foreground dark:text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Nenhum pedido encontrado</p>
          </div>
        ) : (
          <>
            <VirtualizedPedidoCards
              pedidos={pedidosFiltrados}
              onVerDetalhes={handleVerDetalhes}
              onEdit={handleEdit}
              onReimprimir={handleReimprimir}
              onCorrigirCliente={handleCorrigirCliente}
              pageScrollEl={isPhone ? scrollEl : null}
            />
            <VirtualizedPedidosTable
              pedidos={pedidosFiltrados}
              onVerDetalhes={handleVerDetalhes}
              onEdit={handleEdit}
              onReimprimir={handleReimprimir}
              onCorrigirCliente={handleCorrigirCliente}
            />


          </>
        )}
        </div>
        </div>
        )}

        {activeTab === 'orcamentos' && (
        <div className="space-y-4 min-w-0">
          <div className="flex items-start justify-between gap-3 text-sm min-w-0">
            <span className="text-muted-foreground min-w-0">{quantidadeFiltrada} orçamento(s)</span>
            <span className="text-base sm:text-lg font-semibold text-foreground text-right break-words leading-tight">
              R$ {formatValor(subtotalFiltrado)}
              {(activeTab === 'pedidos' || activeTab === 'consulta') ? (
                <VendasGestaoMargemKpiSuffix kpi={margemKpiFiltrado} className="text-sm sm:text-base" />
              ) : null}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Orçamentos ainda não são vendas — não têm senha nem passaram no caixa.
          </p>
          <div>
        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-border/40"></div>
          </div>
        ) : orcamentosFiltrados.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <ScrollText className="w-10 h-10 mx-auto mb-3 text-muted-foreground dark:text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Nenhum orçamento encontrado</p>
          </div>
        ) : (
          <>
            <VirtualizedPedidoCards
              pedidos={orcamentosFiltrados}
              onVerDetalhes={handleVerDetalhes}
              onEdit={handleEdit}
              onReimprimir={handleReimprimir}
              onCorrigirCliente={handleCorrigirCliente}
              pageScrollEl={isPhone ? scrollEl : null}
            />
            <VirtualizedPedidosTable
              pedidos={orcamentosFiltrados}
              onVerDetalhes={handleVerDetalhes}
              onEdit={handleEdit}
              onReimprimir={handleReimprimir}
              onCorrigirCliente={handleCorrigirCliente}
            />
          </>
        )}
        </div>
        </div>
        )}

        {activeTab === 'consulta' && (
        <div className="space-y-4 min-w-0">
          {isLoading || consultaHydrating ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-border/40"></div>
            </div>
          ) : (
            <ConsultaVendasCaixa
              vendasFinalizadas={pedidosConsultaComItens}
              indiceDevolucoes={indiceDevolucoesConsulta}
              margemKpi={margemKpiFiltrado}
              cffpVendasCtx={cffpVendasCtx}
              contextLabel="Consulta de vendas"
              emptyMessage="Nenhuma venda finalizada no período selecionado"
            />
          )}
        </div>
        )}

        {activeTab === 'vales' && (
          <ValesTrocaTab
            searchTerm={searchTerm}
            statusFiltro={statusFiltroResolvido}
            dataInicio={dataInicio}
            dataFim={dataFim}
            activeTab={activeTab}
            pageScrollEl={isPhone ? scrollEl : null}
          />
        )}
      </div>
    </div>

      {/* Dialogs de operações — montar só quando abertos (evita loops Radix/portals) */}
      {showAlterarPagamento ? (
        <AlterarPagamentoDialog open={showAlterarPagamento} onClose={() => setShowAlterarPagamento(false)} />
      ) : null}
      {showAlterarCliente && pedidoParaAlterarCliente ? (
        <AlterarClientePedidoDialog
        open={showAlterarCliente}
        pedido={pedidoParaAlterarCliente}
        onClose={() => {
          setShowAlterarCliente(false);
          setPedidoParaAlterarCliente(null);
        }}
        onSuccess={(clienteAtualizado) => {
          if (pedidoDetalhes?.id && pedidoParaAlterarCliente?.id === pedidoDetalhes.id) {
            setPedidoDetalhes((prev) =>
              prev
                ? {
                    ...prev,
                    cliente_id: clienteAtualizado.id,
                    cliente_nome: clienteAtualizado.nome,
                  }
                : prev
            );
          }
          loadPedidos();
        }}
      />
      ) : null}

      {/* Dialog de Detalhes — montar só quando aberto (evita loop de updates com outros dialogs) */}
      {showDetalhes && pedidoDetalhes ? (
        <DetalhesPedidoVenda
          pedido={pedidoDetalhes}
          isOpen={showDetalhes}
          onClose={() => {
            setShowDetalhes(false);
            setPedidoDetalhes(null);
          }}
        />
      ) : null}

      {/* Dialog de Reimpressão */}
      {showComprovante && pedidoParaImprimir && (
        pedidoParaImprimir.tipo === 'Pedido' ? (
          <ComprovantePreVenda
            preVenda={pedidoParaImprimir}
            open={showComprovante}
            onClose={() => setShowComprovante(false)}
          />
        ) : (
          <ComprovanteCompra
            pedido={pedidoParaImprimir}
            open={showComprovante}
            onClose={() => setShowComprovante(false)}
          />
        )
      )}

      {/* FAB Relatórios */}
      <VendasRelatorisFAB />
    </>
  );
}

export default memo(VendasGestaoPage);
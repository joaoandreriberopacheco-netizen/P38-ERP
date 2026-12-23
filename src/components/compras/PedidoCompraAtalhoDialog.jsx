import { useCallback, useEffect, useState } from 'react';
import {
  Ship,
  Package,
  DollarSign,
  Loader2,
  X,
  LayoutGrid,
} from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import PedidoCompraLogisticaTab from '@/components/compras/PedidoCompraLogisticaTab';
import PedidoCompraFinanceiroTab from '@/components/compras/PedidoCompraFinanceiroTab';
import AbaRecepção from '@/components/compras/AbaRecepção';
import { filterEmbarquesVisiveisParaPedido } from '@/components/compras/embarqueFilters';
import { refreshPedidoCompraComLogistica } from '@/lib/fetchPedidoCompraItens';
import { cn } from '@/components/utils';
import { COMPRAS_MODAL_STACK } from '@/lib/comprasP38Theme';
import { useCompactShell } from '@/hooks/use-breakpoint';

const ATALHOS = [
  {
    id: 'logistica',
    label: 'Logística',
    hint: 'Despachos, transporte e ETA',
    icon: Ship,
  },
  {
    id: 'recepcao',
    label: 'Recepção',
    hint: 'Receber mercadoria no estoque',
    icon: Package,
  },
  {
    id: 'pagamento',
    label: 'Financeiro',
    hint: 'Aprovação e pagamentos',
    icon: DollarSign,
  },
];

/**
 * Atalho do pedido em diálogo — escolhe aba (logística, recepção, financeiro) sem sair da lista de embarques.
 */
export default function PedidoCompraAtalhoDialog({
  open,
  onOpenChange,
  pedidoId,
  embarqueContextoId = null,
  produtosMap = {},
  onPedidoAtualizado,
}) {
  const isPhone = useCompactShell();
  const [pedido, setPedido] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [abaAtiva, setAbaAtiva] = useState(null);

  const carregarPedido = useCallback(async () => {
    if (!pedidoId) return null;
    setLoading(true);
    setLoadError(null);
    try {
      const pedidoCompleto = await refreshPedidoCompraComLogistica(base44, pedidoId, {
        filterEmbarques: filterEmbarquesVisiveisParaPedido,
      });
      if (!pedidoCompleto) {
        setLoadError('Pedido não encontrado.');
        setPedido(null);
        return null;
      }
      setPedido(pedidoCompleto);
      return pedidoCompleto;
    } catch (err) {
      setLoadError(err?.message || 'Não foi possível carregar o pedido.');
      setPedido(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, [pedidoId]);

  useEffect(() => {
    if (!open || !pedidoId) {
      setPedido(null);
      setLoadError(null);
      setAbaAtiva(null);
      return;
    }
    setAbaAtiva(null);
    void carregarPedido();
  }, [open, pedidoId, carregarPedido]);

  /** modal=false evita Radix bloquear pointer-events em portais (itinerário fluvial) no body. */
  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const handlePedidoUpdated = async (pedidoParcial) => {
    if (pedidoParcial && typeof pedidoParcial === 'object' && pedidoParcial.id) {
      setPedido(pedidoParcial);
      onPedidoAtualizado?.(pedidoParcial);
      return;
    }
    const atualizado = await carregarPedido();
    if (atualizado) onPedidoAtualizado?.(atualizado);
  };

  const handleClose = () => onOpenChange?.(false);

  const codigoPedido = pedido?.numero
    ? String(pedido.numero).replace(/\s+/g, '')
    : '';

  const titulo = codigoPedido ? `Pedido ${codigoPedido}` : 'Atalho do pedido';

  const renderConteudoAba = () => {
    if (!pedido) return null;
    if (abaAtiva === 'logistica') {
      return (
        <PedidoCompraLogisticaTab
          key={`log-${pedido.id}-${embarqueContextoId || 'geral'}`}
          pedido={pedido}
          produtosMap={produtosMap}
          embarqueInicialId={embarqueContextoId}
          abrirInformarEmbarqueAoMontar={false}
          onIrParaRecepcao={() => setAbaAtiva('recepcao')}
          onPedidoUpdated={handlePedidoUpdated}
        />
      );
    }
    if (abaAtiva === 'recepcao') {
      return (
        <AbaRecepção
          key={`rec-${pedido.id}`}
          pedido={pedido}
          onPedidoUpdated={handlePedidoUpdated}
        />
      );
    }
    if (abaAtiva === 'pagamento') {
      return (
        <PedidoCompraFinanceiroTab
          key={`fin-${pedido.id}`}
          pedido={pedido}
          onPedidoAtualizado={handlePedidoUpdated}
        />
      );
    }
    return null;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} modal={false}>
      <DialogContent
        hideClose
        overlayClassName={COMPRAS_MODAL_STACK.atalhoOverlay}
        className={cn(
          COMPRAS_MODAL_STACK.atalhoContent,
          'flex flex-col gap-0 overflow-hidden border-0 p-0 font-din-1451 shadow-2xl pointer-events-auto isolate',
          isPhone
            ? '!fixed !inset-0 !left-0 !top-0 !max-w-none !w-screen !h-[100dvh] !translate-x-0 !translate-y-0 !rounded-none'
            : '!left-[50%] !top-[50%] !translate-x-[-50%] !translate-y-[-50%] h-[92dvh] max-h-[92dvh] w-[96vw] max-w-2xl rounded-2xl',
        )}
        onPointerDownOutside={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
        data-pulse-sensor="pedidos-compra.atalho-dialog"
      >
        <div className="relative z-10 flex shrink-0 flex-col gap-2 border-b border-border/25 bg-background px-4 py-3">
          <div className="flex items-center gap-2">
            <LayoutGrid className="h-5 w-5 shrink-0 text-teal-600 dark:text-teal-400" aria-hidden />
            <DialogTitle className="min-w-0 flex-1 truncate text-base font-medium text-foreground">
              {titulo}
            </DialogTitle>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9 shrink-0 rounded-xl"
              onClick={handleClose}
              aria-label="Fechar"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {pedido && !loading ? (
            <div className="flex gap-1 rounded-xl bg-muted/40 p-1" role="tablist" aria-label="Área do pedido">
              {ATALHOS.map(({ id, label, icon: Icon }) => {
                const active = abaAtiva === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setAbaAtiva(id)}
                    className={cn(
                      'flex flex-1 min-w-0 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium transition-colors touch-manipulation',
                      active
                        ? 'bg-card text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                    data-pulse-sensor={`pedidos-compra.atalho-tab-${id}`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        <div className="relative z-10 min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y px-4 py-4 p38-scroll-pad-fab bg-background">
          {loading && !pedido ? (
            <div className="flex flex-col items-center justify-center gap-3 py-16" aria-busy="true">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Carregando pedido…</p>
            </div>
          ) : loadError ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <p className="text-sm text-destructive">{loadError}</p>
              <Button type="button" variant="outline" size="sm" onClick={() => void carregarPedido()}>
                Tentar de novo
              </Button>
            </div>
          ) : pedido && !abaAtiva ? (
            <div className="space-y-3 py-4">
              <p className="text-sm font-light text-muted-foreground text-center px-2">
                O que você quer fazer neste pedido?
              </p>
              <div className="grid gap-2">
                {ATALHOS.map(({ id, label, hint, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setAbaAtiva(id)}
                    className="relative z-10 flex w-full items-center gap-3 rounded-2xl border border-border/20 bg-card px-4 py-3.5 text-left shadow-sm transition-colors hover:bg-muted/30 active:bg-muted/40 touch-manipulation pointer-events-auto"
                    data-pulse-sensor={`pedidos-compra.atalho-escolha-${id}`}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400">
                      <Icon className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-foreground">{label}</span>
                      <span className="block text-xs font-light text-muted-foreground">{hint}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            renderConteudoAba()
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
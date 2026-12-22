import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ship, Loader2, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import PedidoCompraLogisticaTab from '@/components/compras/PedidoCompraLogisticaTab';
import { filterEmbarquesVisiveisParaPedido } from '@/components/compras/embarqueFilters';
import { refreshPedidoCompraComLogistica } from '@/lib/fetchPedidoCompraItens';
import { cn } from '@/components/utils';
import { useCompactShell } from '@/hooks/use-breakpoint';

/**
 * Logística do pedido em diálogo — informar despacho / embarque sem sair da lista de embarques.
 */
export default function PedidoCompraLogisticaDialog({
  open,
  onOpenChange,
  pedidoId,
  embarqueContextoId = null,
  abrirInformarEmbarque = false,
  produtosMap = {},
  onPedidoAtualizado,
}) {
  const navigate = useNavigate();
  const isPhone = useCompactShell();
  const [pedido, setPedido] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);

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
      return;
    }
    void carregarPedido();
  }, [open, pedidoId, carregarPedido]);

  const handlePedidoUpdated = async () => {
    const atualizado = await carregarPedido();
    if (atualizado) onPedidoAtualizado?.(atualizado);
  };

  const handleClose = () => onOpenChange?.(false);

  const handleIrParaRecepcao = () => {
    if (!pedidoId) return;
    onOpenChange?.(false);
    navigate(`/PedidoCompraDetalhe?id=${pedidoId}&tab=recepcao`);
  };

  const titulo = pedido?.numero
    ? `Logística · ${String(pedido.numero).replace(/\s+/g, '')}`
    : 'Logística do pedido';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          'flex flex-col gap-0 overflow-hidden border-0 p-0 font-din-1451 shadow-2xl',
          isPhone
            ? '!fixed !inset-0 !max-w-none !w-screen !h-[100dvh] !rounded-none'
            : 'h-[92dvh] max-h-[92dvh] w-[96vw] max-w-2xl rounded-2xl',
        )}
        data-pulse-sensor="pedidos-compra.logistica-dialog"
      >
        <div className="flex shrink-0 items-center gap-2 border-b border-border/25 bg-background/95 px-4 py-3 backdrop-blur-sm">
          <Ship className="h-5 w-5 shrink-0 text-teal-600 dark:text-teal-400" aria-hidden />
          <DialogTitle className="min-w-0 flex-1 truncate text-base font-medium text-foreground">
            {titulo}
          </DialogTitle>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-9 w-9 shrink-0 rounded-xl"
            onClick={handleClose}
            aria-label="Fechar logística"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 p38-scroll-pad-fab">
          {loading && !pedido ? (
            <div className="flex flex-col items-center justify-center gap-3 py-16" aria-busy="true">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Carregando logística…</p>
            </div>
          ) : loadError ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <p className="text-sm text-destructive">{loadError}</p>
              <Button type="button" variant="outline" size="sm" onClick={() => void carregarPedido()}>
                Tentar de novo
              </Button>
            </div>
          ) : pedido ? (
            <PedidoCompraLogisticaTab
              key={`${pedido.id}-${embarqueContextoId || 'geral'}-${open ? 'open' : 'closed'}`}
              pedido={pedido}
              produtosMap={produtosMap}
              embarqueInicialId={embarqueContextoId}
              abrirInformarEmbarqueAoMontar={abrirInformarEmbarque}
              onIrParaRecepcao={handleIrParaRecepcao}
              onPedidoUpdated={handlePedidoUpdated}
            />
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
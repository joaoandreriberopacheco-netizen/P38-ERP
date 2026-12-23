import { useState } from 'react';
import PainelCentralFinanceiroPedido from '@/components/compras/PainelCentralFinanceiroPedido';
import LancamentosCompraPanel from '@/components/compras/LancamentosCompraPanel';
import { calcValorTotalPedidoCompra } from '@/lib/pedidoCompraFinanceiro';

const formatCurrency = (value) =>
  `R$ ${(Number(value) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

/** Financeiro do pedido (painel central + lançamentos) para o atalho na lista de embarques. */
export default function PedidoCompraFinanceiroTab({ pedido, onPedidoAtualizado }) {
  const [lancamentosRefreshKey, setLancamentosRefreshKey] = useState(0);
  const valorTotal = calcValorTotalPedidoCompra(pedido);

  const handleFinanceiroAtualizado = async () => {
    await onPedidoAtualizado?.();
    setLancamentosRefreshKey((k) => k + 1);
  };

  if (!pedido?.id) {
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        Pedido sem identificação — abra o pedido completo para configurar o financeiro.
      </p>
    );
  }

  return (
    <div className="space-y-6" data-pulse-sensor="pedidos-compra.financeiro-panel">
      <div className="text-right">
        <span className="mb-0.5 block text-xs text-muted-foreground">Total do pedido</span>
        <span className="text-2xl font-light text-foreground">{formatCurrency(valorTotal)}</span>
      </div>
      <PainelCentralFinanceiroPedido
        pedido={pedido}
        onPedidoAtualizado={handleFinanceiroAtualizado}
      />
      <LancamentosCompraPanel pedidoId={pedido.id} refreshKey={lancamentosRefreshKey} />
    </div>
  );
}
/**
 * Garante que Média 30d / ponto futuro somam vendas quando pedidos têm itens hidratados.
 * Uso: npx vite-node --config legacy/vite/vite.config.js scripts/test-catalog-sales-velocity-map.mjs
 */
import assert from 'node:assert/strict';
import { buildCatalogSalesVelocityMap, getCatalogMedia30dFrom60d } from '../src/lib/catalogSalesVelocity.js';
import { hydratePedidosComItens } from '../src/lib/fetchPedidosVenda90d.js';

const produto = {
  id: 'sku-1',
  nome: 'Teste',
  unidade_principal: 'UN',
  estoque_atual: 100,
};

const pedido = {
  id: 'pv-1',
  status: 'Entregue',
  tipo: 'PDV',
  created_date: new Date().toISOString(),
  itens: [],
};

const itensPorPedido = {
  'pv-1': [
    {
      pedido_venda_id: 'pv-1',
      produto_id: 'sku-1',
      quantidade_base: 60,
      quantidade_comercial: 60,
      unidade_medida: 'UN',
      fator_conversao: 1,
    },
  ],
};

const [pedidoComItens] = hydratePedidosComItens([pedido], itensPorPedido);
assert.equal(pedidoComItens.itens.length, 1, 'hidratação por pedido_venda_id');

const map = buildCatalogSalesVelocityMap([produto], [pedidoComItens]);
const v = map['sku-1'];
assert.ok(v, 'velocity map entry');
assert.equal(v.qtd60, 60, 'qtd60 em unidade comercial');
assert.equal(getCatalogMedia30dFrom60d(v), 30, 'média 30d = metade de qtd60');

const mapVazio = buildCatalogSalesVelocityMap([produto], [pedido]);
assert.equal(getCatalogMedia30dFrom60d(mapVazio['sku-1']), 0, 'sem itens no pedido → zero');

const mapIndex = buildCatalogSalesVelocityMap([produto], [pedido], {
  itensPorProduto: { 'sku-1': itensPorPedido['pv-1'] },
});
assert.equal(getCatalogMedia30dFrom60d(mapIndex['sku-1']), 30, 'itensPorProduto cobre pedido sem espelho');

console.log('OK — catalogSalesVelocity + hydratePedidosComItens');
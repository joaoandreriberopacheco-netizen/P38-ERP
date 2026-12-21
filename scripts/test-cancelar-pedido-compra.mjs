import assert from 'node:assert/strict';
import { pedidoCompraPodeSerAnulado } from '../src/lib/cancelarPedidoCompraRules.js';

const lancAberto = [{ status: 'Em Aberto', valor: 100 }];
const lancPago = [{ status: 'Pago', valor: 100 }];

assert.deepEqual(pedidoCompraPodeSerAnulado({ id: '1', status: 'Aprovado' }, lancAberto), { ok: true });
assert.equal(pedidoCompraPodeSerAnulado({ id: '1', status: 'Rascunho' }, []).ok, false);
assert.equal(pedidoCompraPodeSerAnulado({ id: '1', status: 'Cancelado' }, []).ok, false);
assert.equal(pedidoCompraPodeSerAnulado({ id: '1', status: 'Aprovado' }, lancPago).ok, false);

console.log('test-cancelar-pedido-compra: ok');
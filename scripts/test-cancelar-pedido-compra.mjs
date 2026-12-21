import assert from 'node:assert/strict';
import { pedidoCompraPodeSerAnulado } from '../src/lib/cancelarPedidoCompraRules.js';
import {
  encontrarPedidoCompraPorTermo,
  normalizarTermoExclusaoDocumento,
} from '../src/lib/exclusaoDocumentosBusca.js';

const lancAberto = [{ status: 'Em Aberto', valor: 100 }];
const lancPago = [{ status: 'Pago', valor: 100 }];

assert.deepEqual(pedidoCompraPodeSerAnulado({ id: '1', status: 'Aprovado' }, lancAberto), { ok: true });
assert.equal(pedidoCompraPodeSerAnulado({ id: '1', status: 'Rascunho' }, []).ok, false);
assert.equal(pedidoCompraPodeSerAnulado({ id: '1', status: 'Cancelado' }, []).ok, false);
assert.equal(pedidoCompraPodeSerAnulado({ id: '1', status: 'Aprovado' }, lancPago).ok, false);

const docs = [
  { id: 'x1', numero: 'PC-00A1B2' },
  { id: 'x2', numero: 'PC-99ZZZZ' },
];
assert.equal(normalizarTermoExclusaoDocumento(' PC-00A1B2 '), 'PC-00A1B2');
assert.equal(encontrarPedidoCompraPorTermo(docs, 'PC-00A1B2')?.id, 'x1');
assert.equal(encontrarPedidoCompraPorTermo(docs, '00A1B2')?.id, 'x1');

console.log('test-cancelar-pedido-compra: ok');
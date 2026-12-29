import assert from 'node:assert/strict';
import {
  contagemExpressCorrespondeTermo,
  encontrarContagemExpressPorTermo,
} from '../src/lib/exclusaoDocumentosBusca.js';

const sessoes = [
  {
    id: 'conf-1',
    tipo_conferencia: 'Contagem Express',
    nome_conferencia: 'UOSZD6',
    status: 'Concluída',
    ajuste_aplicado: true,
  },
  {
    id: 'conf-2',
    tipo_conferencia: 'Contagem Express',
    nome_conferencia: 'ABC123',
    status: 'Cancelada',
  },
  {
    id: 'conf-3',
    tipo_conferencia: 'Auditoria',
    nome_conferencia: 'UOSZD6',
    status: 'Concluída',
  },
];

assert.equal(encontrarContagemExpressPorTermo(sessoes, 'UOSZD6')?.id, 'conf-1');
assert.equal(encontrarContagemExpressPorTermo(sessoes, 'uoszd6')?.id, 'conf-1');
assert.equal(encontrarContagemExpressPorTermo(sessoes, 'ABC123'), null);
assert.equal(contagemExpressCorrespondeTermo(sessoes[0], 'uosz'), true);

console.log('test-excluir-contagem-express: ok');
import { Navigate } from 'react-router-dom';
import { createPageUrl } from '@/components/utils';

/** Rota legada — catálogo único em Produtos (7 camadas Supabase). */
export default function ProdutosCatalogo4x3Page() {
  return <Navigate to={createPageUrl('Produtos')} replace />;
}
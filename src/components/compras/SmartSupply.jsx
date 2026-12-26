import { Navigate } from 'react-router-dom';
import { createPageUrl } from '@/components/utils';

/** Atalho legado (Compras) → vista Smart Supply no catálogo. */
export default function SmartSupply() {
  return <Navigate to={`${createPageUrl('Produtos')}?vista=smart-supply`} replace />;
}
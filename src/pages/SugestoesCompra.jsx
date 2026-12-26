import { Navigate } from 'react-router-dom';
import { createPageUrl } from '@/components/utils';
import { buildSmartSupplyCatalogPath } from '@/config/smartSupplyFlags';

/** Rota legada — Smart Supply é vista do Catálogo. */
export default function SugestoesCompraPage() {
  return <Navigate to={buildSmartSupplyCatalogPath(createPageUrl)} replace />;
}
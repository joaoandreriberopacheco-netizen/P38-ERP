import { Navigate } from 'react-router-dom';
import { createPageUrl } from '@/components/utils';
import { buildSmartSupplyCatalogPath } from '@/config/smartSupplyFlags';

/** Atalho legado — Smart Supply vive no Catálogo. */
export default function SmartSupply() {
  return <Navigate to={buildSmartSupplyCatalogPath(createPageUrl)} replace />;
}
import React, { useState } from 'react';
import { P38PageHeader } from '@/components/layout/P38PageHeader';
import SmartSupply from '@/components/compras/SmartSupply';
import HierarquiaPortalEntry from '@/components/hierarquia-portal/HierarquiaPortalEntry';
import ModeloCatalogoEntry from '@/components/modelo-catalogo/ModeloCatalogoEntry';
import {
  SMART_SUPPLY_SUBTITLE,
  SMART_SUPPLY_TITLE,
} from '@/config/smartSupplyFlags';

export default function SugestoesCompraPage() {
  const [sugestaoKey, setSugestaoKey] = useState(0);

  return (
    <div className="min-h-screen bg-background dark:bg-[#0B0F14] font-din-1451 pb-[var(--p38-scroll-pad-below-nav)] md:pb-6">
      <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-4">
        <P38PageHeader
          variant="page"
          title={SMART_SUPPLY_TITLE}
          description={SMART_SUPPLY_SUBTITLE}
        >
          <div className="flex flex-wrap gap-2 shrink-0">
            <ModeloCatalogoEntry className="shrink-0" />
            <HierarquiaPortalEntry className="shrink-0" />
          </div>
        </P38PageHeader>
        <SmartSupply key={sugestaoKey} />
      </div>
    </div>
  );
}

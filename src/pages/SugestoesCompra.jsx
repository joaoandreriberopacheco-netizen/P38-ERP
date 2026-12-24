import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { P38PageHeader } from '@/components/layout/P38PageHeader';
import SmartSupply from '@/components/compras/SmartSupply';
import HierarquiaPortalEntry from '@/components/hierarquia-portal/HierarquiaPortalEntry';
import ModeloCatalogoEntry from '@/components/modelo-catalogo/ModeloCatalogoEntry';
import {
  SMART_SUPPLY_SUBTITLE,
  SMART_SUPPLY_TITLE,
} from '@/config/smartSupplyFlags';
import {
  SMART_SUPPLY_FONT,
  smartSupplyPageRootClass,
  smartSupplyPageTitleClass,
  smartSupplyShellClass,
} from '@/components/compras/smartSupplyTheme';

export default function SugestoesCompraPage() {
  const [sugestaoKey, setSugestaoKey] = useState(0);

  return (
    <div
      data-preserve-case="true"
      className={cn(
        smartSupplyPageRootClass,
        smartSupplyShellClass,
        'pb-[var(--p38-scroll-pad-below-nav)] md:pb-6',
      )}
      style={{ fontFamily: SMART_SUPPLY_FONT, colorScheme: 'dark' }}
    >
      <div className="max-w-[1400px] mx-auto px-4 md:px-8 py-4 md:py-6 space-y-4">
        <P38PageHeader
          variant="page"
          title={SMART_SUPPLY_TITLE}
          description={SMART_SUPPLY_SUBTITLE}
          titleClassName={smartSupplyPageTitleClass}
          className="[&_.p38-page-subtitle]:text-[#8b949e]"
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

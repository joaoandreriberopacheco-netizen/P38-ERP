import React, { useState } from 'react';
import SmartSupply from '@/components/compras/SmartSupply';
import HierarquiaPortalEntry from '@/components/hierarquia-portal/HierarquiaPortalEntry';
import ModeloCatalogoEntry from '@/components/modelo-catalogo/ModeloCatalogoEntry';
import {
  SMART_SUPPLY_SUBTITLE,
  SMART_SUPPLY_TITLE,
} from '@/config/smartSupplyFlags';
import { PRODUTOS_PAGE_HEADER } from '@/lib/produtosP38Theme';
import { P38_SHELL_DESC, P38_SHELL_TITLE } from '@/lib/p38FormTypography';
import { cn } from '@/lib/utils';

export default function SugestoesCompraPage() {
  const [sugestaoKey, setSugestaoKey] = useState(0);

  return (
    <div
      className={cn(
        'flex flex-col flex-1 min-h-0 w-full max-w-full overflow-hidden bg-background',
        'pb-[var(--p38-scroll-pad-below-nav)] md:pb-3',
      )}
    >
      <div className={cn(PRODUTOS_PAGE_HEADER, 'flex-none')}>
        <div className="w-full min-w-0 px-3 py-2 space-y-2">
          <div className="flex items-center gap-2">
            <div className="flex-1 min-w-0">
              <h1 className={cn(P38_SHELL_TITLE, 'truncate')}>{SMART_SUPPLY_TITLE}</h1>
              <p className={cn(P38_SHELL_DESC, 'truncate opacity-90')}>{SMART_SUPPLY_SUBTITLE}</p>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <ModeloCatalogoEntry size="icon" className="h-9 w-9 px-0" variant="ghost" />
              <HierarquiaPortalEntry size="icon" className="h-9 w-9 px-0" variant="ghost" />
            </div>
          </div>
        </div>
      </div>
      <div className="flex-1 min-h-0 flex flex-col w-full min-w-0 px-3 pb-2 overflow-hidden">
        <SmartSupply key={sugestaoKey} />
      </div>
    </div>
  );
}
import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { createPageUrl } from '@/components/utils';

export default function SmartSupplyCotacaoDialog({
  open,
  onOpenChange,
  produto,
  cotacoes = [],
  sugestaoCompraBase = 0,
  onAdicionarSugestao,
}) {
  const navigate = useNavigate();
  const totalCot = cotacoes.reduce((s, c) => s + (Number(c.qtdBase) || 0), 0);
  const rascunho = cotacoes.find((c) => String(c.status).toLowerCase() === 'rascunho');

  const titulo =
    produto?.campo_hierarquico_5
    || produto?.nome
    || produto?.codigo_interno
    || 'Produto';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md dark:bg-[#161D26] dark:border-[#2A3441]">
        <DialogHeader>
          <DialogTitle className="text-base">Cotações abertas — {titulo}</DialogTitle>
        </DialogHeader>
        <ul className="space-y-2 text-sm">
          {cotacoes.map((c) => (
            <li
              key={`${c.cotacaoId}-${c.numero}`}
              className="flex flex-wrap items-center gap-2 justify-between rounded-lg border border-border/50 dark:border-white/10 px-3 py-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono font-medium">{c.numero}</span>
                <Badge variant="outline" className="text-[10px]">
                  {c.status}
                </Badge>
              </div>
              <span className="tabular-nums text-muted-foreground">{c.qtdBase} (base)</span>
              <Button
                type="button"
                variant="link"
                className="h-auto p-0 text-xs"
                onClick={() => {
                  onOpenChange(false);
                  navigate(createPageUrl('Compras'), { state: { tab: 'cotacoes', cotacaoId: c.cotacaoId } });
                }}
              >
                Abrir
              </Button>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground tabular-nums">
          Total em cotações: <strong>{totalCot}</strong>
          {sugestaoCompraBase > 0 ? (
            <>
              {' '}
              · Sugestão de compra: <strong>{sugestaoCompraBase}</strong>
            </>
          ) : null}
        </p>
        <DialogFooter className="flex-col sm:flex-col gap-2">
          {rascunho ? (
            <Button
              type="button"
              className="w-full"
              onClick={() => onAdicionarSugestao?.(rascunho)}
            >
              Adicionar sugestão à {rascunho.numero}
            </Button>
          ) : null}
          <Button type="button" variant="outline" className="w-full" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
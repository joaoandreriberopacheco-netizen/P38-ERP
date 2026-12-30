import { useEffect, useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import BudgetCategoriaSelect from '@/components/budget-previsao/BudgetCategoriaSelect';
import FolhaCentroCustoSelect from '@/components/folha-previsao/FolhaCentroCustoSelect';
import {
  DESCRICAO_FREQUENCIA_SERIE,
  DIAS_SEMANA_LABELS,
  formatCompetenciaLabel,
  formatCurrency,
  ESCOPO_EDICAO_SERIE,
  ESCOPO_EDICAO_SERIE_LABELS,
  FREQUENCIA_SERIE,
  FREQUENCIAS_SERIE_OPCOES,
  labelRecorrenciaPersonalizada,
  MESES_VENCIMENTO_LABELS,
  MODO_CADASTRO_SERIE,
  serieEhParcelada,
  serieEhUnica,
  UNIDADE_RECORRENCIA_SERIE,
} from '@/lib/agefinPrevisaoCalculos';
import { gerarParcelasProposta } from '@/lib/agefinParcelamentoCalculos';
import { cn } from '@/lib/utils';

const MESES_CURTOS = [
  'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
  'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez',
];

function OpcaoChip({ active, children, onClick, className }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'min-h-11 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors',
        'border border-border/50',
        active
          ? 'bg-primary text-primary-foreground border-primary shadow-sm'
          : 'bg-muted/60 text-foreground hover:bg-muted',
        className,
      )}
    >
      {children}
    </button>
  );
}

export default function AgefinSerieDialog({
  open,
  onClose,
  serie,
  categorias = [],
  centrosCustoRegistros = [],
  onCategoriasChange,
  onCentrosChange,
  onSave,
  saving,
  onExcluir,
  removendoExclusao = false,
  competenciaMes = '',
}) {
  const [form, setForm] = useState({
    modo_cadastro: MODO_CADASTRO_SERIE.RECORRENTE,
    nome: '',
    terceiro_nome: '',
    categoria_id: '',
    categoria_nome: '',
    centro_custo: '',
    centro_custo_id: '',
    valor_previsto: 0,
    dia_vencimento: 10,
    frequencia: FREQUENCIA_SERIE.MENSAL,
    mes_vencimento: new Date().getMonth() + 1,
    competencia_inicio_parcelas: '',
    total_parcelas: 2,
    competencia_unica: '',
    recorrencia_intervalo: 1,
    recorrencia_unidade: UNIDADE_RECORRENCIA_SERIE.MESES,
    competencia_inicio_recorrencia: '',
    dia_semana: 5,
    observacoes: '',
  });
  const [escopoEdicao, setEscopoEdicao] = useState(ESCOPO_EDICAO_SERIE.MES_E_FUTURAS);
  const [serieSnapshot, setSerieSnapshot] = useState(null);

  const editando = Boolean(serie?.id);
  const modoParcelada = form.modo_cadastro === MODO_CADASTRO_SERIE.PARCELADA;
  const modoUnica = form.modo_cadastro === MODO_CADASTRO_SERIE.UNICA;
  const modoRecorrente = !modoParcelada && !modoUnica;
  const frequenciaPersonalizada = form.frequencia === FREQUENCIA_SERIE.PERSONALIZADA;
  const frequenciaSemanal = form.frequencia === FREQUENCIA_SERIE.SEMANAL;

  useEffect(() => {
    if (!open) return;
    setEscopoEdicao(ESCOPO_EDICAO_SERIE.MES_E_FUTURAS);
    setSerieSnapshot(serie?.id ? { ...serie } : null);

    let categoriaId = serie?.categoria_id || '';
    let categoriaNome = serie?.categoria_nome || '';
    if (!categoriaId && categoriaNome) {
      const match = categorias.find(
        (c) => String(c.nome || '').toLocaleLowerCase('pt-BR') === categoriaNome.toLocaleLowerCase('pt-BR'),
      );
      if (match) categoriaId = match.id;
    }

    const parcelada = serieEhParcelada(serie);
    const unica = serieEhUnica(serie);
    const competenciaPadrao =
      String(serie?.competencia_inicio_parcelas || competenciaMes || '').slice(0, 7) ||
      new Date().toISOString().slice(0, 7);

    let modo = MODO_CADASTRO_SERIE.RECORRENTE;
    if (parcelada) modo = MODO_CADASTRO_SERIE.PARCELADA;
    else if (unica) modo = MODO_CADASTRO_SERIE.UNICA;

    setForm({
      modo_cadastro: modo,
      nome: serie?.nome || '',
      terceiro_nome: serie?.terceiro_nome || '',
      categoria_id: categoriaId,
      categoria_nome: categoriaNome,
      centro_custo: serie?.centro_custo || '',
      centro_custo_id: serie?.centro_custo_id || '',
      valor_previsto: Number(serie?.valor_previsto) || 0,
      dia_vencimento: Number(serie?.dia_vencimento) || 10,
      frequencia: serie?.frequencia || FREQUENCIA_SERIE.MENSAL,
      mes_vencimento: Number(serie?.mes_vencimento) || new Date().getMonth() + 1,
      competencia_inicio_parcelas: competenciaPadrao,
      total_parcelas: Math.max(2, Number(serie?.total_parcelas) || 2),
      competencia_unica:
        String(serie?.competencia_unica || competenciaMes || '').slice(0, 7) || competenciaPadrao,
      recorrencia_intervalo: Math.max(1, Number(serie?.recorrencia_intervalo) || 1),
      recorrencia_unidade: serie?.recorrencia_unidade || UNIDADE_RECORRENCIA_SERIE.MESES,
      competencia_inicio_recorrencia:
        String(serie?.competencia_inicio_recorrencia || competenciaMes || '').slice(0, 7) ||
        competenciaPadrao,
      dia_semana:
        serie?.dia_semana != null && serie?.dia_semana !== ''
          ? Number(serie.dia_semana)
          : 5,
      observacoes: serie?.observacoes || '',
    });
  }, [open, serie, categorias, competenciaMes]);

  const precisaMesReferencia =
    modoRecorrente &&
    !frequenciaPersonalizada &&
    !frequenciaSemanal &&
    form.frequencia !== FREQUENCIA_SERIE.MENSAL;
  const precisaMesReferenciaPersonalizada =
    modoRecorrente &&
    frequenciaPersonalizada &&
    form.recorrencia_unidade === UNIDADE_RECORRENCIA_SERIE.MESES;

  const previewParcelas = useMemo(() => {
    if (!modoParcelada) return [];
    const valor = parseFloat(form.valor_previsto) || 0;
    if (valor <= 0) return [];
    return gerarParcelasProposta({
      competenciaOrigem: form.competencia_inicio_parcelas,
      valorOriginal: valor,
      totalParcelas: parseInt(form.total_parcelas, 10) || 2,
      diaVencimento: parseInt(form.dia_vencimento, 10) || 10,
    });
  }, [
    modoParcelada,
    form.valor_previsto,
    form.competencia_inicio_parcelas,
    form.total_parcelas,
    form.dia_vencimento,
  ]);

  const handleCategoria = (cat) => {
    if (!cat?.id) return;
    setForm((f) => ({
      ...f,
      categoria_id: cat.id,
      categoria_nome: cat.nome || '',
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const valorTotal = parseFloat(form.valor_previsto) || 0;
    const dia = parseInt(form.dia_vencimento, 10) || 10;
    const competenciaInicio = String(form.competencia_inicio_parcelas || '').slice(0, 7);
    const totalParcelas = Math.max(2, parseInt(form.total_parcelas, 10) || 2);

    let modoSave = MODO_CADASTRO_SERIE.RECORRENTE;
    if (modoParcelada) modoSave = MODO_CADASTRO_SERIE.PARCELADA;
    else if (modoUnica) modoSave = MODO_CADASTRO_SERIE.UNICA;

    onSave?.({
      ...serie,
      ...form,
      modo_cadastro: modoSave,
      valor_previsto: valorTotal,
      dia_vencimento: dia,
      mes_vencimento: parseInt(form.mes_vencimento, 10) || 1,
      competencia_inicio_parcelas: modoParcelada ? competenciaInicio : null,
      total_parcelas: modoParcelada ? totalParcelas : null,
      competencia_unica: modoUnica
        ? String(form.competencia_unica || competenciaMes || '').slice(0, 7)
        : null,
      recorrencia_intervalo: frequenciaPersonalizada
        ? Math.max(1, parseInt(form.recorrencia_intervalo, 10) || 1)
        : null,
      competencia_inicio_recorrencia:
        frequenciaPersonalizada || frequenciaSemanal
          ? String(form.competencia_inicio_recorrencia || competenciaMes || '').slice(0, 7)
          : null,
      dia_semana:
        frequenciaSemanal ||
        (frequenciaPersonalizada &&
          form.recorrencia_unidade === UNIDADE_RECORRENCIA_SERIE.SEMANAS)
          ? parseInt(form.dia_semana, 10)
          : null,
      _escopo_edicao: editando ? escopoEdicao : undefined,
      _serie_original: serieSnapshot,
      _criarParcelamento: modoParcelada && !editando,
    });
  };

  const titulo = editando
    ? modoParcelada
      ? 'Editar conta parcelada'
      : modoUnica
        ? 'Editar despesa única'
        : 'Editar conta fixa'
    : modoParcelada
      ? 'Nova conta parcelada'
      : modoUnica
        ? 'Nova despesa única'
        : 'Nova conta fixa';

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose?.()}>
      <DialogContent className="w-[calc(100vw-1.25rem)] max-w-md rounded-2xl max-h-[90vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 min-w-0">
          {!editando && (
            <div className="space-y-2">
              <Label>Tipo de conta</Label>
              <div className="grid grid-cols-3 gap-2">
                <OpcaoChip
                  active={modoRecorrente}
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      modo_cadastro: MODO_CADASTRO_SERIE.RECORRENTE,
                      frequencia:
                        f.frequencia === FREQUENCIA_SERIE.PERSONALIZADA
                          ? f.frequencia
                          : FREQUENCIA_SERIE.MENSAL,
                    }))
                  }
                  className="text-xs sm:text-sm"
                >
                  Recorrente
                </OpcaoChip>
                <OpcaoChip
                  active={modoUnica}
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      modo_cadastro: MODO_CADASTRO_SERIE.UNICA,
                      competencia_unica:
                        f.competencia_unica ||
                        String(competenciaMes || '').slice(0, 7) ||
                        new Date().toISOString().slice(0, 7),
                    }))
                  }
                  className="text-xs sm:text-sm"
                >
                  Única
                </OpcaoChip>
                <OpcaoChip
                  active={modoParcelada}
                  onClick={() =>
                    setForm((f) => ({ ...f, modo_cadastro: MODO_CADASTRO_SERIE.PARCELADA }))
                  }
                  className="text-xs sm:text-sm"
                >
                  Parcelada
                </OpcaoChip>
              </div>
              <p className="text-[11px] text-muted-foreground leading-snug">
                {modoParcelada
                  ? DESCRICAO_FREQUENCIA_SERIE[FREQUENCIA_SERIE.PARCELADA]
                  : modoUnica
                    ? DESCRICAO_FREQUENCIA_SERIE[FREQUENCIA_SERIE.UNICA]
                    : 'Valor fixo que se repete (mensal, anual, etc.).'}
              </p>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="serie-nome">Nome da conta</Label>
            <Input
              id="serie-nome"
              value={form.nome}
              onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))}
              placeholder="Ex: Energia Loja Centro"
              className="h-11"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="serie-fornecedor">Fornecedor</Label>
            <Input
              id="serie-fornecedor"
              value={form.terceiro_nome}
              onChange={(e) => setForm((f) => ({ ...f, terceiro_nome: e.target.value }))}
              placeholder="Concessionária, operadora…"
              className="h-11"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Categoria</Label>
            <BudgetCategoriaSelect
              categorias={categorias}
              value={form.categoria_id || ''}
              displayName={form.categoria_nome || ''}
              onValueChange={handleCategoria}
              onCategoriasChange={onCategoriasChange}
              placeholder="Escolher categoria"
            />
          </div>

          {modoUnica && (
            <div className="space-y-1.5">
              <Label htmlFor="serie-competencia-unica">Mês da despesa</Label>
              <Input
                id="serie-competencia-unica"
                type="month"
                value={form.competencia_unica}
                onChange={(e) => setForm((f) => ({ ...f, competencia_unica: e.target.value }))}
                className="h-11"
                required
              />
              <p className="text-[11px] text-muted-foreground leading-snug">
                Só aparece na previsão deste mês — não repete nos seguintes.
              </p>
            </div>
          )}

          {modoRecorrente && (
            <>
              <div className="space-y-2">
                <Label>Periodicidade</Label>
                <div className="flex flex-wrap gap-2">
                  {FREQUENCIAS_SERIE_OPCOES.map((freq) => (
                    <OpcaoChip
                      key={freq}
                      active={form.frequencia === freq}
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          frequencia: freq,
                          ...(freq === FREQUENCIA_SERIE.SEMANAL
                            ? {
                                dia_semana: f.dia_semana ?? 5,
                                competencia_inicio_recorrencia:
                                  f.competencia_inicio_recorrencia ||
                                  String(competenciaMes || '').slice(0, 7),
                              }
                            : {}),
                        }))
                      }
                      className="text-xs sm:text-sm shrink-0"
                    >
                      {freq}
                    </OpcaoChip>
                  ))}
                  <OpcaoChip
                    active={frequenciaPersonalizada}
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        frequencia: FREQUENCIA_SERIE.PERSONALIZADA,
                        recorrencia_unidade:
                          f.recorrencia_unidade || UNIDADE_RECORRENCIA_SERIE.DIAS,
                        dia_semana: f.dia_semana ?? 5,
                      }))
                    }
                    className="text-xs sm:text-sm shrink-0"
                  >
                    Personalizada
                  </OpcaoChip>
                </div>
                <p className="text-[11px] text-muted-foreground leading-snug">
                  {frequenciaPersonalizada
                    ? DESCRICAO_FREQUENCIA_SERIE[FREQUENCIA_SERIE.PERSONALIZADA]
                    : DESCRICAO_FREQUENCIA_SERIE[form.frequencia] ||
                      DESCRICAO_FREQUENCIA_SERIE[FREQUENCIA_SERIE.MENSAL]}
                </p>
              </div>

              {frequenciaSemanal && (
                <div className="space-y-3 rounded-xl border border-border/50 bg-muted/20 p-3">
                  <p className="text-xs text-muted-foreground">
                    {DESCRICAO_FREQUENCIA_SERIE[FREQUENCIA_SERIE.SEMANAL]}
                  </p>
                  <div className="space-y-1.5">
                    <Label htmlFor="serie-inicio-semanal">Primeiro mês da série</Label>
                    <Input
                      id="serie-inicio-semanal"
                      type="month"
                      value={form.competencia_inicio_recorrencia}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, competencia_inicio_recorrencia: e.target.value }))
                      }
                      className="h-11"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Dia da semana</Label>
                    <div className="flex flex-wrap gap-2">
                      {DIAS_SEMANA_LABELS.map((nome, idx) => (
                        <OpcaoChip
                          key={nome}
                          active={Number(form.dia_semana) === idx}
                          onClick={() => setForm((f) => ({ ...f, dia_semana: idx }))}
                          className="min-h-10 px-2.5 text-xs sm:text-sm"
                          title={nome}
                        >
                          {nome.slice(0, 3)}
                        </OpcaoChip>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {frequenciaPersonalizada && (
                <div className="space-y-3 rounded-xl border border-border/50 bg-muted/20 p-3">
                  <p className="text-xs font-medium text-muted-foreground">
                    Intervalo · {labelRecorrenciaPersonalizada(form)}
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="serie-intervalo">A cada</Label>
                      <Input
                        id="serie-intervalo"
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={365}
                        value={form.recorrencia_intervalo}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, recorrencia_intervalo: e.target.value }))
                        }
                        className="h-11"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="serie-unidade">Unidade</Label>
                      <select
                        id="serie-unidade"
                        value={form.recorrencia_unidade}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, recorrencia_unidade: e.target.value }))
                        }
                        className="flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
                      >
                        <option value={UNIDADE_RECORRENCIA_SERIE.DIAS}>Dias</option>
                        <option value={UNIDADE_RECORRENCIA_SERIE.SEMANAS}>Semanas</option>
                        <option value={UNIDADE_RECORRENCIA_SERIE.MESES}>Meses</option>
                      </select>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="serie-inicio-rec">Primeiro mês da série</Label>
                    <Input
                      id="serie-inicio-rec"
                      type="month"
                      value={form.competencia_inicio_recorrencia}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, competencia_inicio_recorrencia: e.target.value }))
                      }
                      className="h-11"
                      required
                    />
                  </div>
                  {form.recorrencia_unidade === UNIDADE_RECORRENCIA_SERIE.SEMANAS && (
                    <div className="space-y-2">
                      <Label>Dia da semana</Label>
                      <div className="flex flex-wrap gap-2">
                        {DIAS_SEMANA_LABELS.map((nome, idx) => (
                          <OpcaoChip
                            key={nome}
                            active={Number(form.dia_semana) === idx}
                            onClick={() => setForm((f) => ({ ...f, dia_semana: idx }))}
                            className="min-h-10 px-2.5 text-xs sm:text-sm"
                            title={nome}
                          >
                            {nome.slice(0, 3)}
                          </OpcaoChip>
                        ))}
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Para pagar todo o mesmo dia da semana, prefira a opção &quot;Semanal&quot; acima.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {(precisaMesReferencia || precisaMesReferenciaPersonalizada) && (
                <div className="space-y-2">
                  <Label>
                    {form.frequencia === FREQUENCIA_SERIE.ANUAL
                      ? 'Mês do vencimento'
                      : 'Mês de referência'}
                  </Label>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                    {MESES_VENCIMENTO_LABELS.map((nome, idx) => {
                      const mes = idx + 1;
                      return (
                        <OpcaoChip
                          key={nome}
                          active={form.mes_vencimento === mes}
                          onClick={() => setForm((f) => ({ ...f, mes_vencimento: mes }))}
                          className="min-h-10 px-1 text-xs sm:text-sm"
                          title={nome}
                        >
                          {MESES_CURTOS[idx]}
                        </OpcaoChip>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Selecionado: {MESES_VENCIMENTO_LABELS[form.mes_vencimento - 1]}
                  </p>
                </div>
              )}
            </>
          )}

          {modoParcelada && (
            <div className="space-y-3 rounded-xl border border-border/50 bg-muted/20 p-3">
              <div className="space-y-1.5">
                <Label htmlFor="serie-competencia-inicio">Primeira parcela em</Label>
                <Input
                  id="serie-competencia-inicio"
                  type="month"
                  value={form.competencia_inicio_parcelas}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, competencia_inicio_parcelas: e.target.value }))
                  }
                  className="h-11"
                  disabled={editando}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="serie-total-parcelas">Número de parcelas</Label>
                <Input
                  id="serie-total-parcelas"
                  type="number"
                  inputMode="numeric"
                  min={2}
                  max={60}
                  value={form.total_parcelas}
                  onChange={(e) => setForm((f) => ({ ...f, total_parcelas: e.target.value }))}
                  className="h-11"
                  disabled={editando}
                  required
                />
              </div>
              {previewParcelas.length >= 2 && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-2">Pré-visualização</p>
                  <ul className="space-y-1 max-h-36 overflow-y-auto">
                    {previewParcelas.map((p) => (
                      <li
                        key={p.id}
                        className="flex items-center justify-between text-sm rounded-lg bg-muted/40 px-2.5 py-1.5"
                      >
                        <span>
                          {p.numero}/{previewParcelas.length} · {formatCompetenciaLabel(p.competencia)}
                        </span>
                        <span className="font-medium tabular-nums">{formatCurrency(p.valor)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {editando && (
                <p className="text-[11px] text-muted-foreground">
                  Para alterar parcelas, remova o parcelamento na previsão do mês e crie de novo.
                </p>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Centro de custo</Label>
            <FolhaCentroCustoSelect
              centros={centrosCustoRegistros}
              value={form.centro_custo || ''}
              valueId={form.centro_custo_id || ''}
              onValueChange={(centro) =>
                setForm((f) => ({
                  ...f,
                  centro_custo: centro?.nome || '',
                  centro_custo_id: centro?.id || '',
                }))
              }
              onCentrosChange={onCentrosChange}
              placeholder="Escolher centro de custo"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="serie-valor">
                {modoParcelada ? 'Valor total (R$)' : 'Valor previsto (R$)'}
              </Label>
              <Input
                id="serie-valor"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                value={form.valor_previsto}
                onChange={(e) => setForm((f) => ({ ...f, valor_previsto: e.target.value }))}
                className="h-11"
                required
              />
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="serie-dia">Dia vencimento</Label>
              <Input
                id="serie-dia"
                type="number"
                inputMode="numeric"
                min="1"
                max="31"
                value={form.dia_vencimento}
                onChange={(e) => setForm((f) => ({ ...f, dia_vencimento: e.target.value }))}
                className="h-11"
              />
            </div>
          </div>

          {editando && competenciaMes && !modoParcelada && (
            <div className="space-y-2 rounded-xl border border-border/50 bg-muted/20 p-3">
              <Label>Como aplicar as alterações</Label>
              <p className="text-[11px] text-muted-foreground leading-snug">
                Referência: {formatCompetenciaLabel(competenciaMes)}. Pagamentos já feitos não são
                apagados.
              </p>
              <div className="flex flex-col gap-2">
                {[
                  ESCOPO_EDICAO_SERIE.SOMENTE_MES,
                  ESCOPO_EDICAO_SERIE.MES_E_FUTURAS,
                  ESCOPO_EDICAO_SERIE.FUTURAS_NAO_PAGAS,
                  ESCOPO_EDICAO_SERIE.TODA_SERIE_ABERTAS,
                ].map((id) => (
                  <label
                    key={id}
                    className={cn(
                      'flex items-start gap-2 rounded-lg border border-border/50 px-3 py-2.5 cursor-pointer text-sm',
                      escopoEdicao === id && 'border-primary bg-primary/5',
                    )}
                  >
                    <input
                      type="radio"
                      name="escopo-edicao-serie"
                      className="mt-1"
                      checked={escopoEdicao === id}
                      onChange={() => setEscopoEdicao(id)}
                    />
                    <span>{ESCOPO_EDICAO_SERIE_LABELS[id]}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {editando && onExcluir && (
            <Button
              type="button"
              variant="outline"
              className="w-full gap-2 h-11 text-destructive border-destructive/30 hover:bg-destructive/10"
              disabled={saving || removendoExclusao}
              onClick={() => onExcluir(serie)}
            >
              <Trash2 className="h-4 w-4" />
              {removendoExclusao ? 'A excluir…' : 'Excluir conta'}
            </Button>
          )}

          <DialogFooter className="gap-2 pt-1 flex-col-reverse sm:flex-row">
            <Button type="button" variant="outline" className="w-full sm:w-auto h-11" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              type="submit"
              className="w-full sm:w-auto h-11"
              disabled={
                saving ||
                removendoExclusao ||
                !form.nome.trim() ||
                !form.categoria_id ||
                (modoParcelada && !editando && previewParcelas.length < 2)
              }
            >
              {saving ? 'Salvando…' : 'Salvar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

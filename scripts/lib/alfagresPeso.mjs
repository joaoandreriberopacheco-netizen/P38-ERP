/**
 * Peso Alfagrês — espessura da ficha de embalagem (PDF).
 * kg/m² ≈ 2,4 × espessura (mm) — cerâmica BIIb ~2,4 t/m³.
 */
export const ALFAGRES_DENSIDADE_KG_M2_POR_MM = 2.4;

export function kgPorM2FromEspessuraMm(espessura_mm) {
  const e = Number(espessura_mm);
  if (!Number.isFinite(e) || e <= 0) return null;
  return Math.round(ALFAGRES_DENSIDADE_KG_M2_POR_MM * e * 10) / 10;
}
#!/usr/bin/env python3
"""Gera JSON da Tabela Comercial Exportadora (Cejatel grupo). Requer: pip install xlrd"""
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

import xlrd

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_XLS = ROOT / "files/cejatel/tabela-comercial-exportadora-2024-02.xls"
OUT_JSON = ROOT / "files/cejatel/tabela-exportadora-comercial.json"

SHEET_MARCA = {
    "Premier": "Premier",
    "Cejatel": "Cejatel",
    "Raffinato": "Raffinato HD",
    "Raffinato Prime": "Raffinato Prime",
}


def norm_fmt(raw: str) -> str:
    s = str(raw or "").lower().replace("×", "x").replace(",", ".")
    m = re.search(r"(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)", s)
    if not m:
        return ""
    return f"{m.group(1)}x{m.group(2)}"


def parse_preco(cell) -> float | None:
    if isinstance(cell, (int, float)) and cell > 0:
        return round(float(cell), 4)
    s = str(cell or "").strip()
    if not s:
        return None
    m = re.search(r"(\d+[,.]\d+)\s*r\$/m2", s, re.I)
    if m:
        return round(float(m.group(1).replace(",", ".")), 4)
    return None


def split_produtos(raw: str) -> list[str]:
    parts = re.split(r"\s*/\s*", str(raw or "").strip())
    out = []
    for p in parts:
        p = re.sub(r"\s+", " ", p).strip()
        if p and not re.match(r"^\d", p) and "m²" not in p.lower() and "m2" not in p.lower():
            out.append(p)
    return out


def parse_sheet(sh, marca: str) -> tuple[list, list]:
    linhas = []
    segmentos = {}
    formato = ""
    textura = ""
    for r in range(sh.nrows):
        v0 = str(sh.cell_value(r, 0)).strip()
        v1 = str(sh.cell_value(r, 1)).strip()
        v2 = str(sh.cell_value(r, 2)).strip()
        preco = parse_preco(sh.cell_value(r, 4))
        if v0.upper().startswith("TABELA DE"):
            continue
        if v0.upper() in ("FORMATO", "PACKING") or v1.upper() in ("TEXTURA", "TIPOLOGIA"):
            continue
        if v0.upper().startswith("PACKING"):
            break
        fmt_try = norm_fmt(v0)
        if fmt_try:
            formato = fmt_try
        if v1 and v1.upper() not in ("", "PALLET"):
            textura = v1.strip()
        if not formato or not textura or not preco:
            continue
        produtos = split_produtos(v2)
        if not produtos:
            seg_key = (marca, formato, textura.upper())
            if seg_key not in segmentos:
                segmentos[seg_key] = preco
            continue
        for nome in produtos:
            linhas.append(
                {
                    "marca": marca,
                    "formato": formato,
                    "textura": textura,
                    "produto": nome,
                    "preco_m2_tabela": preco,
                }
            )
        seg_key = (marca, formato, textura.upper())
        if seg_key not in segmentos:
            segmentos[seg_key] = preco

    seg_list = [
        {
            "marca": m,
            "formato": f,
            "textura": t,
            "preco_m2_tabela": p,
        }
        for (m, f, t), p in sorted(segmentos.items())
    ]
    return linhas, seg_list


def main():
    xls = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_XLS
    wb = xlrd.open_workbook(str(xls))
    all_linhas = []
    all_seg = []
    for sheet_name, marca in SHEET_MARCA.items():
        if sheet_name not in wb.sheet_names():
            continue
        linhas, seg = parse_sheet(wb.sheet_by_name(sheet_name), marca)
        all_linhas.extend(linhas)
        all_seg.extend(seg)

    payload = {
        "geradoEm": datetime.now(timezone.utc).isoformat(),
        "fonte": str(xls.relative_to(ROOT)) if xls.is_relative_to(ROOT) else str(xls),
        "vigencia": "2024-02-01",
        "markupCatalogoPct": 16.25,
        "linhas": all_linhas,
        "segmentos": all_seg,
    }
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"ok": True, "linhas": len(all_linhas), "segmentos": len(all_seg), "out": str(OUT_JSON)}, indent=2))


if __name__ == "__main__":
    main()
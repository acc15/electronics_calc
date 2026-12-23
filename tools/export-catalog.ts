// Reads ../catalog/catalog.xlsx (sheet "Resistors") into src/lib/catalog.json.
// Run by hand (bun run catalog) or automatically by the dev server (see vite.config.ts).
import * as XLSX from "@e965/xlsx";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

// field names double as header substrings — port of parse_workbook from reference/resistors/resistors.py
const FIELDS = ["resistance", "power", "type", "accuracy", "shipment"] as const;
type Field = (typeof FIELDS)[number];

interface ResistorRow {
  row: number;
  resistance: number;
  power: number;
  type: string;
  accuracy: number;
  shipment: string;
}

const xlsxPath = path.resolve(import.meta.dir, "../../catalog/catalog.xlsx");
const outPath = path.resolve(import.meta.dir, "../src/lib/catalog.json");

// XLSX.readFile's fs shim misbehaves under bun — read the bytes ourselves
const wb = XLSX.read(readFileSync(xlsxPath), { type: "buffer" });
const sheet = wb.Sheets["Resistors"];
if (!sheet) {
  throw new Error(`sheet "Resistors" not found in ${xlsxPath}`);
}
const range = XLSX.utils.decode_range(sheet["!ref"]);

// map column → field by header substring (survives column reordering)
const colMap = new Map<number, Field>();
for (let c = range.s.c; c <= range.e.c; c++) {
  const header = String(sheet[XLSX.utils.encode_cell({ r: 0, c })]?.v ?? "").toLowerCase();
  if (!header) continue;
  const field = FIELDS.find((f) => header.includes(f));
  if (field) colMap.set(c, field);
}

const resistors: ResistorRow[] = [];
for (let r = 1; r <= range.e.r; r++) {
  const cells: Partial<Record<Field, number | string>> = {};
  for (const [c, field] of colMap) {
    const value = sheet[XLSX.utils.encode_cell({ r, c })]?.v;
    if (value !== undefined) cells[field] = typeof value === "number" ? value : String(value);
  }
  const resistance = Number(cells.resistance);
  // skip empty/formula-only rows — resistance must be a finite number
  if (!Number.isFinite(resistance)) continue;
  resistors.push({
    row: r + 1, // sheet row number, same as the python original
    resistance,
    power: Number(cells.power),
    type: String(cells.type ?? ""),
    accuracy: Number(cells.accuracy),
    shipment: String(cells.shipment ?? ""),
  });
}

if (resistors.length === 0) {
  if (existsSync(outPath)) {
    console.warn("[catalog] parsed 0 rows — keeping the previous catalog.json");
  } else {
    throw new Error("[catalog] parsed 0 rows and no previous catalog.json exists");
  }
} else {
  // one row per line — compact and still diffable
  const json = "[\n" + resistors.map((r) => `  ${JSON.stringify(r)}`).join(",\n") + "\n]\n";
  writeFileSync(outPath, json);
  console.log(`[catalog] ${resistors.length} resistors → ${path.relative(process.cwd(), outPath)}`);
}

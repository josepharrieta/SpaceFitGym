// Conversión del CSV exportado del Excel a filas de `clientes`. Lógica pura: la usa scripts/importar-clientes.ts.
import { normalizar, soloDigitos } from './reglas';
import type { Metodo, Plan } from './tipos';

export type FilaImportada = {
  nombre: string; telefono: string | null; plan: Plan; metodo_pago: Metodo;
  fecha_pago: string | null; fecha_vencimiento: string | null; combo: string | null; activo: boolean;
};
export type ResultadoImportacion = { filas: FilaImportada[]; avisos: string[]; errores: string[] };

/** CSV con comillas, saltos de línea dentro de comillas y separador `,`, `;` o tabulador (Excel en español usa `;`). */
export function parseCsv(texto: string): string[][] {
  const t = texto.replace(/^﻿/, '');
  const primera = t.split(/\r?\n/, 1)[0] ?? '';
  const sep = [';', '\t', ','].map((s) => [s, primera.split(s).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const filas: string[][] = [];
  let fila: string[] = [];
  let celda = '';
  let entre = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (entre) {
      if (ch === '"') { if (t[i + 1] === '"') { celda += '"'; i++; } else entre = false; }
      else celda += ch;
    } else if (ch === '"') entre = true;
    else if (ch === sep) { fila.push(celda); celda = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && t[i + 1] === '\n') i++;
      fila.push(celda); filas.push(fila); fila = []; celda = '';
    } else celda += ch;
  }
  if (celda !== '' || fila.length) { fila.push(celda); filas.push(fila); }
  return filas;
}

/** «18/11/2026» o «2026-11-18» → «2026-11-18». Fechas imposibles (31/02) → null. */
export function fechaCsvAIso(valor: string): string | null {
  const v = valor.trim().split(/\s+/)[0];
  if (!v) return null;
  let y: number, m: number, d: number;
  const dmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{2}|\d{4})$/.exec(v);
  const ymd = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(v);
  if (dmy) { d = +dmy[1]; m = +dmy[2]; y = +dmy[3] < 100 ? 2000 + +dmy[3] : +dmy[3]; }
  else if (ymd) { y = +ymd[1]; m = +ymd[2]; d = +ymd[3]; }
  else return null;
  const f = new Date(Date.UTC(y, m - 1, d));
  if (f.getUTCFullYear() !== y || f.getUTCMonth() !== m - 1 || f.getUTCDate() !== d) return null;
  return f.toISOString().slice(0, 10);
}

const plan = (v: string): Plan | null => { const n = normalizar(v).trim(); return n.startsWith('mensu') ? 'Mensualidad' : n.startsWith('quincen') ? 'Quincena' : null; };
const metodo = (v: string): Metodo | null => {
  const n = normalizar(v).trim();
  return n === 'sinpe' ? 'Sinpe' : n === 'efectivo' ? 'Efectivo' : n === 'tarjeta' ? 'Tarjeta' : n.startsWith('transfer') ? 'Transferencia' : null;
};

const COLUMNAS: Record<string, string> = {
  nombre: 'nombre', telefono: 'telefono', 'fecha de pago': 'pago', 'fecha de vencimiento': 'venc', plan: 'plan',
  'metodo de pago': 'metodo', estado: 'estado', combos: 'combo', combo: 'combo',
};

export function importarCsv(texto: string): ResultadoImportacion {
  const filas: FilaImportada[] = [];
  const avisos: string[] = [];
  const errores: string[] = [];
  const tabla = parseCsv(texto);
  if (tabla.length === 0) return { filas, avisos, errores: ['El archivo está vacío.'] };

  const idx: Record<string, number> = {};
  tabla[0].forEach((h, i) => { const k = COLUMNAS[normalizar(h).trim()]; if (k && !(k in idx)) idx[k] = i; });
  if (!('nombre' in idx)) return { filas, avisos, errores: ['No se encontró la columna «Nombre» en la primera fila del archivo.'] };
  const faltan = ['telefono', 'pago', 'venc', 'plan', 'metodo', 'estado', 'combo'].filter((k) => !(k in idx));
  if (faltan.length) avisos.push(`Columnas no encontradas (se dejarán vacías): ${faltan.join(', ')}.`);

  const vistos = new Set<string>();
  tabla.slice(1).forEach((celdas, i) => {
    if (celdas.every((c) => !c.trim())) return; // fila en blanco
    const n = i + 2; // número de fila tal como se ve en Excel (la 1 es el encabezado)
    const v = (k: string) => (k in idx ? (celdas[idx[k]] ?? '').trim() : '');
    const nombre = v('nombre');
    if (!nombre) { errores.push(`Fila ${n}: no tiene nombre, se omite.`); return; }

    const p = plan(v('plan'));
    if (!p) avisos.push(`Fila ${n} (${nombre}): plan «${v('plan')}» no reconocido, se usa Mensualidad.`);
    const m = metodo(v('metodo'));
    if (!m) avisos.push(`Fila ${n} (${nombre}): método de pago «${v('metodo')}» no reconocido, se usa Sinpe.`);
    const fecha = (k: string, etiqueta: string) => {
      const iso = fechaCsvAIso(v(k));
      if (v(k) && !iso) avisos.push(`Fila ${n} (${nombre}): ${etiqueta} «${v(k)}» no es una fecha válida (d/m/aaaa), queda vacía.`);
      return iso;
    };
    const estado = normalizar(v('estado')).trim();
    const inactivo = ['inactivo', 'inactiva', 'baja', 'retirado', 'retirada'].includes(estado);
    if (estado && !inactivo && estado !== 'activo' && estado !== 'activa') avisos.push(`Fila ${n} (${nombre}): estado «${v('estado')}» no reconocido, queda Activo.`);

    const fila: FilaImportada = {
      nombre, telefono: soloDigitos(v('telefono')) || null, plan: p ?? 'Mensualidad', metodo_pago: m ?? 'Sinpe',
      fecha_pago: fecha('pago', 'fecha de pago'), fecha_vencimiento: fecha('venc', 'fecha de vencimiento'), combo: v('combo') || null, activo: !inactivo,
    };
    const clave = claveCliente(fila);
    if (vistos.has(clave)) { avisos.push(`Fila ${n} (${nombre}): repetida en el archivo, se omite.`); return; }
    vistos.add(clave);
    filas.push(fila);
  });
  return { filas, avisos, errores };
}

/** Nombre + teléfono, sin tildes ni mayúsculas: sirve para detectar repetidos. */
export const claveCliente = (c: { nombre: string; telefono: string | null }) => `${normalizar(c.nombre).trim().replace(/\s+/g, ' ')}|${soloDigitos(c.telefono)}`;

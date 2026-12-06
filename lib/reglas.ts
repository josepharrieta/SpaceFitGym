// Reglas de negocio puras (sin React ni Supabase). Se prueban en reglas.test.ts.

export const DOMINIO_USUARIOS = 'spacefitgym.cr';

/** «maria» → «maria@spacefitgym.cr». Si ya trae @, se deja igual. */
export function usuarioAEmail(usuario: string): string {
  const u = usuario.trim().toLowerCase();
  return u.includes('@') ? u : `${u}@${DOMINIO_USUARIOS}`;
}

/** «maria@spacefitgym.cr» → «maria». */
export function nombreDeUsuario(email: string | null | undefined): string {
  const e = (email ?? '').trim();
  return e.split('@')[0] || 'Recepción';
}

// ---------- Fechas en America/Costa_Rica (UTC-6, sin horario de verano) ----------
export const ZONA = 'America/Costa_Rica';

/** «Hoy» y «ahora» en Costa Rica, sin importar la zona del servidor o del navegador. */
export function ahoraCR(d: Date = new Date()): { fecha: string; minutos: number } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(d).map((x) => [x.type, x.value]),
  );
  return { fecha: `${p.year}-${p.month}-${p.day}`, minutos: Number(p.hour) * 60 + Number(p.minute) };
}

export function saludo(minutos: number): string {
  const h = Math.floor(minutos / 60);
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
}

/** «2026-12-06» → «Domingo, 6 de diciembre de 2026». */
export function fechaLarga(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return '';
  const txt = new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString('es-CR', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return txt.charAt(0).toUpperCase() + txt.slice(1);
}

// ---------- Clientes: vencimientos y estados ----------
import type { Cliente, Plan } from './tipos';

const MS_DIA = 86_400_000;

function utc(iso: string | null | undefined): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  return m ? Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}
const aIso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Días entre «hoy» y el vencimiento (negativo = ya pasó). null si no hay fecha. */
export function diasRestantes(venc: string | null | undefined, hoy: string): number | null {
  const v = utc(venc);
  const h = utc(hoy);
  return v === null || h === null ? null : Math.round((v - h) / MS_DIA);
}

/** Mensualidad: +1 mes ajustando a fin de mes (31 ene → 28 feb). Quincena: +15 días. */
export function calcularVencimiento(fechaPago: string | null | undefined, plan: Plan): string {
  const t = utc(fechaPago);
  if (t === null) return '';
  if (plan === 'Quincena') return aIso(t + 15 * MS_DIA);
  const d = new Date(t);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth();
  const ultimoDiaDelMesSiguiente = new Date(Date.UTC(y, m + 2, 0)).getUTCDate();
  return aIso(Date.UTC(y, m + 1, Math.min(d.getUTCDate(), ultimoDiaDelMesSiguiente)));
}

/** «2026-12-18» → «18/12/2026». */
export function formatoFecha(iso: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  return m ? `${m[3]}/${m[2]}/${m[1]}` : 'Sin fecha';
}

export function soloDigitos(t: string | null | undefined): string {
  return String(t ?? '').replace(/\D/g, '');
}

export function telefonoFmt(tel: string | null | undefined): string {
  const d = soloDigitos(tel);
  return d.length === 8 ? `${d.slice(0, 4)} ${d.slice(4)}` : tel || 'Sin teléfono';
}

/** Minúsculas y sin tildes, para buscar. */
export function normalizar(t: string | null | undefined): string {
  return String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export type EstadoKey = 'inactivo' | 'sinfecha' | 'moroso' | 'hoy' | 'proximo' | 'aviso' | 'aldia';
export type Estado = { key: EstadoKey; label: string; cls: string; days: number | null };

const dias = (n: number) => `${n} ${n === 1 ? 'día' : 'días'}`;

/** >5 al día · 4-5 aviso · 1-3 próximo · 0 vence hoy · <0 moroso. */
export function estadoPago(c: Pick<Cliente, 'activo' | 'fecha_vencimiento'>, hoy: string): Estado {
  if (!c.activo) return { key: 'inactivo', label: 'Inactivo', cls: 'c-gray', days: null };
  const d = diasRestantes(c.fecha_vencimiento, hoy);
  if (d === null) return { key: 'sinfecha', label: 'Sin fecha de pago', cls: 'c-gray', days: null };
  if (d < 0) return { key: 'moroso', label: `Moroso · ${dias(-d)}`, cls: 'c-mor', days: d };
  if (d === 0) return { key: 'hoy', label: 'Vence hoy', cls: 'c-hoy', days: 0 };
  if (d <= 3) return { key: 'proximo', label: `Próximo · ${dias(d)}`, cls: 'c-prox', days: d };
  if (d <= 5) return { key: 'aviso', label: `Aviso · ${d} días`, cls: 'c-aviso', days: d };
  return { key: 'aldia', label: `Al día · ${d} días`, cls: 'c-ok', days: d };
}

export function waLink(c: Pick<Cliente, 'nombre' | 'plan' | 'fecha_vencimiento' | 'telefono'>, st: Estado): string {
  const primero = c.nombre.split(' ')[0];
  const plan = c.plan === 'Quincena' ? 'quincena' : 'mensualidad';
  const f = formatoFecha(c.fecha_vencimiento);
  const saludo = `Hola ${primero}, le saludamos de SpaceFit Gym. `;
  const msg =
    st.key === 'moroso' ? `${saludo}Le recordamos que su ${plan} venció el ${f}. ¡Le esperamos para ponerse al día!`
    : st.key === 'hoy' ? `${saludo}Le recordamos que su ${plan} vence hoy (${f}). ¡Gracias por entrenar con nosotros!`
    : `${saludo}Le recordamos que su ${plan} vence el ${f} (en ${dias(st.days ?? 0)}). ¡Gracias por entrenar con nosotros!`;
  const d = soloDigitos(c.telefono);
  return `https://wa.me/${d.length === 8 ? '506' + d : d}?text=${encodeURIComponent(msg)}`;
}

export type FilaCliente = { c: Cliente; st: Estado; busqueda: string };

/** Clientes con su estado, en el orden de la tabla: urgentes primero, luego «sin fecha», al final inactivos. */
export function filasClientes(clientes: Cliente[], hoy: string): FilaCliente[] {
  const peso = (k: EstadoKey) => (k === 'inactivo' ? 2 : k === 'sinfecha' ? 1 : 0);
  return clientes
    .map((c) => ({ c, st: estadoPago(c, hoy), busqueda: normalizar(`${c.nombre} ${soloDigitos(c.telefono)} ${c.combo ?? ''}`) }))
    .sort((a, b) => peso(a.st.key) - peso(b.st.key) || (a.st.days ?? 0) - (b.st.days ?? 0) || a.c.nombre.localeCompare(b.c.nombre, 'es'));
}

// ---------- Citas: bloques de 30 min, de 5:00 a. m. a 10:00 p. m. ----------
import type { Cita } from './tipos';

const dos = (n: number) => String(n).padStart(2, '0');

/** «05:00», «05:30» … «21:30» (34 bloques; el último termina a las 10:00 p. m.). */
export const HORAS: string[] = Array.from({ length: 34 }, (_, i) => `${dos(5 + Math.floor(i / 2))}:${i % 2 ? '30' : '00'}`);

export function minutosDe(hm: string): number {
  const [h, m] = hm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** «18:30» → «6:30 p. m.». */
export function hora12(hm: string): string {
  const m = minutosDe(hm);
  const h = Math.floor(m / 60);
  return `${h % 12 || 12}:${dos(m % 60)}${h < 12 ? ' a. m.' : ' p. m.'}`;
}

export function masMedia(hm: string): string {
  const t = minutosDe(hm) + 30;
  return `${dos(Math.floor(t / 60))}:${dos(t % 60)}`;
}

export function desplazarDia(iso: string, n: number): string {
  const t = utc(iso);
  return t === null ? iso : aIso(t + n * MS_DIA);
}

export type Bloque = { hm: string; cita: Cita | null; pasada: boolean; ahora: boolean };

/** Los 34 bloques de un día, con su cita (si hay), y si ya pasó o es «ahora». */
export function bloquesDelDia(citas: Cita[], fecha: string, hoy: string, minutosAhora: number): Bloque[] {
  const diff = diasRestantes(fecha, hoy);
  return HORAS.map((hm) => {
    const m = minutosDe(hm);
    return {
      hm,
      cita: citas.find((c) => c.fecha === fecha && c.hora === hm) ?? null,
      pasada: diff !== null && (diff < 0 || (diff === 0 && m + 30 <= minutosAhora)),
      ahora: diff === 0 && minutosAhora >= m && minutosAhora < m + 30,
    };
  });
}

export const TRAMOS = [
  { titulo: 'Mañana', rango: '5:00 a. m. a 12:00 p. m.', desde: 0, hasta: 12 * 60 },
  { titulo: 'Tarde', rango: '12:00 p. m. a 6:00 p. m.', desde: 12 * 60, hasta: 18 * 60 },
  { titulo: 'Noche', rango: '6:00 p. m. a 10:00 p. m.', desde: 18 * 60, hasta: 24 * 60 },
];

// ---------- Inventario ----------
import type { Producto } from './tipos';

/** ₡32 000 */
export function colones(n: number | null | undefined): string {
  return '₡' + Math.round(Number(n) || 0).toLocaleString('es-CR');
}

export type EstadoStock = { label: 'Agotado' | 'Stock bajo' | 'Disponible'; cls: string; orden: 0 | 1 | 2 };

/** stock 0 → Agotado; stock ≤ mínimo → Stock bajo; si no, Disponible. */
export function estadoStock(p: Pick<Producto, 'stock' | 'stock_minimo'>): EstadoStock {
  if (p.stock <= 0) return { label: 'Agotado', cls: 'c-mor', orden: 0 };
  if (p.stock <= p.stock_minimo) return { label: 'Stock bajo', cls: 'c-prox', orden: 1 };
  return { label: 'Disponible', cls: 'c-ok', orden: 2 };
}

export function resumenInventario(ps: Producto[]) {
  return {
    total: ps.length,
    unidades: ps.reduce((a, p) => a + p.stock, 0),
    valor: ps.reduce((a, p) => a + p.stock * p.precio, 0),
    bajos: ps.filter((p) => estadoStock(p).orden < 2).length,
  };
}

/** Productos bajos o agotados: primero los agotados, luego los de menos stock. */
export function productosBajos(ps: Producto[], max = 6): Producto[] {
  return ps.filter((p) => estadoStock(p).orden < 2).sort((a, b) => estadoStock(a).orden - estadoStock(b).orden || a.stock - b.stock).slice(0, max);
}

// ---------- Panel principal ----------
export function resumenClientes(filas: FilaCliente[]) {
  const n = (...ks: EstadoKey[]) => filas.filter((r) => ks.includes(r.st.key)).length;
  const activos = filas.filter((r) => r.st.key !== 'inactivo');
  return {
    activos: activos.length, aldia: n('aldia'), porvencer: n('aviso', 'proximo'), hoy: n('hoy'), moroso: n('moroso'),
    mensual: activos.filter((r) => r.c.plan === 'Mensualidad').length, quincena: activos.filter((r) => r.c.plan === 'Quincena').length,
  };
}

/** «Requieren atención»: morosos, vencen hoy, próximos y avisos (hasta 8), en ese orden. */
export function requierenAtencion(filas: FilaCliente[], max = 8): FilaCliente[] {
  return filas.filter((r) => ['moroso', 'hoy', 'proximo', 'aviso'].includes(r.st.key)).slice(0, max);
}

// ---------- Tiempo real ----------
/** ¿El registro que llega es igual o más nuevo que el que ya tenemos? Evita que un evento atrasado pise un cambio reciente. */
export function esMasReciente(nuevo: { updated_at: string }, actual: { updated_at: string }): boolean {
  const a = Date.parse(nuevo.updated_at);
  const b = Date.parse(actual.updated_at);
  return Number.isNaN(a) || Number.isNaN(b) || a >= b;
}

// ---------- Usuarios del personal ----------
/** Usuario sin @: 3 a 30 caracteres, minúsculas, números, punto, guion o guion bajo. */
export function validarUsuario(usuario: string): string | null {
  const u = usuario.trim().toLowerCase();
  if (!u) return 'Escriba el nombre de usuario.';
  if (u.includes('@')) return 'Escriba solo el usuario, sin @.';
  if (!/^[a-z0-9._-]{3,30}$/.test(u)) return 'El usuario debe tener de 3 a 30 caracteres: letras sin tilde, números, punto, guion o guion bajo.';
  return null;
}

export function validarContrasena(clave: string): string | null {
  if (clave.length < 8) return 'La contraseña debe tener al menos 8 caracteres.';
  if (new TextEncoder().encode(clave).length > 72) return 'La contraseña es demasiado larga (máximo 72 caracteres).';
  return null;
}

/** No se puede eliminar la propia cuenta ni al último administrador (nadie podría volver a administrar usuarios). */
export function errorAlEliminarUsuario(o: { idObjetivo: string; idYo: string; objetivoEsAdmin: boolean; totalAdmins: number }): string | null {
  if (o.idObjetivo === o.idYo) return 'No puede eliminar su propia cuenta.';
  if (o.objetivoEsAdmin && o.totalAdmins <= 1) return 'No se puede eliminar al último administrador.';
  return null;
}

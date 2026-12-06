/**
 * Importa los clientes del Excel (exportado a CSV) a Supabase.
 *
 *   npm run importar -- clientes.csv --dry-run     ← solo muestra lo que se insertaría
 *   npm run importar -- clientes.csv               ← inserta de verdad
 *
 * El modo real inicia sesión con una cuenta del personal (no usa la service_role):
 * defina IMPORT_USUARIO e IMPORT_CLAVE en la terminal antes de correrlo (ver README).
 */
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { claveCliente, importarCsv, type FilaImportada } from '../lib/importar';
import { usuarioAEmail } from '../lib/reglas';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const archivo = args.find((a) => !a.startsWith('--'));
const salir = (msg: string): never => { console.error(`\n✖ ${msg}\n`); process.exit(1); };

if (!archivo) salir('Falta el archivo. Uso: npm run importar -- clientes.csv [--dry-run]');

function leer(ruta: string): string {
  let buf: Buffer;
  try { buf = readFileSync(ruta); } catch { return salir(`No se pudo leer «${ruta}». Revise la ruta.`); }
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); } // «CSV UTF-8» de Excel
  catch { return new TextDecoder('windows-1252').decode(buf); } // «CSV» normal de Excel en Windows
}

const { filas, avisos, errores } = importarCsv(leer(archivo!));

console.log(`\nArchivo: ${archivo}`);
console.log(`Filas válidas: ${filas.length} · Avisos: ${avisos.length} · Omitidas: ${errores.length}`);
if (errores.length) console.log('\nOmitidas:\n' + errores.map((e) => '  - ' + e).join('\n'));
if (avisos.length) console.log('\nAvisos:\n' + avisos.map((a) => '  - ' + a).join('\n'));
if (filas.length === 0) salir('No hay filas para importar.');

const vista = (f: FilaImportada) => ({
  Nombre: f.nombre, Teléfono: f.telefono ?? '', Pago: f.fecha_pago ?? '', Vence: f.fecha_vencimiento ?? '', Plan: f.plan,
  Método: f.metodo_pago, Activo: f.activo ? 'Sí' : 'No', Combo: f.combo ?? '',
});
console.log(`\n${dryRun ? 'Se insertarían' : 'A insertar'} (${Math.min(filas.length, 20)} de ${filas.length}):`);
console.table(filas.slice(0, 20).map(vista));

if (dryRun) {
  console.log('Modo de prueba (--dry-run): no se insertó nada.\n');
  process.exit(0);
}

async function importar() {
  const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: key, IMPORT_USUARIO: usuario, IMPORT_CLAVE: clave } = process.env;
  if (!url || !key) salir('Faltan NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY (archivo .env.local).');
  if (!usuario || !clave) salir('Defina IMPORT_USUARIO e IMPORT_CLAVE con una cuenta del personal. Vea el README.');

  const supabase = createClient(url!, key!, { auth: { persistSession: false } });
  const { error: errLogin } = await supabase.auth.signInWithPassword({ email: usuarioAEmail(usuario!), password: clave! });
  if (errLogin) salir('No se pudo iniciar sesión: usuario o contraseña incorrectos.');

  // Evita duplicar si el script se corre dos veces: se omiten los que ya existen (mismo nombre y teléfono).
  const { data: existentes, error: errLeer } = await supabase.from('clientes').select('nombre, telefono');
  if (errLeer) salir(`No se pudieron leer los clientes actuales: ${errLeer.message}`);
  const ya = new Set((existentes ?? []).map(claveCliente));
  const nuevos = filas.filter((f) => !ya.has(claveCliente(f)));
  if (filas.length - nuevos.length) console.log(`Ya existían ${filas.length - nuevos.length} cliente(s) con el mismo nombre y teléfono: se omiten.`);
  if (nuevos.length === 0) { console.log('No hay clientes nuevos que insertar.\n'); process.exit(0); }

  // Un solo insert: o entran todos o no entra ninguno.
  const { error } = await supabase.from('clientes').insert(nuevos);
  if (error) salir(`No se insertó nada. Error de Supabase: ${error.message}`);
  console.log(`✔ Se importaron ${nuevos.length} cliente(s).\n`);
}

importar().catch((e) => salir(`Error inesperado: ${e instanceof Error ? e.message : String(e)}`));

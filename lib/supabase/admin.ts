// SOLO SERVIDOR (rutas /api). Usa SUPABASE_SECRET_KEY, que nunca debe tener el prefijo NEXT_PUBLIC ni llegar al navegador.
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { nombreDeUsuario } from '../reglas';
import type { UsuarioDto } from '../tipos';

const sinSesion = { auth: { persistSession: false, autoRefreshToken: false } };

export const error = (status: number, mensaje: string) => Response.json({ error: mensaje }, { status });
export { esAdmin } from './admin-cliente';
import { esAdmin } from './admin-cliente';

export const aDto = (u: User): UsuarioDto => ({
  id: u.id, usuario: nombreDeUsuario(u.email), admin: esAdmin(u), creado: u.created_at, ultimoAcceso: u.last_sign_in_at ?? null,
});

/** Todas las cuentas (el personal de un gimnasio son pocas; 200 sobran). */
export async function listarCuentas(admin: SupabaseClient): Promise<User[]> {
  const { data, error: e } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (e) throw e;
  return data.users;
}

/**
 * Comprueba que quien llama tiene sesión y es administrador (app_metadata.rol = 'admin',
 * que el propio usuario no puede modificar). Devuelve el cliente con privilegios, o la respuesta de error.
 */
export async function exigirAdmin(request: Request): Promise<{ admin: SupabaseClient; yo: User } | Response> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const secreta = process.env.SUPABASE_SECRET_KEY;
  if (!url || !anon) return error(500, 'Falta configurar Supabase en el servidor.');
  if (!secreta) return error(503, 'La administración de usuarios no está configurada en el servidor (falta SUPABASE_SECRET_KEY).');

  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return error(401, 'Inicie sesión de nuevo.');
  const { data, error: e } = await createClient(url, anon, sinSesion).auth.getUser(token); // valida el token con Supabase
  if (e || !data.user) return error(401, 'Su sesión venció. Inicie sesión de nuevo.');
  if (!esAdmin(data.user)) return error(403, 'Solo un administrador puede gestionar usuarios.');
  return { admin: createClient(url, secreta, sinSesion), yo: data.user };
}

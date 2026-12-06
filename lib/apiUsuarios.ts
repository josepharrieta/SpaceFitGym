import type { SupabaseClient } from '@supabase/supabase-js';

export type RespuestaApi<T> = { ok: true; datos: T } | { ok: false; error: string };

/** Llama a /api/usuarios con el token de la sesión; el servidor comprueba que sea administrador. */
export async function llamarApi<T>(supabase: SupabaseClient, metodo: 'GET' | 'POST' | 'PATCH' | 'DELETE', ruta: string, cuerpo?: object): Promise<RespuestaApi<T>> {
  const generico = 'No se pudo completar la acción. Revise su conexión e intente de nuevo.';
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return { ok: false, error: 'Su sesión venció. Inicie sesión de nuevo.' };
    const res = await fetch(ruta, {
      method: metodo,
      headers: { Authorization: `Bearer ${token}`, ...(cuerpo ? { 'Content-Type': 'application/json' } : {}) },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
    const json = await res.json().catch(() => ({}));
    return res.ok ? { ok: true, datos: json as T } : { ok: false, error: typeof json.error === 'string' ? json.error : generico };
  } catch {
    return { ok: false, error: generico };
  }
}

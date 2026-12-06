import { aDto, error, esAdmin, exigirAdmin, listarCuentas } from '@/lib/supabase/admin';
import { errorAlEliminarUsuario, validarContrasena } from '@/lib/reglas';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Ctx = { params: Promise<{ id: string }> };

/** Cambia la contraseña de un usuario. */
export async function PATCH(request: Request, { params }: Ctx) {
  const r = await exigirAdmin(request);
  if (r instanceof Response) return r;
  const { id } = await params;
  if (!UUID.test(id)) return error(400, 'Usuario inválido.');

  let b: { contrasena?: unknown };
  try { b = await request.json(); } catch { return error(400, 'Solicitud inválida.'); }
  const malo = validarContrasena(String(b.contrasena ?? ''));
  if (malo) return error(400, malo);

  const { data, error: e } = await r.admin.auth.admin.updateUserById(id, { password: String(b.contrasena) });
  if (e || !data.user) {
    if (e?.status === 404 || e?.code === 'user_not_found') return error(404, 'Ese usuario ya no existe.');
    console.error('cambiar contraseña', e?.message);
    return error(500, 'No se pudo cambiar la contraseña. Intente de nuevo.');
  }
  return Response.json({ usuario: aDto(data.user) });
}

/** Elimina un usuario (no la propia cuenta ni al último administrador). */
export async function DELETE(request: Request, { params }: Ctx) {
  const r = await exigirAdmin(request);
  if (r instanceof Response) return r;
  const { id } = await params;
  if (!UUID.test(id)) return error(400, 'Usuario inválido.');

  let cuentas;
  try { cuentas = await listarCuentas(r.admin); } catch (e) { console.error('listar para eliminar', e instanceof Error ? e.message : e); return error(500, 'No se pudo eliminar el usuario. Intente de nuevo.'); }
  const objetivo = cuentas.find((u) => u.id === id);
  if (!objetivo) return error(404, 'Ese usuario ya no existe.');
  const malo = errorAlEliminarUsuario({ idObjetivo: id, idYo: r.yo.id, objetivoEsAdmin: esAdmin(objetivo), totalAdmins: cuentas.filter(esAdmin).length });
  if (malo) return error(409, malo);

  const { error: e } = await r.admin.auth.admin.deleteUser(id);
  if (e) { console.error('eliminar usuario', e.message); return error(500, 'No se pudo eliminar el usuario. Intente de nuevo.'); }
  return Response.json({ ok: true });
}

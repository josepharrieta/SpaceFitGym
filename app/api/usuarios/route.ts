import { aDto, error, exigirAdmin, listarCuentas } from '@/lib/supabase/admin';
import { usuarioAEmail, validarContrasena, validarUsuario } from '@/lib/reglas';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const r = await exigirAdmin(request);
  if (r instanceof Response) return r;
  try {
    const usuarios = (await listarCuentas(r.admin)).map(aDto).sort((a, b) => a.usuario.localeCompare(b.usuario, 'es'));
    return Response.json({ usuarios, yoId: r.yo.id });
  } catch (e) {
    console.error('listar usuarios', e instanceof Error ? e.message : e);
    return error(500, 'No se pudo cargar la lista de usuarios.');
  }
}

export async function POST(request: Request) {
  const r = await exigirAdmin(request);
  if (r instanceof Response) return r;

  let b: { usuario?: unknown; contrasena?: unknown; admin?: unknown };
  try { b = await request.json(); } catch { return error(400, 'Solicitud inválida.'); }
  const usuario = String(b.usuario ?? '');
  const contrasena = String(b.contrasena ?? '');
  const malo = validarUsuario(usuario) ?? validarContrasena(contrasena);
  if (malo) return error(400, malo);

  const { data, error: e } = await r.admin.auth.admin.createUser({
    email: usuarioAEmail(usuario), password: contrasena, email_confirm: true, app_metadata: b.admin === true ? { rol: 'admin' } : {},
  });
  if (e || !data.user) {
    if (e?.code === 'email_exists' || e?.status === 422) return error(409, 'Ese usuario ya existe.');
    console.error('crear usuario', e?.message); // nunca se registra la contraseña
    return error(500, 'No se pudo crear el usuario. Intente de nuevo.');
  }
  return Response.json({ usuario: aDto(data.user) }, { status: 201 });
}

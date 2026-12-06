'use client';

import type { SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useEffect, useState } from 'react';
import { ModalClave, ModalConfirmar, ModalUsuarioNuevo } from './Modales';
import { llamarApi } from '@/lib/apiUsuarios';
import { ahoraCR, formatoFecha, validarContrasena, validarUsuario } from '@/lib/reglas';
import type { UsuarioDto } from '@/lib/tipos';

type Modal = { tipo: 'nuevo' } | { tipo: 'clave'; u: UsuarioDto } | { tipo: 'eliminar'; u: UsuarioDto };
const fecha = (iso: string | null) => (iso ? formatoFecha(ahoraCR(new Date(iso)).fecha) : 'Nunca');

export default function Usuarios({ supabase, avisar }: { supabase: SupabaseClient; avisar: (m: string) => void }) {
  const [usuarios, setUsuarios] = useState<UsuarioDto[]>([]);
  const [yoId, setYoId] = useState('');
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [modal, setModal] = useState<Modal | null>(null);

  const cargar = useCallback(async () => {
    const r = await llamarApi<{ usuarios: UsuarioDto[]; yoId: string }>(supabase, 'GET', '/api/usuarios');
    if (r.ok) { setUsuarios(r.datos.usuarios); setYoId(r.datos.yoId); setErrorCarga(''); }
    else setErrorCarga(r.error);
    setCargando(false);
  }, [supabase]);
  useEffect(() => { void cargar(); }, [cargar]);

  /** Cada acción devuelve el mensaje de error (se muestra en el modal) o null si salió bien. */
  async function crear(usuario: string, clave: string, admin: boolean) {
    const malo = validarUsuario(usuario) ?? validarContrasena(clave);
    if (malo) return malo;
    const r = await llamarApi<{ usuario: UsuarioDto }>(supabase, 'POST', '/api/usuarios', { usuario, contrasena: clave, admin });
    if (!r.ok) return r.error;
    avisar(`Usuario creado: ${r.datos.usuario.usuario}`);
    await cargar();
    return null;
  }
  async function cambiarClave(u: UsuarioDto, clave: string) {
    const malo = validarContrasena(clave);
    if (malo) return malo;
    const r = await llamarApi(supabase, 'PATCH', `/api/usuarios/${u.id}`, { contrasena: clave });
    if (!r.ok) return r.error;
    avisar(`Contraseña actualizada: ${u.usuario}`);
    return null;
  }
  async function eliminar(u: UsuarioDto) {
    const r = await llamarApi(supabase, 'DELETE', `/api/usuarios/${u.id}`);
    if (!r.ok) { avisar(r.error); return false; }
    avisar('Usuario eliminado');
    await cargar();
    return true;
  }

  return (
    <>
      <section className="glass" style={{ padding: '18px 22px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <div>
          <h3 className="h-title" style={{ margin: 0, fontSize: 19, color: '#FFFFFF' }}>Usuarios del personal</h3>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#A9B3BE' }}>Cuentas que pueden entrar al sistema. Solo los administradores ven esta sección.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setModal({ tipo: 'nuevo' })}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          Nuevo usuario
        </button>
      </section>
      <section className="glass" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {cargando && <p style={{ margin: 0, fontSize: 14, color: '#A9B3BE' }}>Cargando usuarios…</p>}
        {errorCarga && <p className="err" role="alert" style={{ margin: 0 }}>{errorCarga}</p>}
        {usuarios.map((u) => (
          <div key={u.id} className="row-item">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0, flex: '1 1 220px' }}>
              <strong style={{ fontSize: 15, color: '#FFFFFF' }}>{u.usuario}</strong>
              <span style={{ fontSize: 13, color: '#A9B3BE' }}>Creado {fecha(u.creado)} · último acceso {fecha(u.ultimoAcceso)}</span>
            </div>
            {u.admin && <span className="chip c-aviso">Administrador</span>}
            {u.id === yoId && <span className="chip c-gray">Usted</span>}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn" onClick={() => setModal({ tipo: 'clave', u })}>Cambiar contraseña</button>
              {u.id !== yoId && (
                <button type="button" className="icon-btn danger" aria-label={`Eliminar a ${u.usuario}`} onClick={() => setModal({ tipo: 'eliminar', u })}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16" /><path d="M9 7V4h6v3" /><path d="M6 7l1 13h10l1-13" /></svg>
                </button>
              )}
            </div>
          </div>
        ))}
      </section>

      {modal?.tipo === 'nuevo' && <ModalUsuarioNuevo onCerrar={() => setModal(null)} onCrear={crear} />}
      {modal?.tipo === 'clave' && <ModalClave usuario={modal.u.usuario} onCerrar={() => setModal(null)} onCambiar={(c) => cambiarClave(modal.u, c)} />}
      {modal?.tipo === 'eliminar' && (
        <ModalConfirmar texto={`Se eliminará la cuenta de ${modal.u.usuario}. Ya no podrá iniciar sesión. Esta acción no se puede deshacer.`} onCerrar={() => setModal(null)} onConfirmar={() => eliminar(modal.u)} />
      )}
    </>
  );
}

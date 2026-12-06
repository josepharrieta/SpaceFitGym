'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Login from './Login';
import Panel from './Panel';
import { crearClienteNavegador } from '@/lib/supabase/client';
import { nombreDeUsuario, usuarioAEmail } from '@/lib/reglas';
import { esAdmin as esCuentaAdmin } from '@/lib/supabase/admin-cliente';

type Fase = 'login' | 'entering' | 'app' | 'leaving';

const MS_ENTRADA = 2400;
const MS_SALIDA = 2900;

export default function App({ usuarioInicial, adminInicial }: { usuarioInicial: string | null; adminInicial: boolean }) {
  const supabase = useMemo(() => crearClienteNavegador(), []);
  const [fase, setFase] = useState<Fase>(usuarioInicial ? 'app' : 'login');
  const [usuario, setUsuario] = useState(usuarioInicial ?? '');
  const [admin, setAdmin] = useState(adminInicial);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  /** Devuelve el mensaje de error, o null si entró bien (y lanza la animación). */
  async function login(u: string, clave: string): Promise<string | null> {
    if (!supabase) return 'Falta configurar Supabase: revise el archivo .env.local.';
    if (!u.trim() || !clave) return 'Escriba su usuario y contraseña.';
    const { data, error } = await supabase.auth.signInWithPassword({ email: usuarioAEmail(u), password: clave });
    if (error || !data.user) return 'Usuario o contraseña incorrectos.';
    setUsuario(nombreDeUsuario(data.user.email));
    setAdmin(esCuentaAdmin(data.user));
    setFase('entering');
    timer.current = setTimeout(() => setFase('app'), MS_ENTRADA);
    return null;
  }

  async function logout() {
    if (fase !== 'app') return;
    setFase('leaving');
    timer.current = setTimeout(() => setFase('login'), MS_SALIDA);
    await supabase?.auth.signOut();
  }

  if (fase === 'login' || !supabase) return <Login onLogin={login} />;

  return (
    <>
      <Panel supabase={supabase} usuario={usuario} esAdmin={admin} onLogout={logout} />

      {fase === 'entering' && (
        <div className="intro" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="intro-logo" src="/logo-badge.png" alt="" />
        </div>
      )}
      {fase === 'leaving' && (
        <div className="outro" role="status">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="outro-logo" src="/logo-badge.png" alt="Logo de SpaceFit" />
          <div className="outro-text">
            <p className="h-title" style={{ margin: 0, fontSize: 44, fontWeight: 700, color: '#FFFFFF' }}>Hasta luego</p>
            <p style={{ margin: '8px 0 0', fontSize: 15, color: '#A9B3BE' }}>Sesión cerrada · SpaceFit Gym</p>
          </div>
        </div>
      )}
    </>
  );
}

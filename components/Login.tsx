'use client';

import { useState } from 'react';

type Props = { onLogin: (usuario: string, clave: string) => Promise<string | null> };

export default function Login({ onLogin }: Props) {
  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (enviando) return;
    setEnviando(true);
    setError((await onLogin(usuario, clave)) ?? '');
    setEnviando(false);
  }

  return (
    <main className="login-in" style={{ position: 'relative', zIndex: 1, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 16px' }}>
      <form className="glass" onSubmit={enviar} style={{ width: '100%', maxWidth: 420, padding: '40px 32px 32px', borderRadius: 32, display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, textAlign: 'center' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-badge.png" alt="Logo de SpaceFit" style={{ width: 116, height: 116, borderRadius: '50%', boxShadow: '0 0 0 1px rgba(255,255,255,.16), 0 14px 44px rgba(23,182,212,.32)' }} />
          <div>
            <h1 className="h-title" style={{ margin: 0, fontSize: 28, fontWeight: 700, color: '#FFFFFF' }}>SpaceFit Gym</h1>
            <p style={{ margin: '6px 0 0', color: '#A9B3BE', fontSize: 14 }}>Control de clientes, pagos e inventario</p>
          </div>
        </div>
        <div className="field">
          <label htmlFor="sf-user">Usuario</label>
          <input id="sf-user" className="inp" type="text" autoComplete="username" placeholder="Ingrese su usuario" value={usuario} onChange={(e) => setUsuario(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="sf-pass">Contraseña</label>
          <input id="sf-pass" className="inp" type="password" autoComplete="current-password" placeholder="Ingrese su contraseña" value={clave} onChange={(e) => setClave(e.target.value)} />
        </div>
        {error && <span className="err" role="alert">{error}</span>}
        <button className="btn btn-primary" type="submit" disabled={enviando} style={{ minHeight: 52, fontSize: 15, marginTop: 4, borderRadius: 16 }}>Iniciar sesión</button>
        <p style={{ margin: 0, textAlign: 'center', fontSize: 12, color: '#929DA9' }}>Acceso exclusivo para el personal del gimnasio</p>
      </form>
    </main>
  );
}

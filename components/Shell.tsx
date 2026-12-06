'use client';

import { useEffect, useState, type ReactNode } from 'react';

export type Vista = 'inicio' | 'clientes' | 'recordatorios' | 'citas' | 'inventario' | 'usuarios';

const TITULOS: Record<Vista, string> = {
  inicio: 'Panel principal',
  clientes: 'Clientes',
  recordatorios: 'Recordatorios de pago',
  citas: 'Agenda de citas',
  inventario: 'Inventario',
  usuarios: 'Usuarios',
};

const svg = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

const ICONOS: Record<Vista, ReactNode> = {
  inicio: <svg {...svg}><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /><path d="M10 21v-6h4v6" /></svg>,
  clientes: <svg {...svg}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5" /><circle cx="17.5" cy="9" r="2.5" /><path d="M17 14.6c2.4.2 4 1.7 4.5 4.4" /></svg>,
  recordatorios: <svg {...svg}><path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Z" /><path d="M10 20a2.2 2.2 0 0 0 4 0" /></svg>,
  citas: <svg {...svg}><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17" /><path d="M8 3v4M16 3v4" /><path d="M12 13.5v3l2 1.2" /></svg>,
  inventario: <svg {...svg}><path d="M21 8 12 3 3 8v8l9 5 9-5V8Z" /><path d="m3 8 9 5 9-5" /><path d="M12 13v8" /></svg>,
  usuarios: <svg {...svg}><path d="M12 3 4.5 6v5.5c0 4.5 3.2 8.2 7.5 9.5 4.3-1.3 7.5-5 7.5-9.5V6L12 3Z" /><circle cx="12" cy="10" r="2.5" /><path d="M7.8 17c.8-2 2.4-3 4.2-3s3.4 1 4.2 3" /></svg>,
};

const ORDEN: Vista[] = ['inicio', 'clientes', 'recordatorios', 'citas', 'inventario']; // lo que ve todo el personal
const NOMBRES: Record<Vista, string> = { inicio: 'Inicio', clientes: 'Clientes', recordatorios: 'Recordatorios', citas: 'Citas', inventario: 'Inventario', usuarios: 'Usuarios' };

type Props = {
  usuario: string;
  esAdmin: boolean;
  vista: Vista;
  onVista: (v: Vista) => void;
  onLogout: () => void;
  onNuevoCliente: () => void;
  saludo: string;
  fechaHoy: string;
  alertas: number;
  citasHoy: number;
  children: ReactNode;
};

export default function Shell({ usuario, esAdmin, vista, onVista, onLogout, onNuevoCliente, saludo, fechaHoy, alertas, citasHoy, children }: Props) {
  // Menú lateral: se puede ocultar y la preferencia queda guardada en este navegador (solo la preferencia, no datos).
  const [menu, setMenu] = useState(true);
  useEffect(() => { if (localStorage.getItem('sf-menu') === '0') setMenu(false); }, []);
  const alternarMenu = () => { localStorage.setItem('sf-menu', menu ? '0' : '1'); setMenu(!menu); };
  const secciones = esAdmin ? [...ORDEN, 'usuarios' as const] : ORDEN; // usuarios: solo administradores

  return (
    <div className="app-in" style={{ position: 'relative', zIndex: 1, minHeight: '100vh', display: 'flex', flexWrap: 'wrap', gap: 20, padding: 20, alignItems: 'stretch' }}>
      {menu && <aside id="menu-lateral" className="glass" style={{ flex: '1 1 248px', padding: '22px 16px', borderRadius: 28, display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div style={{ padding: '4px 8px 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-wordmark.png" alt="SpaceFit" style={{ width: 188, maxWidth: '100%', height: 'auto' }} />
          <span style={{ fontSize: 12, color: '#9AA5B1', fontWeight: 500, letterSpacing: '.04em' }}>GIMNASIO · PANEL DE CONTROL</span>
        </div>
        <nav aria-label="Secciones" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {secciones.map((v) => (
            <button key={v} type="button" className={`nav-btn ${vista === v ? 'on' : ''}`} onClick={() => onVista(v)}>
              {ICONOS[v]}
              {NOMBRES[v]}
              {v === 'recordatorios' && alertas > 0 && <span className="nav-badge">{alertas}</span>}
              {v === 'citas' && citasHoy > 0 && <span className="nav-badge" style={{ background: '#137AB0' }}>{citasHoy}</span>}
            </button>
          ))}
        </nav>
        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 12, padding: 14, borderRadius: 18, background: 'rgba(255,255,255,.04)', border: '1px solid rgba(255,255,255,.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(180deg,#137AB0,#0B5A88)', fontWeight: 700, fontSize: 15, color: '#FFFFFF' }}>{usuario.charAt(0).toUpperCase()}</div>
            <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              <strong style={{ fontSize: 14, color: '#FFFFFF', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{usuario}</strong>
              <span style={{ fontSize: 12, color: '#9AA5B1' }}>Sesión activa</span>
            </div>
          </div>
          <button type="button" className="btn" onClick={onLogout} style={{ width: '100%' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 17l-5-5 5-5" /><path d="M5 12h11" /></svg>
            Cerrar sesión
          </button>
        </div>
      </aside>}

      <main style={{ flex: '999 1 560px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 20 }}>
        <header className="glass" style={{ padding: '18px 22px', borderRadius: 24, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
            <button type="button" className="icon-btn" aria-label={menu ? 'Ocultar menú' : 'Mostrar menú'} aria-expanded={menu} aria-controls="menu-lateral" onClick={alternarMenu}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            </button>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ minHeight: 34, display: 'flex', alignItems: 'center' }}>
                <h2 key={vista} className="h-title title-in" style={{ margin: 0, fontSize: 26, fontWeight: 700, color: '#FFFFFF' }}>{TITULOS[vista]}</h2>
              </div>
              <span suppressHydrationWarning style={{ fontSize: 14, color: '#A9B3BE' }}>{saludo}, {usuario} · {fechaHoy}</span>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button type="button" className="icon-btn" aria-label="Ver recordatorios de pago" onClick={() => onVista('recordatorios')} style={{ position: 'relative' }}>
              {ICONOS.recordatorios}
              {alertas > 0 && <span className="nav-badge" style={{ position: 'absolute', top: -6, right: -6, minWidth: 20, height: 20, fontSize: 11 }}>{alertas}</span>}
            </button>
            <button type="button" className="btn btn-primary" onClick={onNuevoCliente}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
              Nuevo cliente
            </button>
          </div>
        </header>

        {/* key: remonta el contenedor en cada cambio de sección para repetir las animaciones */}
        <div key={vista} className="view-in" style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          {children}
        </div>
      </main>
    </div>
  );
}

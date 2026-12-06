'use client';

import { useState } from 'react';
import { formatoFecha, normalizar, telefonoFmt, type EstadoKey, type FilaCliente } from '@/lib/reglas';
import type { Cliente } from '@/lib/tipos';

type Filtro = 'todos' | 'aldia' | 'porvencer' | 'hoy' | 'moroso';
const FILTROS: [Filtro, string, (k: EstadoKey) => boolean][] = [
  ['todos', 'Todos', () => true],
  ['aldia', 'Al día', (k) => k === 'aldia'],
  ['porvencer', 'Por vencer', (k) => k === 'aviso' || k === 'proximo'],
  ['hoy', 'Vence hoy', (k) => k === 'hoy'],
  ['moroso', 'Morosos', (k) => k === 'moroso'],
];

type Props = { filas: FilaCliente[]; cargando: boolean; onPago: (c: Cliente) => void; onEditar: (c: Cliente) => void; onEliminar: (c: Cliente) => void };

export default function Clientes({ filas, cargando, onPago, onEditar, onEliminar }: Props) {
  const [q, setQ] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const pasa = FILTROS.find((x) => x[0] === filtro)![2];
  const nq = normalizar(q).trim();
  const visibles = filas.filter((r) => pasa(r.st.key) && (!nq || r.busqueda.includes(nq)));

  return (
    <>
      <section className="glass" style={{ padding: 18, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 260px', minWidth: 0 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9AA5B1" strokeWidth="2" strokeLinecap="round" aria-hidden="true" style={{ position: 'absolute', left: 14, top: 14 }}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input className="inp" type="search" aria-label="Buscar cliente" placeholder="Buscar por nombre, teléfono o combo" value={q} onChange={(e) => setQ(e.target.value)} style={{ paddingLeft: 42 }} />
        </div>
        <div role="group" aria-label="Filtrar por estado" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {FILTROS.map(([id, label, fn]) => (
            <button key={id} type="button" className={`pill ${filtro === id ? 'on' : ''}`} aria-pressed={filtro === id} onClick={() => setFiltro(id)}>
              {label} <span className="pill-n">{filas.filter((r) => fn(r.st.key)).length}</span>
            </button>
          ))}
        </div>
      </section>
      <section className="glass" style={{ padding: '6px 0', borderRadius: 24 }}>
        <div className="scroll-x">
          <div className="cgrid" style={{ minWidth: 1080 }}>
            <div className="grid-head">
              <span>Cliente</span><span>Teléfono</span><span>Pago</span><span>Vencimiento</span><span>Plan · Método</span><span>Estado</span><span style={{ textAlign: 'right' }}>Acciones</span>
            </div>
            {cargando && <p style={{ margin: 0, padding: '28px 18px', color: '#A9B3BE', fontSize: 14 }}>Cargando clientes…</p>}
            {!cargando && visibles.length === 0 && <p style={{ margin: 0, padding: '28px 18px', color: '#A9B3BE', fontSize: 14 }}>No hay clientes que coincidan con la búsqueda o el filtro.</p>}
            {visibles.map(({ c, st }) => (
              <div key={c.id} className="crow">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0 }}>
                  <strong style={{ fontSize: 14, color: '#FFFFFF' }}>{c.nombre}</strong>
                  {c.combo?.trim() && <span className="tag" style={{ alignSelf: 'flex-start' }}>Combo: {c.combo}</span>}
                </div>
                <span className="muted">{telefonoFmt(c.telefono)}</span>
                <span className="muted">{formatoFecha(c.fecha_pago)}</span>
                <span style={{ color: '#FFFFFF', fontWeight: 600 }}>{formatoFecha(c.fecha_vencimiento)}</span>
                <span className="muted">{c.plan} · {c.metodo_pago}</span>
                <span><span className={`chip ${st.cls}`}>{st.label}</span></span>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button type="button" className="btn" onClick={() => onPago(c)} style={{ padding: '0 13px' }}>Pago</button>
                  <button type="button" className="icon-btn" aria-label={`Editar a ${c.nombre}`} onClick={() => onEditar(c)}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4Z" /><path d="m13.5 6.5 4 4" /></svg>
                  </button>
                  <button type="button" className="icon-btn danger" aria-label={`Eliminar a ${c.nombre}`} onClick={() => onEliminar(c)}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16" /><path d="M9 7V4h6v3" /><path d="M6 7l1 13h10l1-13" /></svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

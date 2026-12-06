'use client';

import { useState } from 'react';
import { colones, estadoStock, normalizar, resumenInventario } from '@/lib/reglas';
import { CATEGORIAS, type Producto } from '@/lib/tipos';

type Props = {
  productos: Producto[]; cargando: boolean;
  onNuevo: (categoriaActiva: string) => void; onEditar: (p: Producto) => void; onEliminar: (p: Producto) => void; onStock: (p: Producto, delta: number) => void;
};

const Kpi = ({ color, label, valor, chico }: { color: string; label: string; valor: string | number; chico?: boolean }) => (
  <div className="glass kpi"><span className="kpi-label"><span className="dot" style={{ background: color }} />{label}</span><span className="kpi-num" style={chico ? { fontSize: 30 } : undefined}>{valor}</span></div>
);

export default function Inventario({ productos, cargando, onNuevo, onEditar, onEliminar, onStock }: Props) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('Todas');
  const r = resumenInventario(productos);

  const usadas: string[] = CATEGORIAS.filter((c) => productos.some((p) => p.categoria === c));
  const categorias = ['Todas', ...usadas, ...(cat !== 'Todas' && !usadas.includes(cat) ? [cat] : [])];
  const nq = normalizar(q).trim();
  const filas = productos
    .filter((p) => (cat === 'Todas' || p.categoria === cat) && (!nq || normalizar(`${p.nombre} ${p.categoria}`).includes(nq)))
    .sort((a, b) => a.categoria.localeCompare(b.categoria, 'es') || a.nombre.localeCompare(b.nombre, 'es'));

  return (
    <>
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 16 }} aria-label="Resumen de inventario">
        <Kpi color="#38BDF8" label="Productos" valor={r.total} />
        <Kpi color="#94A3B8" label="Unidades en stock" valor={r.unidades} />
        <Kpi color="#6EE7B7" label="Valor del inventario" valor={colones(r.valor)} chico />
        <Kpi color="#FCD34D" label="Bajos o agotados" valor={r.bajos} />
      </section>
      <section className="glass" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1 1 260px', minWidth: 0 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9AA5B1" strokeWidth="2" strokeLinecap="round" aria-hidden="true" style={{ position: 'absolute', left: 14, top: 14 }}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <input className="inp" type="search" aria-label="Buscar producto" placeholder="Buscar producto" value={q} onChange={(e) => setQ(e.target.value)} style={{ paddingLeft: 42 }} />
          </div>
          <button type="button" className="btn btn-primary" onClick={() => onNuevo(cat)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
            Agregar producto
          </button>
        </div>
        <div role="group" aria-label="Filtrar por categoría" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {categorias.map((c) => (
            <button key={c} type="button" className={`pill ${cat === c ? 'on' : ''}`} aria-pressed={cat === c} onClick={() => setCat(c)}>
              {c} <span className="pill-n">{c === 'Todas' ? productos.length : productos.filter((p) => p.categoria === c).length}</span>
            </button>
          ))}
        </div>
      </section>
      <section className="glass" style={{ padding: '6px 0', borderRadius: 24 }}>
        <div className="scroll-x">
          <div className="pgrid" style={{ minWidth: 920 }}>
            <div className="grid-head">
              <span>Producto</span><span>Categoría</span><span>Precio</span><span>Stock</span><span>Mínimo</span><span>Estado</span><span style={{ textAlign: 'right' }}>Acciones</span>
            </div>
            {cargando && <p style={{ margin: 0, padding: '28px 18px', color: '#A9B3BE', fontSize: 14 }}>Cargando inventario…</p>}
            {!cargando && filas.length === 0 && <p style={{ margin: 0, padding: '28px 18px', color: '#A9B3BE', fontSize: 14 }}>No hay productos en esta vista. Use «Agregar producto» para registrar uno.</p>}
            {filas.map((p) => {
              const st = estadoStock(p);
              return (
                <div key={p.id} className="prow">
                  <strong style={{ fontSize: 14, color: '#FFFFFF' }}>{p.nombre}</strong>
                  <span className="muted">{p.categoria}</span>
                  <span style={{ color: '#FFFFFF', fontWeight: 600 }}>{colones(p.precio)}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button type="button" className="icon-btn" aria-label={`Restar una unidad de ${p.nombre}`} onClick={() => onStock(p, -1)}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M5 12h14" /></svg>
                    </button>
                    <strong style={{ minWidth: 28, textAlign: 'center', fontSize: 16, color: '#FFFFFF' }}>{p.stock}</strong>
                    <button type="button" className="icon-btn" aria-label={`Sumar una unidad de ${p.nombre}`} onClick={() => onStock(p, 1)}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
                    </button>
                  </div>
                  <span className="muted">{p.stock_minimo}</span>
                  <span><span className={`chip ${st.cls}`}>{st.label}</span></span>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                    <button type="button" className="icon-btn" aria-label={`Editar ${p.nombre}`} onClick={() => onEditar(p)}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4Z" /><path d="m13.5 6.5 4 4" /></svg>
                    </button>
                    <button type="button" className="icon-btn danger" aria-label={`Eliminar ${p.nombre}`} onClick={() => onEliminar(p)}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16" /><path d="M9 7V4h6v3" /><path d="M6 7l1 13h10l1-13" /></svg>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}

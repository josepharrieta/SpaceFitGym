'use client';

import { hora12, formatoFecha, minutosDe, productosBajos, requierenAtencion, resumenClientes, telefonoFmt, waLink, estadoStock, type FilaCliente } from '@/lib/reglas';
import type { Cita, Cliente, Producto } from '@/lib/tipos';
import type { Vista } from './Shell';

type Props = {
  filas: FilaCliente[]; citasHoy: Cita[]; productos: Producto[];
  onVista: (v: Vista) => void; onVerAgenda: () => void; onPago: (c: Cliente) => void;
};

const Kpi = ({ color, label, valor }: { color: string; label: string; valor: number }) => (
  <div className="glass kpi"><span className="kpi-label"><span className="dot" style={{ background: color }} />{label}</span><span className="kpi-num">{valor}</span></div>
);
const caja = { padding: 16, borderRadius: 16, background: 'rgba(255,255,255,.05)', border: '1px solid rgba(255,255,255,.08)', display: 'flex', flexDirection: 'column', gap: 6 } as const;
const h3 = { margin: 0, fontSize: 19, color: '#FFFFFF' } as const;

export default function Inicio({ filas, citasHoy, productos, onVista, onVerAgenda, onPago }: Props) {
  const k = resumenClientes(filas);
  const atencion = requierenAtencion(filas);
  const hoy = [...citasHoy].sort((a, b) => minutosDe(a.hora) - minutosDe(b.hora)).slice(0, 6);
  const bajos = productosBajos(productos);

  return (
    <>
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 16 }} aria-label="Resumen">
        <Kpi color="#38BDF8" label="Clientes activos" valor={k.activos} />
        <Kpi color="#6EE7B7" label="Al día" valor={k.aldia} />
        <Kpi color="#FCD34D" label="Por vencer (1 a 5 días)" valor={k.porvencer} />
        <Kpi color="#FDBA74" label="Vencen hoy" valor={k.hoy} />
        <Kpi color="#FCA5A5" label="Morosos" valor={k.moroso} />
      </section>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        <section className="glass" style={{ flex: '2 1 460px', minWidth: 0, padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <h3 className="h-title" style={h3}>Requieren atención</h3>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: '#A9B3BE' }}>Mensualidades y quincenas vencidas o por vencer</p>
            </div>
            <button type="button" className="btn" onClick={() => onVista('recordatorios')}>Ver recordatorios</button>
          </div>
          {atencion.length === 0 && <p style={{ margin: 0, padding: 18, borderRadius: 16, background: 'rgba(255,255,255,.04)', color: '#A9B3BE', fontSize: 14 }}>Todos los clientes están al día. No hay vencimientos en los próximos 5 días.</p>}
          {atencion.map(({ c, st }) => (
            <div key={c.id} className="row-item">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0, flex: '1 1 200px' }}>
                <strong style={{ fontSize: 15, color: '#FFFFFF' }}>{c.nombre}</strong>
                <span style={{ fontSize: 13, color: '#A9B3BE' }}>{c.plan} · vence {formatoFecha(c.fecha_vencimiento)} · {telefonoFmt(c.telefono)}</span>
              </div>
              <span className={`chip ${st.cls}`}>{st.label}</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <a className="btn btn-wa" href={waLink(c, st)} target="_blank" rel="noopener">WhatsApp</a>
                <button type="button" className="btn" onClick={() => onPago(c)}>Registrar pago</button>
              </div>
            </div>
          ))}
        </section>
        <div style={{ flex: '1 1 300px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className="glass" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h3 className="h-title" style={h3}>Planes activos</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
              <div style={caja}><span style={{ fontSize: 13, color: '#A9B3BE' }}>Mensualidades</span><span className="kpi-num" style={{ fontSize: 30 }}>{k.mensual}</span></div>
              <div style={caja}><span style={{ fontSize: 13, color: '#A9B3BE' }}>Quincenas</span><span className="kpi-num" style={{ fontSize: 30 }}>{k.quincena}</span></div>
            </div>
          </section>
          <section className="glass" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <h3 className="h-title" style={h3}>Citas de hoy</h3>
              <button type="button" className="btn" onClick={onVerAgenda}>Ver agenda</button>
            </div>
            {hoy.length === 0 && <p style={{ margin: 0, fontSize: 14, color: '#A9B3BE' }}>No hay citas agendadas para hoy.</p>}
            {hoy.map((ct) => (
              <div key={ct.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,.07)' }}>
                <span className="tag" style={{ minWidth: 92, justifyContent: 'center', fontSize: 12 }}>{hora12(ct.hora)}</span>
                <span style={{ fontSize: 14, fontWeight: 600, color: '#FFFFFF', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ct.cliente_nombre}</span>
              </div>
            ))}
          </section>
          <section className="glass" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <h3 className="h-title" style={h3}>Inventario bajo</h3>
              <button type="button" className="btn" onClick={() => onVista('inventario')}>Ver todo</button>
            </div>
            {bajos.length === 0 && <p style={{ margin: 0, fontSize: 14, color: '#A9B3BE' }}>Todo el inventario está sobre el mínimo.</p>}
            {bajos.map((p) => {
              const st = estadoStock(p);
              return (
                <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,.07)' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                    <span style={{ fontSize: 14, fontWeight: 600, color: '#FFFFFF' }}>{p.nombre}</span>
                    <span style={{ fontSize: 12, color: '#A9B3BE' }}>{p.categoria} · quedan {p.stock}</span>
                  </div>
                  <span className={`chip ${st.cls}`}>{st.label}</span>
                </div>
              );
            })}
          </section>
        </div>
      </div>
    </>
  );
}

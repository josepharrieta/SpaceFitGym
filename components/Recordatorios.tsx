'use client';

import { formatoFecha, telefonoFmt, waLink, type EstadoKey, type FilaCliente } from '@/lib/reglas';
import type { Cliente } from '@/lib/tipos';

const GRUPOS: { key: EstadoKey; titulo: string; desc: string; cls: string }[] = [
  { key: 'moroso', titulo: 'Morosos', desc: 'Ya pasó la fecha de vencimiento.', cls: 'c-mor' },
  { key: 'hoy', titulo: 'Vencen hoy', desc: 'La mensualidad o quincena vence hoy mismo.', cls: 'c-hoy' },
  { key: 'proximo', titulo: 'Próximos a vencer', desc: 'Faltan 3 días o menos.', cls: 'c-prox' },
  { key: 'aviso', titulo: 'Aviso anticipado', desc: 'Faltan 4 o 5 días: todavía está bien, buen momento para avisar.', cls: 'c-aviso' },
];

export default function Recordatorios({ filas, onPago }: { filas: FilaCliente[]; onPago: (c: Cliente) => void }) {
  return (
    <>
      <section className="glass" style={{ padding: '18px 22px', display: 'flex', flexWrap: 'wrap', gap: '14px 22px', alignItems: 'center' }}>
        <strong style={{ fontSize: 14, color: '#FFFFFF' }}>Cómo se calcula:</strong>
        <span className="chip c-ok">Más de 5 días · al día</span>
        <span className="chip c-aviso">4 a 5 días · todavía bien, aviso</span>
        <span className="chip c-prox">1 a 3 días · próximo a vencer</span>
        <span className="chip c-hoy">0 días · vence hoy</span>
        <span className="chip c-mor">Pasó la fecha · moroso</span>
      </section>
      {GRUPOS.map((g) => {
        const items = filas.filter((r) => r.st.key === g.key);
        return (
          <section key={g.key} className="glass" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <span className={`chip ${g.cls}`}>{g.titulo}</span>
              <span style={{ font: "700 20px var(--font-sg), sans-serif", color: '#FFFFFF' }}>{items.length}</span>
              <span style={{ fontSize: 13, color: '#A9B3BE' }}>{g.desc}</span>
            </div>
            {items.length === 0 && <p style={{ margin: 0, fontSize: 14, color: '#9AA5B1' }}>Nadie en esta lista.</p>}
            {items.map(({ c, st }) => (
              <div key={c.id} className="row-item">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0, flex: '1 1 220px' }}>
                  <strong style={{ fontSize: 15, color: '#FFFFFF' }}>{c.nombre}</strong>
                  <span style={{ fontSize: 13, color: '#A9B3BE' }}>{c.plan} · pagó {formatoFecha(c.fecha_pago)} · vence {formatoFecha(c.fecha_vencimiento)} · {telefonoFmt(c.telefono)}</span>
                </div>
                <span className={`chip ${st.cls}`}>{st.label}</span>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <a className="btn btn-wa" href={waLink(c, st)} target="_blank" rel="noopener">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4A8 8 0 1 1 20 11.5Z" /></svg>
                    Enviar recordatorio
                  </a>
                  <button type="button" className="btn btn-primary" onClick={() => onPago(c)}>Registrar pago</button>
                </div>
              </div>
            ))}
          </section>
        );
      })}
    </>
  );
}

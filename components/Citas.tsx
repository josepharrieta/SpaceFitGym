'use client';

import { bloquesDelDia, desplazarDia, diasRestantes, fechaLarga, hora12, masMedia, minutosDe, TRAMOS, HORAS } from '@/lib/reglas';
import type { Cita } from '@/lib/tipos';

type Props = {
  citas: Cita[]; fecha: string; hoy: string; minutosAhora: number;
  onFecha: (iso: string) => void;
  onAgregar: (hora: string) => void; onEditar: (c: Cita) => void; onEliminar: (c: Cita) => void;
};

const flecha = (d: string) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

export default function Citas({ citas, fecha, hoy, minutosAhora, onFecha, onAgregar, onEditar, onEliminar }: Props) {
  const esHoy = diasRestantes(fecha, hoy) === 0;
  const bloques = bloquesDelDia(citas, fecha, hoy, minutosAhora);
  const ocupados = bloques.filter((b) => b.cita).length;

  return (
    <>
      <section className="glass" style={{ padding: '18px 22px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
          <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.08em', color: '#9EDCF2' }}>AGENDA DEL INSTRUCTOR</span>
          <h3 className="h-title" style={{ margin: 0, fontSize: 22, color: '#FFFFFF' }}>{esHoy ? 'Hoy · ' : ''}{fechaLarga(fecha)}</h3>
          <span style={{ fontSize: 13, color: '#A9B3BE' }}>{ocupados} citas · {HORAS.length - ocupados} espacios libres · de 5:00 a. m. a 10:00 p. m., cada 30 minutos</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <button type="button" className="icon-btn" aria-label="Día anterior" onClick={() => onFecha(desplazarDia(fecha, -1))}>{flecha('m15 6-6 6 6 6')}</button>
          <button type="button" className={`btn ${esHoy ? 'btn-primary' : ''}`} onClick={() => onFecha(hoy)}>Hoy</button>
          <button type="button" className="icon-btn" aria-label="Día siguiente" onClick={() => onFecha(desplazarDia(fecha, 1))}>{flecha('m9 6 6 6-6 6')}</button>
          <input className="inp" type="date" aria-label="Elegir fecha de la agenda" value={fecha} onChange={(e) => { if (e.target.value) onFecha(e.target.value); }} style={{ width: 'auto' }} />
        </div>
      </section>
      {TRAMOS.map((t) => {
        const slots = bloques.filter((b) => minutosDe(b.hm) >= t.desde && minutosDe(b.hm) < t.hasta);
        return (
          <section key={t.titulo} className="glass" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
              <h3 className="h-title" style={{ margin: 0, fontSize: 18, color: '#FFFFFF' }}>{t.titulo}</h3>
              <span style={{ fontSize: 13, color: '#A9B3BE' }}>{t.rango} · {slots.filter((b) => b.cita).length} de {slots.length} ocupados</span>
            </div>
            <div className="slot-grid">
              {slots.map(({ hm, cita, pasada, ahora }) => (
                <div key={hm} className={['slot', cita && 'ocupada', pasada && 'pasada', ahora && 'ahora'].filter(Boolean).join(' ')}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: '0 0 92px' }}>
                    <span className="slot-time">{hora12(hm)}</span>
                    <span style={{ fontSize: 12, color: '#9AA5B1' }}>hasta {hora12(masMedia(hm))}</span>
                  </div>
                  {cita ? (
                    <>
                      <button type="button" className="slot-name" aria-label={`Editar la cita de ${cita.cliente_nombre}`} onClick={() => onEditar(cita)}>{cita.cliente_nombre}</button>
                      <button type="button" className="icon-btn danger" aria-label={`Eliminar la cita de ${cita.cliente_nombre}`} onClick={() => onEliminar(cita)}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16" /><path d="M9 7V4h6v3" /><path d="M6 7l1 13h10l1-13" /></svg>
                      </button>
                    </>
                  ) : (
                    <button type="button" className="btn slot-add" aria-label={`Agregar cita a las ${hora12(hm)}`} onClick={() => onAgregar(hm)}>+ Agregar</button>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}

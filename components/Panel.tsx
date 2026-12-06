'use client';

import type { SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Citas from './Citas';
import Clientes from './Clientes';
import Inicio from './Inicio';
import Inventario from './Inventario';
import Recordatorios from './Recordatorios';
import Usuarios from './Usuarios';
import { ModalCita, ModalCliente, ModalConfirmar, ModalPago, ModalProducto } from './Modales';
import Shell, { type Vista } from './Shell';
import { fechaLarga, filasClientes, formatoFecha, hora12, normalizar, saludo } from '@/lib/reglas';
import { CATEGORIAS, type Categoria, type Cita, type Cliente, type Producto } from '@/lib/tipos';
import { useAhora } from '@/lib/useAhora';
import { useCitas } from '@/lib/useCitas';
import { useProductos } from '@/lib/useProductos';
import { useRealtime } from '@/lib/useRealtime';
import { useClientes } from '@/lib/useClientes';

type Modal =
  | { tipo: 'cliente'; cliente: Cliente | null }
  | { tipo: 'pago'; cliente: Cliente }
  | { tipo: 'cita'; cita: Cita | null; hora: string }
  | { tipo: 'producto'; producto: Producto | null; categoria: Categoria }
  | { tipo: 'confirmar'; texto: string; accion: () => Promise<boolean> };

export default function Panel({ supabase, usuario, esAdmin, onLogout }: { supabase: SupabaseClient; usuario: string; esAdmin: boolean; onLogout: () => void }) {
  const [vista, setVista] = useState<Vista>('inicio');
  const [modal, setModal] = useState<Modal | null>(null);
  const [toast, setToast] = useState('');
  const seq = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const avisar = useCallback((m: string) => {
    const mi = ++seq.current;
    setToast(m);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { if (seq.current === mi) setToast(''); }, 2800);
  }, []);

  const datos = useClientes(supabase, avisar);
  const agenda = useCitas(supabase, avisar);
  const inventario = useProductos(supabase, avisar);
  const ahora = useAhora();
  useRealtime(supabase, {
    clientes: { upsert: datos.upsertLocal, quitar: datos.quitarLocal },
    productos: { upsert: inventario.upsertLocal, quitar: inventario.quitarLocal },
    citas: { upsert: agenda.upsertLocal, quitar: agenda.quitarLocal },
    recargar: () => { void datos.recargar(); void agenda.recargar(); void inventario.recargar(); },
  });
  const [citaFecha, setCitaFecha] = useState(ahora.fecha);
  const filas = useMemo(() => filasClientes(datos.clientes, ahora.fecha), [datos.clientes, ahora.fecha]);
  const alertas = filas.filter((r) => ['moroso', 'hoy', 'proximo'].includes(r.st.key)).length;
  const cerrar = () => setModal(null);
  const nuevoCliente = () => setModal({ tipo: 'cliente', cliente: null });

  return (
    <>
      <Shell
        usuario={usuario} esAdmin={esAdmin} vista={vista} onVista={setVista} onLogout={onLogout} onNuevoCliente={nuevoCliente}
        saludo={saludo(ahora.minutos)} fechaHoy={fechaLarga(ahora.fecha)} alertas={alertas} citasHoy={agenda.citas.filter((c) => c.fecha === ahora.fecha).length}
      >
        {vista === 'clientes' ? (
          <Clientes
            filas={filas} cargando={datos.cargando}
            onPago={(c) => setModal({ tipo: 'pago', cliente: c })}
            onEditar={(c) => setModal({ tipo: 'cliente', cliente: c })}
            onEliminar={(c) => setModal({ tipo: 'confirmar', texto: `Se eliminará a ${c.nombre} de la lista de clientes. Esta acción no se puede deshacer.`, accion: async () => { const ok = await datos.eliminar(c.id); if (ok) avisar('Registro eliminado'); return ok; } })}
          />
        ) : vista === 'recordatorios' ? (
          <Recordatorios filas={filas} onPago={(c) => setModal({ tipo: 'pago', cliente: c })} />
        ) : vista === 'citas' ? (
          <Citas
            citas={agenda.citas} fecha={citaFecha} hoy={ahora.fecha} minutosAhora={ahora.minutos} onFecha={setCitaFecha}
            onAgregar={(hora) => setModal({ tipo: 'cita', cita: null, hora })}
            onEditar={(c) => setModal({ tipo: 'cita', cita: c, hora: c.hora })}
            onEliminar={(c) => setModal({ tipo: 'confirmar', texto: `Se eliminará la cita de ${c.cliente_nombre} a las ${hora12(c.hora)} y el espacio quedará libre.`, accion: async () => { const ok = await agenda.eliminar(c.id); if (ok) avisar('Registro eliminado'); return ok; } })}
          />
        ) : vista === 'usuarios' && esAdmin ? (
          <Usuarios supabase={supabase} avisar={avisar} />
        ) : vista === 'inventario' ? (
          <Inventario
            productos={inventario.productos} cargando={inventario.cargando}
            onNuevo={(c) => setModal({ tipo: 'producto', producto: null, categoria: CATEGORIAS.find((x) => x === c) ?? 'Proteínas' })}
            onEditar={(p) => setModal({ tipo: 'producto', producto: p, categoria: p.categoria })}
            onEliminar={(p) => setModal({ tipo: 'confirmar', texto: `Se eliminará «${p.nombre}» del inventario. Esta acción no se puede deshacer.`, accion: async () => { const ok = await inventario.eliminar(p.id); if (ok) avisar('Registro eliminado'); return ok; } })}
            onStock={(p, d) => void inventario.ajustarStock(p.id, d)}
          />
        ) : (
          <Inicio
            filas={filas} productos={inventario.productos} citasHoy={agenda.citas.filter((c) => c.fecha === ahora.fecha)}
            onVista={setVista} onVerAgenda={() => { setCitaFecha(ahora.fecha); setVista('citas'); }} onPago={(c) => setModal({ tipo: 'pago', cliente: c })}
          />
        )}
      </Shell>

      {modal?.tipo === 'cliente' && <ModalCliente cliente={modal.cliente} onCerrar={cerrar} onGuardar={(f) => datos.guardar(f, modal.cliente?.id ?? null)} />}
      {modal?.tipo === 'pago' && (
        <ModalPago cliente={modal.cliente} onCerrar={cerrar} onPagar={async (fecha, plan, metodo) => {
          const c = await datos.registrarPago(modal.cliente.id, fecha, plan, metodo);
          if (c) avisar(`Pago registrado · nuevo vencimiento ${formatoFecha(c.fecha_vencimiento)}`);
          return !!c;
        }} />
      )}
      {modal?.tipo === 'cita' && (
        <ModalCita cita={modal.cita} fecha={citaFecha} hora={modal.hora} clientes={datos.clientes} onCerrar={cerrar} onGuardar={async (f) => {
          // Si el nombre coincide con un cliente (prefiere los activos) se guarda también su id.
          const n = normalizar(f.nombre).trim();
          const coincide = datos.clientes.filter((c) => normalizar(c.nombre) === n).sort((a, b) => Number(b.activo) - Number(a.activo))[0];
          const r = await agenda.guardar(f, modal.cita?.id ?? null, coincide?.id ?? null);
          if (r.ok) {
            setCitaFecha(f.fecha);
            avisar(modal.cita ? `Cita actualizada · ${hora12(f.hora)}` : `Cita agendada: ${f.nombre.trim()} · ${hora12(f.hora)}`);
          }
          return r;
        }} />
      )}
      {modal?.tipo === 'producto' && <ModalProducto producto={modal.producto} categoria={modal.categoria} onCerrar={cerrar} onGuardar={(d) => inventario.guardar(d, modal.producto?.id ?? null)} />}
      {modal?.tipo === 'confirmar' && <ModalConfirmar texto={modal.texto} onCerrar={cerrar} onConfirmar={modal.accion} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}

'use client';

import type { SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useEffect, useState } from 'react';
import { esMasReciente, soloDigitos } from './reglas';
import type { Cliente, Metodo, Plan } from './tipos';

export type FormCliente = {
  nombre: string; telefono: string; plan: Plan; metodo: Metodo; pago: string; venc: string; combo: string; activo: boolean;
};

/**
 * Clientes en memoria. Cada escritura solo toca el estado local cuando Supabase confirma,
 * así que si falla (toast de error) los datos quedan como estaban.
 */
export function useClientes(supabase: SupabaseClient, avisar: (m: string) => void) {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [cargando, setCargando] = useState(true);

  const upsertLocal = useCallback((c: Cliente) => setClientes((prev) => {
    const actual = prev.find((x) => x.id === c.id);
    if (!actual) return [...prev, c];
    return esMasReciente(c, actual) ? prev.map((x) => (x.id === c.id ? c : x)) : prev;
  }), []);
  const quitarLocal = useCallback((id: string) => setClientes((prev) => prev.filter((x) => x.id !== id)), []);

  /** silencioso: las recargas automáticas (foco, reconexión) no avisan si no hay red. */
  const cargar = useCallback(async (silencioso = false) => {
    const { data, error } = await supabase.from('clientes').select('*');
    if (error) { console.error(error); if (!silencioso) avisar('No se pudieron cargar los clientes. Revise su conexión.'); }
    else setClientes(data as Cliente[]);
    setCargando(false);
  }, [supabase, avisar]);

  useEffect(() => { void cargar(); }, [cargar]);

  async function guardar(f: FormCliente, id: string | null): Promise<boolean> {
    const fila = {
      nombre: f.nombre.trim(), telefono: soloDigitos(f.telefono) || null, plan: f.plan, metodo_pago: f.metodo,
      fecha_pago: f.pago || null, fecha_vencimiento: f.venc || null, combo: f.combo.trim() || null, activo: f.activo,
    };
    const q = id ? supabase.from('clientes').update(fila).eq('id', id) : supabase.from('clientes').insert(fila);
    const { data, error } = await q.select().single();
    if (error) { console.error(error); avisar('No se pudo guardar el cliente. Intente de nuevo.'); return false; }
    upsertLocal(data as Cliente);
    avisar(id ? 'Cliente actualizado' : `Cliente agregado: ${fila.nombre}`);
    return true;
  }

  /** Usa la RPC registrar_pago: calcula el vencimiento, actualiza el cliente y guarda el historial. */
  async function registrarPago(id: string, fecha: string, plan: Plan, metodo: Metodo): Promise<Cliente | null> {
    const { data, error } = await supabase.rpc('registrar_pago', { p_cliente: id, p_fecha: fecha, p_plan: plan, p_metodo: metodo });
    if (error) { console.error(error); avisar('No se pudo registrar el pago. Intente de nuevo.'); return null; }
    upsertLocal(data as Cliente);
    return data as Cliente;
  }

  async function eliminar(id: string): Promise<boolean> {
    const { error } = await supabase.from('clientes').delete().eq('id', id);
    if (error) { console.error(error); avisar('No se pudo eliminar el cliente. Intente de nuevo.'); return false; }
    quitarLocal(id);
    return true;
  }

  return { clientes, cargando, guardar, registrarPago, eliminar, upsertLocal, quitarLocal, recargar: () => cargar(true) };
}

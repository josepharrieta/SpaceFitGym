'use client';

import type { SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useEffect, useState } from 'react';
import { esMasReciente } from './reglas';
import type { Cita } from './tipos';

export type FormCita = { nombre: string; fecha: string; hora: string };
export type Resultado = { ok: true } | { ok: false; error?: string }; // error: se muestra dentro del modal

// Postgres devuelve la hora como HH:MM:SS; en la app se usa HH:MM.
const normalizar = (c: Cita): Cita => ({ ...c, hora: c.hora.slice(0, 5) });

export function useCitas(supabase: SupabaseClient, avisar: (m: string) => void) {
  const [citas, setCitas] = useState<Cita[]>([]);
  const [cargando, setCargando] = useState(true);

  const upsertLocal = useCallback((c: Cita) => {
    const n = normalizar(c);
    setCitas((prev) => {
      const actual = prev.find((x) => x.id === n.id);
      if (!actual) return [...prev, n];
      return esMasReciente(n, actual) ? prev.map((x) => (x.id === n.id ? n : x)) : prev;
    });
  }, []);
  const quitarLocal = useCallback((id: string) => setCitas((prev) => prev.filter((x) => x.id !== id)), []);

  const cargar = useCallback(async (silencioso = false) => {
    const { data, error } = await supabase.from('citas').select('*');
    if (error) { console.error(error); if (!silencioso) avisar('No se pudieron cargar las citas. Revise su conexión.'); }
    else setCitas((data as Cita[]).map(normalizar));
    setCargando(false);
  }, [supabase, avisar]);

  useEffect(() => { void cargar(); }, [cargar]);

  async function guardar(f: FormCita, id: string | null, clienteId: string | null): Promise<Resultado> {
    const fila = { fecha: f.fecha, hora: f.hora, cliente_nombre: f.nombre.trim(), cliente_id: clienteId };
    const q = id ? supabase.from('citas').update(fila).eq('id', id) : supabase.from('citas').insert(fila);
    const { data, error } = await q.select().single();
    if (error) {
      console.error(error);
      if (error.code === '23505') { // citas_un_espacio: ya hay alguien en ese bloque
        const { data: otra } = await supabase.from('citas').select('cliente_nombre').eq('fecha', f.fecha).eq('hora', f.hora).maybeSingle();
        return { ok: false, error: otra ? `Ese espacio ya está ocupado por ${otra.cliente_nombre}. Elija otra hora.` : 'Ese espacio ya está ocupado. Elija otra hora.' };
      }
      avisar('No se pudo guardar la cita. Intente de nuevo.');
      return { ok: false };
    }
    upsertLocal(data as Cita);
    return { ok: true };
  }

  async function eliminar(id: string): Promise<boolean> {
    const { error } = await supabase.from('citas').delete().eq('id', id);
    if (error) { console.error(error); avisar('No se pudo eliminar la cita. Intente de nuevo.'); return false; }
    quitarLocal(id);
    return true;
  }

  return { citas, cargando, guardar, eliminar, upsertLocal, quitarLocal, recargar: () => cargar(true) };
}

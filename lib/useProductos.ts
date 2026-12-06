'use client';

import type { SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useEffect, useState } from 'react';
import { esMasReciente } from './reglas';
import type { Categoria, Producto } from './tipos';

export type DatosProducto = { nombre: string; categoria: Categoria; precio: number; stock: number; stock_minimo: number };

export function useProductos(supabase: SupabaseClient, avisar: (m: string) => void) {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);

  const upsertLocal = useCallback((p: Producto) => setProductos((prev) => {
    const actual = prev.find((x) => x.id === p.id);
    if (!actual) return [...prev, p];
    return esMasReciente(p, actual) ? prev.map((x) => (x.id === p.id ? p : x)) : prev;
  }), []);
  const quitarLocal = useCallback((id: string) => setProductos((prev) => prev.filter((x) => x.id !== id)), []);

  const cargar = useCallback(async (silencioso = false) => {
    const { data, error } = await supabase.from('productos').select('*');
    if (error) { console.error(error); if (!silencioso) avisar('No se pudo cargar el inventario. Revise su conexión.'); }
    else setProductos(data as Producto[]);
    setCargando(false);
  }, [supabase, avisar]);

  useEffect(() => { void cargar(); }, [cargar]);

  async function guardar(d: DatosProducto, id: string | null): Promise<boolean> {
    const q = id ? supabase.from('productos').update(d).eq('id', id) : supabase.from('productos').insert(d);
    const { data, error } = await q.select().single();
    if (error) { console.error(error); avisar('No se pudo guardar el producto. Intente de nuevo.'); return false; }
    upsertLocal(data as Producto);
    avisar(id ? 'Producto actualizado' : 'Producto agregado al inventario');
    return true;
  }

  /** Botones − y +: la RPC ajustar_stock es atómica y nunca baja de 0. */
  async function ajustarStock(id: string, delta: number): Promise<void> {
    const { data, error } = await supabase.rpc('ajustar_stock', { p_id: id, p_delta: delta });
    if (error) { console.error(error); avisar('No se pudo cambiar el stock. Intente de nuevo.'); return; }
    upsertLocal(data as Producto);
  }

  async function eliminar(id: string): Promise<boolean> {
    const { error } = await supabase.from('productos').delete().eq('id', id);
    if (error) { console.error(error); avisar('No se pudo eliminar el producto. Intente de nuevo.'); return false; }
    quitarLocal(id);
    return true;
  }

  return { productos, cargando, guardar, ajustarStock, eliminar, upsertLocal, quitarLocal, recargar: () => cargar(true) };
}

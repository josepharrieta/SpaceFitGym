'use client';

import type { SupabaseClient } from '@supabase/supabase-js';
import { useEffect, useRef } from 'react';

type Manejador = { upsert: (fila: never) => void; quitar: (id: string) => void };
type Tabla = 'clientes' | 'productos' | 'citas';
type Props = Record<Tabla, Manejador> & { recargar: () => void };

/**
 * Aplica INSERT, UPDATE y DELETE de clientes, productos y citas al estado local.
 * Recarga todo al (re)conectar el canal, al volver el foco a la pestaña y al recuperar la red.
 */
export function useRealtime(supabase: SupabaseClient, props: Props) {
  const ref = useRef(props);
  useEffect(() => { ref.current = props; });

  useEffect(() => {
    const canal = supabase.channel('spacefit-cambios');
    (['clientes', 'productos', 'citas'] as const).forEach((tabla) => {
      canal.on('postgres_changes', { event: '*', schema: 'public', table: tabla }, (p) => {
        const m = ref.current[tabla];
        if (p.eventType === 'DELETE') {
          const id = (p.old as { id?: string }).id;
          if (id) m.quitar(id);
        } else m.upsert(p.new as never);
      });
    });
    // En cada SUBSCRIBED (la primera vez y tras cada reconexión) se recarga para no perder lo ocurrido mientras no había canal.
    canal.subscribe((estado) => { if (estado === 'SUBSCRIBED') ref.current.recargar(); });

    let ultima = 0;
    const alVolver = () => {
      if (document.visibilityState !== 'visible' || Date.now() - ultima < 2000) return; // foco y visibilidad disparan juntos
      ultima = Date.now();
      ref.current.recargar();
    };
    document.addEventListener('visibilitychange', alVolver);
    window.addEventListener('focus', alVolver);
    window.addEventListener('online', alVolver);
    return () => {
      document.removeEventListener('visibilitychange', alVolver);
      window.removeEventListener('focus', alVolver);
      window.removeEventListener('online', alVolver);
      void supabase.removeChannel(canal);
    };
  }, [supabase]);
}

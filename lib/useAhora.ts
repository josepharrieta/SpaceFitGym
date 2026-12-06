'use client';

import { useEffect, useState } from 'react';
import { ahoraCR } from './reglas';

/** «Ahora» en Costa Rica. Solo provoca un nuevo render cuando cambia el minuto (o el día). */
export function useAhora() {
  const [ahora, setAhora] = useState(() => ahoraCR());
  useEffect(() => {
    const tick = () => setAhora((prev) => { const n = ahoraCR(); return n.minutos === prev.minutos && n.fecha === prev.fecha ? prev : n; });
    const id = setInterval(tick, 15_000); // revisa varias veces por minuto para cambiar justo al cambiar el minuto
    document.addEventListener('visibilitychange', tick); // los navegadores frenan los temporizadores en pestañas ocultas
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick); };
  }, []);
  return ahora;
}

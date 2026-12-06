// Seguro para el navegador (no usa ninguna llave): solo lee el rol de una cuenta.
import type { User } from '@supabase/supabase-js';

export const esAdmin = (u: Pick<User, 'app_metadata'> | null | undefined) => u?.app_metadata?.rol === 'admin';

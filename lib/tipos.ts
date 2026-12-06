// Tipos de las tablas de Supabase (escritos a mano: coinciden con supabase/schema.sql).
export type Plan = 'Mensualidad' | 'Quincena';
export type Metodo = 'Sinpe' | 'Efectivo' | 'Tarjeta' | 'Transferencia';

export type Cliente = {
  id: string;
  nombre: string;
  telefono: string | null;
  plan: Plan;
  metodo_pago: Metodo;
  fecha_pago: string | null; // YYYY-MM-DD
  fecha_vencimiento: string | null;
  combo: string | null;
  activo: boolean;
  created_at: string;
  updated_at: string;
};

export type Cita = {
  id: string;
  fecha: string; // YYYY-MM-DD
  hora: string; // HH:MM (Postgres devuelve HH:MM:SS; se recorta al cargar)
  cliente_nombre: string;
  cliente_id: string | null;
  created_at: string;
  updated_at: string;
};

export const CATEGORIAS = ['Energizantes', 'Creatinas', 'Proteínas', 'Multivitamínicos', 'Pre-entrenos', 'Barritas', 'Bebidas', 'Accesorios', 'Otros'] as const;
export type Categoria = (typeof CATEGORIAS)[number];

export type Producto = {
  id: string;
  nombre: string;
  categoria: Categoria;
  precio: number; // colones
  stock: number;
  stock_minimo: number;
  created_at: string;
  updated_at: string;
};

/** Cuenta del personal, tal como la devuelve /api/usuarios. */
export type UsuarioDto = { id: string; usuario: string; admin: boolean; creado: string; ultimoAcceso: string | null };

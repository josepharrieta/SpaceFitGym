import { describe, expect, it } from 'vitest';
import {
  ahoraCR, bloquesDelDia, errorAlEliminarUsuario, validarContrasena, validarUsuario, esMasReciente, colones, estadoStock, productosBajos, requierenAtencion, resumenClientes, resumenInventario, calcularVencimiento, desplazarDia, HORAS, hora12, masMedia, TRAMOS, estadoPago, fechaLarga, filasClientes, formatoFecha, nombreDeUsuario,
  normalizar, saludo, telefonoFmt, usuarioAEmail, waLink,
} from './reglas';
import type { Cita, Cliente, Producto } from './tipos';

describe('usuario ↔ correo', () => {
  it('agrega el dominio si no hay @', () => expect(usuarioAEmail(' Maria ')).toBe('maria@spacefitgym.cr'));
  it('respeta un correo completo', () => expect(usuarioAEmail('a@b.com')).toBe('a@b.com'));
  it('quita el dominio para mostrar', () => expect(nombreDeUsuario('maria@spacefitgym.cr')).toBe('maria'));
  it('usa Recepción si no hay correo', () => expect(nombreDeUsuario(null)).toBe('Recepción'));
});

describe('fechas en Costa Rica', () => {
  it('23:30 en Costa Rica sigue siendo el mismo día aunque en UTC ya sea el siguiente', () => {
    expect(ahoraCR(new Date('2026-12-07T05:30:00Z'))).toEqual({ fecha: '2026-12-06', minutos: 23 * 60 + 30 });
  });
  it('medianoche CR = 06:00 UTC', () => {
    expect(ahoraCR(new Date('2026-12-07T06:00:00Z'))).toEqual({ fecha: '2026-12-07', minutos: 0 });
  });
  it('saludo según la hora', () => {
    expect([saludo(0), saludo(11 * 60 + 59), saludo(12 * 60), saludo(18 * 60 + 59), saludo(19 * 60)])
      .toEqual(['Buenos días', 'Buenos días', 'Buenas tardes', 'Buenas tardes', 'Buenas noches']);
  });
  it('fecha larga con mayúscula inicial', () => {
    expect(fechaLarga('2026-12-06')).toMatch(/^Domingo.*6 de diciembre de 2026$/);
  });
});

const HOY = '2026-12-06';
const sumar = (n: number) => new Date(Date.UTC(2026, 11, 6 + n)).toISOString().slice(0, 10);
const cli = (o: Partial<Cliente>): Cliente => ({
  id: '1', nombre: 'Ana Mora', telefono: '88887777', plan: 'Mensualidad', metodo_pago: 'Sinpe', fecha_pago: null,
  fecha_vencimiento: sumar(10), combo: null, activo: true, created_at: '', updated_at: '', ...o,
});
const est = (n: number) => estadoPago(cli({ fecha_vencimiento: sumar(n) }), HOY);

describe('estado de pago', () => {
  it('inactivo y sin fecha', () => {
    expect(estadoPago(cli({ activo: false }), HOY)).toMatchObject({ key: 'inactivo', label: 'Inactivo', cls: 'c-gray' });
    expect(estadoPago(cli({ fecha_vencimiento: null }), HOY)).toMatchObject({ key: 'sinfecha', label: 'Sin fecha de pago' });
  });
  it('moroso (singular y plural)', () => {
    expect(est(-1)).toMatchObject({ key: 'moroso', label: 'Moroso · 1 día', cls: 'c-mor' });
    expect(est(-3).label).toBe('Moroso · 3 días');
  });
  it('bordes 0, 1, 3, 4, 5 y 6', () => {
    expect(est(0)).toMatchObject({ key: 'hoy', label: 'Vence hoy', cls: 'c-hoy' });
    expect(est(1)).toMatchObject({ key: 'proximo', label: 'Próximo · 1 día', cls: 'c-prox' });
    expect(est(3)).toMatchObject({ key: 'proximo', label: 'Próximo · 3 días' });
    expect(est(4)).toMatchObject({ key: 'aviso', label: 'Aviso · 4 días', cls: 'c-aviso' });
    expect(est(5)).toMatchObject({ key: 'aviso', label: 'Aviso · 5 días' });
    expect(est(6)).toMatchObject({ key: 'aldia', label: 'Al día · 6 días', cls: 'c-ok' });
  });
});

describe('calcular vencimiento', () => {
  it('mensualidad: +1 mes', () => expect(calcularVencimiento('2026-11-18', 'Mensualidad')).toBe('2026-12-18'));
  it('mensualidad: fin de mes (31 ene → 28 feb)', () => {
    expect(calcularVencimiento('2026-01-31', 'Mensualidad')).toBe('2026-02-28');
    expect(calcularVencimiento('2028-01-31', 'Mensualidad')).toBe('2028-02-29');
    expect(calcularVencimiento('2026-03-31', 'Mensualidad')).toBe('2026-04-30');
  });
  it('mensualidad: cambio de año', () => expect(calcularVencimiento('2026-12-15', 'Mensualidad')).toBe('2027-01-15'));
  it('quincena: +15 días, cruzando de mes', () => {
    expect(calcularVencimiento('2026-12-06', 'Quincena')).toBe('2026-12-21');
    expect(calcularVencimiento('2026-12-20', 'Quincena')).toBe('2027-01-04');
  });
  it('sin fecha → vacío', () => expect(calcularVencimiento('', 'Mensualidad')).toBe(''));
});

describe('formatos y búsqueda', () => {
  it('fecha dd/mm/aaaa', () => {
    expect(formatoFecha('2026-12-18')).toBe('18/12/2026');
    expect(formatoFecha(null)).toBe('Sin fecha');
  });
  it('teléfono', () => {
    expect(telefonoFmt('88887777')).toBe('8888 7777');
    expect(telefonoFmt(null)).toBe('Sin teléfono');
  });
  it('normalizar quita tildes y mayúsculas', () => expect(normalizar('JOSÉ Pablo Sofía')).toBe('jose pablo sofia'));
});

describe('whatsapp', () => {
  const texto = (n: number) => decodeURIComponent(waLink(cli({ fecha_vencimiento: sumar(n) }), est(n)).split('?text=')[1]);
  it('agrega 506 a números de 8 dígitos', () => expect(waLink(cli({}), est(10))).toMatch(/^https:\/\/wa\.me\/50688887777\?text=/));
  it('moroso', () => expect(texto(-2)).toBe('Hola Ana, le saludamos de SpaceFit Gym. Le recordamos que su mensualidad venció el 04/12/2026. ¡Le esperamos para ponerse al día!'));
  it('vence hoy', () => expect(texto(0)).toBe('Hola Ana, le saludamos de SpaceFit Gym. Le recordamos que su mensualidad vence hoy (06/12/2026). ¡Gracias por entrenar con nosotros!'));
  it('próximo', () => expect(texto(1)).toBe('Hola Ana, le saludamos de SpaceFit Gym. Le recordamos que su mensualidad vence el 07/12/2026 (en 1 día). ¡Gracias por entrenar con nosotros!'));
});

describe('orden de clientes', () => {
  it('urgentes primero, luego sin fecha, al final inactivos', () => {
    const filas = filasClientes([
      cli({ id: 'a', nombre: 'Inactiva', activo: false }),
      cli({ id: 'b', nombre: 'Sin fecha', fecha_vencimiento: null }),
      cli({ id: 'c', nombre: 'Al día', fecha_vencimiento: sumar(20) }),
      cli({ id: 'd', nombre: 'Morosa', fecha_vencimiento: sumar(-4) }),
      cli({ id: 'e', nombre: 'Hoy', fecha_vencimiento: sumar(0) }),
    ], HOY);
    expect(filas.map((f) => f.c.id)).toEqual(['d', 'e', 'c', 'b', 'a']);
  });
});

describe('bloques de citas', () => {
  it('34 bloques, de 05:00 a 21:30', () => {
    expect(HORAS).toHaveLength(34);
    expect([HORAS[0], HORAS[1], HORAS[33]]).toEqual(['05:00', '05:30', '21:30']);
  });
  it('formato de 12 horas', () => {
    expect(['05:00', '11:30', '12:00', '12:30', '13:00', '18:30', '21:30'].map(hora12))
      .toEqual(['5:00 a. m.', '11:30 a. m.', '12:00 p. m.', '12:30 p. m.', '1:00 p. m.', '6:30 p. m.', '9:30 p. m.']);
  });
  it('cada cita dura 30 min (el último bloque termina a las 10:00 p. m.)', () => {
    expect(hora12(masMedia('05:00'))).toBe('5:30 a. m.');
    expect(hora12(masMedia('21:30'))).toBe('10:00 p. m.');
  });
  it('desplazar día cruzando de mes y de año', () => {
    expect(desplazarDia('2026-12-31', 1)).toBe('2027-01-01');
    expect(desplazarDia('2026-03-01', -1)).toBe('2026-02-28');
  });
  const cita = { id: 'x', fecha: HOY, hora: '06:00', cliente_nombre: 'Ana', cliente_id: null, created_at: '', updated_at: '' } as Cita;
  it('detecta el bloque «ahora» y los que ya pasaron', () => {
    const b = bloquesDelDia([cita], HOY, HOY, 6 * 60 + 15); // 6:15 a. m.
    const por = (hm: string) => b.find((x) => x.hm === hm)!;
    expect(por('06:00')).toMatchObject({ ahora: true, pasada: false, cita });
    expect(por('05:30')).toMatchObject({ ahora: false, pasada: true });
    expect(por('06:30')).toMatchObject({ ahora: false, pasada: false, cita: null });
  });
  it('en el límite exacto 6:30 el bloque de 6:00 ya pasó y el de 6:30 es «ahora»', () => {
    const b = bloquesDelDia([], HOY, HOY, 6 * 60 + 30);
    expect(b.find((x) => x.hm === '06:00')).toMatchObject({ ahora: false, pasada: true });
    expect(b.find((x) => x.hm === '06:30')).toMatchObject({ ahora: true, pasada: false });
  });
  it('días pasados: todo pasó; días futuros: nada pasó ni es ahora', () => {
    expect(bloquesDelDia([], '2026-12-05', HOY, 600).every((x) => x.pasada && !x.ahora)).toBe(true);
    expect(bloquesDelDia([], '2026-12-07', HOY, 600).every((x) => !x.pasada && !x.ahora)).toBe(true);
  });
  it('los tramos reparten los 34 bloques: 14 mañana, 12 tarde, 8 noche', () => {
    const n = TRAMOS.map((t) => HORAS.filter((hm) => { const m = Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3)); return m >= t.desde && m < t.hasta; }).length);
    expect(n).toEqual([14, 12, 8]);
  });
});

const prod = (o: Partial<Producto>): Producto => ({ id: 'p', nombre: 'P', categoria: 'Otros', precio: 1000, stock: 5, stock_minimo: 3, created_at: '', updated_at: '', ...o });

describe('inventario', () => {
  it('colones con separador de miles', () => {
    expect(colones(32000)).toMatch(/^₡32\s000$/);
    expect(colones(0)).toBe('₡0');
    expect(colones(null)).toBe('₡0');
  });
  it('estado del stock: 0, igual al mínimo y sobre el mínimo', () => {
    expect(estadoStock(prod({ stock: 0 }))).toMatchObject({ label: 'Agotado', cls: 'c-mor', orden: 0 });
    expect(estadoStock(prod({ stock: 3, stock_minimo: 3 }))).toMatchObject({ label: 'Stock bajo', cls: 'c-prox', orden: 1 });
    expect(estadoStock(prod({ stock: 4, stock_minimo: 3 }))).toMatchObject({ label: 'Disponible', cls: 'c-ok', orden: 2 });
  });
  it('un producto con mínimo 0 y stock 0 está agotado, no «bajo»', () => {
    expect(estadoStock(prod({ stock: 0, stock_minimo: 0 })).label).toBe('Agotado');
  });
  it('resumen: productos, unidades, valor y bajos', () => {
    expect(resumenInventario([prod({ stock: 2, precio: 500 }), prod({ stock: 10, precio: 100, stock_minimo: 1 }), prod({ stock: 0, precio: 900 })]))
      .toEqual({ total: 3, unidades: 12, valor: 2000, bajos: 2 });
  });
  it('bajos: agotados primero, luego menos stock', () => {
    const r = productosBajos([prod({ id: 'a', stock: 2 }), prod({ id: 'b', stock: 0 }), prod({ id: 'c', stock: 1 }), prod({ id: 'd', stock: 9 })]);
    expect(r.map((p) => p.id)).toEqual(['b', 'c', 'a']);
  });
});

describe('panel principal', () => {
  const filas = filasClientes([
    cli({ id: '1', nombre: 'A', fecha_vencimiento: sumar(-2) }),
    cli({ id: '2', nombre: 'B', fecha_vencimiento: sumar(0) }),
    cli({ id: '3', nombre: 'C', fecha_vencimiento: sumar(2), plan: 'Quincena' }),
    cli({ id: '4', nombre: 'D', fecha_vencimiento: sumar(5) }),
    cli({ id: '5', nombre: 'E', fecha_vencimiento: sumar(30) }),
    cli({ id: '6', nombre: 'F', activo: false }),
  ], HOY);
  it('indicadores', () => {
    expect(resumenClientes(filas)).toEqual({ activos: 5, aldia: 1, porvencer: 2, hoy: 1, moroso: 1, mensual: 4, quincena: 1 });
  });
  it('requieren atención: sin los al día ni los inactivos', () => {
    expect(requierenAtencion(filas).map((r) => r.c.id)).toEqual(['1', '2', '3', '4']);
    expect(requierenAtencion(filas, 2)).toHaveLength(2);
  });
});

describe('tiempo real', () => {
  it('ignora eventos más viejos que lo que ya se tiene', () => {
    expect(esMasReciente({ updated_at: '2026-12-06T10:00:00.100+00:00' }, { updated_at: '2026-12-06T10:00:00.200+00:00' })).toBe(false);
    expect(esMasReciente({ updated_at: '2026-12-06T10:00:00.300+00:00' }, { updated_at: '2026-12-06T10:00:00.200+00:00' })).toBe(true);
  });
  it('acepta el mismo instante (el eco de la propia escritura) y fechas ilegibles', () => {
    expect(esMasReciente({ updated_at: '2026-12-06T10:00:00+00:00' }, { updated_at: '2026-12-06T10:00:00+00:00' })).toBe(true);
    expect(esMasReciente({ updated_at: '' }, { updated_at: '2026-12-06T10:00:00+00:00' })).toBe(true);
  });
});

describe('usuarios del personal', () => {
  it('valida el nombre de usuario', () => {
    expect(validarUsuario('maria.r')).toBeNull();
    expect(validarUsuario('  Maria  ')).toBeNull();
    expect(validarUsuario('')).toMatch(/Escriba/);
    expect(validarUsuario('ma')).toMatch(/3 a 30/);
    expect(validarUsuario('maría')).toMatch(/3 a 30/);
    expect(validarUsuario('a@b.com')).toMatch(/sin @/);
    expect(validarUsuario('x'.repeat(31))).toMatch(/3 a 30/);
  });
  it('contraseña: 8 a 72 bytes', () => {
    expect(validarContrasena('1234567')).toMatch(/8 caracteres/);
    expect(validarContrasena('12345678')).toBeNull();
    expect(validarContrasena('x'.repeat(73))).toMatch(/larga/);
  });
  it('protege la propia cuenta y al último administrador', () => {
    const base = { idObjetivo: 'a', idYo: 'b', objetivoEsAdmin: false, totalAdmins: 1 };
    expect(errorAlEliminarUsuario(base)).toBeNull();
    expect(errorAlEliminarUsuario({ ...base, idObjetivo: 'b' })).toMatch(/propia cuenta/);
    expect(errorAlEliminarUsuario({ ...base, objetivoEsAdmin: true })).toMatch(/último administrador/);
    expect(errorAlEliminarUsuario({ ...base, objetivoEsAdmin: true, totalAdmins: 2 })).toBeNull();
  });
});

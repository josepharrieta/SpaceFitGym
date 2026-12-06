import { describe, expect, it } from 'vitest';
import { fechaCsvAIso, importarCsv, parseCsv } from './importar';

const ENC = 'Nombre,Telefono,Fecha de pago,Fecha de Vencimiento,Plan,Metodo de Pago,Estado,Combos';

describe('parseCsv', () => {
  it('comillas, comas internas y saltos de línea dentro de comillas', () => {
    expect(parseCsv('a,b\n"x, y","l1\nl2"\n')).toEqual([['a', 'b'], ['x, y', 'l1\nl2']]);
    expect(parseCsv('a,"di ""hola"""')).toEqual([['a', 'di "hola"']]);
  });
  it('detecta ; (Excel en español), quita el BOM y acepta CRLF', () => {
    expect(parseCsv('\uFEFFa;b\r\n1;2\r\n')).toEqual([['a', 'b'], ['1', '2']]);
  });
});

describe('fechaCsvAIso', () => {
  it('d/m/aaaa → date', () => {
    expect(fechaCsvAIso('18/11/2026')).toBe('2026-11-18');
    expect(fechaCsvAIso('1/2/2026')).toBe('2026-02-01');
    expect(fechaCsvAIso('5/3/26')).toBe('2026-03-05');
    expect(fechaCsvAIso('18/11/2026 0:00')).toBe('2026-11-18');
    expect(fechaCsvAIso('2026-11-18')).toBe('2026-11-18');
  });
  it('vacío o imposible → null', () => {
    expect(fechaCsvAIso('')).toBeNull();
    expect(fechaCsvAIso('31/02/2026')).toBeNull();
    expect(fechaCsvAIso('mañana')).toBeNull();
  });
});

describe('importarCsv', () => {
  it('convierte plan, método, teléfono y celdas vacías', () => {
    const r = importarCsv(`${ENC}\nAna Mora,8888-7777,18/11/2026,18/12/2026,Mensulidad,sinpe,Activo,Ana y Carlos\nLuis,,,,Quincena,Efectivo,Inactivo,`);
    expect(r.errores).toEqual([]);
    expect(r.avisos).toEqual([]);
    expect(r.filas).toEqual([
      { nombre: 'Ana Mora', telefono: '88887777', plan: 'Mensualidad', metodo_pago: 'Sinpe', fecha_pago: '2026-11-18', fecha_vencimiento: '2026-12-18', combo: 'Ana y Carlos', activo: true },
      { nombre: 'Luis', telefono: null, plan: 'Quincena', metodo_pago: 'Efectivo', fecha_pago: null, fecha_vencimiento: null, combo: null, activo: false },
    ]);
  });
  it('encabezados con tildes y mayúsculas, y separador ;', () => {
    const r = importarCsv('NOMBRE;Teléfono;Fecha de Pago;Fecha de vencimiento;Plan;Método de Pago;Estado;Combos\nJosé;61205587;1/12/2026;1/1/2027;Mensualidad;Sinpe;Activo;');
    expect(r.filas[0]).toMatchObject({ nombre: 'José', telefono: '61205587', fecha_vencimiento: '2027-01-01' });
  });
  it('avisa de valores raros pero no pierde la fila', () => {
    const r = importarCsv(`${ENC}\nPedro,,31/02/2026,,Anual,Bitcoin,Moroso,`);
    expect(r.filas).toHaveLength(1);
    expect(r.filas[0]).toMatchObject({ plan: 'Mensualidad', metodo_pago: 'Sinpe', fecha_pago: null, activo: true });
    expect(r.avisos).toHaveLength(4);
  });
  it('omite filas sin nombre y repetidas, e ignora filas en blanco', () => {
    const r = importarCsv(`${ENC}\n,8888,,,,,,\nAna,8888,,,Quincena,Sinpe,,\n,,,,,,,\nANA,8888,,,Quincena,Sinpe,,`);
    expect(r.filas.map((f) => f.nombre)).toEqual(['Ana']);
    expect(r.errores).toEqual(['Fila 2: no tiene nombre, se omite.']);
    expect(r.avisos.some((a) => a.includes('repetida'))).toBe(true);
  });
  it('sin columna Nombre → error', () => {
    expect(importarCsv('Telefono\n8888').errores[0]).toMatch(/Nombre/);
  });
});

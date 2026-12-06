'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ahoraCR, calcularVencimiento, formatoFecha, HORAS, hora12, normalizar } from '@/lib/reglas';
import { CATEGORIAS, type Categoria, type Cita, type Cliente, type Metodo, type Plan, type Producto } from '@/lib/tipos';
import type { FormCita, Resultado } from '@/lib/useCitas';
import type { FormCliente } from '@/lib/useClientes';
import type { DatosProducto } from '@/lib/useProductos';

const X = <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>;

function Overlay({ onCerrar, children }: { onCerrar: () => void; children: ReactNode }) {
  // En el body: dentro de una sección animada (transform) el «fixed» quedaría recortado a esa sección.
  return createPortal(<div className="overlay" onClick={(e) => { if (e.target === e.currentTarget) onCerrar(); }}>{children}</div>, document.body);
}

const METODOS: Metodo[] = ['Sinpe', 'Efectivo', 'Tarjeta', 'Transferencia'];
const PLANES: Plan[] = ['Mensualidad', 'Quincena'];

function Botones({ onCerrar, enviar, enviando }: { onCerrar: () => void; enviar: string; enviando: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
      <button type="button" className="btn" onClick={onCerrar}>Cancelar</button>
      <button type="submit" className="btn btn-primary" disabled={enviando}>{enviar}</button>
    </div>
  );
}

/* ---------- Cliente (nuevo / editar) ---------- */
export function ModalCliente({ cliente, onCerrar, onGuardar }: { cliente: Cliente | null; onCerrar: () => void; onGuardar: (f: FormCliente) => Promise<boolean> }) {
  const [f, setF] = useState<FormCliente>(() => {
    if (cliente) {
      return { nombre: cliente.nombre, telefono: cliente.telefono ?? '', plan: cliente.plan, metodo: cliente.metodo_pago, pago: cliente.fecha_pago ?? '', venc: cliente.fecha_vencimiento ?? '', combo: cliente.combo ?? '', activo: cliente.activo };
    }
    const hoy = ahoraCR().fecha;
    return { nombre: '', telefono: '', plan: 'Mensualidad', metodo: 'Sinpe', pago: hoy, venc: calcularVencimiento(hoy, 'Mensualidad'), combo: '', activo: true };
  });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const titulo = cliente ? 'Editar cliente' : 'Nuevo cliente';

  // El vencimiento se recalcula al cambiar la fecha de pago o el plan, pero se puede editar a mano.
  const poner = (k: keyof FormCliente, v: string | boolean) => {
    setF((prev) => {
      const n = { ...prev, [k]: v } as FormCliente;
      if ((k === 'pago' || k === 'plan') && n.pago) n.venc = calcularVencimiento(n.pago, n.plan);
      return n;
    });
    setError('');
  };

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!f.nombre.trim()) { setError('Escriba el nombre del cliente.'); return; }
    setEnviando(true);
    if (await onGuardar(f)) onCerrar();
    setEnviando(false);
  }

  return (
    <Overlay onCerrar={onCerrar}>
      <form className="modal" role="dialog" aria-modal="true" aria-label={titulo} onSubmit={enviar}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <h2 className="h-title" style={{ margin: 0, fontSize: 22, color: '#FFFFFF' }}>{titulo}</h2>
          <button type="button" className="icon-btn" aria-label="Cerrar" onClick={onCerrar}>{X}</button>
        </div>
        <div className="grid2">
          <div className="field span2"><label htmlFor="fc-nombre">Nombre completo</label><input id="fc-nombre" className="inp" type="text" placeholder="Ej: María Rodríguez Soto" value={f.nombre} onChange={(e) => poner('nombre', e.target.value)} /></div>
          <div className="field"><label htmlFor="fc-tel">Teléfono</label><input id="fc-tel" className="inp" type="tel" inputMode="numeric" placeholder="8888 8888" value={f.telefono} onChange={(e) => poner('telefono', e.target.value)} /></div>
          <div className="field"><label htmlFor="fc-plan">Plan</label>
            <select id="fc-plan" className="inp" value={f.plan} onChange={(e) => poner('plan', e.target.value)}>{PLANES.map((p) => <option key={p} value={p}>{p}</option>)}</select>
          </div>
          <div className="field"><label htmlFor="fc-pago">Fecha de pago</label><input id="fc-pago" className="inp" type="date" value={f.pago} onChange={(e) => poner('pago', e.target.value)} /></div>
          <div className="field"><label htmlFor="fc-venc">Fecha de vencimiento</label><input id="fc-venc" className="inp" type="date" value={f.venc} onChange={(e) => poner('venc', e.target.value)} /></div>
          <div className="field"><label htmlFor="fc-metodo">Método de pago</label>
            <select id="fc-metodo" className="inp" value={f.metodo} onChange={(e) => poner('metodo', e.target.value)}>{METODOS.map((m) => <option key={m} value={m}>{m}</option>)}</select>
          </div>
          <div className="field"><label htmlFor="fc-activo">Estado</label>
            <select id="fc-activo" className="inp" value={f.activo ? 'Activo' : 'Inactivo'} onChange={(e) => poner('activo', e.target.value === 'Activo')}><option value="Activo">Activo</option><option value="Inactivo">Inactivo</option></select>
          </div>
          <div className="field span2"><label htmlFor="fc-combo">Combo (opcional)</label><input id="fc-combo" className="inp" type="text" placeholder="Ej: Ana y Carlos" value={f.combo} onChange={(e) => poner('combo', e.target.value)} /><span className="hint">Escriba el mismo nombre de combo en cada persona del grupo. El vencimiento se calcula solo según el plan y se puede ajustar.</span></div>
        </div>
        {error && <span className="err">{error}</span>}
        <Botones onCerrar={onCerrar} enviar="Guardar cliente" enviando={enviando} />
      </form>
    </Overlay>
  );
}

/* ---------- Registrar pago ---------- */
export function ModalPago({ cliente, onCerrar, onPagar }: { cliente: Cliente; onCerrar: () => void; onPagar: (fecha: string, plan: Plan, metodo: Metodo) => Promise<boolean> }) {
  const [pago, setPago] = useState(() => ahoraCR().fecha);
  const [plan, setPlan] = useState<Plan>(cliente.plan);
  const [metodo, setMetodo] = useState<Metodo>(cliente.metodo_pago);
  const [enviando, setEnviando] = useState(false);
  const fecha = pago || ahoraCR().fecha;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setEnviando(true);
    if (await onPagar(fecha, plan, metodo)) onCerrar();
    setEnviando(false);
  }

  return (
    <Overlay onCerrar={onCerrar}>
      <form className="modal" role="dialog" aria-modal="true" aria-label="Registrar pago" onSubmit={enviar} style={{ maxWidth: 520 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <h2 className="h-title" style={{ margin: 0, fontSize: 22, color: '#FFFFFF' }}>Registrar pago</h2>
            <p style={{ margin: '6px 0 0', fontSize: 14, color: '#A9B3BE' }}>{cliente.nombre} · vencía {formatoFecha(cliente.fecha_vencimiento)}</p>
          </div>
          <button type="button" className="icon-btn" aria-label="Cerrar" onClick={onCerrar}>{X}</button>
        </div>
        <div className="grid2">
          <div className="field"><label htmlFor="fp-pago">Fecha de pago</label><input id="fp-pago" className="inp" type="date" value={pago} onChange={(e) => setPago(e.target.value)} /></div>
          <div className="field"><label htmlFor="fp-plan">Plan</label>
            <select id="fp-plan" className="inp" value={plan} onChange={(e) => setPlan(e.target.value as Plan)}>{PLANES.map((p) => <option key={p} value={p}>{p}</option>)}</select>
          </div>
          <div className="field span2"><label htmlFor="fp-metodo">Método de pago</label>
            <select id="fp-metodo" className="inp" value={metodo} onChange={(e) => setMetodo(e.target.value as Metodo)}>{METODOS.map((m) => <option key={m} value={m}>{m}</option>)}</select>
          </div>
        </div>
        <div style={{ padding: '16px 18px', borderRadius: 18, background: 'rgba(56,189,248,.1)', border: '1px solid rgba(125,211,245,.3)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 14, color: '#CFE9F5' }}>Nuevo vencimiento</span>
          <strong className="h-title" style={{ fontSize: 22, color: '#FFFFFF' }}>{formatoFecha(calcularVencimiento(fecha, plan))}</strong>
        </div>
        <Botones onCerrar={onCerrar} enviar="Confirmar pago" enviando={enviando} />
      </form>
    </Overlay>
  );
}

/* ---------- Confirmar eliminación ---------- */
export function ModalConfirmar({ texto, onCerrar, onConfirmar }: { texto: string; onCerrar: () => void; onConfirmar: () => Promise<boolean> }) {
  const [enviando, setEnviando] = useState(false);
  async function confirmar() {
    setEnviando(true);
    if (await onConfirmar()) onCerrar();
    setEnviando(false);
  }
  return (
    <Overlay onCerrar={onCerrar}>
      <div className="modal" role="alertdialog" aria-modal="true" aria-label="Confirmar eliminación" style={{ maxWidth: 440 }}>
        <h2 className="h-title" style={{ margin: 0, fontSize: 22, color: '#FFFFFF' }}>¿Eliminar registro?</h2>
        <p style={{ margin: 0, fontSize: 15, color: '#C9D2DB', lineHeight: 1.5 }}>{texto}</p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn" onClick={onCerrar}>Cancelar</button>
          <button type="button" className="btn btn-danger" disabled={enviando} onClick={confirmar}>Sí, eliminar</button>
        </div>
      </div>
    </Overlay>
  );
}

/* ---------- Cita (nueva / editar) ---------- */
type PropsCita = {
  cita: Cita | null; fecha: string; hora: string; clientes: Cliente[];
  onCerrar: () => void; onGuardar: (f: FormCita) => Promise<Resultado>;
};

export function ModalCita({ cita, fecha, hora, clientes, onCerrar, onGuardar }: PropsCita) {
  const [f, setF] = useState<FormCita>(() => (cita ? { nombre: cita.cliente_nombre, fecha: cita.fecha, hora: cita.hora } : { nombre: '', fecha, hora }));
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const titulo = cita ? 'Editar cita' : 'Nueva cita';
  const poner = (k: keyof FormCita, v: string) => { setF((p) => ({ ...p, [k]: v })); setError(''); };

  const q = normalizar(f.nombre).trim();
  const sugerencias = clientes
    .filter((c) => c.activo && (!q || normalizar(c.nombre).includes(q)) && normalizar(c.nombre) !== q)
    .slice(0, 6);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!f.nombre.trim()) { setError('Escriba el nombre del cliente.'); return; }
    if (!f.fecha) { setError('Elija la fecha de la cita.'); return; }
    setEnviando(true);
    const r = await onGuardar(f);
    if (r.ok) onCerrar();
    else if (r.error) setError(r.error);
    setEnviando(false);
  }

  return (
    <Overlay onCerrar={onCerrar}>
      <form className="modal" role="dialog" aria-modal="true" aria-label={titulo} onSubmit={enviar} style={{ maxWidth: 540 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <h2 className="h-title" style={{ margin: 0, fontSize: 22, color: '#FFFFFF' }}>{titulo}</h2>
            <p style={{ margin: '6px 0 0', fontSize: 14, color: '#A9B3BE' }}>Cada cita dura 30 minutos</p>
          </div>
          <button type="button" className="icon-btn" aria-label="Cerrar" onClick={onCerrar}>{X}</button>
        </div>
        <div className="grid2">
          <div className="field span2">
            <label htmlFor="fci-nombre">Cliente</label>
            <input id="fci-nombre" className="inp" type="text" autoComplete="off" placeholder="Escriba el nombre del cliente" value={f.nombre} onChange={(e) => poner('nombre', e.target.value)} />
            {sugerencias.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                {sugerencias.map((c) => <button key={c.id} type="button" className="pill" onClick={() => poner('nombre', c.nombre)}>{c.nombre}</button>)}
              </div>
            )}
          </div>
          <div className="field"><label htmlFor="fci-fecha">Fecha</label><input id="fci-fecha" className="inp" type="date" value={f.fecha} onChange={(e) => poner('fecha', e.target.value)} /></div>
          <div className="field"><label htmlFor="fci-hora">Hora</label>
            <select id="fci-hora" className="inp" value={f.hora} onChange={(e) => poner('hora', e.target.value)}>{HORAS.map((h) => <option key={h} value={h}>{hora12(h)}</option>)}</select>
          </div>
        </div>
        {error && <span className="err">{error}</span>}
        <Botones onCerrar={onCerrar} enviar="Guardar cita" enviando={enviando} />
      </form>
    </Overlay>
  );
}

/* ---------- Producto (nuevo / editar) ---------- */
export function ModalProducto({ producto, categoria, onCerrar, onGuardar }: { producto: Producto | null; categoria: Categoria; onCerrar: () => void; onGuardar: (d: DatosProducto) => Promise<boolean> }) {
  const [f, setF] = useState(() => producto
    ? { nombre: producto.nombre, categoria: producto.categoria, precio: String(producto.precio), stock: String(producto.stock), min: String(producto.stock_minimo) }
    : { nombre: '', categoria, precio: '', stock: '', min: '3' });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const titulo = producto ? 'Editar producto' : 'Agregar producto';
  const poner = (k: keyof typeof f, v: string) => { setF((p) => ({ ...p, [k]: v })); setError(''); };

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!f.nombre.trim()) { setError('Escriba el nombre del producto.'); return; }
    const num = (v: string) => Math.max(0, Math.round(Number(v) || 0));
    setEnviando(true);
    if (await onGuardar({ nombre: f.nombre.trim(), categoria: f.categoria as Categoria, precio: num(f.precio), stock: num(f.stock), stock_minimo: num(f.min) })) onCerrar();
    setEnviando(false);
  }

  return (
    <Overlay onCerrar={onCerrar}>
      <form className="modal" role="dialog" aria-modal="true" aria-label={titulo} onSubmit={enviar} style={{ maxWidth: 560 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <h2 className="h-title" style={{ margin: 0, fontSize: 22, color: '#FFFFFF' }}>{titulo}</h2>
          <button type="button" className="icon-btn" aria-label="Cerrar" onClick={onCerrar}>{X}</button>
        </div>
        <div className="grid2">
          <div className="field span2"><label htmlFor="fpr-nombre">Nombre del producto</label><input id="fpr-nombre" className="inp" type="text" placeholder="Ej: Creatina monohidratada 300 g" value={f.nombre} onChange={(e) => poner('nombre', e.target.value)} /></div>
          <div className="field"><label htmlFor="fpr-cat">Categoría</label>
            <select id="fpr-cat" className="inp" value={f.categoria} onChange={(e) => poner('categoria', e.target.value)}>{CATEGORIAS.map((c) => <option key={c} value={c}>{c}</option>)}</select>
          </div>
          <div className="field"><label htmlFor="fpr-precio">Precio de venta (₡)</label><input id="fpr-precio" className="inp" type="number" min="0" step="50" inputMode="numeric" placeholder="0" value={f.precio} onChange={(e) => poner('precio', e.target.value)} /></div>
          <div className="field"><label htmlFor="fpr-stock">Cantidad en stock</label><input id="fpr-stock" className="inp" type="number" min="0" step="1" inputMode="numeric" placeholder="0" value={f.stock} onChange={(e) => poner('stock', e.target.value)} /></div>
          <div className="field"><label htmlFor="fpr-min">Stock mínimo (alerta)</label><input id="fpr-min" className="inp" type="number" min="0" step="1" inputMode="numeric" placeholder="0" value={f.min} onChange={(e) => poner('min', e.target.value)} /></div>
        </div>
        {error && <span className="err">{error}</span>}
        <Botones onCerrar={onCerrar} enviar="Guardar producto" enviando={enviando} />
      </form>
    </Overlay>
  );
}

/* ---------- Usuarios del personal ---------- */
export function ModalUsuarioNuevo({ onCerrar, onCrear }: { onCerrar: () => void; onCrear: (usuario: string, clave: string, admin: boolean) => Promise<string | null> }) {
  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [admin, setAdmin] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setEnviando(true);
    const err = await onCrear(usuario, clave, admin);
    if (err) setError(err);
    else onCerrar();
    setEnviando(false);
  }

  return (
    <Overlay onCerrar={onCerrar}>
      <form className="modal" role="dialog" aria-modal="true" aria-label="Nuevo usuario" onSubmit={enviar} style={{ maxWidth: 520 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <h2 className="h-title" style={{ margin: 0, fontSize: 22, color: '#FFFFFF' }}>Nuevo usuario</h2>
          <button type="button" className="icon-btn" aria-label="Cerrar" onClick={onCerrar}>{X}</button>
        </div>
        <div className="grid2">
          <div className="field span2"><label htmlFor="fu-usuario">Usuario</label><input id="fu-usuario" className="inp" type="text" autoComplete="off" autoCapitalize="none" placeholder="Ej: maria" value={usuario} onChange={(e) => { setUsuario(e.target.value); setError(''); }} /></div>
          <div className="field span2"><label htmlFor="fu-clave">Contraseña</label><input id="fu-clave" className="inp" type="password" autoComplete="new-password" placeholder="Mínimo 8 caracteres" value={clave} onChange={(e) => { setClave(e.target.value); setError(''); }} /></div>
          <div className="field span2">
            <label htmlFor="fu-admin" style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
              <input id="fu-admin" type="checkbox" checked={admin} onChange={(e) => setAdmin(e.target.checked)} style={{ width: 20, height: 20 }} />
              Administrador (puede crear, eliminar y cambiar contraseñas de usuarios)
            </label>
          </div>
        </div>
        {error && <span className="err" role="alert">{error}</span>}
        <Botones onCerrar={onCerrar} enviar="Crear usuario" enviando={enviando} />
      </form>
    </Overlay>
  );
}

export function ModalClave({ usuario, onCerrar, onCambiar }: { usuario: string; onCerrar: () => void; onCambiar: (clave: string) => Promise<string | null> }) {
  const [clave, setClave] = useState('');
  const [repetir, setRepetir] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (clave !== repetir) { setError('Las contraseñas no coinciden.'); return; }
    setEnviando(true);
    const err = await onCambiar(clave);
    if (err) setError(err);
    else onCerrar();
    setEnviando(false);
  }

  return (
    <Overlay onCerrar={onCerrar}>
      <form className="modal" role="dialog" aria-modal="true" aria-label="Cambiar contraseña" onSubmit={enviar} style={{ maxWidth: 480 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <h2 className="h-title" style={{ margin: 0, fontSize: 22, color: '#FFFFFF' }}>Cambiar contraseña</h2>
            <p style={{ margin: '6px 0 0', fontSize: 14, color: '#A9B3BE' }}>Usuario: {usuario}</p>
          </div>
          <button type="button" className="icon-btn" aria-label="Cerrar" onClick={onCerrar}>{X}</button>
        </div>
        <div className="grid2">
          <div className="field span2"><label htmlFor="fk-clave">Nueva contraseña</label><input id="fk-clave" className="inp" type="password" autoComplete="new-password" placeholder="Mínimo 8 caracteres" value={clave} onChange={(e) => { setClave(e.target.value); setError(''); }} /></div>
          <div className="field span2"><label htmlFor="fk-repetir">Repita la contraseña</label><input id="fk-repetir" className="inp" type="password" autoComplete="new-password" value={repetir} onChange={(e) => { setRepetir(e.target.value); setError(''); }} /></div>
        </div>
        {error && <span className="err" role="alert">{error}</span>}
        <Botones onCerrar={onCerrar} enviar="Guardar contraseña" enviando={enviando} />
      </form>
    </Overlay>
  );
}

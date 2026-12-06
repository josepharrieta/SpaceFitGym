# Proyecto: Sistema de control SpaceFit Gym

Vas a construir la versión real (producción) del sistema de control del gimnasio **SpaceFit Gym** (Costa Rica). Ya existe un **prototipo aprobado**. El resultado tiene que verse y funcionar **exactamente igual** que ese prototipo. La diferencia es que los datos ahora viven en **Supabase**, se sincronizan **en tiempo real** entre computadoras y teléfonos, y el sistema se despliega en **Vercel**.

Toda la interfaz, los textos, los comentarios del código dirigidos al usuario y los mensajes de error van en **español de Costa Rica**.

---

## 0. Antes de escribir código

1. Lee completos estos archivos de la carpeta:
   - `referencia/prototipo-spacefit.dc.html`: el prototipo. Es la **fuente de verdad** del diseño y de la lógica.
   - `supabase/schema.sql`: el esquema de base de datos ya probado.
   - `public/logo-badge.png` y `public/logo-wordmark.png`: los logos.
2. Preséntame un plan corto: estructura de carpetas, librerías y orden de trabajo. **Espera mi confirmación** antes de empezar.
3. Si te falta un dato (llaves de Supabase, cuenta de Vercel, dominio), pídemelo. **No lo inventes.**

---

## 1. Cómo leer el prototipo

`referencia/prototipo-spacefit.dc.html` está escrito en un formato de componentes de diseño. No es React, pero se traduce casi 1 a 1:

| En el prototipo | Significa |
|---|---|
| `<helmet><style>…</style></helmet>` | Todo el CSS de la app: clases, colores, animaciones, `@keyframes` y media queries. |
| `{{ algo }}` | Valor calculado en `renderVals()` (como `{algo}` en JSX). |
| `<sc-if value="{{ x }}">…</sc-if>` | Render condicional (`{x && …}`). |
| `<sc-for list="{{ items }}" as="it">…</sc-for>` | Lista (`items.map(it => …)`). |
| `onClick="{{ fn }}"`, `onChange`, `onSubmit` | Eventos de React. |
| `class Component extends DCLogic { … }` | Toda la lógica: estado, reglas de negocio, formato de fechas, mensajes de WhatsApp, validaciones y textos de los toasts. |
| `/_blob/777eb85b02ce46cfbfc5d8bb031324a7` | → `/logo-badge.png` (logo redondo negro) |
| `/_blob/7bb77d44f9778f8c94b98eafbdb3f996` | → `/logo-wordmark.png` (logo sin fondo, en la barra lateral) |

Los datos de `seedClients()`, `seedProducts()` y `seedCitas()` son **de ejemplo e inventados**. **No los cargues** en producción. Tampoco uses `localStorage` para los datos: todo va a Supabase.

---

## 2. Stack

- **Next.js** (versión estable más reciente, App Router) + **TypeScript** + React.
- **Supabase**: Postgres, Auth (correo + contraseña) y Realtime, con `@supabase/supabase-js` y `@supabase/ssr`.
- **CSS:** copia el CSS del `<helmet>` **tal cual** a `app/globals.css` (o CSS modules sin cambiar valores). **No uses Tailwind ni librerías de componentes**: el objetivo es que el resultado sea idéntico, no reinterpretarlo.
- **Fuentes:** Inter (400, 500, 600, 700) y Space Grotesk (500, 600, 700) con `next/font/google`. Mantén los nombres de familia que usa el CSS.
- **Íconos:** los mismos SVG inline del prototipo (trazo, `aria-hidden`).
- **Despliegue:** Vercel, con el repositorio en GitHub.
- **Pruebas:** Vitest para las reglas de negocio. Playwright opcional para flujos.

---

## 3. Fidelidad visual (obligatorio)

- **Mismo diseño:** layout, clases, colores, radios, sombras, efecto *liquid glass* (fondo grafito con manchas azules y grises difuminadas, paneles con `backdrop-filter`), tamaños, espacios y textos.
- **Mismas animaciones, con los mismos tiempos y curvas:**
  - **Inicio de sesión (2.4 s):** al dar «Iniciar sesión», el logo redondo aparece pequeño, crece y luego se agranda hasta desvanecerse mientras entra el sistema (`.intro`, `.intro-logo`, `.app-in`).
  - **Cierre de sesión (2.9 s):** el logo va de grande a pequeño y abajo aparece **«Hasta luego»** con «Sesión cerrada · SpaceFit Gym» (`.outro`). Al terminar, vuelve a la pantalla de login (`.login-in`).
  - **Cambio de sección:**
    - El contenido entra desenfocado y sube, con las tarjetas en cascada (`.view-in`).
    - Un brillo de vidrio cruza cada panel.
    - Las filas de las tablas entran deslizándose desde la izquierda.
    - El título del encabezado cambia con desenfoque (`.title-in`).
    - El botón activo del menú rebota y su ícono gira un poco (`.nav-btn.on`).
  - Las animaciones de cambio de sección deben repetirse **cada vez** que se cambia de sección: vuelve a montar el contenedor, por ejemplo con `key={seccion}`.
  - Modales, toasts y el fondo animado se comportan igual que en el prototipo. Respeta `prefers-reduced-motion` como está en el CSS.
- **Prioridad PC, pero funcional en teléfono:**
  - En pantallas angostas el menú lateral pasa arriba y los grupos de botones se acomodan en varias líneas.
  - Las tablas de clientes e inventario se deslizan de lado.
  - Los formularios pasan a una columna.
  - Usa el mismo patrón `flex-wrap` del prototipo.
- **Accesibilidad:** conserva lo que ya trae el prototipo (`<label>`, `aria-label`, botones reales, objetivos táctiles de 44 px, `aria-pressed`, `role="dialog"`).

---

## 4. Pantallas y funciones

Replica cada pantalla del prototipo con la misma estructura:

1. **Login:** campos Usuario y Contraseña, y botón «Iniciar sesión». Ahora la autenticación es real (ver sección 6). Si las credenciales son incorrectas, muestra un mensaje de error con el estilo `.err` y no lances la animación.
2. **Estructura general:**
   - **Barra lateral:** logo, secciones Inicio, Clientes, Recordatorios (con contador rojo de alertas), Citas (con contador de citas de hoy) e Inventario, y abajo el usuario con el botón «Cerrar sesión».
   - **Encabezado:** título de la sección, saludo según la hora, nombre del usuario y fecha larga. Tiene un botón de campana que lleva a Recordatorios y el botón «Nuevo cliente».
3. **Panel principal:**
   - Indicadores: clientes activos, al día, por vencer (1 a 5 días), vencen hoy y morosos.
   - Lista «Requieren atención», con WhatsApp y «Registrar pago».
   - Tarjetas de planes activos, citas de hoy e inventario bajo.
4. **Clientes:**
   - Buscador (sin importar tildes ni mayúsculas) por nombre, teléfono o combo.
   - Filtros: Todos, Al día, Por vencer, Vence hoy y Morosos, cada uno con su contador.
   - Tabla: Cliente (con etiqueta de combo), Teléfono, Pago, Vencimiento, Plan · Método, Estado y Acciones (Pago, Editar, Eliminar).
   - Orden: primero los más urgentes; después «sin fecha»; al final los inactivos.
   - Modales de nuevo/editar cliente y de confirmación al eliminar.
5. **Recordatorios:**
   - Leyenda de reglas.
   - Grupos Morosos, Vencen hoy, Próximos a vencer y Aviso anticipado, con conteo y descripción.
   - Cada persona tiene «Enviar recordatorio» (WhatsApp) y «Registrar pago».
6. **Citas (agenda del instructor):**
   - Día seleccionado, con botones de día anterior, «Hoy», día siguiente y selector de fecha.
   - Conteo de citas y de espacios libres.
   - Bloques de 30 min de 5:00 a. m. a 10:00 p. m. (34 por día), agrupados en Mañana, Tarde y Noche.
   - Estados visuales de cada bloque: libre, ocupado, ya pasó y «ahora».
   - Modal de cita: Cliente (con sugerencias de clientes activos), Fecha y Hora.
   - Editar la cita tocando el nombre; eliminar con confirmación.
7. **Inventario:**
   - Indicadores: productos, unidades, valor del inventario en ₡ y bajos o agotados.
   - Buscador y filtros por categoría.
   - Tabla con stock −/+ y estado: Disponible, Stock bajo o Agotado.
   - Modal de producto y eliminación con confirmación.
8. **Toasts:** los mismos mensajes del prototipo, por ejemplo «Pago registrado · nuevo vencimiento dd/mm/aaaa» o «Cita agendada: Nombre · 7:00 a. m.».

---

## 5. Reglas de negocio (exactas)

Pásalas a funciones puras en `lib/reglas.ts`, con pruebas en Vitest. Tienen que dar los mismos resultados que el prototipo.

- **Zona horaria:** todo «hoy» y «ahora» se calcula en **America/Costa_Rica** (UTC-6, sin horario de verano), sin importar dónde esté el servidor. Las fechas se guardan como `date` (`YYYY-MM-DD`) y se muestran `dd/mm/aaaa`.
- **Días restantes** = `fecha_vencimiento − hoy`, en días.
- **Estado de pago:**
  - Inactivo → `Inactivo` (gris).
  - Sin fecha → `Sin fecha de pago` (gris).
  - `< 0` → **Moroso** · N día(s) (rojo).
  - `0` → **Vence hoy** (naranja).
  - `1 a 3` → **Próximo** · N día(s) (ámbar).
  - `4 a 5` → **Aviso** · N días (azul; «todavía está bien»).
  - `> 5` → **Al día** · N días (verde).
- **Contador de alertas** (campana y menú) = morosos + vencen hoy + próximos.
- **Registrar pago:** con la fecha de pago (por defecto hoy), el plan y el método se calcula el vencimiento:
  - Mensualidad: **+1 mes**, ajustando a fin de mes (31 ene → 28 feb).
  - Quincena: **+15 días**.
  - El cliente queda activo.
  - Usa la RPC `registrar_pago`, que además guarda el historial en `pagos`.
- **Nuevo cliente:** el vencimiento se calcula solo al cambiar la fecha de pago o el plan, pero se puede editar a mano.
- **WhatsApp:** `https://wa.me/506XXXXXXXX?text=…`. Usa los textos exactos de `waLink()` del prototipo: uno para morosos, otro para vence hoy y otro para los demás.
- **Inventario:**
  - Estados: stock `0` → Agotado; stock `≤ mínimo` → Stock bajo; si no, Disponible.
  - El −/+ usa la RPC `ajustar_stock`: es atómica y nunca baja de 0.
  - Precios en colones, formato `₡32 000` (`toLocaleString('es-CR')`).
- **Citas:**
  - Bloques `05:00`…`21:30` (último bloque 9:30 a 10:00 p. m.), mostrados en formato de 12 h (`6:30 p. m.`).
  - Un solo cliente por bloque. Si la base de datos rechaza por `citas_un_espacio`, muestra: «Ese espacio ya está ocupado por {nombre}. Elija otra hora.»
  - Si el nombre coincide con un cliente, guarda también `cliente_id`.

---

## 6. Base de datos y autenticación (Supabase)

- **Esquema:** ejecuta `supabase/schema.sql` tal cual. Ya está probado, se puede correr más de una vez y trae:
  - Tablas `clientes`, `pagos`, `productos` y `citas`.
  - RPCs `registrar_pago` y `ajustar_stock`.
  - RLS: solo usuarios con sesión iniciada pueden leer o escribir.
  - Tiempo real activado.

  Si cambias algo, hazlo con migraciones (`supabase/migrations`) y explícame por qué.
- **Usuarios:**
  - El personal entra con **usuario + contraseña**. Internamente, si el usuario no trae `@`, conviértelo a `usuario@spacefitgym.cr` y usa `signInWithPassword`.
  - **Desactiva el registro público** (sign-ups). Las cuentas las crea el dueño en Supabase → Authentication → Users.
  - Explícame paso a paso cómo crear la primera cuenta.
- **Sesión:**
  - Protege las rutas con middleware de `@supabase/ssr`. Sin sesión → login.
  - El nombre que se muestra en el encabezado es el usuario, sin el dominio.
  - «Cerrar sesión» hace `signOut()` y muestra la animación de salida.
- **Variables de entorno:** `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Crea un `.env.example` y **nunca** subas llaves al repositorio. La `service_role` key no se usa en el navegador.

---

## 7. Tiempo real

- Suscríbete con `supabase.channel(...).on('postgres_changes', …)` a `clientes`, `productos` y `citas`. Aplica INSERT, UPDATE y DELETE al estado local sin recargar.
- **Prueba de aceptación:** con dos navegadores abiertos (PC y teléfono), si se registra un pago, se agrega una cita o se cambia el stock en uno, el otro lo muestra en **menos de 2 segundos**, con sus contadores e indicadores ya recalculados.
- **Re-cálculo por tiempo:** recalcula los estados de vencimiento y el bloque «ahora» de la agenda cada minuto y al cambiar de día, aunque no haya cambios en la base de datos.
- **Reconexión:** si se cae la conexión, reconecta y vuelve a cargar los datos al recuperar el foco o la red.
- **Errores al guardar:** si falla una escritura, muestra un toast de error claro y deja los datos como estaban.

---

## 8. Importar los clientes del Excel actual

Crea `scripts/importar-clientes.ts` para cargar un CSV exportado del Excel del gimnasio.

- **Columnas:** Nombre, Telefono, Fecha de pago, Fecha de Vencimiento, Plan, Metodo de Pago, Estado y Combos.
- **Conversiones:**
  - Fechas `d/m/aaaa` → `date`.
  - «Mensualidad» / «Mensulidad» → `Mensualidad`.
  - «Quincena» → `Quincena`.
  - «sinpe» / «Sinpe» → `Sinpe`.
  - Teléfono → solo dígitos.
  - Celdas vacías → `null`.
- **Modo:** que tenga un modo de prueba (`--dry-run`) que muestre lo que se va a insertar sin insertar nada.
- **Instrucciones:** escríbeme cómo exportar el Excel a CSV y cómo correr el script.

---

## 9. Despliegue (Vercel) y dominio

1. Repositorio en GitHub → proyecto en Vercel → variables de entorno en Production y Preview.
2. **Dominio deseado: `spacefitgym.cr`** (y `www.spacefitgym.cr`):
   - Los `.cr` se compran en NIC Costa Rica (nic.cr / dominios.cr). Vercel no los vende, así que hay que **apuntar el DNS a Vercel**.
   - Usa los registros exactos que muestre Vercel en Project → Settings → Domains.
   - Explícame paso a paso qué poner en el panel de NIC.
   - Redirige `www` al dominio principal (o al revés) y deja HTTPS automático.
3. **Importante:** el plan Hobby (gratis) de Vercel es solo para uso personal, no comercial. Este es el sistema de un negocio, así que avísame antes de desplegar en producción para decidir entre el plan Pro de Vercel o una alternativa como Cloudflare Pages. No cambies de plataforma sin preguntarme.
4. **Supabase:** en Authentication → URL Configuration, configura el Site URL y los Redirect URLs con el dominio final y con el de Vercel.

---

## 10. Calidad y entrega

- TypeScript estricto, sin `any` innecesarios. Tipos generados de Supabase (`supabase gen types`).
- Estados de carga y vacíos con el mismo estilo del prototipo (los textos de «No hay…» ya están definidos).
- Pruebas de `lib/reglas.ts` que cubran:
  - Cada estado de pago, incluidos los bordes 0, 3, 4, 5 y 6.
  - `+1 mes` en fin de mes y `+15 días`.
  - Bloques de citas: 34 por día, formato 12 h y detección del bloque «ahora».
  - Formato de colones.
- `README.md` en español con:
  - Instalación y variables de entorno.
  - Cómo correr el esquema.
  - Cómo crear usuarios.
  - Cómo importar el Excel.
  - Cómo desplegar.
- **Orden sugerido:**
  1. Proyecto base, CSS y fuentes.
  2. Login y animaciones.
  3. Estructura general y navegación con animaciones.
  4. Clientes y pagos.
  5. Recordatorios.
  6. Citas.
  7. Inventario.
  8. Tiempo real.
  9. Importador.
  10. Despliegue.

  Al terminar cada fase, dime cómo probarla.

**Criterio de terminado:** cada pantalla se ve igual que el prototipo, a la par, en PC (1440 px) y en teléfono (390 px). Todas las funciones de la sección 4 trabajan con datos reales de Supabase. Los cambios se ven en tiempo real en otro dispositivo. Las pruebas pasan. La app está desplegada en Vercel.

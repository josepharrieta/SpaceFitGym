# SpaceFit Gym · Sistema de control

Clientes, pagos, recordatorios por WhatsApp, agenda del instructor e inventario del gimnasio.
Next.js (App Router) + Supabase (Postgres, Auth y Realtime). Todo el texto de la interfaz está en español de Costa Rica.

El diseño y las reglas salen del prototipo aprobado: `referencia/prototipo-spacefit.dc.html`.

## 1. Instalación

Requisitos: Node 20 o más nuevo.

```bash
npm install
cp .env.example .env.local     # en Windows: copy .env.example .env.local
npm run dev                    # http://localhost:3000
```

### Variables de entorno

| Variable | Dónde se saca |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API (Project URL) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API Keys (**Publishable key**, empieza con `sb_publishable_`) |
| `SUPABASE_SECRET_KEY` | *(opcional, solo servidor)* para la sección Usuarios; ver «Administrar usuarios» |

> La `secret` / `service_role` key **solo** se usa en el servidor (`SUPABASE_SECRET_KEY`, rutas `/api/usuarios`). Nunca con el prefijo `NEXT_PUBLIC`, ni en el navegador, ni en el repositorio.
> `.env.local` está en el `.gitignore`; solo `.env.example` (sin llaves) se sube.

## 2. Base de datos

1. En Supabase → **SQL Editor → New query**, pegue todo `supabase/schema.sql` y presione **Run**.
   Se puede correr más de una vez sin problema. Crea las tablas `clientes`, `pagos`, `productos` y `citas`, las funciones
   `registrar_pago` y `ajustar_stock`, las políticas de seguridad (RLS) y activa el tiempo real.
2. Compruebe el tiempo real en Database → Publications → `supabase_realtime`: deben estar las 3 tablas (`clientes`, `productos`, `citas`).

## 3. Usuarios del personal

El registro público **debe estar apagado**: las políticas dan acceso total a cualquier cuenta con sesión, así que solo deben existir las cuentas que usted crea.

1. Supabase → **Authentication → Sign In / Providers → Email** → apague **Allow new users to sign up**.
2. **Authentication → Users → Add user → Create new user**:
   - Email: `usuario@spacefitgym.cr` (el correo no tiene que existir; es solo el nombre interno).
   - Password: la que elija.
   - Marque **Auto Confirm User**.
3. En la pantalla de entrada se escribe solo el usuario (`usuario`); la app le agrega `@spacefitgym.cr`. También funciona escribir un correo completo.

### Administrar usuarios desde la app (sección «Usuarios»)

Los **administradores** ven la sección **Usuarios** en el menú: crean cuentas, cambian contraseñas y eliminan usuarios. El resto del personal no la ve y la API se la niega.
Para eso el servidor necesita la llave secreta de Supabase. **Esa llave solo va en el servidor**: nunca en el navegador, en el chat ni en el repositorio.

1. Supabase → Project Settings → API Keys → **Secret keys → New secret key**. Cópiela directamente (no la pegue en chats ni correos).
2. Ponga la llave en la variable **`SUPABASE_SECRET_KEY`** (sin `NEXT_PUBLIC`):
   - Vercel → Project → Settings → Environment Variables → `SUPABASE_SECRET_KEY` (Production y Preview, marcada como *Sensitive*) → vuelva a desplegar.
   - En su PC, para probar: una línea `SUPABASE_SECRET_KEY=…` en `.env.local`.
3. Convierta su cuenta en administrador, **una sola vez**: `supabase/primer-admin.sql` (SQL Editor, cambiando el correo). Cierre sesión y vuelva a entrar.
4. Desde ahí, los demás administradores se crean en la app, con la casilla «Administrador».

Reglas: no se puede eliminar la propia cuenta ni al último administrador; la contraseña debe tener al menos 8 caracteres.
Una contraseña cambiada o una cuenta eliminada no cierra de inmediato las sesiones ya abiertas (siguen valiendo hasta que vence su token, cerca de 1 hora).

Para dar de baja a alguien: Authentication → Users → ⋮ → Delete user.

## 4. Importar los clientes del Excel

1. En Excel: **Archivo → Guardar como → CSV UTF-8 (delimitado por comas)**. La primera fila debe tener los encabezados:
   `Nombre, Telefono, Fecha de pago, Fecha de Vencimiento, Plan, Metodo de Pago, Estado, Combos`.
2. **Prueba** (no inserta nada ni pide contraseña):
   ```bash
   npm run importar -- C:\ruta\clientes.csv --dry-run
   ```
   Revise las filas omitidas y los avisos; corrija el Excel y repita.
3. **Importación real** (PowerShell; use una cuenta del personal):
   ```powershell
   $env:IMPORT_USUARIO = "su-usuario"
   $env:IMPORT_CLAVE = "su-contraseña"
   npm run importar -- C:\ruta\clientes.csv
   ```
   Si el script se corre dos veces no duplica: omite a quien ya existe con el mismo nombre y teléfono.

Conversiones: fechas `d/m/aaaa` → fecha; «Mensualidad/Mensulidad» → Mensualidad; «Quincena» → Quincena; «sinpe/Sinpe» → Sinpe;
teléfono → solo dígitos; celdas vacías → vacío. Solo «Inactivo» o «Baja» dejan inactivo a un cliente.

## 5. Pruebas

```bash
npm test          # Vitest: reglas de negocio (lib/reglas.ts) e importador (lib/importar.ts)
npx tsc --noEmit  # tipos
npm run build     # compilación de producción
```

Las reglas de negocio (estados de pago, vencimientos, bloques de citas, colones, WhatsApp) viven en `lib/reglas.ts` como funciones puras.
Todo «hoy» y «ahora» se calcula en `America/Costa_Rica`, sin importar la zona del servidor o del navegador.

## 6. Despliegue en Vercel

> **Plan:** el plan **Hobby** (gratis) de Vercel es solo para uso personal, no comercial. Este es el sistema de un negocio, así que
> corresponde el plan **Pro** (o elegir otra plataforma, como Cloudflare Pages). Decídalo antes de publicar.

1. Suba el repositorio a GitHub.
2. En Vercel → **Add New → Project** → importe el repositorio (Framework: Next.js; no cambie nada más).
3. En **Environment Variables** agregue `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` para **Production** y **Preview**.
4. **Deploy.** Vercel le da una dirección `https://….vercel.app`.
5. En Supabase → **Authentication → URL Configuration**:
   - **Site URL:** el dominio final (`https://spacefitgym.cr`).
   - **Redirect URLs:** agregue `https://spacefitgym.cr/**`, `https://www.spacefitgym.cr/**` y la dirección `https://….vercel.app/**`.

## 7. Dominio `spacefitgym.cr`

Los `.cr` se compran y administran en [NIC Costa Rica](https://nic.cr) (dominios.cr); Vercel no los vende, así que hay que **apuntar el DNS a Vercel**.

1. En Vercel → Project → **Settings → Domains → Add**: agregue `spacefitgym.cr` y `www.spacefitgym.cr`.
2. Use **exactamente los valores que Vercel muestre** en cada dominio (los de abajo son los habituales, pero Vercel puede dar valores propios del proyecto).
3. Escoja **una** de estas dos formas:

   **A. Registros DNS** (si el panel de NIC le deja editar la zona DNS):

   | Tipo | Nombre | Valor |
   |---|---|---|
   | A | `@` | `76.76.21.21` (o el que muestre Vercel) |
   | CNAME | `www` | el destino que muestre Vercel para `www` |

   **B. Delegar el DNS** (lo más común con NIC, que normalmente solo permite cambiar los servidores de nombres): en el panel de NIC,
   en la sección de **servidores DNS / nameservers** del dominio, ponga los servidores que Vercel indica (Vercel → Domains → el dominio →
   *Nameservers*; suelen ser `ns1.vercel-dns.com` y `ns2.vercel-dns.com`). NIC exige al menos dos.
   Alternativa: delegar a un DNS gratuito (por ejemplo Cloudflare) y crear allí los registros de la opción A.

4. La propagación puede tardar hasta 24–48 horas. Vercel avisa cuando el dominio queda verificado y activa **HTTPS automático**.
5. Elija el dominio principal y redirija el otro hacia él (Vercel → Domains → Edit en `www` → *Redirect to* `spacefitgym.cr`).

## 8. Estructura

```
app/                  página, layout (fuentes) y globals.css (CSS del prototipo, sin cambios de valores)
components/           App (sesión y animaciones), Shell, Inicio, Clientes, Recordatorios, Citas, Inventario, Modales
lib/reglas.ts         reglas de negocio puras · lib/importar.ts conversión del CSV
lib/use*.ts           datos de Supabase, tiempo real y reloj
proxy.ts              refresca la sesión de Supabase (en Next 16 reemplaza a middleware.ts)
scripts/              importar-clientes.ts
supabase/schema.sql   esquema de la base de datos
```

Tipos de las tablas: `lib/tipos.ts` está escrito a mano y coincide con `schema.sql`. Si cambia el esquema, actualícelo
(o genérelo con `npx supabase gen types typescript --project-id <id>` tras `npx supabase login`).

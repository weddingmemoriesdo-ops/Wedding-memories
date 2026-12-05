# Wedding Memories — plataforma

*A digital home for your wedding memories.*

Una sola aplicación Next.js con cuatro superficies bajo el mismo dominio:

| Superficie | Ruta | Estado |
| --- | --- | --- |
| Sitio público (Home, Nosotras, Portfolio, Servicios) | `/` | Fase 1 ✅ |
| Solicitud y pre-reserva + página de estado | `/reservar`, `/solicitud/[token]` | Fase 1 ✅ |
| Agenda de llamadas (Cal.com + webhook) | `/agendar`, `/api/webhooks/calcom` | Fase 1 ✅ |
| Panel administrativo | `/admin` | Fase 1 ✅ |
| Portal de la pareja (acceso, countdown, estado, documentos) | `/acceso`, `/clientes/[slug]` | Fase 2: base lista |
| Galerías privadas (Cloudflare R2) | `/clientes/[slug]/galerias` | Fase 2: esquema listo |
| Invitaciones digitales + RSVP | `/invitacion/[slug]` | Fase 3: esquema listo |
| Pagos en línea (AZUL / PayPal), WhatsApp | — | Fase 4 |

El documento de arquitectura completo (navegación, modelo de datos, seguridad, pagos en RD y fases) vive aparte; este README explica cómo **instalar, configurar y publicar**. El manual del día a día está en [`docs/ADMIN.md`](docs/ADMIN.md).

---

## Stack

- **Next.js 15** (App Router, Server Actions, TypeScript) + **Tailwind CSS 4**
- **Supabase**: Postgres, Auth (enlace mágico para parejas, contraseña + 2FA para el equipo), Storage, RLS
- **Resend** para emails transaccionales (API REST, sin SDK)
- **Cal.com** para la agenda (sincroniza con Google Calendar)
- **Cloudflare Turnstile** (opcional) contra spam
- Hosting: **Netlify** (también funciona en Vercel)

## Estructura

```
supabase/migrations/      Esquema SQL completo (4 fases), RLS, buckets, catálogo base
src/app/(site)/           Sitio público y portal de la pareja
src/app/admin/            Panel: login, 2FA y todas las secciones
src/app/api/webhooks/     Webhook de Cal.com
src/app/auth/confirm/     Destino de los enlaces de email de Supabase
src/lib/                  Clientes de Supabase, auth, email, validación, formatos
src/components/           UI del sitio y del panel
docs/ADMIN.md             Manual de administración
```

---

## 1. Puesta en marcha

### 1.1 Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com) (región más cercana: `us-east-1`).
2. En **SQL Editor**, ejecuta **en orden** los archivos de `supabase/migrations/`:
   `0001_schema.sql` → `0002_security.sql` → `0003_storage.sql` → `0004_catalog_base.sql` → `0005_site_music.sql` → `0006_public_availability.sql` → `0007_paquetes_content_creation.sql` → `0008_permisos_data_api.sql` → `0009_wedding_planners.sql`.
   (O con la CLI: `supabase link` y luego `supabase db push`.)
3. **Authentication → URL Configuration**
   - Site URL: `https://TU-DOMINIO`
   - Redirect URLs: `https://TU-DOMINIO/auth/confirm`, `http://localhost:3000/auth/confirm`
4. **Authentication → Providers → Email**: desactiva *Allow new users to sign up*. Las cuentas las crea el equipo.
5. **Authentication → Multi-Factor**: activa *TOTP*.
6. **Authentication → Email Templates**: cambia el enlace de cada plantilla para que pase por `/auth/confirm`:

   | Plantilla | Enlace |
   | --- | --- |
   | Magic Link | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/clientes` |
   | Invite user | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite&next=/clientes` |
   | Reset password | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/admin/cuenta/seguridad` |

   Para que estos emails salgan desde tu dominio, configura **SMTP personalizado** con las credenciales SMTP de Resend (Project Settings → Auth → SMTP).
7. **Database → Extensions**: activa `pg_cron` y programa la liberación de pre-reservas vencidas:

   ```sql
   select cron.schedule('expirar-prereservas', '*/15 * * * *', $$ select public.expire_booking_holds(); $$);
   ```

### 1.2 Primera cuenta (owner)

1. **Authentication → Users → Add user**: tu email y una contraseña fuerte (marca *Auto confirm*).
2. En SQL Editor:

   ```sql
   update public.profiles set role = 'owner', full_name = 'Tu nombre' where email = 'tu@email.com';
   ```
3. Entra a `/admin/login`. El sistema te pedirá configurar la verificación en dos pasos antes de abrir el panel.
4. Desde **Ajustes → Equipo** invita al resto (rol *Admin* o *Editor*).

### 1.3 Variables de entorno

Copia `.env.example` a `.env.local` (local) y cárgalas también en Netlify → Site configuration → Environment variables.

| Variable | Dónde se obtiene |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Igual. **Solo servidor**; nunca con prefijo `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_SITE_URL` | Tu dominio con `https://` |
| `RESEND_API_KEY`, `EMAIL_FROM` | Resend → API Keys; verifica antes tu dominio (registros DNS) |
| `TEAM_NOTIFICATION_EMAILS` | Correos del equipo separados por coma |
| `NEXT_PUBLIC_CALCOM_LINK` | Tu evento de Cal.com, p. ej. `weddingmemories/llamada` (también editable en Ajustes) |
| `CALCOM_WEBHOOK_SECRET` | Lo inventas tú y lo pegas también en Cal.com |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Cloudflare → Turnstile (opcional, recomendado) |
| `IP_HASH_SALT` | Cualquier texto aleatorio largo |

Si Resend no está configurado, el sistema **no finge** el envío: lo registra como fallido en la tabla `notifications` con el motivo.

### 1.4 Cal.com

1. Crea el tipo de evento (p. ej. *Llamada inicial, 30 min*) y conecta Google Calendar en Cal.com para que la disponibilidad sea real.
2. **Settings → Developer → Webhooks → New**
   - URL: `https://TU-DOMINIO/api/webhooks/calcom`
   - Eventos: *Booking Created*, *Booking Rescheduled*, *Booking Cancelled*
   - Secret: el valor de `CALCOM_WEBHOOK_SECRET`
3. Revisa que tu plan de Cal.com incluya webhooks.

Cada llamada queda en el panel (Calendario y ficha del lead) y se vincula sola con la solicitud por el token o por el email.

### 1.5 Local

```bash
npm install
cp .env.example .env.local   # y complétalo
npm run dev                  # http://localhost:3000
npm run typecheck && npm run build
```

### 1.6 Deploy en Netlify

1. Sube el código a un repositorio de GitHub (privado).
2. Netlify → **Add new site → Import an existing project → GitHub** y elige el repositorio. Netlify lee `netlify.toml`: no cambies los valores de build.
3. **Site configuration → Environment variables**: carga las variables de la sección 1.3 y vuelve a publicar (**Deploys → Trigger deploy**).
4. **Domain management**: agrega tu dominio y apunta el DNS como indica Netlify.
5. Actualiza la *Site URL* de Supabase y la URL del webhook de Cal.com con el dominio final.

Los videos de las bodas van en Supabase Storage o Cloudflare R2, no dentro del sitio, para no gastar el tráfico del plan de Netlify.

---

## 2. Reglas de negocio que garantiza la base de datos

- **Enviar una solicitud no reserva la fecha.** Ocupan cupo solo las reservas *Confirmadas* y las *Pre-reservadas* con hold vigente.
- **No se puede confirmar sin anticipo.** Pasar a *Confirmada* exige un pago registrado (trigger `enforce_booking_rules`).
- **Capacidad por día** (Ajustes) y **fechas bloqueadas** (Calendario): la base de datos rechaza lo que las exceda.
- **Pre-reservas vencidas** vuelven a *Cotizada* (función `expire_booking_holds` + pg_cron).
- **Privacidad:** RLS en todas las tablas. Una pareja solo lee filas de su boda y solo si su portal está habilitado; los documentos usan URLs firmadas de 15 minutos.
- **Roles:** `owner` > `admin` (pagos, ajustes) > `editor` (contenido, leads, reservas). Solo el owner cambia roles; un trigger lo impide incluso con acceso directo a la API.

Estas reglas se probaron contra Postgres 16 (confirmar sin pago → rechazado; segunda boda el mismo día → rechazada; pareja A no ve a la pareja B; un cliente no puede subirse de rol).

## 3. Próximas fases (ya previstas en el esquema)

- **Fase 2: Content Delivery.** Bucket de Cloudflare R2 privado, subida multiparte firmada desde el panel, tablas `galleries`, `gallery_folders`, `media_assets`, `share_links` y `download_events`. ZIP en streaming con un Worker.
- **Fase 3: Invitaciones.** `invitation_templates.config` (tema + secciones en JSON), `invitations`, `guests`, `rsvps`; página `/invitacion/[slug]` y export CSV/Excel.
- **Fase 4: Commerce.** Implementación de `PaymentProvider` para AZUL (Payment Page) y PayPal; los pagos llegan por webhook a la misma tabla `payments`. Plantillas de WhatsApp Cloud API.

## 4. Verificación hecha y pendiente

- ✅ Migraciones SQL aplicadas y probadas en PostgreSQL 16 (con un shim de `auth`/`storage` equivalente al de Supabase).
- ✅ Todos los archivos TypeScript/TSX pasan el análisis de sintaxis y un chequeo de tipos del código propio.
- ⏳ **Pendiente en tu máquina:** `npm install && npm run build`. Las dependencias no se pudieron instalar en el entorno donde se escribió el código, así que el build completo de Next.js aún no se ejecutó. Si aparece algún error de tipos de las librerías, suele ser un ajuste de una línea.

## 5. Identidad visual oficial

| Uso | Valor |
| --- | --- |
| Rojo vino (marca, botones principales, enlaces destacados) | `#962020` → clases `bg-wine`, `text-wine` |
| Blanco (fondos principales) | `#FFFFFF` → `bg-white` |
| Negro (textos, títulos, contraste) | `#000000` → `text-black` (secundario: `text-black/65`) |
| Beige claro (fondos secundarios, tarjetas) | `#EEEDE9` → `bg-beige` |
| Títulos y frases editoriales | **Times New Roman MT** (`font-serif`) |
| Navegación, botones, etiquetas, interfaz | **Nunito Sans Bold** (`font-sans`, peso 700) |

Los tokens viven en `src/app/globals.css`. Verde y rojo de error existen solo como estados del sistema.

**Licencias de fuentes:**
- *Nunito Sans* tiene licencia libre OFL y se sirve con `next/font`.
- *Times New Roman MT* es de Monotype. Hoy el sitio usa la copia instalada en el dispositivo (macOS, iOS y Windows la traen). En Android y Linux se ve la serif del sistema como respaldo técnico. Para que todos la vean igual, compra una licencia **Webfont** de Monotype para el dominio y sigue el comentario `@font-face` en `globals.css`.

## 6. Dirección de arte v2: «The Wedding Issue»

El sitio se diseña como una revista de bodas. Cada página es una sección con su folio («Nº 01 / (05) Portfolio / p. 24»), titulares de gran escala en Times New Roman MT y composiciones distintas por sección.

| Pieza | Dónde vive |
| --- | --- |
| Folio, marcador de sección, titular animado, cinta y lista con puntos | `src/components/site/Editorial.tsx` |
| Marco de foto/video con proporción fija; sin material, muestra un bloque de color de la marca | `src/components/site/Frame.tsx` |
| Video que corre al pasar el cursor (escritorio) o al entrar en pantalla (celular) | `src/components/site/HoverVideo.tsx` |
| Índice del portfolio con vista previa y vista mosaico | `src/app/(site)/portfolio/PortfolioIndex.tsx` |
| Animaciones (subida de líneas, revelado, cinta, zoom, filas) | `src/app/globals.css`, sección «Movimiento editorial» |
| Transición entre páginas | `src/app/(site)/template.tsx` |

**Uso del color por sección:** Portada, Servicios y Portfolio sobre negro; Proceso e Invitaciones sobre vino; Nosotras y la doble página sobre beige; el resto sobre blanco. El vino aparece en numerales, el «&», botones principales e indicadores.

**Movimiento:** todo se basa en CSS (transform, opacity, clip-path) y IntersectionObserver, sin librerías. Con «reducir movimiento» activado en el dispositivo, las animaciones se desactivan.

**Fotos provisionales:** mientras no haya material propio, cada espacio muestra un bloque negro, beige o vino con marcas de corte. En desarrollo (`npm run dev`) también indica qué foto o video va ahí («Video hero 9:16 — sustituir»); en producción solo aparece el bloque. Se llenan solos al subir la portada y los medios de cada proyecto, el hero en Ajustes y los medios de cada servicio. Los retratos de *Nosotras* son por ahora bloques fijos: agrega dos claves en `settings` o reemplaza los `Frame` de `src/app/(site)/nosotras/page.tsx` por las rutas de las fotos.

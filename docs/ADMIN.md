# Manual del panel — Wedding Memories

Panel en `https://TU-DOMINIO/admin`. Cada persona entra con su email, contraseña y código de verificación (2FA).

## Roles

| Rol | Puede |
| --- | --- |
| **Owner** | Todo, incluido invitar al equipo y cambiar roles |
| **Admin** | Todo menos gestionar el equipo: registra pagos y cambia ajustes |
| **Editor** | Leads, reservas, clientes, servicios, portfolio, testimonios, calendario. No registra pagos ni cambia ajustes |

---

## El recorrido de una pareja, paso a paso

1. **Llega una solicitud** (formulario `/reservar`). Aparece en **Leads** con estado *Nueva* y les llega un email al equipo y otro a la pareja con su enlace de seguimiento.
2. **Contacto.** Abre el lead: tienes botones *Escribir por WhatsApp* (mensaje ya redactado) y *Enviar email*. Cambia el estado a *Contactada* y anota lo hablado en *Seguimiento*.
3. **Llamada.** Si la pareja agenda por Cal.com, el lead pasa solo a *Llamada agendada* y la cita aparece en el Calendario.
4. **Convertir en reserva.** En el lead, pulsa **Convertir en reserva**. Se crea el cliente y una reserva *En revisión* con el paquete y los add-ons elegidos, a precio de catálogo en la moneda de la pareja. **La fecha todavía no se bloquea.**
5. **Cotizar.** En la reserva, ajusta los conceptos (agrega, quita, cambia precios), define descuento, % de anticipo y vigencia, y pulsa **Generar cotización**. Si marcas *Enviar por email*, la pareja la recibe con el desglose. La reserva pasa a *Cotizada*.
6. **Pre-reservar** (opcional). Cuando la pareja acepta pero aún no paga, cambia el estado a *Pre-reservada*: la fecha queda apartada los días configurados en Ajustes y luego se libera sola.
7. **Registrar el anticipo.** En *Pagos*, indica monto, moneda, método, fecha y referencia. Si el pago llega en otra moneda, escribe la tasa usada.
8. **Confirmar.** Cambia el estado a *Confirmada*. El sistema exige un pago registrado y que el día tenga cupo. La pareja recibe el email *Su fecha está confirmada*.
9. **Dar acceso al portal.** En la ficha del cliente, *Acceso al portal → Enviar acceso*. La pareja recibe un enlace para entrar sin contraseña a `/clientes/su-slug`.
10. **Cerrar.** Al saldar el balance y entregar el contenido, cambia la reserva a *Completada*.

> Si algo no se puede hacer (por ejemplo, confirmar sin anticipo o una segunda boda el mismo día), el panel muestra el motivo en rojo. Es la base de datos protegiendo la agenda.

---

## Publicar un proyecto en el Portfolio

1. **Portfolio → Nuevo proyecto**: escribe los nombres (ej. *Daniela & Daniel*).
2. Completa lugar, fecha, categoría, resumen y, si quieres, la historia.
3. **Portada**: sube una foto vertical (4:5 idealmente, mínimo 1600 px de alto).
4. **Fotos y videos**: arrastra o elige varios archivos a la vez (hasta 50 MB cada uno). Para videos, exporta en 1080×1920, H.264, MP4.
5. En cada archivo puedes poner leyenda, texto alternativo (descripción para lectores de pantalla y Google), etiqueta (*Recap*, *Behind the scenes*, *Trend*, *Momento*, *Detalle*) y orden (números más bajos van primero).
6. Marca **Publicado** y, si quieres que salga en el Home, **Destacado**. Guarda.
7. El enlace para compartir es `https://TU-DOMINIO/portfolio/slug-del-proyecto`. El sitio se actualiza en segundos.

Para ocultar un proyecto, desmarca *Publicado*. Eliminar borra también sus archivos (solo admin/owner).

## Editar servicios, paquetes y precios

**Servicios → (servicio)**

- **Información:** nombre, frase corta, descripción, lista de *Qué incluye* (una línea por punto) e imagen o video principal.
- **Publicado en el sitio:** los servicios nuevos empiezan ocultos. Actívalo cuando esté listo.
- **Mostrar precios:** si está apagado, el sitio muestra los paquetes sin montos y la pareja pide cotización.
- **Paquetes:** nombre, horas, precio en USD y/o DOP, lo que incluye, *Destacado* (se ve resaltado) y *Activo*.
- **Add-ons:** con precio fijo, por hora o por unidad. *Disponible en todos los servicios* lo muestra en cualquier servicio.
- **Preguntas frecuentes** y **Galería de referencia** (videos verticales que se ven en carrusel).

Los cambios de precio **no** alteran reservas existentes: cada reserva guarda el precio del momento.

## Testimonios

**Testimonios → Nuevo**: pega el texto tal como lo envió la pareja (con su permiso), relaciónalo con su proyecto si existe y márcalo *Publicado*. Aparecen en el Home (máximo 3, por orden).

## Calendario

- Vista mensual con bodas (negro = confirmada, borde = pre-reservada, beige = en revisión o cotizada) y llamadas de Cal.com.
- **Bloquear fecha**: vacaciones o compromisos. Nadie podrá pre-reservar ni confirmar ese día.

### Disponibilidad pública (/disponibilidad)

La página pública **Disponibilidad** muestra un calendario de 24 meses que se llena solo:

- **Boda reservada** (vino): la fecha llegó a su capacidad con pre-reservas vigentes, reservas confirmadas o completadas.
- **Queda un cupo** (borde vino): ya hay una boda pero la capacidad por día (Ajustes) permite otra. Solo aparece si la capacidad es mayor que 1.
- **No disponible** (beige, tachado): fechas que bloqueas aquí en el Calendario.
- **Disponible** (blanco): todo lo demás.

Una solicitud sin pre-reserva no ocupa la fecha. Nunca se muestran nombres, motivos ni montos. Los cambios se ven en la web en un minuto como máximo. Al tocar un día libre, la pareja va a Reservar con esa fecha ya puesta.

## Ajustes (admin/owner)

- **Bodas por día:** cuántas bodas puede cubrir el equipo el mismo día.
- **Días de pre-reserva** y **anticipo por defecto (%)**.
- **Contacto y redes:** aparecen en el footer, en Agendar y en los botones de WhatsApp.
- **Cal.com:** el usuario/evento que se muestra en `/agendar`.
- **Hero del Home:** sube un video MP4 (recomendado, sin audio, de 10 a 20 s y de menos de 15 MB) o una foto. Sin hero, el Home se muestra en versión tipográfica.
- **Equipo** (solo owner): invitar personas, cambiar su rol o quitarles el acceso.

## Seguridad de la cuenta

En **Seguridad de la cuenta** (menú lateral) puedes configurar la verificación en dos pasos y cambiar tu contraseña. Owner y admin no pueden usar el panel sin 2FA. Si pierdes el teléfono, el owner puede quitar el factor desde Supabase → Authentication → Users.

## Emails y avisos

Todo envío queda registrado en la tabla `notifications` de Supabase (destinatario, plantilla, estado y error si lo hubo). Si una pareja dice que no recibió algo, revisa ahí primero.

## Respaldo

Supabase Pro hace backups diarios. Los archivos del portfolio y servicios viven en Supabase Storage. Exporta una copia mensual desde Supabase → Storage o con la CLI (`supabase storage cp`).

## Música de ambiente

**Ajustes → Música de ambiente**: sube un MP3 de 2 a 4 minutos y, si quieren, el crédito («Título — Artista»).

- La primera vez que alguien entra al sitio ve una portada con **Entrar con música** / **Entrar en silencio**. Los navegadores no dejan que una página suene sola sin un clic; esta portada es ese clic.
- La música entra con un fundido de 3 segundos y sigue sonando al navegar entre páginas.
- En el menú hay un control (barras que se mueven) para pausarla o activarla en cualquier momento.
- El sitio recuerda la elección de cada visitante: la portada no vuelve a aparecer.
- Usen solo música con licencia para uso web comercial. Una canción comercial sin licencia puede generar reclamos.
- Si no hay música cargada, la portada y el control no aparecen.

export const inquiryStatusLabel: Record<string, string> = {
  new: "Nueva",
  contacted: "Contactada",
  call_scheduled: "Llamada agendada",
  quoted: "Cotizada",
  won: "Ganada",
  lost: "Perdida",
  spam: "Spam",
};

export const bookingStatusLabel: Record<string, string> = {
  requested: "Solicitada",
  in_review: "En revisión",
  quoted: "Cotizada",
  pre_reserved: "Pre-reservada",
  confirmed: "Confirmada",
  completed: "Completada",
  cancelled: "Cancelada",
  rejected: "Rechazada",
};

/** Transiciones permitidas desde cada estado (la BD valida capacidad y anticipo). */
export const bookingTransitions: Record<string, string[]> = {
  requested: ["in_review", "rejected", "cancelled"],
  in_review: ["quoted", "rejected", "cancelled"],
  quoted: ["pre_reserved", "in_review", "cancelled"],
  pre_reserved: ["confirmed", "quoted", "cancelled"],
  confirmed: ["completed", "cancelled"],
  completed: [],
  cancelled: ["in_review"],
  rejected: ["in_review"],
};

/** Lo que ve la pareja en /solicitud/[token]. */
export const publicInquiryStatus: Record<string, { title: string; body: string }> = {
  new: { title: "Recibimos tu solicitud", body: "La estamos revisando y te escribiremos muy pronto." },
  contacted: { title: "Estamos en contacto", body: "Revisa tu email y WhatsApp: te escribimos para conocer más de tu boda." },
  call_scheduled: { title: "Llamada agendada", body: "Nos vemos en la llamada. Te llegó la confirmación por email." },
  quoted: { title: "Tu cotización está lista", body: "Te enviamos la propuesta. Tu fecha no queda reservada hasta confirmar el anticipo." },
  won: { title: "¡Fecha confirmada!", body: "Tu reserva está confirmada. Pronto recibirás acceso a tu portal privado." },
  lost: { title: "Solicitud cerrada", body: "Si quieres retomarla, escríbenos y con gusto la reabrimos." },
  spam: { title: "Solicitud cerrada", body: "Si crees que es un error, escríbenos directamente." },
};

export const paymentMethodLabel: Record<string, string> = {
  transfer: "Transferencia",
  cash: "Efectivo",
  card_azul: "Tarjeta (AZUL)",
  card_cardnet: "Tarjeta (CardNET)",
  paypal: "PayPal",
  other: "Otro",
};

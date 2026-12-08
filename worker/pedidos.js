// Sizygia · Aviso por correo de cada pedido pagado.
// Stripe solo avisa del cobro; este correo trae lo necesario para preparar el paquete:
// piezas, cantidades, dirección, teléfono, nota de regalo y código usado.
//
// Llega por dos caminos (el primero que llegue manda el correo; el otro no lo repite):
//   1. Webhook de Stripe → POST /api/stripe-webhook (evento checkout.session.completed).
//      Cubre también los enlaces de pago de Instagram/WhatsApp.
//   2. Respaldo: la página /pedido-confirmado llama a POST /api/pedido-aviso con el id de la sesión.
// En los dos casos NO se fía de lo que llega: vuelve a pedir la sesión a Stripe con la clave
// secreta y solo avisa si está pagada. Así no hace falta otro secreto de firma.

import { EmailMessage } from "cloudflare:email";
import { descontarVenta, descontarPorLineas } from "./inventario.js";

const DIAS_MARCA = 90; // cuánto se recuerda que un pedido ya se avisó

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

const euros = (c) => (Number(c || 0) / 100).toFixed(2).replace(".", ",") + " €";

function fechaMadrid(segundos) {
  return new Intl.DateTimeFormat("es-ES", {
    timeZone: "Europe/Madrid", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit",
  }).format(new Date((segundos || Date.now() / 1000) * 1000));
}

async function leerSesion(env, id) {
  const u = `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(id)}?expand[]=line_items`;
  const r = await fetch(u, { headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` } });
  if (!r.ok) throw new Error(`Stripe ${r.status}`);
  return r.json();
}

// Según la versión de la API de Stripe, la dirección de envío está en un sitio u otro.
function envioDe(s) {
  const d = s.collected_information?.shipping_details || s.shipping_details || s.shipping || null;
  if (d?.address) return { nombre: d.name, dir: d.address };
  const c = s.customer_details;
  return c?.address?.line1 ? { nombre: c.name, dir: c.address } : null;
}

function lineasDireccion(a) {
  return [
    a.line1,
    a.line2,
    [a.postal_code, a.city].filter(Boolean).join(" "),
    [a.state, a.country === "ES" ? "España" : a.country].filter(Boolean).join(", "),
  ].filter(Boolean);
}

function campo(s, clave) {
  const f = (s.custom_fields || []).find((x) => x.key === clave);
  return f?.text?.value || f?.dropdown?.value || "";
}

export function redactar(s) {
  const c = s.customer_details || {};
  const envio = envioDe(s);
  const nota = campo(s, "nota_regalo");
  const codigo = s.metadata?.codigo_envio || "";
  const afiliada = s.metadata?.afiliada || "";
  const lineas = s.line_items?.data || [];
  const nPiezas = lineas.reduce((n, l) => n + (l.quantity || 0), 0);
  const gastosEnvio = s.total_details?.amount_shipping ?? s.shipping_cost?.amount_total ?? 0;
  const descuento = s.total_details?.amount_discount || 0;
  const origen = s.payment_link ? "enlace de pago (Instagram/WhatsApp)" : "web (bolsa)";
  const pi = typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id;
  const quien = envio?.nombre || c.name || c.email || "sin nombre";

  const cuerpo = [
    `Nuevo pedido pagado · ${fechaMadrid(s.created)}`,
    `Origen: ${origen}`,
    ...(afiliada ? [`Afiliada: ${afiliada}`] : []),
    "",
    "── PIEZAS ──",
    ...lineas.map((l) => `${l.quantity} × ${l.description}  ·  ${euros(l.amount_total)}`),
    "",
    `Subtotal: ${euros(s.amount_subtotal)}`,
    `Envío: ${gastosEnvio ? euros(gastosEnvio) : "gratis"}${codigo ? ` (código ${codigo})` : ""}`,
    ...(descuento ? [`Descuento: −${euros(descuento)}`] : []),
    `TOTAL COBRADO: ${euros(s.amount_total)}`,
    "",
    "── ENVIAR A ──",
    ...(envio ? [envio.nombre || c.name || "", ...lineasDireccion(envio.dir)].filter(Boolean) : ["⚠️ Sin dirección de envío: escribir a la clienta."]),
    "",
    "── CLIENTA ──",
    `Nombre: ${c.name || "—"}`,
    `Correo: ${c.email || "—"}`,
    `Teléfono: ${c.phone || "—"}`,
    "",
    ...(nota
      ? ["── REGALO ──", "Envolver, sin precio dentro. Nota a mano:", `«${nota}»`, ""]
      : []),
    "── PARA PREPARAR ──",
    "• Sale en 24-48 h laborables. Paquete sin precio.",
    "• Stock ya descontado en el panel (si alguna pieza no se pudo asignar, aparece en Inicio).",
    `• Ver el pago en Stripe: https://dashboard.stripe.com/${s.livemode ? "" : "test/"}${pi ? `payments/${pi}` : `checkout/sessions/${s.id}`}`,
  ].join("\r\n");

  const asunto = `Nuevo pedido: ${nPiezas} ${nPiezas === 1 ? "artículo" : "artículos"} · ${euros(s.amount_total)} · ${quien}${nota ? " · REGALO" : ""}${afiliada ? ` · ${afiliada}` : ""}${s.livemode ? "" : " (PRUEBA)"}`;
  return { asunto, cuerpo };
}

async function enviar(env, s) {
  const { asunto, cuerpo } = redactar(s);
  const de = "avisos@sizygia.es";
  const para = env.AVISO_DESTINO || "sizygia.joyeria@gmail.com";
  const raw = [
    `From: Sizygia <${de}>`,
    `To: ${para}`,
    `Subject: =?UTF-8?B?${btoa(unescape(encodeURIComponent(asunto)))}?=`,
    `Message-ID: <pedido-${s.id}@sizygia.es>`,
    `Date: ${new Date().toUTCString()}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    btoa(unescape(encodeURIComponent(cuerpo))).replace(/.{76}/g, "$&\r\n"),
  ].join("\r\n");
  await env.AVISO.send(new EmailMessage(de, para, raw));
}

// Avisa una sola vez por sesión pagada. Devuelve "enviado" | "ya-avisado" | "sin-pagar".
export async function avisarPedido(env, idSesion) {
  if (!env.STRIPE_SECRET_KEY || !env.AVISO) throw new Error("falta configuración");
  if (!/^cs_(live|test)_[A-Za-z0-9]+$/.test(idSesion || "")) return "sin-pagar";
  const marca = `pedido-avisado:${idSesion}`;
  if (env.RESENAS && (await env.RESENAS.get(marca))) return "ya-avisado";
  const s = await leerSesion(env, idSesion);
  if (s.payment_status !== "paid" && s.payment_status !== "no_payment_required") return "sin-pagar";
  // Stock: venta de la web (lo guardado al crear la sesión) o venta por enlace (líneas de Stripe). Una sola vez.
  if ((await descontarVenta(env, idSesion)) === "sin-registro") {
    await descontarPorLineas(env, idSesion, s.line_items?.data || []);
  }
  await enviar(env, s);
  if (env.RESENAS) await env.RESENAS.put(marca, String(Date.now()), { expirationTtl: DIAS_MARCA * 86400 });
  return "enviado";
}

export async function manejarPedidos(request, env, url) {
  if (request.method !== "POST") return null;

  if (url.pathname === "/api/stripe-webhook") {
    let evento;
    try { evento = await request.json(); } catch { return json({ ok: false }, 400); }
    const tipos = ["checkout.session.completed", "checkout.session.async_payment_succeeded"];
    if (!tipos.includes(evento?.type)) return json({ ok: true, ignorado: true });
    try {
      return json({ ok: true, estado: await avisarPedido(env, evento.data?.object?.id) });
    } catch (e) {
      console.error("aviso de pedido falló", e && e.message);
      return json({ ok: false }, 500); // Stripe lo reintenta
    }
  }

  if (url.pathname === "/api/pedido-aviso") {
    let id;
    try { id = (await request.json()).sesion; } catch { return json({ ok: false }, 400); }
    try {
      return json({ ok: true, estado: await avisarPedido(env, id) });
    } catch (e) {
      console.error("aviso de pedido falló", e && e.message);
      return json({ ok: false }, 500);
    }
  }
  return null;
}

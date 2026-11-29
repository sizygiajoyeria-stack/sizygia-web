// Sizygia · Código de envío gratis por dejar una reseña.
// Cada correo recibe un solo código (ENVIO-XXXXX), válido 30 días y para una compra.
// Se da valore lo que valore la reseña. Vive en el mismo KV que las reseñas (binding RESENAS):
//   cupon:{CODIGO}      → { correo, creado, caduca, sesiones: [ids de Stripe Checkout] }
//   cupon-de:{correo}   → CODIGO   (para no dar dos códigos al mismo correo)
// Se considera usado cuando alguna de sus sesiones de Stripe está pagada; así no hace falta webhook.

const DIAS = 30;
const LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sin 0/O ni 1/I para que no se confundan

export function normalizar(c) {
  return String(c || "").trim().toUpperCase().replace(/\s+/g, "");
}

function nuevoCodigo() {
  const b = crypto.getRandomValues(new Uint8Array(5));
  return "ENVIO-" + Array.from(b, (x) => LETRAS[x % LETRAS.length]).join("");
}

// Devuelve el código de ese correo (el que ya tenía o uno nuevo).
export async function darCodigo(env, correo) {
  if (!env.RESENAS) return null;
  const previo = await env.RESENAS.get(`cupon-de:${correo}`);
  if (previo) {
    const c = await env.RESENAS.get(`cupon:${previo}`, "json");
    return c ? { codigo: previo, caduca: c.caduca, nuevo: false } : { codigo: previo, caduca: 0, nuevo: false };
  }
  let codigo;
  for (let i = 0; i < 5; i++) {
    codigo = nuevoCodigo();
    if (!(await env.RESENAS.get(`cupon:${codigo}`))) break;
  }
  const ahora = Date.now();
  const cupon = { correo, creado: ahora, caduca: ahora + DIAS * 86400000, sesiones: [] };
  await env.RESENAS.put(`cupon:${codigo}`, JSON.stringify(cupon), { expirationTtl: (DIAS + 30) * 86400 });
  await env.RESENAS.put(`cupon-de:${correo}`, codigo);
  return { codigo, caduca: cupon.caduca, nuevo: true };
}

async function pagada(env, sesion) {
  if (!env.STRIPE_SECRET_KEY) return false;
  try {
    const r = await fetch("https://api.stripe.com/v1/checkout/sessions/" + encodeURIComponent(sesion), {
      headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` },
    });
    if (!r.ok) return false;
    return (await r.json()).payment_status === "paid";
  } catch {
    return false;
  }
}

// { ok, motivo, cupon } — motivo: "no-existe" | "caducado" | "usado"
export async function comprobar(env, codigo) {
  codigo = normalizar(codigo);
  if (!env.RESENAS || !/^ENVIO-[A-Z0-9]{5}$/.test(codigo)) return { ok: false, motivo: "no-existe" };
  const cupon = await env.RESENAS.get(`cupon:${codigo}`, "json");
  if (!cupon) return { ok: false, motivo: "no-existe" };
  if (cupon.usado) return { ok: false, motivo: "usado" };
  if (Date.now() > cupon.caduca) return { ok: false, motivo: "caducado" };
  for (const s of cupon.sesiones || []) {
    if (await pagada(env, s)) {
      cupon.usado = s;
      await env.RESENAS.put(`cupon:${codigo}`, JSON.stringify(cupon), { expirationTtl: (DIAS + 30) * 86400 });
      return { ok: false, motivo: "usado" };
    }
  }
  return { ok: true, codigo, cupon };
}

// Apunta una sesión de pago abierta con este código (se mira si se pagó la próxima vez que se use).
export async function apuntarSesion(env, codigo, cupon, sesion) {
  cupon.sesiones = [...(cupon.sesiones || []), sesion].slice(-10);
  await env.RESENAS.put(`cupon:${codigo}`, JSON.stringify(cupon), { expirationTtl: (DIAS + 30) * 86400 });
}

export const MENSAJES = {
  "no-existe": "Ese código no existe. Revisa que esté bien escrito.",
  caducado: "Ese código ya ha caducado.",
  usado: "Ese código ya se ha usado.",
};

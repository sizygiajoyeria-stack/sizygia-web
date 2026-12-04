// Sizygia · Reseñas propias (sin servicios externos).
// Flujo: la clienta envía la reseña desde /opinar → queda PENDIENTE en Cloudflare KV
// (binding RESENAS) → aviso por correo (binding AVISO, Email Routing) → Alba o Fer la
// aprueban en /resenas-pendientes (clave en el secreto ADMIN_CLAVE) → pasa a PUBLICADA
// solo con los datos públicos (autor enmascarado, estrellas, fecha, piezas, texto, fotos).
// El nombre y el correo completos nunca se publican y se borran al aprobar o rechazar.

import { EmailMessage } from "cloudflare:email";
import { darCodigo } from "./cupones.js";

const MAX_FOTOS = 3;
const MAX_BYTES_FOTO = 2_000_000;   // las fotos llegan ya reducidas desde el navegador
const MAX_TEXTO = 3000;
const MIN_TEXTO = 10;
const MAX_POR_HORA = 5;             // por IP, contra el spam

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra },
  });
}

function hoyMadrid() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

export function enmascarar(correo, nombre) {
  const c = String(correo || "").trim().toLowerCase();
  const at = c.indexOf("@");
  if (at > 0) {
    const local = c.slice(0, at), dominio = c.slice(at);
    return (local.length > 3 ? local.slice(0, 3) : local.slice(0, 1)) + "***" + dominio;
  }
  const n = String(nombre || "").trim();
  return n ? n[0].toUpperCase() + "***" + (n.length > 2 ? n[n.length - 1] : "") : "Anónimo";
}

export function iguales(a, b) {
  a = String(a || ""); b = String(b || "");
  if (!a || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// ¿Ese correo ha pagado algún pedido en Stripe? (Checkout y enlaces de pago crean sesiones)
async function compraEnStripe(env, correo) {
  if (!env.STRIPE_SECRET_KEY || !correo.includes("@")) return null;
  try {
    const u = "https://api.stripe.com/v1/checkout/sessions?limit=20&customer_details[email]=" + encodeURIComponent(correo);
    const r = await fetch(u, { headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` } });
    if (!r.ok) return null; // sin permiso de lectura: se decide a mano
    const d = await r.json();
    return (d.data || []).some((s) => s.payment_status === "paid");
  } catch {
    return null;
  }
}

async function avisar(env, r) {
  if (!env.AVISO) return;
  try {
    const de = "avisos@sizygia.es";
    const para = env.AVISO_DESTINO || "sizygia.joyeria@gmail.com";
    const estrellas = "★".repeat(r.estrellas) + "☆".repeat(5 - r.estrellas);
    const cuerpo = [
      `Nueva reseña pendiente de revisar (${estrellas}).`,
      "",
      `${r.piezas.length > 1 ? "Piezas" : "Pieza"}: ${r.nombresPiezas.join(", ")}`,
      `Nombre: ${r.nombre}`,
      `Correo: ${r.correo}`,
      `Compra en Stripe: ${r.stripe === true ? "sí" : r.stripe === false ? "no encontrada" : "no se pudo comprobar"}`,
      `Fotos: ${r.fotos}`,
      `Código de envío gratis: ${r.codigo || "ninguno"}`,
      "",
      r.texto,
      "",
      "Revísala y publícala en https://sizygia.es/resenas-pendientes",
    ].join("\r\n");
    const asunto = "=?UTF-8?B?" + btoa(unescape(encodeURIComponent(`Nueva reseña: ${r.nombresPiezas.join(", ")} (${r.estrellas}/5)`))) + "?=";
    const raw = [
      `From: Sizygia <${de}>`,
      `To: ${para}`,
      `Subject: ${asunto}`,
      `Message-ID: <${r.id}@sizygia.es>`,
      `Date: ${new Date().toUTCString()}`,
      "MIME-Version: 1.0",
      "Content-Type: text/plain; charset=UTF-8",
      "Content-Transfer-Encoding: base64",
      "",
      btoa(unescape(encodeURIComponent(cuerpo))).replace(/.{76}/g, "$&\r\n"),
    ].join("\r\n");
    await env.AVISO.send(new EmailMessage(de, para, raw));
  } catch (e) {
    console.log("aviso por correo falló", e && e.message);
  }
}

// id → nombre de las piezas del catálogo.
async function piezasValidas(env, origen) {
  const res = await env.ASSETS.fetch(new URL("/data/catalogo.json", origen));
  const { piezas } = await res.json();
  return new Map(piezas.map((p) => [p.id, p.nombre]));
}

// Una reseña puede hablar de varias piezas. Las antiguas solo tienen `pieza`.
export function piezasDe(r) {
  if (Array.isArray(r.piezas) && r.piezas.length) return r.piezas;
  return r.pieza ? [r.pieza] : [];
}

async function recibir(request, env, url, ctx) {
  if (!env.RESENAS) return json({ error: "Las reseñas aún no están activadas." }, 503);
  let f;
  try { f = await request.formData(); } catch { return json({ error: "Formulario no válido." }, 400); }

  // Trampas para robots: campo oculto relleno o envío en menos de 4 segundos.
  if (String(f.get("web") || "").trim()) return json({ ok: true });
  const t = Number(f.get("t") || 0);
  if (!t || Date.now() - t < 4000) return json({ error: "Espera un momento y vuelve a enviarla." }, 400);

  const ip = request.headers.get("cf-connecting-ip") || "x";
  const claveIp = "ip:" + ip + ":" + new Date().toISOString().slice(0, 13);
  const usadas = Number((await env.RESENAS.get(claveIp)) || 0);
  if (usadas >= MAX_POR_HORA) return json({ error: "Has enviado varias reseñas seguidas. Prueba en un rato." }, 429);

  const nombre = String(f.get("nombre") || "").trim().slice(0, 80);
  const correo = String(f.get("correo") || "").trim().toLowerCase().slice(0, 120);
  const elegidas = [...new Set(f.getAll("pieza").map((x) => String(x || "").trim()).filter(Boolean))];
  const estrellas = Number(f.get("estrellas"));
  const texto = String(f.get("texto") || "").replace(/\r\n/g, "\n").trim().slice(0, MAX_TEXTO);
  const permiso = f.get("permiso") === "si";

  if (!nombre) return json({ error: "Falta tu nombre." }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return json({ error: "Revisa el correo." }, 400);
  const catalogo = await piezasValidas(env, url.origin);
  if (!elegidas.length) return json({ error: "Elige al menos una pieza." }, 400);
  if (elegidas.length > catalogo.size || !elegidas.every((id) => catalogo.has(id))) return json({ error: "Revisa las piezas elegidas." }, 400);
  const piezas = elegidas;
  if (!(estrellas >= 1 && estrellas <= 5 && Number.isInteger(estrellas))) return json({ error: "Elige de 1 a 5 estrellas." }, 400);
  if (texto.length < MIN_TEXTO) return json({ error: "Cuéntanos un poco más en la reseña." }, 400);
  if (!permiso) return json({ error: "Necesitamos tu permiso para publicarla." }, 400);

  const fotos = f.getAll("fotos").filter((x) => x && typeof x === "object" && x.size > 0).slice(0, MAX_FOTOS);
  for (const x of fotos) {
    if (!/^image\/(jpeg|png|webp)$/.test(x.type)) return json({ error: "Las fotos tienen que ser JPG, PNG o WEBP." }, 400);
    if (x.size > MAX_BYTES_FOTO) return json({ error: "Alguna foto pesa demasiado." }, 400);
  }

  const id = crypto.randomUUID();
  for (let i = 0; i < fotos.length; i++) {
    await env.RESENAS.put(`foto:${id}:${i}`, await fotos[i].arrayBuffer(), { metadata: { tipo: fotos[i].type } });
  }
  const stripe = await compraEnStripe(env, correo);
  // Agradecimiento: envío gratis en la próxima compra, valore lo que valore. Uno por correo.
  const cupon = await darCodigo(env, correo);
  const vigente = cupon && cupon.caduca > Date.now();
  const r = { id, fecha: hoyMadrid(), creada: Date.now(), nombre, correo, piezas, estrellas, texto, fotos: fotos.length, stripe,
    codigo: cupon ? cupon.codigo + (cupon.nuevo ? "" : " (ya lo tenía)") : "" };
  await env.RESENAS.put(`pendiente:${id}`, JSON.stringify(r));
  await env.RESENAS.put(claveIp, String(usadas + 1), { expirationTtl: 3600 });
  ctx.waitUntil(avisar(env, { ...r, nombresPiezas: piezas.map((p) => catalogo.get(p)) }));
  if (!cupon) return json({ ok: true });
  if (!vigente) return json({ ok: true, yaUsado: true });
  return json({ ok: true, codigo: cupon.codigo, caduca: cupon.caduca, repetido: !cupon.nuevo });
}

async function listar(env, prefijo) {
  const out = [];
  let cursor;
  do {
    const l = await env.RESENAS.list({ prefix: prefijo, cursor });
    for (const k of l.keys) {
      const v = await env.RESENAS.get(k.name, "json");
      if (v) out.push(v);
    }
    cursor = l.list_complete ? null : l.cursor;
  } while (cursor);
  return out;
}

// Publicadas = las del archivo de la web (site/data/resenas.json) + las aprobadas en el panel.
async function publicadas(request, env, url) {
  let base = [];
  try {
    const res = await env.ASSETS.fetch(new URL("/data/resenas.json", url.origin));
    base = (await res.json()).resenas || [];
  } catch {}
  let nuevas = [];
  if (env.RESENAS) nuevas = await listar(env, "publicada:");
  return json({ resenas: [...nuevas, ...base] }, 200, { "cache-control": "public, max-age=60" });
}

async function foto(env, id, n, soloPublicadas) {
  if (!env.RESENAS || !/^[0-9a-f-]{36}$/.test(id) || !/^[0-2]$/.test(n)) return new Response("No encontrada", { status: 404 });
  if (soloPublicadas && !(await env.RESENAS.get(`publicada:${id}`))) return new Response("No encontrada", { status: 404 });
  const { value, metadata } = await env.RESENAS.getWithMetadata(`foto:${id}:${n}`, "arrayBuffer");
  if (!value) return new Response("No encontrada", { status: 404 });
  return new Response(value, {
    headers: { "content-type": (metadata && metadata.tipo) || "image/jpeg", "cache-control": soloPublicadas ? "public, max-age=86400" : "private, no-store" },
  });
}

async function borrarFotos(env, id, n) {
  for (let i = 0; i < n; i++) await env.RESENAS.delete(`foto:${id}:${i}`);
}

async function admin(request, env, url) {
  if (!env.ADMIN_CLAVE) return json({ error: "Falta configurar la clave del panel (ADMIN_CLAVE)." }, 503);
  const auth = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!iguales(auth, env.ADMIN_CLAVE)) return json({ error: "Clave incorrecta." }, 401);
  if (!env.RESENAS) return json({ error: "Las reseñas aún no están activadas." }, 503);

  const partes = url.pathname.split("/").filter(Boolean); // api, admin, resenas, [id], [accion]
  if (request.method === "GET" && partes.length === 3) {
    const pendientes = (await listar(env, "pendiente:")).sort((a, b) => a.creada - b.creada)
      .map((r) => ({ ...r, autor: enmascarar(r.correo, r.nombre) }));
    const pub = (await listar(env, "publicada:")).sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""));
    return json({ pendientes, publicadas: pub });
  }
  if (request.method === "GET" && partes[3] === "foto") return foto(env, partes[4], partes[5], false);

  const id = partes[3], accion = partes[4];
  if (request.method !== "POST" || !/^[0-9a-f-]{36}$/.test(id || "")) return json({ error: "Petición no válida." }, 400);

  if (accion === "publicar") {
    const r = await env.RESENAS.get(`pendiente:${id}`, "json");
    if (!r) return json({ error: "Ya no está pendiente." }, 404);
    let cuerpo = {};
    try { cuerpo = await request.json(); } catch {}
    const pub = {
      id,
      autor: enmascarar(r.correo, r.nombre),
      verificada: !!cuerpo.verificada,
      estrellas: r.estrellas,
      fecha: r.fecha,
      piezas: piezasDe(r),
      texto: r.texto,
      fotos: Array.from({ length: r.fotos }, (_, i) => `/resenas-img/${id}/${i}`),
    };
    await env.RESENAS.put(`publicada:${id}`, JSON.stringify(pub));
    await env.RESENAS.delete(`pendiente:${id}`); // el nombre y el correo completos desaparecen aquí
    return json({ ok: true, publicada: pub });
  }
  if (accion === "rechazar") {
    const r = await env.RESENAS.get(`pendiente:${id}`, "json");
    if (r) await borrarFotos(env, id, r.fotos);
    await env.RESENAS.delete(`pendiente:${id}`);
    return json({ ok: true });
  }
  if (accion === "quitar") {
    const r = await env.RESENAS.get(`publicada:${id}`, "json");
    if (r) await borrarFotos(env, id, (r.fotos || []).length);
    await env.RESENAS.delete(`publicada:${id}`);
    return json({ ok: true });
  }
  return json({ error: "Acción no válida." }, 400);
}

export async function manejarResenas(request, env, url, ctx) {
  const p = url.pathname;
  if (p === "/api/resenas" && request.method === "POST") return recibir(request, env, url, ctx);
  if (p === "/api/resenas" && request.method === "GET") return publicadas(request, env, url);
  if (p.startsWith("/resenas-img/")) {
    const [, , id, n] = p.split("/");
    return foto(env, id, n, true);
  }
  if (p.startsWith("/api/admin/resenas")) return admin(request, env, url);
  return null;
}

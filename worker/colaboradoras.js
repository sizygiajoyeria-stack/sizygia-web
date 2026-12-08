// Sizygia · Progreso de colaboradoras (/mi-progreso) y su acceso con clave propia.
//
// Cada colaboradora entra con su código (ELENAB…) y su clave personal. La clave no se guarda:
// en KV (`acceso:{CÓDIGO}`) solo queda un hash con sal. Fer genera o renueva la clave desde /admin.
// El progreso solo muestra cifras agregadas de su código: nada de datos de compradoras.
//
// Reglas (ver sizygia cerebro § 10). Lo que no esté claro aquí está marcado como interpretación.

import { AFILIADAS, pagosDe } from "./afiliadas.js";
import { iguales } from "./inventario.js";

const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sin 0/O ni 1/I
const INTENTOS_HORA = 10;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

const euros = (c) => Math.round(c) / 100;

// Cálculo del progreso a partir de las ventas acumuladas (no caducan ni se reinician).
export function calcularProgreso(codigo, pedidos, productosCentimos, visitas) {
  const nombre = AFILIADAS[codigo]?.nombre || codigo;
  const especial = codigo === "ELENAB";

  // Nivel de comisión
  const nivelAlto = especial ? true : pedidos >= 3;
  const pctDinero = especial ? 20 : nivelAlto ? 20 : 15;
  const pctJoya = especial ? 30 : nivelAlto ? 30 : 25;
  const nivelBarra = especial ? null : Math.round((Math.min(pedidos, 3) / 3) * 100);

  // Joyas de recompensa. Interpretación: la primera joya en la 2.ª venta (solo para la estándar)
  // y después una cada 5 ventas. Elena: una joya cada 5 ventas desde la primera.
  const joyas = especial
    ? Math.floor(pedidos / 5)
    : (pedidos >= 2 ? 1 : 0) + (nivelAlto ? Math.floor(pedidos / 5) : 0);
  let baseJoya, metaJoya;
  if (!especial && pedidos < 2) { baseJoya = 0; metaJoya = 2; }
  else { baseJoya = Math.floor(pedidos / 5) * 5; metaJoya = baseJoya + 5; }
  const joyaBarra = Math.round(((pedidos - baseJoya) / (metaJoya - baseJoya)) * 100);

  const productos = Math.round(productosCentimos || 0);
  return {
    codigo,
    nombre,
    pedidos,
    visitas,
    conversion: visitas ? Math.round((pedidos / visitas) * 100) : null,
    ventas: euros(productos),
    comision: {
      pctDinero, pctJoya,
      dinero: euros((productos * pctDinero) / 100),
      joyas: euros((productos * pctJoya) / 100),
    },
    nivel: {
      alto: nivelAlto,
      barra: nivelBarra,
      faltan: especial ? 0 : Math.max(0, 3 - pedidos),
    },
    joyas: { ganadas: joyas, barra: Math.min(100, Math.max(0, joyaBarra)), faltan: metaJoya - pedidos },
    actualizado: new Date().toISOString(),
  };
}

async function visitasDe(env, codigo) {
  if (!env.RESENAS) return 0;
  let total = 0;
  const lista = await env.RESENAS.list({ prefix: `ref-visitas:${codigo}:` });
  for (const k of lista.keys) total += Number(await env.RESENAS.get(k.name)) || 0;
  return total;
}

async function progresoAfiliada(env, codigo) {
  const pagos = env.STRIPE_SECRET_KEY ? await pagosDe(env, codigo) : [];
  const productos = pagos.reduce((s, p) => s + (Number(p.metadata?.productos_centimos) || 0), 0);
  return calcularProgreso(codigo, pagos.length, productos, await visitasDe(env, codigo));
}

async function hashClave(sal, clave) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${sal}:${clave}`));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function nuevaClave() {
  const b = crypto.getRandomValues(new Uint8Array(12));
  const c = Array.from(b, (x) => ALFABETO[x % ALFABETO.length]).join("");
  return `${c.slice(0, 4)}-${c.slice(4, 8)}-${c.slice(8, 12)}`;
}

const normalizarCodigo = (c) => String(c || "").trim().toUpperCase().replace(/\s+/g, "");

// POST /api/afiliada/progreso { codigo, clave }
async function progresoPublico(request, env) {
  let cuerpo;
  try { cuerpo = await request.json(); } catch { return json({ error: "Petición no válida." }, 400); }
  const codigo = normalizarCodigo(cuerpo.codigo);
  const clave = String(cuerpo.clave || "").trim();
  const fallo = json({ error: "Código o clave incorrectos." }, 401);
  if (!AFILIADAS[codigo]?.activa || !clave || !env.RESENAS) return fallo;

  // Límite de intentos por hora para que no se pueda adivinar la clave.
  const hora = new Date().toISOString().slice(0, 13);
  const claveIntentos = `intento-afiliada:${codigo}:${hora}`;
  const usados = Number(await env.RESENAS.get(claveIntentos)) || 0;
  if (usados >= INTENTOS_HORA) return json({ error: "Demasiados intentos. Prueba más tarde." }, 429);
  await env.RESENAS.put(claveIntentos, String(usados + 1), { expirationTtl: 7200 });

  const guardado = await env.RESENAS.get(`acceso:${codigo}`, "json");
  if (!guardado) return fallo;
  if (!iguales(await hashClave(guardado.sal, clave), guardado.hash)) return fallo;

  return json(await progresoAfiliada(env, codigo));
}

// Admin: listado de colaboradoras con su progreso.
async function listar(env) {
  const salida = [];
  for (const [codigo, a] of Object.entries(AFILIADAS)) {
    const acceso = env.RESENAS ? await env.RESENAS.get(`acceso:${codigo}`, "json") : null;
    let progreso = null, error = null;
    try { progreso = await progresoAfiliada(env, codigo); } catch (e) { error = e.message; }
    salida.push({ codigo, nombre: a.nombre, activa: a.activa, tieneClave: !!acceso, progreso, error });
  }
  return json({ colaboradoras: salida });
}

// Admin: genera una clave nueva (se muestra una sola vez) y sustituye la anterior.
async function generarClave(env, codigo) {
  if (!AFILIADAS[codigo]) return json({ error: "Código no encontrado." }, 404);
  if (!env.RESENAS) return json({ error: "El almacén de datos aún no está activado." }, 503);
  const clave = nuevaClave();
  const sal = Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, "0")).join("");
  await env.RESENAS.put(`acceso:${codigo}`, JSON.stringify({ sal, hash: await hashClave(sal, clave), creada: new Date().toISOString() }));
  return json({ codigo, clave, aviso: "Cópiala ahora: no se volverá a mostrar." });
}

export async function manejarColaboradoras(request, env, url) {
  const p = url.pathname;
  if (p === "/api/afiliada/progreso" && request.method === "POST") return progresoPublico(request, env);
  if (!p.startsWith("/api/admin/colaboradoras")) return null;

  if (!env.ADMIN_CLAVE) return json({ error: "Falta configurar la clave del panel (ADMIN_CLAVE)." }, 503);
  const auth = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!iguales(auth, env.ADMIN_CLAVE)) return json({ error: "Clave incorrecta." }, 401);

  if (request.method === "GET" && p === "/api/admin/colaboradoras") return listar(env);
  const m = p.match(/^\/api\/admin\/colaboradoras\/([A-Z0-9]+)\/clave$/);
  if (m && request.method === "POST") return generarClave(env, m[1]);
  return json({ error: "Petición no válida." }, 400);
}

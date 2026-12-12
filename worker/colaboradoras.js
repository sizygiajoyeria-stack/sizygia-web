// Sizygia · Progreso de colaboradoras (/mi-progreso) y su acceso con clave propia.
//
// Cada colaboradora entra con su código (ELENAB…) y su clave personal. La clave no se guarda:
// en KV (`acceso:{CÓDIGO}`) solo queda un hash con sal. Fer genera o renueva la clave desde /admin.
// El progreso solo muestra cifras agregadas de su código: nada de datos de compradoras.
//
// Reglas (ver sizygia cerebro § 10). Los niveles y logros son solo visuales salvo lo que ya
// estaba acordado: comisión, joyas y envío. Lo que no esté claro aquí está marcado como interpretación.

import { AFILIADAS, pagosDe } from "./afiliadas.js";
import { iguales } from "./inventario.js";

const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sin 0/O ni 1/I
const INTENTOS_HORA = 10;
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

const euros = (c) => Math.round(c) / 100;

// Escalas por número de pedidos. Los nombres son propuesta de diseño: pendientes de confirmar.
// Para la estándar, «Nivel alto» (3 pedidos) es la regla acordada de comisión.
const ESCALA_ESTANDAR = [
  { desde: 0, nombre: "Iniciada" },
  { desde: 2, nombre: "En marcha" },
  { desde: 3, nombre: "Nivel alto" },
  { desde: 5, nombre: "Constante" },
  { desde: 10, nombre: "Veterana" },
  { desde: 20, nombre: "Referente" },
];
// Plan premium (Elena Beltrán y otras): comisión fija desde el primer pedido, así que su escala empieza por la joya.
const ESCALA_ELENAB = [
  { desde: 0, nombre: "Iniciada" },
  { desde: 5, nombre: "En marcha" },
  { desde: 10, nombre: "Constante" },
  { desde: 15, nombre: "Veterana" },
  { desde: 20, nombre: "Referente" },
];

// Qué desbloquea cada tramo, según las condiciones acordadas.
const DESBLOQUEOS_ESTANDAR = [
  { hasta: 2, texto: "Segunda venta: una joya a tu elección" },
  { hasta: 3, texto: "Tercera venta: comisión de 20 % en dinero o 30 % en joyas" },
  { hasta: 5, texto: "Cada 5 ventas: una joya extra (se repite)" },
];
const DESBLOQUEOS_ELENAB = [
  { hasta: 0, texto: "Desde tu primera venta: 20 % en dinero o 30 % en joyas" },
  { hasta: 5, texto: "Cada 5 ventas: una joya a tu elección (se repite)" },
];

// Logros. «valor» se calcula con los datos del progreso; «soloEstandar» excluye al plan premium.
const LOGROS = [
  { id: "primera-venta", nombre: "Primera venta", meta: 1, valor: (d) => d.pedidos },
  { id: "cinco-ventas", nombre: "Cinco ventas", meta: 5, valor: (d) => d.pedidos },
  { id: "diez-ventas", nombre: "Diez ventas", meta: 10, valor: (d) => d.pedidos },
  { id: "primera-joya", nombre: "Primera joya ganada", meta: 1, valor: (d) => d.joyas },
  { id: "pedido-amplio", nombre: "Más de tres joyas en un pedido", meta: 1, valor: (d) => d.pedidosAmplios },
  { id: "nivel-alto", nombre: "Nivel alto", meta: 3, valor: (d) => d.pedidos, soloEstandar: true },
];

// Cálculo del progreso. `pagos`: [{ creado (ms), productos (céntimos), piezas (joyas) }].
// `visitasPorMes`: { "AAAA-MM": n }.
export function calcularProgreso(codigo, pagos, visitasPorMes) {
  const nombre = AFILIADAS[codigo]?.nombre || codigo;
  const especial = AFILIADAS[codigo]?.plan === "premium";
  const pedidos = pagos.length;
  const productosCent = pagos.reduce((s, p) => s + (p.productos || 0), 0);
  const visitas = Object.values(visitasPorMes).reduce((s, n) => s + n, 0);

  // Comisión (regla acordada, sin cambios)
  const nivelAlto = especial ? true : pedidos >= 3;
  const pctDinero = especial ? 20 : nivelAlto ? 20 : 15;
  const pctJoya = especial ? 30 : nivelAlto ? 30 : 25;

  // Joyas de recompensa (regla acordada): estándar, una en la 2.ª venta y luego una cada 5 con nivel alto;
  // Elena, una cada 5 ventas desde la primera.
  const joyas = especial
    ? Math.floor(pedidos / 5)
    : (pedidos >= 2 ? 1 : 0) + (nivelAlto ? Math.floor(pedidos / 5) : 0);
  let baseJoya, metaJoya;
  if (!especial && pedidos < 2) { baseJoya = 0; metaJoya = 2; }
  else { baseJoya = Math.floor(pedidos / 5) * 5; metaJoya = baseJoya + 5; }
  const joyaBarra = Math.round(((pedidos - baseJoya) / (metaJoya - baseJoya)) * 100);
  const nivelBarra = especial ? null : Math.round((Math.min(pedidos, 3) / 3) * 100);

  // Escala de niveles (solo visual; acumulada, no se reinicia)
  const escala = especial ? ESCALA_ELENAB : ESCALA_ESTANDAR;
  let idx = 0;
  escala.forEach((r, i) => { if (pedidos >= r.desde) idx = i; });
  const actual = escala[idx];
  const siguiente = escala[idx + 1] || null;
  const avanceNivel = siguiente
    ? Math.round(((pedidos - actual.desde) / (siguiente.desde - actual.desde)) * 100)
    : 100;

  // Logros
  const datos = { pedidos, joyas, pedidosAmplios: pagos.filter((p) => p.piezas >= 4).length };
  const logros = LOGROS.filter((l) => !(l.soloEstandar && especial)).map((l) => {
    const valor = Math.min(l.valor(datos), l.meta);
    return { id: l.id, nombre: l.nombre, valor, meta: l.meta, desbloqueado: valor >= l.meta, porcentaje: Math.round((valor / l.meta) * 100) };
  });

  // Desbloqueos
  const desbloqueos = (especial ? DESBLOQUEOS_ELENAB : DESBLOQUEOS_ESTANDAR).map((d) => ({
    texto: d.texto,
    desbloqueado: pedidos >= d.hasta,
  }));

  // Series para las gráficas
  const ahora = new Date();
  const meses = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(ahora.getUTCFullYear(), ahora.getUTCMonth() - i, 1));
    const clave = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const delMes = pagos.filter((p) => new Date(p.creado).toISOString().slice(0, 7) === clave);
    meses.push({
      clave,
      etiqueta: MESES[d.getUTCMonth()],
      pedidos: delMes.length,
      ventas: euros(delMes.reduce((s, p) => s + (p.productos || 0), 0)),
      visitas: visitasPorMes[clave] || 0,
    });
  }
  let acumulado = 0;
  const linea = [...pagos].sort((a, b) => a.creado - b.creado).map((p) => ({ fecha: p.creado, n: ++acumulado }));

  return {
    codigo,
    nombre,
    pedidos,
    visitas,
    conversion: visitas ? Math.round((pedidos / visitas) * 100) : null,
    ventas: euros(productosCent),
    comision: {
      pctDinero, pctJoya,
      dinero: euros((productosCent * pctDinero) / 100),
      joyas: euros((productosCent * pctJoya) / 100),
    },
    nivel: {
      alto: nivelAlto,
      barra: nivelBarra,
      faltan: especial ? 0 : Math.max(0, 3 - pedidos),
    },
    joyas: { ganadas: joyas, barra: Math.min(100, Math.max(0, joyaBarra)), faltan: metaJoya - pedidos },
    niveles: {
      actual: { numero: idx + 1, nombre: actual.nombre },
      siguiente: siguiente ? { nombre: siguiente.nombre, faltan: siguiente.desde - pedidos } : null,
      avance: Math.max(0, Math.min(100, avanceNivel)),
      escala: escala.map((r, i) => ({ numero: i + 1, nombre: r.nombre, desde: r.desde, alcanzado: i <= idx })),
    },
    logros,
    desbloqueos,
    series: { meses, acumulado: linea },
    actualizado: new Date().toISOString(),
  };
}

// Visitas por mes: { "AAAA-MM": n }
async function visitasPorMes(env, codigo) {
  const salida = {};
  if (!env.RESENAS) return salida;
  const lista = await env.RESENAS.list({ prefix: `ref-visitas:${codigo}:` });
  for (const k of lista.keys) {
    const mes = k.name.split(":")[2];
    salida[mes] = (salida[mes] || 0) + (Number(await env.RESENAS.get(k.name)) || 0);
  }
  return salida;
}

async function progresoAfiliada(env, codigo) {
  const pagos = env.STRIPE_SECRET_KEY ? await pagosDe(env, codigo) : [];
  const normalizados = pagos.map((p) => ({
    creado: (p.created || 0) * 1000,
    productos: Number(p.metadata?.productos_centimos) || 0,
    piezas: Number(p.metadata?.piezas_joyas) || 0,
  }));
  return calcularProgreso(codigo, normalizados, await visitasPorMes(env, codigo));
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

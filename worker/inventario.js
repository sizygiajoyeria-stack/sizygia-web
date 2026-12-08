// Sizygia · Inventario único y panel /admin (Fase 1).
//
// Una sola fuente de stock: la clave `inventario` de Cloudflare KV (binding RESENAS):
//   inventario → { "id-de-la-pieza|Nombre de la variante": 5, "lamina-tendedero|": 3, … }
// Si una variante aún no tiene valor guardado, se usa el stock de site/data/catalogo.json
// (valor inicial). En cuanto el panel la toca, manda el valor guardado.
//
// Historial de movimientos: claves `mov:AAAA-MM-DDTHH:MM:SS.mmmZ:xxxxxxxx` con un JSON por cambio.
// Ventas de la web: `sesion:{id}` guarda las piezas al crear la sesión de Stripe. Cuando se paga,
// se descuenta una sola vez (`descontado:{id}`). Las ventas por enlace de pago (Instagram/WhatsApp)
// no pasan por aquí: se restan con el botón «Vendida» del panel.

const CLAVE_INV = "inventario";
const ORIGEN = "https://sizygia.es";   // solo para leer los archivos estáticos del catálogo
const DIAS_SESION = 180;
const DIAS_MOV = 3 * 365;
const STOCK_BAJO = 2;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

// Comparación en tiempo constante (la misma que usa el panel de reseñas).
export function iguales(a, b) {
  a = String(a || ""); b = String(b || "");
  if (!a || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// Variante que elige la clienta; si no coincide o no se indicó, la primera (como en la bolsa).
export function varianteDe(pieza, nombre) {
  return pieza.variantes?.find((x) => x.nombre === nombre) || pieza.variantes?.[0];
}

// Las láminas no tienen variantes: usan cadena vacía como nombre de variante.
export const claveStock = (id, nombre) => `${id}|${nombre || ""}`;

// Si KV no responde, la web sigue funcionando con el stock de catalogo.json (y se avisa en el log).
async function leerInventario(env) {
  if (!env.RESENAS) return {};
  try {
    return (await env.RESENAS.get(CLAVE_INV, "json")) || {};
  } catch (e) {
    console.error("inventario no disponible", e && e.message);
    return {};
  }
}

// Pone el stock guardado sobre el catálogo; lo que no tenga valor guardado se queda como está.
export function aplicarInventario(cat, inv) {
  const piezas = cat.piezas.map((p) => ({
    ...p,
    variantes: (p.variantes || []).map((v) => {
      const k = claveStock(p.id, v.nombre);
      return k in inv ? { ...v, stock: inv[k] } : v;
    }),
  }));
  const laminas = cat.laminas && Array.isArray(cat.laminas.piezas)
    ? { ...cat.laminas, piezas: cat.laminas.piezas.map((l) => {
        const k = claveStock(l.id, "");
        return k in inv ? { ...l, stock: inv[k] } : l;
      }) }
    : cat.laminas;
  return { ...cat, piezas, laminas };
}

// Catálogo con el stock ya actualizado. Lo usan la web (/data/catalogo.json) y el pago.
export async function cargarCatalogo(env, origen = ORIGEN) {
  const res = await env.ASSETS.fetch(new URL("/data/catalogo.json", origen));
  const cat = await res.json();
  return aplicarInventario(cat, await leerInventario(env));
}

async function registrar(env, mov) {
  const clave = `mov:${new Date().toISOString()}:${crypto.randomUUID().slice(0, 8)}`;
  await env.RESENAS.put(clave, JSON.stringify(mov), { expirationTtl: DIAS_MOV * 86400 });
}

// Busca una pieza o una lámina por id dentro del catálogo ya actualizado.
function buscarArticulo(cat, id) {
  const pieza = cat.piezas.find((p) => p.id === id);
  if (pieza) return { articulo: pieza, esLamina: false };
  const lamina = (cat.laminas?.piezas || []).find((l) => l.id === id);
  if (lamina) return { articulo: lamina, esLamina: true };
  return null;
}

// Cambia el stock de una variante. `cambio` suma o resta; `fijar` pone el valor exacto.
export async function ajustar(env, cat, { id, variante, cambio, fijar, canal, origen, motivo }) {
  if (!env.RESENAS) return { error: "El inventario aún no está activado.", status: 503 };
  const encontrado = buscarArticulo(cat, id);
  if (!encontrado) return { error: "Pieza no encontrada.", status: 404 };
  const { articulo, esLamina } = encontrado;

  // En el panel la variante tiene que coincidir exactamente (sin caer en la primera).
  let nombreVariante = "";
  if (!esLamina) {
    const lista = articulo.variantes || [];
    const v = lista.find((x) => x.nombre === variante) || (lista.length === 1 && !variante ? lista[0] : null);
    if (!v) return { error: "Variante no encontrada.", status: 400 };
    nombreVariante = v.nombre;
  }
  const stockActual = esLamina ? articulo.stock : articulo.variantes.find((v) => v.nombre === nombreVariante)?.stock;
  if (typeof stockActual !== "number" && fijar === undefined) {
    return { error: "Esta pieza no tiene stock definido: usa «Fijar» para poner una cantidad.", status: 400 };
  }
  const actual = Number(stockActual) || 0;

  let nuevo;
  if (fijar !== undefined) nuevo = Number(fijar);
  else nuevo = actual + Number(cambio || 0);
  if (!Number.isInteger(nuevo) || nuevo < 0) return { error: "El stock tiene que ser un número entero, 0 o más.", status: 400 };

  const inv = await leerInventario(env);
  inv[claveStock(id, nombreVariante)] = nuevo;
  await env.RESENAS.put(CLAVE_INV, JSON.stringify(inv));

  await registrar(env, {
    fecha: new Date().toISOString(),
    id,
    nombre: articulo.nombre,
    variante: nombreVariante,
    antes: actual,
    despues: nuevo,
    cambio: nuevo - actual,
    canal: canal || "",
    origen: origen || "panel",
    motivo: motivo || "",
  });
  return { ok: true, antes: actual, despues: nuevo };
}

// Guarda qué se compró en una sesión de Stripe creada desde la web.
export async function guardarSesion(env, sesionId, piezas) {
  if (!env.RESENAS) return;
  await env.RESENAS.put(`sesion:${sesionId}`, JSON.stringify(piezas), { expirationTtl: DIAS_SESION * 86400 });
}

// Al pagarse una venta de la web, descuenta su stock una sola vez.
export async function descontarVenta(env, sesionId) {
  if (!env.RESENAS || !sesionId) return "sin-kv";
  const guarda = `descontado:${sesionId}`;
  if (await env.RESENAS.get(guarda)) return "ya-descontado";
  const piezas = await env.RESENAS.get(`sesion:${sesionId}`, "json");
  if (!piezas) return "sin-registro"; // enlace de pago (Instagram/WhatsApp): se resta con «Vendida»
  await env.RESENAS.put(guarda, "1", { expirationTtl: DIAS_SESION * 86400 });

  const cat = await cargarCatalogo(env);
  const inv = await leerInventario(env);
  for (const { id, variante, cantidad } of piezas) {
    const encontrado = buscarArticulo(cat, id);
    if (!encontrado) continue;
    const { articulo, esLamina } = encontrado;
    const stockActual = esLamina ? articulo.stock : articulo.variantes?.find((v) => v.nombre === variante)?.stock;
    if (typeof stockActual !== "number") continue; // sin stock definido (p. ej. láminas): no se controla
    const actual = stockActual;
    const nuevo = Math.max(0, actual - Number(cantidad || 0));
    const k = claveStock(id, esLamina ? "" : variante);
    inv[k] = nuevo;
    await registrar(env, {
      fecha: new Date().toISOString(),
      id,
      nombre: articulo.nombre,
      variante: esLamina ? "" : variante,
      antes: actual,
      despues: nuevo,
      cambio: nuevo - actual,
      canal: "web",
      origen: "web",
      motivo: `Pedido ${sesionId}`,
    });
  }
  await env.RESENAS.put(CLAVE_INV, JSON.stringify(inv));
  return "descontado";
}

function normalizarTexto(t) {
  return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
}

// Empareja una línea de Stripe (nombre del producto) con una pieza o lámina del catálogo.
// Gana el nombre más largo que aparezca en la descripción; si hay varias variantes, la que aparezca.
export function emparejarLinea(cat, descripcion) {
  const d = normalizarTexto(descripcion);
  const candidatos = [
    ...cat.piezas.map((articulo) => ({ articulo, esLamina: false })),
    ...(cat.laminas?.piezas || []).map((articulo) => ({ articulo, esLamina: true })),
  ];
  let mejor = null;
  for (const c of candidatos) {
    const n = normalizarTexto(c.articulo.nombre);
    if (!n || !d.includes(n)) continue;
    if (!mejor || n.length > normalizarTexto(mejor.articulo.nombre).length) mejor = c;
  }
  if (!mejor) return null;
  if (mejor.esLamina) return { articulo: mejor.articulo, esLamina: true, variante: "" };
  const vs = mejor.articulo.variantes || [];
  if (vs.length <= 1) return { articulo: mejor.articulo, esLamina: false, variante: vs[0]?.nombre || "" };
  const v = vs.find((x) => d.includes(normalizarTexto(x.nombre)));
  return v ? { articulo: mejor.articulo, esLamina: false, variante: v.nombre } : null;
}

// Ventas por enlace de pago (Instagram/WhatsApp): no pasan por la web, así que se leen de Stripe.
// Las líneas que no se pueden emparejar se guardan en `sinasignar:` para revisarlas en el panel.
export async function descontarPorLineas(env, sesionId, lineas) {
  if (!env.RESENAS || !sesionId) return "sin-kv";
  const guarda = `descontado:${sesionId}`;
  if (await env.RESENAS.get(guarda)) return "ya-descontado";
  await env.RESENAS.put(guarda, "1", { expirationTtl: DIAS_SESION * 86400 });

  const cat = await cargarCatalogo(env);
  const inv = await leerInventario(env);
  let sinAsignar = 0;
  for (const linea of lineas) {
    const cantidad = Number(linea.quantity) || 1;
    const emp = emparejarLinea(cat, linea.description);
    if (!emp) {
      sinAsignar += 1;
      await env.RESENAS.put(`sinasignar:${sesionId}:${crypto.randomUUID().slice(0, 8)}`, JSON.stringify({
        fecha: new Date().toISOString(), sesion: sesionId, descripcion: linea.description || "", cantidad,
      }));
      continue;
    }
    const { articulo, esLamina, variante } = emp;
    const stockActual = esLamina ? articulo.stock : articulo.variantes.find((v) => v.nombre === variante)?.stock;
    if (typeof stockActual !== "number") continue; // sin stock definido: no se controla
    const nuevo = Math.max(0, stockActual - cantidad);
    inv[claveStock(articulo.id, esLamina ? "" : variante)] = nuevo;
    await registrar(env, {
      fecha: new Date().toISOString(),
      id: articulo.id,
      nombre: articulo.nombre,
      variante,
      antes: stockActual,
      despues: nuevo,
      cambio: nuevo - stockActual,
      canal: "enlace de pago",
      origen: "enlace",
      motivo: `Pedido ${sesionId}`,
    });
  }
  await env.RESENAS.put(CLAVE_INV, JSON.stringify(inv));
  return sinAsignar ? "parcial" : "descontado";
}

export async function listarSinAsignar(env) {
  const claves = [];
  let cursor;
  do {
    const l = await env.RESENAS.list({ prefix: "sinasignar:", cursor });
    claves.push(...l.keys.map((k) => k.name));
    cursor = l.list_complete ? undefined : l.cursor;
  } while (cursor);
  const items = [];
  for (const k of claves) {
    const v = await env.RESENAS.get(k, "json");
    if (v) items.push({ clave: k, ...v });
  }
  return items;
}

function inicioDeMes() {
  // Medianoche del día 1 en Madrid (aprox.: una hora de margen en verano).
  const partes = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit" }).formatToParts(new Date());
  const y = Number(partes.find((p) => p.type === "year").value);
  const m = Number(partes.find((p) => p.type === "month").value);
  return Math.floor((Date.UTC(y, m - 1, 1) - 3600e3) / 1000);
}

async function ventasDesde(env, desde) {
  if (!env.STRIPE_SECRET_KEY) return null;
  let pedidos = 0, cobrado = 0, despues = null;
  for (let i = 0; i < 20; i++) {
    const u = new URL("https://api.stripe.com/v1/checkout/sessions");
    u.searchParams.set("limit", "100");
    u.searchParams.set("created[gte]", String(desde));
    if (despues) u.searchParams.set("starting_after", despues);
    const r = await fetch(u, { headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` } });
    if (!r.ok) throw new Error("Stripe " + r.status);
    const d = await r.json();
    for (const s of d.data) {
      if (s.payment_status === "paid" || s.payment_status === "no_payment_required") {
        pedidos += 1;
        cobrado += s.amount_total || 0;
      }
    }
    if (!d.has_more || !d.data.length) break;
    despues = d.data[d.data.length - 1].id;
  }
  return { pedidos, cobrado };
}

async function contarPrefijo(env, prefijo) {
  let n = 0, cursor;
  do {
    const l = await env.RESENAS.list({ prefix: prefijo, cursor });
    n += l.keys.length;
    cursor = l.list_complete ? undefined : l.cursor;
  } while (cursor);
  return n;
}

function filasInventario(cat) {
  const filas = [];
  for (const p of cat.piezas) {
    for (const v of p.variantes || []) {
      filas.push({ id: p.id, nombre: p.nombre, variante: v.nombre, stock: v.stock });
    }
  }
  for (const l of cat.laminas?.piezas || []) {
    filas.push({ id: l.id, nombre: l.nombre, variante: "", stock: l.stock });
  }
  return filas;
}

export async function manejarInventario(request, env, url) {
  const p = url.pathname;
  const propias = ["/api/admin/movimientos", "/api/admin/resumen", "/api/admin/sin-asignar", "/api/admin/sin-asignar/resolver"];
  if (!p.startsWith("/api/admin/inventario") && !propias.includes(p)) return null;

  if (!env.ADMIN_CLAVE) return json({ error: "Falta configurar la clave del panel (ADMIN_CLAVE)." }, 503);
  const auth = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!iguales(auth, env.ADMIN_CLAVE)) return json({ error: "Clave incorrecta." }, 401);
  if (!env.RESENAS) return json({ error: "El almacén de datos aún no está activado." }, 503);

  if (request.method === "GET" && p === "/api/admin/inventario") {
    const cat = await cargarCatalogo(env, url.origin);
    // Stock de partida (catalogo.json tal cual): sirve de referencia para las barras de porcentaje.
    const crudo = await (await env.ASSETS.fetch(new URL("/data/catalogo.json", url.origin))).json();
    const inicial = {};
    for (const x of crudo.piezas || []) for (const v of x.variantes || []) inicial[claveStock(x.id, v.nombre)] = v.stock;
    for (const l of crudo.laminas?.piezas || []) inicial[claveStock(l.id, "")] = l.stock;
    const filas = filasInventario(cat).map((f) => ({ ...f, inicial: inicial[claveStock(f.id, f.variante)] ?? null }));
    return json({
      filas,
      piezas: cat.piezas.map((x) => ({ id: x.id, nombre: x.nombre, universo: x.universo, tipo: x.tipo, precio: x.precio, variantes: (x.variantes || []).map((v) => v.nombre) })),
    });
  }

  if (request.method === "POST" && p === "/api/admin/inventario/ajustar") {
    let cuerpo;
    try { cuerpo = await request.json(); } catch { return json({ error: "Petición no válida." }, 400); }
    const cat = await cargarCatalogo(env, url.origin);
    const r = await ajustar(env, cat, {
      id: String(cuerpo.id || ""),
      variante: String(cuerpo.variante || ""),
      cambio: cuerpo.cambio,
      fijar: cuerpo.fijar,
      canal: String(cuerpo.canal || "").slice(0, 40),
      motivo: String(cuerpo.motivo || "").slice(0, 120),
    });
    if (r.error) return json({ error: r.error }, r.status);
    return json(r);
  }

  if (request.method === "GET" && p === "/api/admin/movimientos") {
    const claves = [];
    let cursor;
    do {
      const l = await env.RESENAS.list({ prefix: "mov:", cursor });
      claves.push(...l.keys.map((k) => k.name));
      cursor = l.list_complete ? undefined : l.cursor;
    } while (cursor);
    const ultimos = claves.slice(-100).reverse();
    const movimientos = [];
    for (const k of ultimos) {
      const v = await env.RESENAS.get(k, "json");
      if (v) movimientos.push(v);
    }
    return json({ movimientos });
  }

  if (request.method === "GET" && p === "/api/admin/resumen") {
    const cat = await cargarCatalogo(env, url.origin);
    const bajos = filasInventario(cat).filter((f) => typeof f.stock === "number" && f.stock <= STOCK_BAJO);
    const pendientes = await contarPrefijo(env, "pendiente:");
    let ventas = null, errorVentas = null;
    try { ventas = await ventasDesde(env, inicioDeMes()); } catch (e) { errorVentas = e.message; }
    const sinAsignar = (await listarSinAsignar(env)).length;
    return json({ stockBajo: bajos, reseñasPendientes: pendientes, ventasMes: ventas, errorVentas, sinAsignar });
  }

  if (request.method === "GET" && p === "/api/admin/sin-asignar") {
    return json({ items: await listarSinAsignar(env) });
  }

  if (request.method === "POST" && p === "/api/admin/sin-asignar/resolver") {
    let cuerpo;
    try { cuerpo = await request.json(); } catch { return json({ error: "Petición no válida." }, 400); }
    const clave = String(cuerpo.clave || "");
    if (!clave.startsWith("sinasignar:")) return json({ error: "Elemento no válido." }, 400);
    await env.RESENAS.delete(clave);
    return json({ ok: true });
  }

  return null;
}

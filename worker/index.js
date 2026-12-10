// Sizygia · API de pago. Crea una sesión de Stripe Checkout con la bolsa de la clienta.
// Los precios salen de site/data/catalogo.json (no del navegador). La clave secreta
// llega por el secreto STRIPE_SECRET_KEY, nunca por el código.

import { manejarResenas, iguales } from "./resenas.js";
import { comprobar, apuntarSesion, MENSAJES } from "./cupones.js";
import { manejarPedidos } from "./pedidos.js";
import { afiliadaValida, contarVisita, resumenAfiliadas } from "./afiliadas.js";
import { cargarCatalogo, manejarInventario, varianteDe, guardarSesion } from "./inventario.js";
import { manejarColaboradoras } from "./colaboradoras.js";

const MAX_PIEZAS = 20;
const ENVIO_CENTIMOS = 395;     // 3,95 € con una pieza
const ENVIO_GRATIS_DESDE = 2;   // gratis desde 2 piezas

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

// Catálogo con el stock del inventario único (ver inventario.js).
async function catalogo(env, origen) {
  const { piezas, promo, laminas } = await cargarCatalogo(env, origen);
  return { piezas, promo, laminas };
}

// Láminas: el precio va por cantidad total (1 = 4,50 €, 2 = 8 €, 3 = 12 €, y de 3 en 3).
function precioLaminas(n, packs) {
  const p = (k) => Math.round(Number(packs[String(k)]) * 100);
  return Math.floor(n / 3) * p(3) + (n % 3 ? p(n % 3) : 0);
}

// Rebaja temporal: la hora es la del servidor, no la del navegador.
function promoActiva(promo, ahora = Date.now()) {
  return !!(promo && promo.activa && promo.descuento > 0 &&
    ahora >= Date.parse(promo.inicio) && ahora <= Date.parse(promo.fin));
}
function centimos(precio, promo, activa) {
  const base = Math.round(precio * 100);
  return activa ? Math.round(base * (100 - promo.descuento) / 100) : base;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // www.sizygia.es → sizygia.es (una sola dirección para buscadores y enlaces)
    if (url.hostname.startsWith("www.")) {
      url.hostname = url.hostname.slice(4);
      return Response.redirect(url.toString(), 301);
    }

    // Catálogo para la web: el stock sale del inventario único, no del archivo
    if (url.pathname === "/data/catalogo.json" && request.method === "GET") {
      return json(await cargarCatalogo(env, url.origin));
    }

    // Reseñas: envío, publicadas, fotos y panel privado
    if (url.pathname.startsWith("/api/resenas") || url.pathname.startsWith("/api/admin/") || url.pathname.startsWith("/resenas-img/")) {
      const r = await manejarResenas(request, env, url, ctx);
      if (r) return r;
    }

    // Panel de administración: inventario, movimientos y resumen
    if (url.pathname.startsWith("/api/admin/")) {
      const r = await manejarInventario(request, env, url);
      if (r) return r;
    }

    // Colaboradoras: su progreso (con clave propia) y la gestión de claves desde el panel
    if (url.pathname.startsWith("/api/admin/colaboradoras") || url.pathname === "/api/afiliada/progreso") {
      const r = await manejarColaboradoras(request, env, url);
      if (r) return r;
    }

    // Aviso por correo de cada pedido pagado (webhook de Stripe y respaldo desde /pedido-confirmado)
    if (url.pathname === "/api/stripe-webhook" || url.pathname === "/api/pedido-aviso") {
      const r = await manejarPedidos(request, env, url);
      if (r) return r;
    }

    // Panel de afiliadas (misma clave que el de reseñas)
    if (url.pathname === "/api/admin/afiliadas" && request.method === "GET") {
      if (!env.ADMIN_CLAVE) return json({ error: "Falta configurar la clave del panel (ADMIN_CLAVE)." }, 503);
      const auth = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      if (!iguales(auth, env.ADMIN_CLAVE)) return json({ error: "Clave incorrecta." }, 401);
      return json({ afiliadas: await resumenAfiliadas(env) });
    }

    // Visita que llega por el enlace de una afiliada (?ref=)
    if (url.pathname === "/api/ref" && request.method === "POST") {
      const ok = await contarVisita(env, url.searchParams.get("c"));
      return json({ ok });
    }

    // Comprobar un código desde la bolsa: de afiliada (no caduca) o de envío gratis por reseña
    if (url.pathname === "/api/codigo" && request.method === "GET") {
      const af = afiliadaValida(url.searchParams.get("c"));
      if (af) return json({ ok: true, codigo: af, afiliada: true });
      const c = await comprobar(env, url.searchParams.get("c"));
      return c.ok ? json({ ok: true, codigo: c.codigo, caduca: c.cupon.caduca }) : json({ ok: false, error: MENSAJES[c.motivo] });
    }

    if (url.pathname !== "/api/checkout") {
      return env.ASSETS.fetch(request);
    }
    if (request.method !== "POST") {
      return json({ error: "Método no permitido" }, 405);
    }
    if (!env.STRIPE_SECRET_KEY) {
      return json({ error: "Pago no configurado" }, 500);
    }

    let entrada;
    try {
      entrada = await request.json();
    } catch {
      return json({ error: "Bolsa no válida" }, 400);
    }
    const lineas = Array.isArray(entrada?.items) ? entrada.items : [];
    if (!lineas.length) return json({ error: "La bolsa está vacía" }, 400);

    const { piezas, promo, laminas } = await catalogo(env, url.origin);
    const listaLaminas = (laminas && laminas.piezas) || [];
    const rebaja = promoActiva(promo);
    const total = lineas.reduce((s, l) => s + (Number(l.cantidad) || 0), 0);
    if (total < 1 || total > MAX_PIEZAS) return json({ error: "Cantidad no válida" }, 400);

    const params = new URLSearchParams();
    params.set("mode", "payment");
    params.set("locale", "es");
    params.set("success_url", `${url.origin}/pedido-confirmado?s={CHECKOUT_SESSION_ID}`);
    params.set("cancel_url", `${url.origin}/joyas`);
    params.set("shipping_address_collection[allowed_countries][0]", "ES");
    params.set("phone_number_collection[enabled]", "true");
    // Regalo: nota opcional que escribimos a mano, y aviso para poner la dirección de quien lo recibe.
    params.set("custom_fields[0][key]", "nota_regalo");
    params.set("custom_fields[0][label][type]", "custom");
    params.set("custom_fields[0][label][custom]", "Nota de regalo, escrita a mano (opcional)");
    params.set("custom_fields[0][type]", "text");
    params.set("custom_fields[0][optional]", "true");
    params.set("custom_fields[0][text][maximum_length]", "200");
    params.set("custom_text[shipping_address][message]", "Si es un regalo, pon la dirección de quien lo recibe: va envuelto y sin precio dentro.");
    params.set("billing_address_collection", "auto");

    const todas = lineas.map((l) => ({
      pieza: piezas.find((p) => p.id === l.id),
      lamina: listaLaminas.find((p) => p.id === l.id),
      variante: l.variante,
      cantidad: Math.floor(Number(l.cantidad)),
    }));
    if (todas.some((v) => !(v.pieza || v.lamina) || !(v.cantidad >= 1))) {
      return json({ error: "Pieza no válida" }, 400);
    }
    const validas = todas.filter((v) => v.pieza);
    const deLaminas = todas.filter((v) => v.lamina);
    const nJoyas = validas.reduce((s, v) => s + v.cantidad, 0);
    const nLaminas = deLaminas.reduce((s, v) => s + v.cantidad, 0);
    // Stock: no se puede pedir más unidades de las que hay en el inventario.
    const sinStock = (nombre, stock) => json({
      error: stock > 0 ? `Solo quedan ${stock} de ${nombre}` : `${nombre} está agotada`,
    }, 409);
    for (const { pieza, variante, cantidad } of validas) {
      const v = varianteDe(pieza, variante);
      if (v && typeof v.stock === "number" && v.stock < cantidad) {
        const nombre = pieza.nombre + (pieza.variantes?.length > 1 && v.nombre ? ` (${v.nombre})` : "");
        return sinStock(nombre, v.stock);
      }
    }
    for (const { lamina, cantidad } of deLaminas) {
      if (typeof lamina.stock === "number" && lamina.stock < cantidad) return sinStock(lamina.nombre, lamina.stock);
    }

    validas.forEach(({ pieza, variante: varianteElegida, cantidad }, i) => {
      const variante = varianteElegida && pieza.variantes?.length > 1 ? ` (${varianteElegida})` : "";
      params.set(`line_items[${i}][quantity]`, String(cantidad));
      params.set(`line_items[${i}][price_data][currency]`, "eur");
      params.set(`line_items[${i}][price_data][unit_amount]`, String(centimos(pieza.precio, promo, rebaja)));
      params.set(`line_items[${i}][price_data][product_data][name]`, pieza.nombre + variante + (rebaja ? ` (${promo.nombre} −${promo.descuento} %)` : ""));
    });
    // Todas las láminas van en una línea con el precio del lote, y el detalle de cuáles en el nombre.
    if (nLaminas) {
      const i = validas.length;
      const detalle = deLaminas.map((v) => v.lamina.nombre.replace(/^Lámina /, "") + (v.cantidad > 1 ? ` ×${v.cantidad}` : "")).join(", ");
      params.set(`line_items[${i}][quantity]`, "1");
      params.set(`line_items[${i}][price_data][currency]`, "eur");
      params.set(`line_items[${i}][price_data][unit_amount]`, String(precioLaminas(nLaminas, laminas.packs)));
      params.set(`line_items[${i}][price_data][product_data][name]`, `${nLaminas} ${nLaminas === 1 ? "lámina" : "láminas"} A5: ${detalle}`);
    }

    // Envío gratis desde 2 piezas; las láminas cuentan solo si hay alguna joya en el pedido.
    const gratisPorPiezas = nJoyas >= 1 && total >= ENVIO_GRATIS_DESDE;
    // Código de afiliada: envío gratis con alguna joya y se apunta en Stripe para contar sus ventas.
    const afiliada = afiliadaValida(entrada.codigo);
    if (afiliada) {
      const productos = validas.reduce((s, { pieza, cantidad }) => s + centimos(pieza.precio, promo, rebaja) * cantidad, 0) +
        (nLaminas ? precioLaminas(nLaminas, laminas.packs) : 0);
      params.set("metadata[afiliada]", afiliada);
      params.set("payment_intent_data[metadata][afiliada]", afiliada);
      params.set("payment_intent_data[metadata][productos_centimos]", String(productos));
      params.set("payment_intent_data[metadata][piezas_joyas]", String(nJoyas));
    }
    const gratisAfiliada = !!afiliada && nJoyas >= 1;
    // Código de envío gratis (por reseña): solo se gasta si de verdad había que pagar envío.
    let cupon = null;
    if (entrada.codigo && !afiliada && !gratisPorPiezas) {
      const c = await comprobar(env, entrada.codigo);
      if (!c.ok) return json({ error: MENSAJES[c.motivo], codigo: false }, 409);
      cupon = c;
      params.set("metadata[codigo_envio]", c.codigo);
    }
    const gratis = gratisPorPiezas || gratisAfiliada || !!cupon;
    params.set("shipping_options[0][shipping_rate_data][type]", "fixed_amount");
    params.set("shipping_options[0][shipping_rate_data][display_name]", cupon ? "Envío gratis (gracias por tu reseña)" : gratis ? "Envío gratis" : "Envío estándar");
    params.set("shipping_options[0][shipping_rate_data][fixed_amount][amount]", gratis ? "0" : String(ENVIO_CENTIMOS));
    params.set("shipping_options[0][shipping_rate_data][fixed_amount][currency]", "eur");

    let res, sesion;
    try {
      res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
        method: "POST",
        headers: {
          authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
          "content-type": "application/x-www-form-urlencoded",
        },
        body: params,
      });
      sesion = await res.json();
    } catch (e) {
      console.error("Stripe sin respuesta", e);
      return json({ error: "No se pudo iniciar el pago" }, 502);
    }
    if (!res.ok || !sesion.url) {
      console.error("Stripe rechazó la sesión", res.status, sesion?.error?.message);
      return json({ error: "No se pudo iniciar el pago" }, 502);
    }
    if (cupon) await apuntarSesion(env, cupon.codigo, cupon.cupon, sesion.id);
    // Qué se compró, para descontar el stock cuando se pague (ver inventario.js).
    await guardarSesion(env, sesion.id, [
      ...validas.map(({ pieza, variante, cantidad }) => ({ id: pieza.id, variante: varianteDe(pieza, variante)?.nombre || "", cantidad })),
      ...deLaminas.map((v) => ({ id: v.lamina.id, variante: "", cantidad: v.cantidad })),
    ]);
    return json({ url: sesion.url });
  },
};

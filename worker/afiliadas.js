// Sizygia · Códigos de colaboradoras (afiliadas).
// Para dar de alta a alguien nuevo: añade una línea a AFILIADAS (código en MAYÚSCULAS, sin espacios).
// Para dar de baja: pon activa: false (así sus pedidos antiguos siguen saliendo en el panel).
// plan: "basica" (15 %/25 %, sube a 20 %/30 % con 3 ventas) o "premium" (20 %/30 % desde la primera venta
// y una joya cada 5 ventas, como Elena Beltrán).
//
// Qué hace un código de afiliada:
//   · envío gratis en cualquier pedido con alguna joya (no se gasta, sirve siempre);
//   · se guarda en Stripe (metadata "afiliada") y sale en el correo de aviso del pedido;
//   · el enlace sizygia.es/?ref=codigo lo aplica solo en la bolsa durante 30 días;
//   · el panel /afiliadas cuenta visitas por enlace, pedidos e importe de productos (base de la comisión).

export const AFILIADAS = {
  ELENAB: { nombre: "Elena Beltrán", activa: true, plan: "premium" },
  MERY: { nombre: "María Méndez (@merymendez.dressage)", activa: true, plan: "basica" },
  ELENAP: { nombre: "Elena Pardo", activa: true, plan: "basica" },
  BYMARIIA: { nombre: "María Fernández (@_bymariia_)", activa: true, plan: "basica" },
  ANAAPARDO: { nombre: "Ana Pardo (@anaa_pardo)", activa: true, plan: "premium" },
  GADEAA: { nombre: "Gadea Padilla (@gadea_aa)", activa: true, plan: "premium" },
};

export function normalizarAfiliada(c) {
  return String(c || "").trim().toUpperCase().replace(/\s+/g, "");
}

// Devuelve el código si es de una afiliada activa; si no, null.
export function afiliadaValida(c) {
  const codigo = normalizarAfiliada(c);
  const a = AFILIADAS[codigo];
  return a && a.activa ? codigo : null;
}

function mes(fecha = new Date()) {
  return fecha.toISOString().slice(0, 7); // AAAA-MM (UTC)
}

// Cuenta una visita por enlace (?ref=). El navegador solo avisa una vez por código y día.
export async function contarVisita(env, c) {
  const codigo = afiliadaValida(c);
  if (!codigo || !env.RESENAS) return false;
  const clave = `ref-visitas:${codigo}:${mes()}`;
  const n = Number(await env.RESENAS.get(clave)) || 0;
  await env.RESENAS.put(clave, String(n + 1));
  return true;
}

export async function pagosDe(env, codigo) {
  // Búsqueda de Stripe sobre los PaymentIntent cobrados con esa afiliada.
  const q = `metadata['afiliada']:'${codigo}' AND status:'succeeded'`;
  const pagos = [];
  let pagina = null;
  for (let i = 0; i < 10; i++) {
    const u = new URL("https://api.stripe.com/v1/payment_intents/search");
    u.searchParams.set("query", q);
    u.searchParams.set("limit", "100");
    if (pagina) u.searchParams.set("page", pagina);
    const r = await fetch(u, { headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` } });
    if (!r.ok) throw new Error("Stripe " + r.status);
    const d = await r.json();
    pagos.push(...d.data);
    if (!d.has_more) break;
    pagina = d.next_page;
  }
  return pagos;
}

// Resumen para el panel /afiliadas: por afiliada y por mes.
export async function resumenAfiliadas(env) {
  const salida = [];
  for (const [codigo, a] of Object.entries(AFILIADAS)) {
    const meses = {};
    const visitas = await env.RESENAS.list({ prefix: `ref-visitas:${codigo}:` });
    for (const k of visitas.keys) {
      const m = k.name.split(":")[2];
      meses[m] = meses[m] || { visitas: 0, pedidos: 0, productos: 0, cobrado: 0 };
      meses[m].visitas = Number(await env.RESENAS.get(k.name)) || 0;
    }
    let error = null;
    if (env.STRIPE_SECRET_KEY) {
      try {
        for (const p of await pagosDe(env, codigo)) {
          const m = mes(new Date(p.created * 1000));
          meses[m] = meses[m] || { visitas: 0, pedidos: 0, productos: 0, cobrado: 0 };
          meses[m].pedidos += 1;
          meses[m].productos += Number(p.metadata?.productos_centimos) || 0;
          meses[m].cobrado += p.amount_received || p.amount || 0;
        }
      } catch (e) {
        error = "No se pudieron leer los pagos de Stripe.";
      }
    }
    salida.push({ codigo, nombre: a.nombre, activa: a.activa, error, meses });
  }
  return salida;
}

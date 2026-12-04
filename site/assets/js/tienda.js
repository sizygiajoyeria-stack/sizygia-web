// Sizygia · tienda: catálogo, bolsa, menú, ficha y carruseles
(function () {
  document.documentElement.classList.add("js");
  "use strict";

  var WHATSAPP = "34638292643";
  var ENVIO = 3.95;
  var GRATIS_DESDE = 2; // piezas
  var CLAVE = "sizygia-bolsa";
  var CLAVE_CODIGO = "sizygia-codigo-envio"; // código de envío gratis (por reseña o de afiliada)
  var CLAVE_AFILIADA_HASTA = "sizygia-afiliada-hasta"; // el código de afiliada dura 30 días en este navegador
  var DIAS_AFILIADA = 30;
  var NOMBRES = { sol: "Sol", tierra: "Tierra", luna: "Luna" };
  // Cómo elegimos las piezas de cada universo (palabras de Alba y Fer).
  var CRITERIO = {
    sol: "En Sol elegimos formas irregulares y finas.",
    tierra: "En Tierra elegimos piezas sencillas que recuerdan a la naturaleza: hojas, flores, árboles, semillas, piedras.",
    luna: "En Luna elegimos joyas con textura."
  };
  // Plazo de entrega: la preparamos en 1 o 2 días laborables y Correos tarda de 3 a 5 más.
  function sumarLaborables(d, n) { d = new Date(d.getTime()); while (n > 0) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) n--; } return d; }
  function textoEntrega() {
    var hoy = new Date(), a = sumarLaborables(hoy, 4), b = sumarLaborables(hoy, 7);
    var dia = function (d, mes) { return d.toLocaleDateString("es-ES", { weekday: "long" }) + " " + d.getDate() + (mes ? " de " + d.toLocaleDateString("es-ES", { month: "long" }) : ""); };
    return "Sale en 24-48 horas laborables. Si la pides hoy, te llega más o menos entre el " + dia(a, a.getMonth() !== b.getMonth()) + " y el " + dia(b, true) + ".";
  }
  var FRASES = { sol: "Para quien brilla aunque no lo busque.", tierra: "Para quien lleva el otoño dentro.", luna: "Para las noches que importan." };
  var TIPOS = { Colgante: "colgantes", Pulsera: "pulseras", Pendientes: "pendientes", Anillo: "anillos" };
  var I = {
    bolsa: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l-1 12H6Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>',
    mas: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l-1 12H6Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8M12 11.5v5M9.5 14h5"/></svg>',
    ok: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    wa: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.7Z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.6-2-1-1 .8c-.9-.4-1.8-1.3-2.2-2.2l.8-1-1-2Z"/></svg>'
  };

  var piezas = [];
  // Láminas A5 dibujadas por nosotros: precio por cantidad (1, 2 o 3) y van en su propia página.
  var laminas = [], packs = null, autoria = "";
  function prepararLaminas(d) {
    var L = d.laminas;
    if (!L || !L.piezas) return;
    packs = L.packs; autoria = L.autoria || "";
    laminas = L.piezas.map(function (l) {
      return { id: l.id, nombre: l.nombre, descripcion: l.descripcion, imagenes: l.imagenes, alt: l.alt, lamina: true,
        precio: Number(packs["1"]), universo: "", tipo: "Lámina", variantes: [{ nombre: "A5", stock: l.stock === 0 ? 0 : 1 }], url: "/laminas#" + l.id };
    });
  }
  function precioLaminas(n) {
    if (!packs || !n) return 0;
    var c = function (k) { return Math.round(Number(packs[String(k)]) * 100); };
    return (Math.floor(n / 3) * c(3) + (n % 3 ? c(n % 3) : 0)) / 100;
  }
  var promo = null; // rebaja activa ahora mismo (o null)
  function aplicarPromo(d) {
    var pr = d.promo, ahora = Date.now();
    if (!pr || !pr.activa || !(pr.descuento > 0) || ahora < Date.parse(pr.inicio) || ahora > Date.parse(pr.fin)) return;
    promo = pr;
    piezas.forEach(function (p) { p.precioAntes = p.precio; p.precio = Math.round(Math.round(p.precio * 100) * (100 - pr.descuento) / 100) / 100; });
    var a = document.querySelector(".anuncios");
    if (a) {
      a.querySelectorAll("p").forEach(function (x) { x.setAttribute("aria-hidden", "true"); });
      a.insertBefore(el("p", { "aria-hidden": "false", texto: pr.nombre + ": −" + pr.descuento + " % en todas las joyas hasta el lunes 30" }), a.firstChild);
    }
    var main = document.querySelector("main");
    if (main && (location.pathname === "/" || location.pathname === "/index.html")) {
      var reloj = el("p", { "class": "promo-reloj" });
      var banda = el("section", { "class": "promo-banda", "aria-label": pr.nombre }, [
        el("h2", { "class": "promo-tit", texto: pr.nombre + ": −" + pr.descuento + " % en todo" }),
        el("p", { "class": "promo-txt", texto: "Las mismas piezas de acero 304L, con su precio de siempre tachado al lado. Termina el lunes 30 a las 23:59." }),
        reloj,
        el("a", { "class": "boton boton--claro", href: "/joyas", texto: "Ver todas las piezas" })
      ]);
      var portada = main.querySelector(".portada");
      main.insertBefore(banda, portada ? portada.nextSibling : main.firstChild);
      var fin = Date.parse(pr.fin);
      (function tic() {
        var r = Math.max(0, fin - Date.now()), dd = Math.floor(r / 864e5), hh = Math.floor(r / 36e5) % 24, mm = Math.floor(r / 6e4) % 60;
        reloj.textContent = r ? "Quedan " + dd + " d " + hh + " h " + mm + " min" : "Ha terminado";
        if (r) setTimeout(tic, 30000);
      })();
    }
  }
  function precioEl(p, clase) {
    if (!p.precioAntes) return el("p", { "class": clase, texto: euros(p.precio) });
    return el("p", { "class": clase + " rebajado" }, [
      el("del", { texto: euros(p.precioAntes), "aria-label": "Antes " + euros(p.precioAntes) }),
      el("span", { texto: " " + euros(p.precio) }),
      el("span", { "class": "insignia", texto: "−" + promo.descuento + " %" })
    ]);
  }
  // Movimiento: curva de la web y preferencia de movimiento reducido.
  var CURVA = "cubic-bezier(.16, 1, .3, 1)";
  function sinMovimiento() { return window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function cambiarFoto(img, src, alt) {
    var nueva = new Image(); nueva.src = src;
    var listo = nueva.decode ? nueva.decode().catch(function () {}) : Promise.resolve();
    listo.then(function () {
      if (!img.animate || !img.parentNode) { img.src = src; img.alt = alt; return; }
      var vieja = img.cloneNode(false);
      vieja.className = "foto-saliente"; vieja.alt = ""; vieja.setAttribute("aria-hidden", "true"); vieja.removeAttribute("loading");
      img.parentNode.appendChild(vieja);
      img.src = src; img.alt = alt;
      var quitarVieja = function () { if (vieja.parentNode) vieja.remove(); };
      vieja.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: CURVA }).onfinish = quitarVieja;
      setTimeout(quitarVieja, 450); // por si la animación no llega a correr
    });
  }
  function quitarLinea(linea, accion) {
    if (!linea.animate || sinMovimiento()) { accion(); return; }
    linea.style.pointerEvents = "none";
    var hecho = false, una = function () { if (!hecho) { hecho = true; accion(); } };
    linea.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.97)" }], { duration: 180, easing: CURVA, fill: "forwards" }).onfinish = una;
    setTimeout(una, 400); // por si la animación no llega a correr
  }
  function porId(id) { return piezas.filter(function (p) { return p.id === id; })[0] || laminas.filter(function (p) { return p.id === id; })[0]; }
  function joyaPorId(id) { return piezas.filter(function (p) { return p.id === id; })[0]; }
  function euros(n) { return n.toLocaleString("es-ES", { style: "currency", currency: "EUR" }); }
  function foto(src, w) { return /cdn\.shopify\.com/.test(src) && src.indexOf("?") < 0 ? src + "?width=" + w : src; }
  function stock(p) { return p.variantes.reduce(function (s, v) { return s + (v.stock || 0); }, 0); }
  function el(tag, a, hijos) {
    var e = document.createElement(tag);
    if (a) Object.keys(a).forEach(function (k) {
      if (k === "texto") e.textContent = a[k]; else if (k === "html") e.innerHTML = a[k]; else e.setAttribute(k, a[k]);
    });
    (hijos || []).forEach(function (h) { if (h) e.appendChild(h); });
    return e;
  }
  function fotoVariante(p, nombre) { var v = p.variantes.filter(function (x) { return x.nombre === nombre; })[0]; return p.imagenes[(v && v.foto) || 0] || p.imagenes[0]; }
  // Stock real: solo se avisa con 5 unidades o menos (nunca en láminas ni agotadas).
  function quedan(p) { if (p.lamina) return null; var n = stock(p); return n > 0 && n <= 5 ? el("p", { "class": "quedan", texto: n === 1 ? "Queda 1" : "Quedan " + n }) : null; }
  function material(p) { if (p.lamina) return "Lámina A5, dibujada por " + autoria; return "Acero 304L" + (p.acabado ? ", " + p.acabado.toLowerCase() : ""); }

  // ——— Bolsa (guardada en este navegador) ———
  var bolsa = [];
  function leer() { try { bolsa = JSON.parse(localStorage.getItem(CLAVE)) || []; } catch (e) { bolsa = []; } }
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(bolsa)); } catch (e) { /* sin almacenamiento: la bolsa dura lo que la página */ } }
  function numPiezas() { return bolsa.reduce(function (s, l) { return s + l.cantidad; }, 0); }
  function contar(lineas, deLamina) { return lineas.reduce(function (s, l) { var p = porId(l.id); return s + (p && !!p.lamina === deLamina ? l.cantidad : 0); }, 0); }
  function numJoyas() { return contar(bolsa, false); }
  function numLaminas() { return contar(bolsa, true); }
  function sinLote() { return numLaminas() * (packs ? Number(packs["1"]) : 0); }
  function ahorroLaminas() { return Math.round((sinLote() - precioLaminas(numLaminas())) * 100) / 100; }
  function subtotal() { return bolsa.reduce(function (s, l) { var p = porId(l.id); return s + (p && !p.lamina ? p.precio * l.cantidad : 0); }, 0) + precioLaminas(numLaminas()); }
  // Envío gratis desde 2 piezas; las láminas cuentan solo si hay alguna joya.
  function gratisPorPiezas(lineas) { var j = contar(lineas, false); return j >= 1 && j + contar(lineas, true) >= GRATIS_DESDE; }
  function envio() { return numPiezas() === 0 || gratisPorPiezas(bolsa) || codigoDaEnvioGratis() ? 0 : ENVIO; }

  // ——— Código de envío gratis (se recibe al dejar una reseña) ———
  var codigo = null;
  try { codigo = localStorage.getItem(CLAVE_CODIGO); } catch (e) { codigo = null; }
  // Los códigos de reseña empiezan por ENVIO-; los demás son de afiliada (no se gastan, duran 30 días).
  function esAfiliada(c) { return !!c && !/^ENVIO-/.test(c); }
  function guardarCodigo(c) {
    codigo = c;
    try {
      c ? localStorage.setItem(CLAVE_CODIGO, c) : localStorage.removeItem(CLAVE_CODIGO);
      if (esAfiliada(c)) localStorage.setItem(CLAVE_AFILIADA_HASTA, String(Date.now() + DIAS_AFILIADA * 86400000));
      else localStorage.removeItem(CLAVE_AFILIADA_HASTA);
    } catch (e) { /* sin almacenamiento */ }
  }
  try { if (esAfiliada(codigo) && Date.now() > Number(localStorage.getItem(CLAVE_AFILIADA_HASTA) || 0)) guardarCodigo(null); } catch (e) { /* sin almacenamiento */ }
  // El de afiliada da envío gratis si hay alguna joya; el de reseña, siempre.
  function codigoDaEnvioGratis() { return !!codigo && (!esAfiliada(codigo) || numJoyas() > 0); }
  // El de afiliada se manda siempre (para contar la venta); el de reseña, solo si hacía falta.
  function codigoParaEnviar(lineas) { return codigo && (esAfiliada(codigo) || !gratisPorPiezas(lineas)) ? codigo : null; }
  function pintarCodigo() {
    var caja = document.querySelector("[data-codigo]");
    if (!caja) return;
    var estado = caja.querySelector("[data-codigo-estado]"), fila = caja.querySelector(".codigo-fila");
    estado.innerHTML = "";
    if (!codigo) { fila.hidden = false; return; }
    fila.hidden = true; caja.open = true;
    var txt = esAfiliada(codigo)
      ? (numJoyas() > 0 ? "Código " + codigo + " aplicado: tu envío es gratis. " : "Código " + codigo + " aplicado: el envío es gratis en cuanto añadas una joya. ")
      : gratisPorPiezas(bolsa)
      ? "Con 2 piezas el envío ya es gratis: tu código " + codigo + " se queda guardado para otra compra. "
      : "Código " + codigo + " aplicado: tu envío es gratis. ";
    estado.appendChild(document.createTextNode(txt));
    var q = el("button", { type: "button", "class": "enlace-boton", texto: "Quitar código" });
    q.addEventListener("click", function () { guardarCodigo(null); pintarBolsa(); var i = caja.querySelector("[data-codigo-input]"); if (i) i.focus(); });
    estado.appendChild(q);
  }
  function prepararCodigo() {
    var caja = document.querySelector("[data-codigo]");
    if (!caja) return;
    var input = caja.querySelector("[data-codigo-input]"), boton = caja.querySelector("[data-codigo-aplicar]"), estado = caja.querySelector("[data-codigo-estado]");
    function aplicar() {
      var c = (input.value || "").trim().toUpperCase().replace(/\s+/g, "");
      if (!c) { estado.textContent = "Escribe tu código."; return; }
      boton.disabled = true; estado.textContent = "Comprobando…";
      fetch("/api/codigo?c=" + encodeURIComponent(c)).then(function (r) { return r.json(); }).then(function (d) {
        if (d.ok) { guardarCodigo(d.codigo); input.value = ""; pintarBolsa(); }
        else estado.textContent = d.error || "Ese código no es válido.";
      }).catch(function () { estado.textContent = "No hemos podido comprobarlo. Inténtalo de nuevo."; })
        .then(function () { boton.disabled = false; });
    }
    boton.addEventListener("click", aplicar);
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); aplicar(); } });
  }

  // Enlace de afiliada: sizygia.es/?ref=codigo deja su código puesto en la bolsa durante 30 días
  // y cuenta la visita (una vez al día por navegador). Si luego se pone otro código, manda el último.
  function enlaceAfiliada() {
    var params = new URLSearchParams(location.search);
    var ref = (params.get("ref") || "").trim().toUpperCase().replace(/\s+/g, "");
    if (!ref) return;
    params.delete("ref");
    try { history.replaceState(null, "", location.pathname + (params.toString() ? "?" + params : "") + location.hash); } catch (e) { /* sin historial */ }
    fetch("/api/codigo?c=" + encodeURIComponent(ref)).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.ok || !d.afiliada) return;
      guardarCodigo(d.codigo); pintarBolsa();
      var hoy = new Date().toISOString().slice(0, 10), clave = "sizygia-ref-visto-" + d.codigo;
      var visto = null;
      try { visto = localStorage.getItem(clave); } catch (e) { visto = null; }
      if (visto === hoy) return;
      try { localStorage.setItem(clave, hoy); } catch (e) { /* sin almacenamiento */ }
      fetch("/api/ref?c=" + encodeURIComponent(d.codigo), { method: "POST", keepalive: true }).catch(function () {});
    }).catch(function () {});
  }

  function anadir(id, variante) {
    var p = porId(id);
    if (!p) return;
    var v = variante || (p.variantes.filter(function (x) { return x.stock; })[0] || {}).nombre;
    var l = bolsa.filter(function (x) { return x.id === id && x.variante === v; })[0];
    if (l) l.cantidad += 1; else bolsa.push({ id: id, variante: v, cantidad: 1 });
    guardar(); pintarBolsa();
    var c = document.querySelector(".contador");
    if (c) { c.classList.remove("salto"); void c.offsetWidth; c.classList.add("salto"); setTimeout(function () { c.classList.remove("salto"); }, 650); }
    avisar(p.nombre + " está en tu bolsa");
  }

  function avisar(texto) {
    var a = document.querySelector(".aviso-flotante");
    if (!a) return;
    a.textContent = texto; a.classList.add("visible");
    clearTimeout(avisar.t); avisar.t = setTimeout(function () { a.classList.remove("visible"); }, 2400);
  }

  function pintarProgreso() {
    var n = numPiezas();
    var gratis = gratisPorPiezas(bolsa), soloLaminas = n > 0 && numJoyas() === 0;
    var txt = n === 0 ? "Envío gratis desde 2 piezas" : gratis ? "Tu envío es gratis" : codigoDaEnvioGratis() ? "Tu envío es gratis con tu código" : soloLaminas ? "Añade una joya y el envío es gratis" : "Añade 1 pieza más y el envío es gratis";
    document.querySelectorAll("[data-progreso-texto]").forEach(function (t) { t.textContent = txt; });
    document.querySelectorAll("[data-entrega]").forEach(function (t) { t.textContent = textoEntrega(); });
    document.querySelectorAll("[data-progreso-lleno]").forEach(function (b) { b.style.transform = "scaleX(" + ((codigoDaEnvioGratis() && n) || gratis ? 1 : Math.min(1, (soloLaminas ? 1 : n) / GRATIS_DESDE)) + ")"; });
    document.querySelectorAll(".contador").forEach(function (c) { c.textContent = n; c.setAttribute("data-n", n); });
    document.querySelectorAll("[data-etiqueta-bolsa]").forEach(function (b) { b.setAttribute("aria-label", "Bolsa, " + n + (n === 1 ? " pieza" : " piezas")); });
  }

  function pintarBolsa() {
    pintarProgreso();
    pintarCodigo();
    var cuerpo = document.querySelector("[data-bolsa-cuerpo]");
    var pie = document.querySelector("[data-bolsa-pie]");
    if (!cuerpo) return;
    cuerpo.innerHTML = "";
    bolsa = bolsa.filter(function (l) { return porId(l.id); });
    if (!bolsa.length) {
      cuerpo.appendChild(el("div", { "class": "bolsa-vacia" }, [
        el("p", { texto: "Tu bolsa está vacía." }),
        el("a", { "class": "boton boton--contorno", href: "/joyas", texto: "Ver las joyas" })
      ]));
      pie.hidden = true;
      return;
    }
    pie.hidden = false;
    bolsa.forEach(function (l, i) {
      var p = porId(l.id);
      var cant = el("div", { "class": "cantidad" }, [
        el("button", { type: "button", "aria-label": "Quitar una", texto: "−" }),
        el("output", { "aria-live": "polite", texto: String(l.cantidad) }),
        el("button", { type: "button", "aria-label": "Añadir una", texto: "+" })
      ]);
      var bs = cant.querySelectorAll("button");
      bs[0].addEventListener("click", function () {
        if (l.cantidad > 1) { l.cantidad -= 1; guardar(); pintarBolsa(); return; }
        quitarLinea(linea, function () { bolsa.splice(bolsa.indexOf(l), 1); guardar(); pintarBolsa(); });
      });
      bs[1].addEventListener("click", function () { l.cantidad += 1; guardar(); pintarBolsa(); });
      var quitar = el("button", { type: "button", "class": "quitar", texto: "Quitar" });
      quitar.addEventListener("click", function () { quitarLinea(linea, function () { bolsa.splice(bolsa.indexOf(l), 1); guardar(); pintarBolsa(); }); });
      var linea = el("div", { "class": "linea" }, [
        el("img", { src: foto(fotoVariante(p, l.variante), 200), alt: "", width: "72", height: "90" }),
        el("div", {}, [
          el("a", { "class": "n", href: p.url || "/pieza?p=" + p.id, texto: p.nombre }),
          p.variantes.length > 1 ? el("div", { "class": "v", texto: l.variante }) : null,
          cant, quitar
        ]),
        el("div", { "class": "p", texto: euros(p.precio * l.cantidad) })
      ]);
      cuerpo.appendChild(linea);
    });
    if (numJoyas() >= 1) cuerpo.appendChild(el("p", { "class": "nota-regalo nota-regalo--bolsa", html: "<strong>¿Es un regalo?</strong> Va envuelta, con nota escrita a mano y sin precio dentro. Escribe tu mensaje en «Nota de regalo» al pagar." }));
    // Con joya y sin láminas: proponemos una lámina (cuenta para el envío gratis).
    if (laminas.length && numJoyas() >= 1 && numLaminas() === 0) {
      cuerpo.appendChild(el("p", { "class": "sugerencia-lamina" }, [
        document.createTextNode("¿La acompañas con una lámina dibujada por nosotros? Desde " + euros(Number(packs["1"])) + ". "),
        el("a", { href: "/laminas", texto: "Ver las láminas" })
      ]));
    }
    var e = envio(), ahorro = ahorroLaminas();
    var tot = pie.querySelector(".totales");
    tot.innerHTML = "";
    var filas = [["Subtotal", euros(subtotal() + ahorro)]];
    if (ahorro > 0) filas.push([numLaminas() + " láminas, precio de lote", "−" + euros(ahorro)]);
    filas.push(["Envío", e ? euros(e) : "Gratis"], ["Total", euros(subtotal() + e)]);
    filas.forEach(function (f, j) {
      var ult = j === filas.length - 1;
      tot.appendChild(el("span", { "class": ult ? "total" : "", texto: f[0] }));
      tot.appendChild(el("span", { "class": ult ? "total" : "", texto: f[1] }));
    });
    var lineas = bolsa.map(function (l) { var p = porId(l.id); return "· " + l.cantidad + " × " + p.nombre + (p.variantes.length > 1 ? " (" + l.variante + ")" : "") + " · " + euros(p.precio * l.cantidad); });
    var msg = "Hola, tengo una pregunta sobre estas piezas:\n" + lineas.join("\n");
    pie.querySelector("[data-pedir]").href = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(msg);
  }

  // ——— Pago con Stripe ———
  // El servidor recalcula precios y envío con el catálogo; aquí solo mandamos qué piezas y cuántas.
  function pagar(lineas, boton, aviso, respaldo) {
    if (boton.disabled) return;
    var texto = boton.innerHTML;
    boton.disabled = true;
    boton.setAttribute("aria-busy", "true");
    boton.textContent = "Preparando el pago…";
    if (aviso) aviso.hidden = true;
    function fallo(m) {
      boton.disabled = false;
      boton.removeAttribute("aria-busy");
      boton.innerHTML = texto;
      if (respaldo) { location.href = respaldo; return; }
      if (aviso) { aviso.textContent = m; aviso.hidden = false; }
    }
    fetch("/api/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        items: lineas.map(function (l) { return { id: l.id, variante: l.variante, cantidad: l.cantidad }; }),
        codigo: codigoParaEnviar(lineas)
      })
    }).then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (r) {
        if (r.ok && r.d.url) { location.href = r.d.url; return; }
        if (r.d && r.d.codigo === false) { guardarCodigo(null); pintarBolsa(); respaldo = null; fallo(r.d.error + " Hemos quitado el código: puedes pagar sin él."); return; }
        var m = r.d && r.d.error && r.d.error !== "No se pudo iniciar el pago" ? r.d.error + ". Quítala de la bolsa o escríbenos por WhatsApp." : "No hemos podido abrir el pago. Inténtalo de nuevo en un momento o escríbenos por WhatsApp.";
        fallo(m);
      })
      .catch(function () { fallo("Sin conexión con el pago. Revisa tu conexión e inténtalo de nuevo."); });
  }
  function prepararPagoBolsa() {
    var b = document.querySelector("[data-pagar]");
    if (!b) return;
    b.addEventListener("click", function () {
      if (!bolsa.length) return;
      // Con una sola pieza, si el servidor falla, usamos su enlace de pago directo.
      var respaldo = null;
      if (bolsa.length === 1 && bolsa[0].cantidad === 1) {
        var p = porId(bolsa[0].id), v = p && p.variantes.filter(function (x) { return x.nombre === bolsa[0].variante; })[0];
        respaldo = promo || codigo ? null : (v && v.stripe) || (p && p.stripe) || null; // los enlaces fijos no llevan la rebaja
      }
      pagar(bolsa, b, document.querySelector("[data-aviso-pago]"), respaldo);
    });
  }
  // Volver con el navegador desde Stripe no debe dejar el botón bloqueado.
  window.addEventListener("pageshow", function () {
    document.querySelectorAll("[data-pagar], [data-comprar]").forEach(function (b) {
      if (b.getAttribute("aria-busy")) { b.disabled = false; b.removeAttribute("aria-busy"); b.innerHTML = b.getAttribute("data-texto") || b.innerHTML; }
    });
  });

  // ——— Paneles laterales ———
  var abierto = null, origen = null;
  function abrir(id, desde) {
    var p = document.getElementById(id);
    if (!p) return;
    cerrar(true);
    abierto = p; origen = desde || document.activeElement;
    p.classList.add("abierto"); p.removeAttribute("inert");
    document.querySelector(".velo").classList.add("abierto");
    document.body.classList.add("bloqueado");
    document.querySelectorAll('[aria-controls="' + id + '"]').forEach(function (b) { b.setAttribute("aria-expanded", "true"); });
    setTimeout(function () { var f = p.querySelector("button, a"); if (f) f.focus(); }, 60);
  }
  function cerrar(silencioso) {
    if (!abierto) return;
    var id = abierto.id;
    abierto.classList.remove("abierto"); abierto.setAttribute("inert", "");
    document.querySelector(".velo").classList.remove("abierto");
    document.body.classList.remove("bloqueado");
    document.querySelectorAll('[aria-controls="' + id + '"]').forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
    abierto = null;
    if (!silencioso && origen) origen.focus();
  }
  function paneles() {
    document.querySelectorAll("[data-abre]").forEach(function (b) { b.addEventListener("click", function () { abrir(b.getAttribute("data-abre"), b); }); });
    document.querySelectorAll("[data-cierra]").forEach(function (b) { b.addEventListener("click", function () { cerrar(); }); });
    var velo = document.querySelector(".velo");
    if (velo) velo.addEventListener("click", function () { cerrar(); });
    document.addEventListener("keydown", function (e) {
      if (!abierto) return;
      if (e.key === "Escape") cerrar();
      if (e.key === "Tab") {
        var f = abierto.querySelectorAll("a[href], button:not([disabled]), input");
        if (!f.length) return;
        var primero = f[0], ultimo = f[f.length - 1];
        if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
        else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
      }
    });
  }

  // ——— Tarjeta de producto ———
  function tarjeta(p) {
    var agotada = stock(p) === 0;
    var url = p.url || "/pieza?p=" + encodeURIComponent(p.id);
    var tira = el("div", { "class": "tira" });
    p.imagenes.forEach(function (src, i) {
      tira.appendChild(el("a", { href: url, tabindex: i ? "-1" : "0", "aria-label": i ? null : p.nombre }, [el("img", { src: foto(src, 700), alt: i ? "" : p.alt, loading: "lazy", width: "560", height: "700" })]));
    });
    tira.querySelectorAll("a").forEach(function (a) { if (!a.getAttribute("aria-label")) a.removeAttribute("aria-label"); });
    var segunda = p.imagenes[1] ? el("img", { "class": "segunda", src: foto(p.imagenes[1], 700), alt: "", loading: "lazy", width: "560", height: "700" }) : null;
    var puntos = null;
    if (p.imagenes.length > 1) {
      puntos = el("div", { "class": "puntos", "aria-hidden": "true" });
      p.imagenes.forEach(function (_, i) { puntos.appendChild(el("i", { "class": i ? "" : "activo" })); });
      tira.addEventListener("scroll", function () {
        var i = Math.round(tira.scrollLeft / tira.clientWidth);
        puntos.querySelectorAll("i").forEach(function (d, j) { d.className = i === j ? "activo" : ""; });
      }, { passive: true });
    }
    var boton = null;
    if (!agotada) {
      if (p.variantes.length > 1) {
        boton = el("a", { "class": "anadir", href: url, "aria-label": "Elegir acabado de " + p.nombre, html: I.mas });
      } else {
        boton = el("button", { "class": "anadir", type: "button", "aria-label": "Añadir " + p.nombre + " a la bolsa", html: I.mas });
        boton.addEventListener("click", function () {
          anadir(p.id);
          boton.classList.add("ok"); boton.innerHTML = I.ok;
          setTimeout(function () { boton.classList.remove("ok"); boton.innerHTML = I.mas; }, 1500);
        });
      }
    }
    return el("li", { "class": "tarjeta" + (agotada ? " agotada" : "") }, [
      el("div", { "class": "fotos" }, [
        el("span", { "class": agotada ? "etiqueta etiqueta--agotada" : "etiqueta", texto: agotada ? "Agotada" : (p.nueva ? "Nueva · " : "") + (NOMBRES[p.universo] || "Lámina") }),
        tira, segunda, puntos, boton
      ]),
      el("div", { "class": "info" }, [
        el("a", { "class": "nombre", href: url, texto: p.nombre }),
        el("p", { "class": "material", texto: material(p) }),
        precioEl(p, "precio"),
        quedan(p)
      ])
    ]);
  }

  // Página de láminas
  function pintarLaminas() {
    var ul = document.querySelector("[data-laminas]");
    if (!ul || !laminas.length) return;
    ul.innerHTML = "";
    laminas.forEach(function (l) {
      var li = tarjeta(l);
      li.id = l.id;
      li.querySelector(".info").appendChild(el("p", { "class": "descripcion-lamina", texto: l.descripcion }));
      ul.appendChild(li);
    });
    var todas = document.querySelector("[data-laminas-todas]");
    if (todas) todas.addEventListener("click", function () {
      laminas.forEach(function (l) { if (stock(l)) anadir(l.id); });
      avisar("Las " + laminas.length + " láminas están en tu bolsa");
    });
    if (location.hash) { var d = document.getElementById(location.hash.slice(1)); if (d) d.scrollIntoView({ block: "center" }); }
  }

  // Portada: las piezas de cada universo entran escalonadas la primera vez que se ven.
  function prepararEntrada(ul) {
    if (ul.hasAttribute("data-entrada") || !ul.closest(".capitulo") || !("IntersectionObserver" in window) || sinMovimiento()) return;
    ul.setAttribute("data-entrada", "");
    ul.classList.add("por-entrar");
    var io = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return;
      io.disconnect();
      requestAnimationFrame(function () { ul.classList.remove("por-entrar"); });
    }, { rootMargin: "0px 0px -15% 0px" });
    io.observe(ul);
  }
  function pintarListas() {
    var q = new URLSearchParams(location.search);
    document.querySelectorAll("[data-piezas]").forEach(function (ul) {
      var uni = ul.getAttribute("data-universo") || "";
      var tipo = ul.hasAttribute("data-tipo-url") ? (q.get("tipo") || "") : (ul.getAttribute("data-tipo") || "");
      var limite = parseInt(ul.getAttribute("data-limite") || "0", 10);
      var excluir = ul.getAttribute("data-excluir");
      var pmin = parseFloat(ul.getAttribute("data-precio-min") || "0"), pmax = parseFloat(ul.getAttribute("data-precio-max") || "0");
      var lista = piezas.filter(function (p) {
        return (!uni || p.universo === uni) && (!tipo || TIPOS[p.tipo] === tipo) && p.id !== excluir &&
          (!pmin || p.precio >= pmin) && (!pmax || p.precio < pmax);
      });
      lista.sort(function (a, b) { return (stock(b) ? 1 : 0) - (stock(a) ? 1 : 0) || (b.destacada ? 1 : 0) - (a.destacada ? 1 : 0); });
      if (limite) lista = lista.slice(0, limite);
      ul.innerHTML = "";
      lista.forEach(function (p) { ul.appendChild(tarjeta(p)); });
      prepararEntrada(ul);
      var r = document.querySelector('[data-recuento="' + (ul.id || "") + '"]');
      if (r) r.textContent = lista.length === 1 ? "1 pieza" : lista.length + " piezas";
      if (!lista.length) ul.replaceWith(el("div", { "class": "vacio" }, [el("p", { texto: "No hay piezas de este tipo todavía." }), el("a", { "class": "boton boton--contorno", href: "/joyas", texto: "Ver todas las joyas" })]));
    });
    // chips de tipo activos
    var t = q.get("tipo") || "";
    document.querySelectorAll("[data-chip]").forEach(function (a) { a.setAttribute("aria-current", a.getAttribute("data-chip") === t ? "true" : "false"); });
    var tit = document.querySelector("[data-titulo-tipo]");
    if (tit && t) { var nom = { pendientes: "Pendientes", colgantes: "Colgantes", pulseras: "Pulseras", anillos: "Anillos" }[t]; if (nom) { tit.textContent = nom; document.title = nom + " · Sizygia"; } }
  }

  // ——— Ficha ———
  function fila(dt, dd) { if (!dd) return null; var f = document.createDocumentFragment(); f.appendChild(el("dt", { texto: dt })); f.appendChild(el("dd", { texto: dd })); return f; }
  function ficha() {
    var cont = document.getElementById("ficha");
    if (!cont) return;
    var p = joyaPorId(new URLSearchParams(location.search).get("p"));
    if (!p) {
      cont.innerHTML = "";
      cont.appendChild(el("div", { "class": "vacio" }, [el("h1", { texto: "No encontramos esta pieza" }), el("p", { texto: "Puede que ya no esté en el catálogo." }), el("a", { "class": "boton", href: "/joyas", texto: "Ver todas las joyas" })]));
      return;
    }
    document.body.setAttribute("data-universo", p.universo);
    document.title = p.nombre + " · Sizygia";
    var m = document.querySelector('meta[name="description"]');
    if (m) m.setAttribute("content", p.nombre + ". " + p.tipo + " de acero 304L hipoalergénico, universo " + NOMBRES[p.universo] + ". " + euros(p.precio) + ". Envío gratis desde 2 piezas.");
    var miga = document.querySelector("[data-miga-pieza]");
    if (miga) { miga.textContent = p.nombre; var mu = document.querySelector("[data-miga-universo]"); if (mu) { mu.textContent = NOMBRES[p.universo]; mu.href = "/" + p.universo; } }

    var gal = el("div", { "class": "galeria" });
    p.imagenes.forEach(function (src, i) { gal.appendChild(el("figure", {}, [el("img", { src: foto(src, 1400), alt: i ? p.alt + ", foto " + (i + 1) : p.alt, width: "900", height: "1125", loading: i ? "lazy" : "eager" })])); });
    var puntos = el("div", { "class": "puntos", "aria-hidden": "true" });
    p.imagenes.forEach(function (_, i) { puntos.appendChild(el("i", { "class": i ? "" : "activo" })); });
    gal.addEventListener("scroll", function () { var i = Math.round(gal.scrollLeft / gal.clientWidth); puntos.querySelectorAll("i").forEach(function (d, j) { d.className = i === j ? "activo" : ""; }); }, { passive: true });

    var agotada = stock(p) === 0;
    var elegida = (p.variantes.filter(function (v) { return v.stock; })[0] || {}).nombre;
    var variantes = null, leyenda = null;
    if (p.variantes.length > 1) {
      leyenda = el("legend", { html: "Acabado: <b>" + (elegida || "") + "</b>" });
      variantes = el("fieldset", { "class": "variantes" }, [leyenda]);
      p.variantes.forEach(function (v) {
        var r = el("input", { type: "radio", name: "variante", value: v.nombre });
        if (!v.stock) r.disabled = true;
        if (v.nombre === elegida) r.checked = true;
        r.addEventListener("change", function () { elegida = v.nombre; leyenda.innerHTML = "Acabado: <b>" + v.nombre + "</b>"; actualizarWa(); mostrarVariante(v); });
        variantes.appendChild(el("label", {}, [r, el("span", { texto: v.nombre + (v.stock ? "" : " (agotado)") })]));
      });
    }
    function mostrarVariante(v) {
      if (v.foto === undefined) return;
      var principal = gal.querySelector("figure img");
      if (principal) cambiarFoto(principal, foto(p.imagenes[v.foto], 1400), p.alt + ", acabado " + v.nombre.toLowerCase());
      gal.scrollTo({ left: 0, behavior: "smooth" });
    }
    var anadirBtn = el("button", { "class": "boton boton--ancho", type: "button", html: agotada ? "Agotada" : I.bolsa + "<span>Añadir a la bolsa, " + euros(p.precio) + "</span>" });
    if (agotada) anadirBtn.disabled = true;
    anadirBtn.addEventListener("click", function () { anadir(p.id, elegida); abrir("panel-bolsa", anadirBtn); });
    var wa = el("a", { "class": "boton boton--contorno boton--ancho", target: "_blank", rel: "noopener" });
    function actualizarWa() {
      var t = agotada ? "Hola, ¿me avisáis cuando vuelva " + p.nombre + "?" : "Hola, tengo una pregunta sobre " + p.nombre + (p.variantes.length > 1 ? " (" + elegida + ")" : "") + ".";
      wa.href = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(t);
      wa.innerHTML = I.wa + "<span>" + (agotada ? "Avísame cuando vuelva" : "Pregúntanos por WhatsApp") + "</span>";
    }
    actualizarWa();
    function enlacePago() { var v = p.variantes.filter(function (x) { return x.nombre === elegida; })[0]; return (v && v.stripe) || p.stripe || ""; }
    var avisoFicha = el("p", { "class": "aviso-pago", role: "alert", hidden: "" });
    var comprar = agotada ? null : el("button", { "class": "boton boton--contorno boton--ancho", type: "button", "data-comprar": "", "data-texto": "Comprar ahora con tarjeta", texto: "Comprar ahora con tarjeta" });
    if (comprar) comprar.addEventListener("click", function () { pagar([{ id: p.id, variante: elegida, cantidad: 1 }], comprar, avisoFicha, promo || codigo ? null : enlacePago() || null); });

    var dl = el("dl");
    [fila("Material", "Acero inoxidable 304L"), fila("Acabado", p.acabado), fila("Medidas", p.medidas), fila("Cierre", p.cierre), fila("Universo", NOMBRES[p.universo])].forEach(function (f) { if (f) dl.appendChild(f); });

    var garantias = document.getElementById("plantilla-garantias");
    var compra = el("div", { "class": "compra" }, [
      el("a", { "class": "etiqueta-u", href: "/" + p.universo, texto: "Universo " + NOMBRES[p.universo] }),
      el("h1", { texto: p.nombre }),
      el("p", { "class": "lema", texto: FRASES[p.universo] }),
      precioEl(p, "precio"),
      quedan(p),
      el("p", { "class": "material", texto: p.tipo + ". " + material(p) }),
      p.descripcion ? el("p", { "class": "desc", texto: p.descripcion }) : null,
      variantes,
      el("div", { "class": "acciones" }, [anadirBtn, comprar, avisoFicha, wa]),
      el("p", { "class": "aviso-envio", "data-progreso-texto": "" }),
      el("p", { "class": "entrega", "data-entrega": "" }),
      el("p", { "class": "nota-regalo", html: "<strong>Para regalar:</strong> va envuelta, con una nota escrita a mano y sin precio dentro. Gratis. <a href=\"/para-regalar\">Cómo funciona</a>" }),
      garantias ? garantias.content.cloneNode(true) : null,
      el("details", { "class": "desplegable", open: "" }, [el("summary", { texto: "Características" }), el("div", { "class": "cont" }, [dl])]),
      el("details", { "class": "desplegable" }, [el("summary", { texto: "Por qué cuesta lo que cuesta" }), el("div", { "class": "cont" }, [el("p", { texto: "Es de acero inoxidable 304L: no da alergia, no se pone verde ni negra y aguanta el uso diario. Por eso cuesta algo más que la bisutería de aleación y bastante menos que la plata." }), el("p", { texto: "No la fabricamos: la seleccionamos. " + CRITERIO[p.universo] + " Puede que veas piezas parecidas en otras tiendas; lo nuestro es elegir solo las que encajan con su universo y están hechas en 304L." })])]),
      el("details", { "class": "desplegable" }, [el("summary", { texto: "Envíos y devoluciones" }), el("div", { "class": "cont" }, [el("p", { html: "Envío a toda España por 3,95 €, gratis desde 2 piezas. La preparamos en 24-48 horas laborables y Correos tarda de 3 a 5 días laborables más. Si es un regalo, va envuelta y con nota escrita a mano, sin coste. Tienes 30 días para devolverla. <a href=\"/como-comprar\">Todos los detalles</a>." })])]),
      el("details", { "class": "desplegable" }, [el("summary", { texto: "Cómo cuidarla" }), el("div", { "class": "cont" }, [el("p", { html: "Agua tibia con jabón neutro y sécala enseguida. Evita el cloro, el agua salada y el perfume directo. En cinco meses llevándolas, el dorado no ha perdido color; para que siga así, quítatela para la ducha, la piscina y el mar. <a href=\"/material-y-cuidado\">Guía completa</a>." })])])
    ]);
    cont.innerHTML = "";
    cont.appendChild(el("div", { "class": "galeria-envoltorio" }, [gal, p.imagenes.length > 1 ? puntos : null]));
    cont.appendChild(compra);

    // Barra fija en móvil cuando el botón principal sale de pantalla
    var barra = document.querySelector(".barra-movil");
    if (barra && !agotada) {
      barra.querySelector("[data-barra-precio]").textContent = euros(p.precio);
      barra.querySelector("button").addEventListener("click", function () { anadir(p.id, elegida); abrir("panel-bolsa"); });
      if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { barra.classList.toggle("visible", !en[0].isIntersecting && en[0].boundingClientRect.top < 0); }).observe(anadirBtn);
    }
    var rel = document.querySelector("[data-relacionadas]");
    if (rel) { rel.setAttribute("data-universo", p.universo); rel.setAttribute("data-excluir", p.id); var t = document.getElementById("t-relacionadas"); if (t) t.textContent = "Más de " + NOMBRES[p.universo]; }
  }

  // ——— Carruseles y anuncios ———
  function carruseles() {
    document.querySelectorAll("[data-carril]").forEach(function (b) {
      var lista = b.querySelector(".carril");
      b.querySelectorAll("[data-mover]").forEach(function (x) {
        x.addEventListener("click", function () { lista.scrollBy({ left: lista.clientWidth * .9 * parseInt(x.getAttribute("data-mover"), 10), behavior: "smooth" }); });
      });
    });
  }
  function anuncios() {
    var cont = document.querySelector(".anuncios");
    if (!cont) return;
    var pausa = false;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    cont.addEventListener("mouseenter", function () { pausa = true; });
    cont.addEventListener("mouseleave", function () { pausa = false; });
    setInterval(function () {
      // Se leen los mensajes en cada vuelta: la rebaja puede añadir uno después de cargar.
      var ps = cont.querySelectorAll("p");
      if (pausa || document.hidden || ps.length < 2) return;
      var i = 0;
      ps.forEach(function (x, j) { if (x.getAttribute("aria-hidden") === "false") i = j; });
      var sig = (i + 1) % ps.length;
      ps.forEach(function (x, j) { x.setAttribute("aria-hidden", j === sig ? "false" : "true"); });
    }, 5000);
  }

  // Reseñas: solo reales, con permiso. Formato de tienda: resumen con datos reales, lista, fotos en miniatura.
  function estrellasSvg(n) {
    var ns = "http://www.w3.org/2000/svg", w = document.createElement("span");
    w.className = "estrellas"; w.setAttribute("role", "img"); w.setAttribute("aria-label", n + " de 5 estrellas");
    for (var k = 1; k <= 5; k++) {
      var svg = document.createElementNS(ns, "svg"); svg.setAttribute("viewBox", "0 0 20 20"); svg.setAttribute("aria-hidden", "true");
      if (k > Math.round(n)) svg.setAttribute("class", "vacia");
      var pa = document.createElementNS(ns, "path"); pa.setAttribute("d", "M10 1.5l2.6 5.5 6 .8-4.4 4.1 1.1 5.9L10 14.9l-5.3 2.9 1.1-5.9L1.4 7.8l6-.8z");
      svg.appendChild(pa); w.appendChild(svg);
    }
    return w;
  }
  function fechaCorta(f) { var d = new Date(f + "T12:00:00"); return isNaN(d) ? "" : d.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }).replace(".", ""); }
  function visor(src, alt) {
    var dlg = document.querySelector("dialog.visor-foto");
    if (!dlg) {
      dlg = el("dialog", { "class": "visor-foto", "aria-label": "Foto de la reseña" }, [el("img", { alt: "" }), el("button", { "class": "visor-cerrar", type: "button", texto: "Cerrar" })]);
      dlg.querySelector("button").addEventListener("click", function () { dlg.close(); });
      dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
      document.body.appendChild(dlg);
    }
    var im = dlg.querySelector("img"); im.src = src; im.alt = alt;
    if (dlg.showModal) dlg.showModal(); else window.open(src, "_blank");
  }
  function resenas() {
    var secs = document.querySelectorAll("[data-resenas]");
    if (!secs.length) return;
    fetch("/api/resenas").then(function (r) { return r.ok ? r.json() : fetch("/data/resenas.json").then(function (x) { return x.ok ? x.json() : null; }); }).then(function (d) {
      var todas = d && Array.isArray(d.resenas) ? d.resenas.filter(function (x) { return x.autor && x.texto && x.estrellas; }) : [];
      secs.forEach(function (sec) {
        var idPieza = sec.hasAttribute("data-resenas-pieza") ? new URLSearchParams(location.search).get("p") : null;
        var lista = idPieza ? todas.filter(function (x) { return piezasResena(x).indexOf(idPieza) !== -1; }) : todas.slice();
        if (lista.length < (idPieza ? 1 : 3)) return;
        pintarResenas(sec, lista, !!idPieza);
      });
    }).catch(function () {});
  }
  // Una reseña puede hablar de varias piezas; las antiguas solo tienen `pieza`.
  function piezasResena(x) { return x.piezas && x.piezas.length ? x.piezas : (x.pieza ? [x.pieza] : []); }
  function textoResenas(n) { return n + (n === 1 ? " opinión" : " opiniones"); }
  function pintarResenas(sec, lista, enFicha) {
      lista.sort(function (a, b) { return (b.fecha || "").localeCompare(a.fecha || ""); });
      // Resumen: media y reparto reales.
      var media = lista.reduce(function (s, x) { return s + x.estrellas; }, 0) / lista.length;
      var resumen = sec.querySelector(".resenas-resumen");
      var barras = el("ul", { "class": "resenas-reparto", "aria-label": "Reparto de estrellas" });
      for (var n = 5; n >= 1; n--) {
        var c = lista.filter(function (x) { return x.estrellas === n; }).length;
        var fila = el("li", {}, [el("span", { texto: n + (n === 1 ? " estrella" : " estrellas") }), el("span", { "class": "barra" }, [el("span", { "class": "lleno" })]), el("span", { "class": "num", texto: String(c) })]);
        fila.querySelector(".lleno").style.transform = "scaleX(" + (c / lista.length) + ")";
        barras.appendChild(fila);
      }
      resumen.appendChild(el("div", { "class": "resenas-media" }, [
        el("p", { "class": "nota", texto: media.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) }),
        estrellasSvg(media),
        el("p", { "class": "total", texto: textoResenas(lista.length) })
      ]));
      resumen.appendChild(barras);
      var idP = enFicha ? new URLSearchParams(location.search).get("p") : "";
      resumen.appendChild(el("a", { "class": "boton boton--contorno escribir-opinion", href: "/opinar" + (idP ? "?p=" + encodeURIComponent(idP) : ""), texto: "Escribir una opinión" }));
      // Filtros
      var conFoto = lista.filter(function (x) { return x.fotos && x.fotos.length; }).length;
      var filtros = sec.querySelector(".resenas-filtros"), ul = sec.querySelector("ul.resenas");
      (lista.length > 1 && conFoto ? [["todas", "Más recientes"], ["foto", "Con foto (" + conFoto + ")"]] : []).forEach(function (f, k) {
        var b = el("button", { type: "button", "class": "chip", "aria-pressed": k === 0 ? "true" : "false", texto: f[1] });
        b.addEventListener("click", function () { filtros.querySelectorAll("button").forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); }); pintar(f[0]); });
        filtros.appendChild(b);
      });
      function pintar(modo) {
        ul.innerHTML = "";
        lista.filter(function (x) { return modo !== "foto" || (x.fotos && x.fotos.length); }).forEach(function (x) {
          var pzs = piezasResena(x).map(porId).filter(Boolean);
          // En la ficha solo se nombran las otras piezas de la reseña.
          var otras = enFicha ? pzs.filter(function (p) { return p.id !== idP; }) : pzs;
          var etiquetaPz = null;
          if (otras.length) {
            etiquetaPz = el("p", { "class": "resena-pieza" }, [document.createTextNode(enFicha ? "También habla de: " : (otras.length > 1 ? "Piezas: " : "Pieza: "))]);
            otras.forEach(function (p, k) {
              if (k) etiquetaPz.appendChild(document.createTextNode(k === otras.length - 1 ? " y " : ", "));
              etiquetaPz.appendChild(el("a", { href: "/pieza?p=" + p.id, texto: p.nombre }));
            });
          }
          var nombresPz = pzs.map(function (p) { return p.nombre; });
          var conPz = nombresPz.length ? " con " + (nombresPz.length > 1 ? nombresPz.slice(0, -1).join(", ") + " y " + nombresPz[nombresPz.length - 1] : nombresPz[0]) : "";
          var texto = el("p", { "class": "resena-texto", texto: x.texto });
          var li = el("li", { "class": "resena" }, [
            el("p", { "class": "resena-autor" }, [el("strong", { texto: x.autor }), x.verificada ? el("span", { "class": "verificada", texto: "Compra verificada" }) : null]),
            el("p", { "class": "resena-meta" }, [estrellasSvg(x.estrellas), el("span", { texto: fechaCorta(x.fecha) })]),
            etiquetaPz,
            texto
          ]);
          if (x.texto.length > 260) {
            texto.classList.add("recortado");
            var mas = el("button", { type: "button", "class": "ver-mas", "aria-expanded": "false", texto: "Ver más" });
            mas.addEventListener("click", function () { var abierto = texto.classList.toggle("recortado") === false; mas.textContent = abierto ? "Ver menos" : "Ver más"; mas.setAttribute("aria-expanded", String(abierto)); });
            li.appendChild(mas);
          }
          if (x.fotos && x.fotos.length) {
            var fs = el("div", { "class": "resena-fotos" });
            x.fotos.forEach(function (src, k) {
              var alt = "Foto de " + x.autor + conPz + (x.fotos.length > 1 ? " (" + (k + 1) + ")" : "");
              var b = el("button", { type: "button", "aria-label": "Ampliar foto" }, [el("img", { src: src, alt: alt, loading: "lazy", width: "96", height: "96" })]);
              b.addEventListener("click", function () { visor(src, alt); });
              fs.appendChild(b);
            });
            li.appendChild(fs);
          }
          ul.appendChild(li);
        });
      }
      pintar("todas");
      sec.hidden = false;
      // En la ficha: estrellas junto al precio que llevan a las opiniones.
      if (enFicha) {
        var precio = document.querySelector("#ficha .precio");
        if (precio && !document.querySelector(".valoracion-ficha")) {
          var enlace = el("a", { "class": "valoracion-ficha", href: "#opiniones" }, [estrellasSvg(media), el("span", { texto: media.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " (" + textoResenas(lista.length) + ")" })]);
          precio.parentNode.insertBefore(enlace, precio.nextSibling);
        }
      }
  }

  leer();
  // Página de pedido confirmado: el pago ya está hecho, vaciamos la bolsa.
  if (document.querySelector("[data-vaciar-bolsa]")) {
    bolsa = []; guardar();
    // Respaldo del aviso por correo del pedido (por si el webhook de Stripe no llega).
    var sesionPago = new URLSearchParams(location.search).get("s");
    if (sesionPago) {
      fetch("/api/pedido-aviso", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sesion: sesionPago }), keepalive: true }).catch(function () {});
    }
  }
  paneles();
  carruseles();
  anuncios();
  pintarProgreso();
  prepararPagoBolsa();
  prepararCodigo();
  enlaceAfiliada();
  // El test pide repintar sus piezas cuando ya sabe el universo.
  document.addEventListener("sizygia:pintar", function () { if (piezas.length) pintarListas(); });
  fetch("/data/catalogo.json")
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) { piezas = d.piezas; prepararLaminas(d); aplicarPromo(d); ficha(); pintarListas(); pintarLaminas(); pintarBolsa(); resenas(); })
    .catch(function () {
      document.querySelectorAll("[data-piezas], #ficha").forEach(function (n) { n.innerHTML = ""; n.appendChild(el("p", { "class": "vacio", texto: "No se ha podido cargar el catálogo. Recarga la página o escríbenos por WhatsApp." })); });
    });
})();

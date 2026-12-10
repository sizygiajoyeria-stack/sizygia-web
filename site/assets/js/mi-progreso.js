// Sizygia, Progreso de la colaboradora (/mi-progreso/). Una sola vista con todo lo suyo.
// Usa el código y la clave que dejó acceso.js en esta pestaña. No muestra datos de compradoras.
(function () {
  var KEY = "sizygia-afiliada";
  var main = document.querySelector("[data-cuerpo]");
  if (!main) return;
  var G = window.SizygiaGraficas;

  function el(tag, attrs, hijos) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "texto") e.textContent = attrs[k];
      else if (typeof attrs[k] === "function") e.addEventListener(k.replace(/^on/, ""), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    });
    (hijos || []).forEach(function (h) { if (h) e.appendChild(typeof h === "string" ? document.createTextNode(h) : h); });
    return e;
  }
  function barra(valor) {
    var b = el("div", { "class": "pn-barra" });
    var i = el("i");
    i.style.setProperty("--p", (Math.max(0, Math.min(100, Number(valor) || 0)) / 100).toFixed(3));
    b.appendChild(i);
    return b;
  }
  function bloqueBarra(titulo, valor, nota) {
    return el("div", { "class": "pn-avance" }, [
      el("div", { "class": "pn-avance-cab" }, [el("span", { "class": "pn-etiqueta", texto: titulo }), el("span", { "class": "pn-num", texto: valor + " %" })]),
      barra(valor),
      el("p", { "class": "pn-nota", texto: nota })
    ]);
  }
  function caja(clases, nucleo) {
    var oscura = clases.indexOf("oscura") >= 0;
    var exterior = clases.replace("oscura", "").trim();
    return el("div", { "class": exterior + " reveal" }, [el("div", { "class": "caja" + (oscura ? " oscura" : "") }, [el("div", { "class": "nucleo" }, nucleo)])]);
  }
  var moneda = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });
  var plural = function (n, uno, muchos) { return n + " " + (n === 1 ? uno : muchos); };

  // Revelado al entrar en pantalla (sin listeners de scroll)
  var observador = "IntersectionObserver" in window
    ? new IntersectionObserver(function (entradas) {
        entradas.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add("is-visible"); observador.unobserve(e.target); }
        });
      }, { threshold: 0.12 })
    : null;
  function revelar() {
    main.querySelectorAll(".reveal:not(.is-visible)").forEach(function (n) {
      if (observador) observador.observe(n); else n.classList.add("is-visible");
    });
  }

  function salir() {
    sessionStorage.removeItem(KEY);
    location.href = "/";
  }
  function sinAcceso(mensaje) {
    main.innerHTML = "";
    main.appendChild(caja("s-12", [
      el("span", { "class": "pn-etiqueta", texto: "Acceso privado" }),
      el("h2", { style: "margin:.9rem 0 .6rem", texto: "Entra para ver tu progreso" }),
      el("p", { texto: mensaje || "Desde la web, pulsa el icono de usuario y entra con tu código y tu clave personal." }),
      el("div", { "class": "pn-acciones" }, [el("a", { "class": "btn", href: "/", texto: "Ir a la web" })])
    ]));
    revelar();
  }

  function render(p, creds) {
    main.innerHTML = "";
    var n = p.niveles;
    var cabecera = el("div", { "class": "cabecera-panel reveal" }, [
      el("div", {}, [
        el("h1", { style: "margin-top:.8rem;font-size:clamp(2.2rem,5vw,3.4rem);line-height:1", texto: "Hola, " + p.nombre })
      ]),
      el("button", { type: "button", "class": "btn contorno pequeno", texto: "Salir", onclick: salir })
    ]);

    var faltanNivel = n.siguiente
      ? "Te faltan " + plural(n.siguiente.faltan, "venta", "ventas") + " para " + n.siguiente.nombre + "."
      : "Has llegado al último nivel.";
    var conversion = p.conversion === null ? "—" : p.conversion + " %";
    var meta = n.siguiente ? p.pedidos + n.siguiente.faltan : 0;

    var bento = el("div", { "class": "bento" }, [
      // Fila 1: nivel (oscura) y ventas con su línea acumulada (clara)
      caja("s-6 oscura", [
        el("span", { "class": "pn-etiqueta", texto: "Nivel " + n.actual.numero + " de " + n.escala.length }),
        el("div", { "class": "pn-nivel" }, [
          G.anillo(n.avance, {
            tamano: 168, grosor: 11,
            centro: n.actual.nombre,
            sub: n.siguiente ? "hacia " + n.siguiente.nombre : "completo",
            aria: "Nivel " + n.actual.nombre + ", avance " + n.avance + " % hacia el siguiente"
          }),
          el("p", { texto: faltanNivel })
        ])
      ]),
      caja("s-6", [
        el("span", { "class": "pn-etiqueta", texto: "Ventas atribuidas" }),
        el("div", { "class": "cifra", style: "margin-top:.6rem", texto: moneda.format(p.ventas) }),
        el("p", { texto: "Importe de productos acumulado, sin envío." }),
        G.lineaAcumulada(p.series.acumulado, { meta: meta, etiquetaMeta: n.siguiente ? "Siguiente nivel" : "" })
      ]),

      // Fila 2: pedidos (clara), conversión (oscura), joyas (clara), todas del mismo ancho
      caja("s-4", [
        el("span", { "class": "pn-etiqueta", texto: "Pedidos" }),
        el("div", { "class": "cifra", style: "margin-top:.6rem", texto: String(p.pedidos) }),
        el("p", { texto: "Visitas registradas: " + p.visitas + "." })
      ]),
      caja("s-4 oscura", [
        el("span", { "class": "pn-etiqueta", texto: "Conversión" }),
        el("div", { "class": "pn-centro" }, [
          G.anillo(p.conversion || 0, { tamano: 150, grosor: 11, centro: conversion, sub: "de visitas compran", aria: "Conversión " + conversion })
        ])
      ]),
      caja("s-4", [
        el("span", { "class": "pn-etiqueta", texto: "Joyas ganadas" }),
        el("div", { "class": "cifra", style: "margin-top:.6rem", texto: String(p.joyas.ganadas) }),
        bloqueBarra("Siguiente joya", p.joyas.barra, "Te faltan " + plural(p.joyas.faltan, "pedido", "pedidos") + " para la siguiente.")
      ]),

      // Fila 3: pedidos por mes (oscura) y camino de niveles con desbloqueos (clara)
      caja("s-6 oscura", [
        el("span", { "class": "pn-etiqueta", texto: "Pedidos por mes" }),
        el("p", { texto: "Últimos seis meses." }),
        G.columnas(p.series.meses.map(function (m) { return { etiqueta: m.etiqueta, valor: m.pedidos }; }))
      ]),
      caja("s-6", [
        el("span", { "class": "pn-etiqueta", texto: "Camino de niveles" }),
        G.camino(n.escala, n.actual.numero),
        el("span", { "class": "pn-etiqueta", style: "margin-top:.9rem", texto: "Qué desbloqueas" }),
        el("ul", { "class": "pn-desbloqueos" }, p.desbloqueos.map(function (d) {
          return el("li", { "class": d.desbloqueado ? "on" : "" }, [
            el("span", { "class": "pn-estado", texto: d.desbloqueado ? "Desbloqueado" : "Bloqueado" }),
            el("span", { texto: d.texto })
          ]);
        }))
      ]),

      // Fila 4: logros a todo el ancho (claro)
      caja("s-12", [
        el("span", { "class": "pn-etiqueta", texto: "Logros" }),
        el("p", { texto: plural(p.logros.filter(function (l) { return l.desbloqueado; }).length, "logro desbloqueado", "logros desbloqueados") + " de " + p.logros.length + "." }),
        el("div", { "class": "pn-logros" }, p.logros.map(G.logro))
      ]),

      // Fila 5: comisión (oscura)
      caja("s-12 oscura", [
        el("span", { "class": "pn-etiqueta", texto: "Comisión" }),
        el("div", { "class": "stats" }, [
          el("div", { "class": "stat" }, [
            el("span", { "class": "pn-etiqueta", texto: "En dinero, " + p.comision.pctDinero + " %" }),
            el("span", { "class": "stat-valor", texto: moneda.format(p.comision.dinero) })
          ]),
          el("div", { "class": "stat" }, [
            el("span", { "class": "pn-etiqueta", texto: "En joyas, " + p.comision.pctJoya + " %" }),
            el("span", { "class": "stat-valor", texto: moneda.format(p.comision.joyas) })
          ])
        ]),
        el("p", { "class": "pn-nota", texto: "Calculada sobre el importe de productos, sin envío." })
      ])
    ]);

    var pie = el("p", { "class": "pn-nota", style: "margin:0", texto: "Actualizado: " + new Date(p.actualizado).toLocaleString("es-ES", { timeZone: "Europe/Madrid", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) });
    var actualizar = el("button", { type: "button", "class": "btn contorno pequeno", texto: "Actualizar", onclick: function () { cargar(creds); } });

    main.appendChild(cabecera);
    main.appendChild(bento);
    main.appendChild(el("div", { "class": "pn-acciones", style: "align-items:center" }, [actualizar, pie]));
    revelar();
  }

  function cargar(creds) {
    return fetch("/api/afiliada/progreso", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(creds)
    }).then(function (r) {
      return r.json().then(function (d) {
        if (r.status === 401 || r.status === 404) {
          sessionStorage.removeItem(KEY);
          throw new Error("Tu clave ya no es válida. Vuelve a entrar desde el icono de usuario.");
        }
        if (!r.ok) throw new Error(d.error || "No se pudo cargar tu progreso.");
        return d;
      });
    }).then(function (p) { render(p, creds); })
      .catch(function (e) { sinAcceso(e.message); });
  }

  var creds = null;
  try { creds = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch (e) { creds = null; }
  if (!creds || !creds.codigo || !creds.clave) return sinAcceso();
  cargar(creds);
})();

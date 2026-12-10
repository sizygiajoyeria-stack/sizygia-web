// Sizygia, Progreso de la colaboradora (/mi-progreso/). Una sola vista con todo lo suyo.
// Usa el código y la clave que dejó acceso.js en esta pestaña. No muestra datos de compradoras.
(function () {
  var KEY = "sizygia-afiliada";
  var main = document.querySelector("[data-cuerpo]");
  if (!main) return;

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
    var cabecera = el("div", { "class": "cabecera-panel reveal" }, [
      el("div", {}, [
        el("h1", { style: "margin-top:.8rem;font-size:clamp(2.2rem,5vw,3.4rem);line-height:1", texto: "Hola, " + p.nombre })
      ]),
      el("button", { type: "button", "class": "btn contorno pequeno", texto: "Salir", onclick: salir })
    ]);

    var conversion = p.conversion === null ? "—" : p.conversion + "%";
    var notaNivel = p.nivel.alto ? "Nivel alto alcanzado." : p.nivel.faltan > 0 ? "Te faltan " + p.nivel.faltan + " pedidos para el nivel alto." : "";

    var bento = el("div", { "class": "bento" }, [
      caja("s-6 oscura", [
        el("span", { "class": "pn-etiqueta", texto: "Ventas atribuidas" }),
        el("div", { "class": "cifra", style: "margin-top:.8rem", texto: p.ventas }),
        el("p", { style: "margin-top:.8rem", texto: "Importe de productos, sin gastos de envío." })
      ]),
      caja("s-6", [
        el("span", { "class": "pn-etiqueta", texto: "Pedidos" }),
        el("div", { "class": "cifra", style: "margin-top:.8rem", texto: String(p.pedidos) }),
        el("p", { style: "margin-top:.8rem", texto: "Visitas registradas: " + p.visitas }),
        el("div", { "class": "pn-avance" }, [
          el("div", { "class": "pn-avance-cab" }, [el("span", { "class": "pn-etiqueta", texto: "Conversión" }), el("span", { "class": "pn-num", texto: conversion })]),
          barra(p.conversion || 0)
        ])
      ]),
      caja("s-6", [
        el("span", { "class": "pn-etiqueta", texto: "Nivel" }),
        bloqueBarra("Avance hacia el nivel alto", p.nivel.barra, notaNivel)
      ]),
      caja("s-6 oscura", [
        el("span", { "class": "pn-etiqueta", texto: "Joyas" }),
        el("div", { "class": "cifra", style: "margin-top:.8rem", texto: String(p.joyas.ganadas) }),
        bloqueBarra("Siguiente joya", p.joyas.barra, "Te faltan " + p.joyas.faltan + " pedidos para la siguiente.")
      ]),
      caja("s-12", [
        el("span", { "class": "pn-etiqueta", texto: "Comisión" }),
        el("div", { "class": "stats" }, [
          el("div", { "class": "stat" }, [
            el("span", { "class": "pn-etiqueta", texto: "En dinero, " + p.comision.pctDinero + " %" }),
            el("span", { "class": "stat-valor", texto: p.comision.dinero })
          ]),
          el("div", { "class": "stat" }, [
            el("span", { "class": "pn-etiqueta", texto: "En joyas, " + p.comision.pctJoya + " %" }),
            el("span", { "class": "stat-valor", texto: p.comision.joyas })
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

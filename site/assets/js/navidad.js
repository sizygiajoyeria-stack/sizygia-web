// Sizygia · Navidad. Se activa sola entre INICIO y FIN (hora de Madrid) y desaparece después.
// Para quitarla antes: pon ACTIVA = false. Los estilos están en estilos.css, bajo «Navidad».
(function () {
  "use strict";
  var ACTIVA = true;
  var INICIO = Date.parse("2026-12-04T00:00:00+01:00");
  var FIN = Date.parse("2027-01-10T23:59:59+01:00");
  var NOCHEBUENA = Date.parse("2026-12-15T23:59:59+01:00"); // último día para que llegue el 24
  var REYES = Date.parse("2026-12-22T23:59:59+01:00");      // último día para que llegue el 5 de enero
  var ahora = Date.now();
  if (!ACTIVA || ahora < INICIO || ahora > FIN) return;

  var raiz = document.documentElement;
  raiz.classList.add("navidad");

  function fecha() {
    if (ahora <= NOCHEBUENA) return { corto: "Pide antes del 15/12 y llega para Nochebuena", largo: "Pide antes del 15 de diciembre y llega para Nochebuena." };
    if (ahora <= REYES) return { corto: "Pide antes del 22/12 y llega para Reyes", largo: "Pide antes del 22 de diciembre y llega para Reyes." };
    return { corto: "Llega después de Reyes: regala el test y la joya", largo: "Ya no llega para Reyes, pero sí para regalar la joya y el test: «sé quién eres»." };
  }
  var F = fecha();

  function el(tag, a, hijos) {
    var e = document.createElement(tag);
    if (a) Object.keys(a).forEach(function (k) { if (k === "texto") e.textContent = a[k]; else if (k === "html") e.innerHTML = a[k]; else e.setAttribute(k, a[k]); });
    (hijos || []).forEach(function (h) { if (h) e.appendChild(h); });
    return e;
  }

  // Se ejecuta antes que tienda.js (mismo orden de «defer»), así el carrusel de anuncios ya la incluye.
  function anuncio() {
    var a = document.querySelector(".anuncios");
    if (!a) return;
    a.querySelectorAll("p").forEach(function (p) { p.setAttribute("aria-hidden", "true"); });
    a.insertBefore(el("p", { "aria-hidden": "false", html: '<a href="/para-regalar">' + F.corto + "</a>" }), a.firstChild);
  }

  function menu() {
    document.querySelectorAll('a[href="/para-regalar"]').forEach(function (x) {
      var nav = x.closest(".nav-escritorio, .menu-lista");
      if (!nav) return;
      x.classList.add("regalos-destacado");
      if (nav.classList.contains("nav-escritorio")) { x.textContent = "Regalos"; nav.insertBefore(x, nav.firstChild); }
    });
  }

  function polvo(n) {
    var c = el("div", { "class": "polvo", "aria-hidden": "true" });
    for (var i = 0; i < n; i++) {
      var s = el("span");
      s.style.left = (5 + Math.random() * 90).toFixed(1) + "%";
      s.style.animationDelay = (-Math.random() * 14).toFixed(1) + "s";
      s.style.animationDuration = (11 + Math.random() * 8).toFixed(1) + "s";
      s.style.setProperty("--t", (2 + Math.random() * 3).toFixed(1) + "px");
      c.appendChild(s);
    }
    return c;
  }
  var ESTRELLA = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="3"/><circle cx="20" cy="20" r="9" fill="none"/><circle cx="20" cy="20" r="16" fill="none"/></svg>';

  function portada() {
    var p = document.querySelector("section.portada:not(.portada--regalo)");
    if (!p || (location.pathname !== "/" && location.pathname !== "/index.html")) return;
    var banda = el("section", { "class": "navidad-banda", "aria-labelledby": "t-navidad" }, [
      polvo(12),
      el("span", { "class": "estrella e1", html: ESTRELLA }),
      el("span", { "class": "estrella e2", html: ESTRELLA }),
      el("span", { "class": "estrella e3", html: ESTRELLA }),
      el("div", { "class": "envoltorio" }, [
        el("p", { "class": "navidad-k", texto: "Navidad" }),
        el("h2", { id: "t-navidad", html: "Regala lo que dice<br><em>de quien la recibe.</em>" }),
        el("p", { "class": "navidad-txt", texto: "Elige por su universo. Va envuelta, con una nota escrita a mano y sin precio dentro." }),
        el("div", { "class": "navidad-botones" }, [
          el("a", { "class": "boton boton--claro", href: "/sol", texto: "Es Sol" }),
          el("a", { "class": "boton boton--claro", href: "/tierra", texto: "Es Tierra" }),
          el("a", { "class": "boton boton--claro", href: "/luna", texto: "Es Luna" })
        ]),
        el("p", { "class": "navidad-fecha", texto: F.largo + " " }, [el("a", { href: "/test", texto: "¿No lo tienes claro? Haz el test pensando en esa persona" })])
      ])
    ]);
    p.parentNode.insertBefore(banda, p.nextSibling);
  }

  function regalo() {
    if (location.pathname.indexOf("/para-regalar") !== 0) return;
    var cab = document.querySelector(".portada--regalo .portada-cab p");
    if (cab) cab.appendChild(document.createTextNode(" " + F.largo));
  }

  function test() {
    var intro = document.querySelector(".test-intro .test-entradilla");
    if (!intro) return;
    intro.parentNode.insertBefore(el("p", { "class": "test-regalo", html: "<strong>¿Es para regalar?</strong> Responde pensando en esa persona y te diremos qué piezas van con ella." }), intro.nextSibling);
  }

  function listo() { anuncio(); menu(); portada(); regalo(); test(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", listo); else listo();
})();

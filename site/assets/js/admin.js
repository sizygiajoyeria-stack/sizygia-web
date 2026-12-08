// Sizygia · Panel de administración (/admin). Inicio, inventario, reseñas y movimientos.
// La clave se guarda solo en esta pestaña (sessionStorage), igual que en el panel de reseñas.
(function () {
  var formClave = document.querySelector("[data-clave]");
  if (!formClave) return;
  var avisoClave = document.querySelector("[data-aviso-clave]");
  var panel = document.querySelector("[data-panel]");
  var CLAVE_KEY = "sizygia-panel";
  var clave = sessionStorage.getItem(CLAVE_KEY) || "";
  var nombres = {};

  function api(ruta, op) {
    op = op || {};
    op.headers = Object.assign({ Authorization: "Bearer " + clave }, op.headers || {});
    return fetch(ruta, op);
  }
  function apiJson(ruta, op) {
    return api(ruta, op).then(function (r) {
      return r.json().then(function (d) {
        if (!r.ok) throw new Error(d.error || "Error");
        return d;
      });
    });
  }
  function post(ruta, cuerpo) {
    return apiJson(ruta, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(cuerpo || {}) });
  }
  function el(tag, attrs, hijos) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "texto") e.textContent = attrs[k];
      else e.setAttribute(k, attrs[k]);
    });
    (hijos || []).forEach(function (h) { if (h) e.appendChild(typeof h === "string" ? document.createTextNode(h) : h); });
    return e;
  }
  function euros(c) { return (Number(c || 0) / 100).toFixed(2).replace(".", ",") + " €"; }
  function fecha(iso) {
    return new Date(iso).toLocaleString("es-ES", { timeZone: "Europe/Madrid", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  }
  function estrellas(n) { return "★".repeat(n) + "☆".repeat(5 - n) + " (" + n + "/5)"; }
  function canal() { return document.querySelector("[data-canal]").value; }
  function etiqueta(f) { return f.variante ? nombres[f.id] + " (" + f.variante + ")" : nombres[f.id] || f.id; }

  // ── Pestañas ──────────────────────────────────────────────
  var tabs = document.querySelectorAll("[data-tab]");
  function mostrar(nombre) {
    tabs.forEach(function (b) { b.setAttribute("aria-selected", b.dataset.tab === nombre ? "true" : "false"); });
    document.querySelectorAll("[data-seccion]").forEach(function (s) { s.hidden = s.dataset.seccion !== nombre; });
    cargarSeccion(nombre).catch(function (e) { alert(e.message); });
  }
  tabs.forEach(function (b) { b.addEventListener("click", function () { mostrar(b.dataset.tab); }); });

  function cargarSeccion(nombre) {
    if (nombre === "inicio") return inicio();
    if (nombre === "inventario") return inventario();
    if (nombre === "resenas") return resenas();
    if (nombre === "movimientos") return movimientos();
    return Promise.resolve();
  }

  // ── Inicio ───────────────────────────────────────────────
  function inicio() {
    return apiJson("/api/admin/resumen").then(function (d) {
      document.querySelector("[data-ventas-n]").textContent = d.ventasMes ? d.ventasMes.pedidos : "—";
      document.querySelector("[data-ventas-eur]").textContent = d.ventasMes ? euros(d.ventasMes.cobrado) : "—";
      document.querySelector("[data-resenas-n]").textContent = d.reseñasPendientes;
      var aviso = document.querySelector("[data-ventas-aviso]");
      aviso.hidden = !d.errorVentas;
      aviso.textContent = d.errorVentas ? "No se pudieron leer las ventas de Stripe: " + d.errorVentas : "";
      var ul = document.querySelector("[data-stock-bajo]");
      ul.innerHTML = "";
      if (!d.stockBajo.length) ul.appendChild(el("li", { "class": "vacio", texto: "Ninguna pieza con stock bajo." }));
      d.stockBajo.forEach(function (f) {
        ul.appendChild(el("li", { "class": "admin-stock-bajo", texto: etiqueta(f) + ": " + (f.stock === 0 ? "agotada" : "quedan " + f.stock) }));
      });
    });
  }

  // ── Inventario ───────────────────────────────────────────
  function inventario() {
    return apiJson("/api/admin/inventario").then(function (d) {
      d.piezas.forEach(function (p) { nombres[p.id] = p.nombre; });
      d.filas.forEach(function (f) { nombres[f.id] = f.nombre; });
      var tbody = document.querySelector("[data-inventario]");
      tbody.innerHTML = "";
      d.filas.forEach(function (f) {
        var stockTexto = typeof f.stock === "number" ? f.stock : "—";
        var bajo = typeof f.stock === "number" && f.stock <= 2;
        tbody.appendChild(el("tr", {}, [
          el("td", { texto: f.nombre }),
          el("td", { texto: f.variante || "—" }),
          el("td", { "class": bajo ? "admin-stock-bajo" : "", texto: String(stockTexto) }),
          el("td", {}, [
            boton("Vendida", function () { ajustar(f, { cambio: -1, canal: canal(), motivo: "Venta" }); }),
            boton("+1", function () { ajustar(f, { cambio: 1, canal: "", motivo: "Reposición" }); }),
            boton("Fijar…", function () {
              var n = prompt("Nuevo stock de " + etiqueta(f) + ":", typeof f.stock === "number" ? String(f.stock) : "0");
              if (n === null) return;
              ajustar(f, { fijar: Number(n), canal: "", motivo: "Recuento" });
            })
          ])
        ]));
      });
    });
  }
  function boton(texto, fn) {
    var b = el("button", { type: "button", texto: texto });
    b.addEventListener("click", fn);
    return b;
  }
  function ajustar(f, datos) {
    var cuerpo = { id: f.id, variante: f.variante, canal: datos.canal, motivo: datos.motivo };
    if (datos.fijar !== undefined) cuerpo.fijar = datos.fijar; else cuerpo.cambio = datos.cambio;
    return post("/api/admin/inventario/ajustar", cuerpo).then(inventario).catch(function (e) { alert(e.message); });
  }

  // ── Reseñas ──────────────────────────────────────────────
  function piezasTexto(r) {
    var ids = r.piezas && r.piezas.length ? r.piezas : (r.pieza ? [r.pieza] : []);
    return ids.map(function (id) { return nombres[id] || id; }).join(", ");
  }
  function resenas() {
    return apiJson("/api/admin/resenas").then(function (d) {
      var ulPend = document.querySelector("[data-pendientes]");
      var ulPub = document.querySelector("[data-publicadas]");
      ulPend.innerHTML = ""; ulPub.innerHTML = "";
      if (!d.pendientes.length) ulPend.appendChild(el("li", { "class": "vacio", texto: "No hay reseñas pendientes." }));
      d.pendientes.forEach(function (r) {
        var verif = el("input", { type: "checkbox", id: "v-" + r.id });
        if (r.stripe === true) verif.checked = true;
        var fotos = el("div", { "class": "resena-fotos" });
        for (var i = 0; i < r.fotos; i++) (function (i) {
          api("/api/admin/resenas/foto/" + r.id + "/" + i).then(function (x) { return x.blob(); }).then(function (b) {
            fotos.appendChild(el("img", { src: URL.createObjectURL(b), alt: "Foto " + (i + 1) }));
          });
        })(i);
        var pub = boton("Publicar", function () {
          pub.disabled = true;
          post("/api/admin/resenas/" + r.id + "/publicar", { verificada: verif.checked }).then(resenas).catch(function (e) { alert(e.message); });
        });
        var rec = boton("Rechazar", function () {
          if (!confirm("¿Rechazar y borrar esta reseña? No se puede deshacer.")) return;
          post("/api/admin/resenas/" + r.id + "/rechazar").then(resenas).catch(function (e) { alert(e.message); });
        });
        ulPend.appendChild(el("li", { "class": "item-panel" }, [
          el("p", {}, [el("strong", { texto: piezasTexto(r) }), " · " + estrellas(r.estrellas) + " · " + r.fecha]),
          el("p", { texto: "Nombre: " + r.nombre + " · Correo: " + r.correo }),
          el("p", { texto: "Saldrá como: " + r.autor }),
          el("p", { texto: "Compra en Stripe con ese correo: " + (r.stripe === true ? "sí" : r.stripe === false ? "no encontrada (compruébalo a mano: Bizum, SumUp, en persona…)" : "no se pudo comprobar") }),
          el("p", { "class": "texto-panel", texto: r.texto }),
          fotos,
          el("label", { "for": "v-" + r.id, "class": "permiso" }, [verif, " Marcar como «Compra verificada»"]),
          el("div", { "class": "acciones-panel" }, [pub, rec])
        ]));
      });
      if (!d.publicadas.length) ulPub.appendChild(el("li", { "class": "vacio", texto: "Todavía ninguna." }));
      d.publicadas.forEach(function (r) {
        var q = boton("Quitar de la web", function () {
          if (!confirm("¿Quitar esta reseña de la web? Se borra junto con sus fotos.")) return;
          post("/api/admin/resenas/" + r.id + "/quitar").then(resenas).catch(function (e) { alert(e.message); });
        });
        ulPub.appendChild(el("li", { "class": "item-panel" }, [
          el("p", {}, [el("strong", { texto: r.autor }), " · " + piezasTexto(r) + " · " + estrellas(r.estrellas) + " · " + r.fecha + (r.verificada ? " · Compra verificada" : "")]),
          el("p", { "class": "texto-panel", texto: r.texto }),
          el("div", { "class": "acciones-panel" }, [q])
        ]));
      });
    });
  }

  // ── Movimientos ──────────────────────────────────────────
  function movimientos() {
    return apiJson("/api/admin/movimientos").then(function (d) {
      var tbody = document.querySelector("[data-movimientos]");
      tbody.innerHTML = "";
      if (!d.movimientos.length) tbody.appendChild(el("tr", {}, [el("td", { colspan: "5", texto: "Todavía no hay movimientos." })]));
      d.movimientos.forEach(function (m) {
        var nombre = m.nombre + (m.variante ? " (" + m.variante + ")" : "");
        var canalTexto = [m.origen === "web" ? "Web" : "", m.canal].filter(Boolean).join(" · ");
        tbody.appendChild(el("tr", {}, [
          el("td", { texto: fecha(m.fecha) }),
          el("td", { texto: nombre }),
          el("td", { texto: (m.cambio > 0 ? "+" : "") + m.cambio }),
          el("td", { texto: m.antes + " → " + m.despues }),
          el("td", { texto: canalTexto || m.motivo || "—" })
        ]));
      });
    });
  }

  // ── Entrada ──────────────────────────────────────────────
  function entrar() {
    return apiJson("/api/admin/resumen").then(function () {
      sessionStorage.setItem(CLAVE_KEY, clave);
      formClave.hidden = true;
      panel.hidden = false;
      return apiJson("/api/admin/inventario").then(function (d) {
        d.piezas.forEach(function (p) { nombres[p.id] = p.nombre; });
        d.filas.forEach(function (f) { nombres[f.id] = f.nombre; });
        mostrar("inicio");
      });
    });
  }

  formClave.addEventListener("submit", function (e) {
    e.preventDefault();
    avisoClave.hidden = true;
    clave = document.getElementById("clave").value;
    entrar().catch(function (err) {
      sessionStorage.removeItem(CLAVE_KEY);
      avisoClave.textContent = err.message;
      avisoClave.hidden = false;
    });
  });

  if (clave) entrar().catch(function () { sessionStorage.removeItem(CLAVE_KEY); clave = ""; });
})();

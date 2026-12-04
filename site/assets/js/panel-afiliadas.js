// Sizygia · Panel privado de afiliadas (/afiliadas). Misma clave que el de reseñas; se guarda solo en esta pestaña.
(function () {
  var formClave = document.querySelector("[data-clave]");
  if (!formClave) return;
  var panel = document.querySelector("[data-panel]");
  var avisoClave = document.querySelector("[data-aviso-clave]");
  var caja = document.querySelector("[data-afiliadas]");
  var clave = sessionStorage.getItem("sizygia-panel") || "";
  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

  function el(tag, attrs, hijos) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k === "texto") e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); });
    (hijos || []).forEach(function (h) { if (h) e.appendChild(typeof h === "string" ? document.createTextNode(h) : h); });
    return e;
  }
  function euros(c) { return (c / 100).toLocaleString("es-ES", { style: "currency", currency: "EUR" }); }
  function nombreMes(m) { var p = m.split("-"); return MESES[Number(p[1]) - 1] + " " + p[0]; }

  function pintar(lista) {
    caja.innerHTML = "";
    lista.forEach(function (a) {
      var meses = Object.keys(a.meses).sort().reverse();
      var enlace = "sizygia.es/?ref=" + a.codigo.toLowerCase();
      var bloque = el("div", { "class": "afiliada" }, [
        el("h2", { texto: a.nombre + (a.activa ? "" : " (de baja)") }),
        el("p", { "class": "ayuda", texto: "Código " + a.codigo + " · " + enlace })
      ]);
      if (a.error) bloque.appendChild(el("p", { "class": "aviso-form", texto: a.error }));
      if (!meses.length) { bloque.appendChild(el("p", { "class": "vacio", texto: "Todavía sin visitas ni pedidos." })); caja.appendChild(bloque); return; }
      var filas = meses.map(function (m) {
        var d = a.meses[m];
        return el("tr", {}, [
          el("td", { texto: nombreMes(m) }), el("td", { texto: String(d.visitas) }), el("td", { texto: String(d.pedidos) }),
          el("td", { texto: euros(d.productos) }), el("td", { texto: euros(Math.round(d.productos * 0.15)) }), el("td", { texto: euros(Math.round(d.productos * 0.20)) })
        ]);
      });
      bloque.appendChild(el("div", { "class": "tabla-scroll" }, [el("table", { "class": "tabla-afiliada" }, [
        el("thead", {}, [el("tr", {}, ["Mes", "Visitas", "Pedidos", "Base (productos)", "15 %", "20 %"].map(function (t) { return el("th", { scope: "col", texto: t }); }))]),
        el("tbody", {}, filas)
      ])]));
      caja.appendChild(bloque);
    });
  }

  function cargar() {
    return fetch("/api/admin/afiliadas", { headers: { Authorization: "Bearer " + clave } })
      .then(function (r) { return r.json().then(function (d) { return { r: r, d: d }; }); })
      .then(function (x) {
        if (!x.r.ok) throw new Error(x.d.error || "Error");
        sessionStorage.setItem("sizygia-panel", clave);
        formClave.hidden = true; panel.hidden = false;
        pintar(x.d.afiliadas);
      });
  }

  if (clave) cargar().catch(function () { clave = ""; });
  formClave.addEventListener("submit", function (e) {
    e.preventDefault();
    avisoClave.hidden = true;
    clave = document.getElementById("clave").value;
    cargar().catch(function (err) { avisoClave.textContent = err.message; avisoClave.hidden = false; });
  });
})();

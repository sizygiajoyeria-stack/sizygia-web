// Sizygia · Panel privado de reseñas (/resenas-pendientes). La clave se guarda solo en esta pestaña.
(function () {
  var formClave = document.querySelector("[data-clave]");
  if (!formClave) return;
  var panel = document.querySelector("[data-panel]");
  var avisoClave = document.querySelector("[data-aviso-clave]");
  var ulPend = document.querySelector("[data-pendientes]");
  var ulPub = document.querySelector("[data-publicadas]");
  var clave = sessionStorage.getItem("sizygia-panel") || "";
  var nombres = {};

  function api(ruta, op) {
    op = op || {};
    op.headers = Object.assign({ Authorization: "Bearer " + clave }, op.headers || {});
    return fetch("/api/admin/resenas" + ruta, op);
  }
  function el(tag, attrs, hijos) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k === "texto") e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); });
    (hijos || []).forEach(function (h) { if (h) e.appendChild(typeof h === "string" ? document.createTextNode(h) : h); });
    return e;
  }
  function piezasTexto(r) {
    var ids = r.piezas && r.piezas.length ? r.piezas : (r.pieza ? [r.pieza] : []);
    return ids.map(function (id) { return nombres[id] || id; }).join(", ");
  }
  function estrellas(n) { return "★".repeat(n) + "☆".repeat(5 - n) + " (" + n + "/5)"; }

  function cargar() {
    return api("").then(function (r) { return r.json().then(function (d) { return { r: r, d: d }; }); }).then(function (x) {
      if (!x.r.ok) throw new Error(x.d.error || "Error");
      sessionStorage.setItem("sizygia-panel", clave);
      formClave.hidden = true; panel.hidden = false;
      pintar(x.d);
    });
  }

  function pintar(d) {
    ulPend.innerHTML = ""; ulPub.innerHTML = "";
    if (!d.pendientes.length) ulPend.appendChild(el("li", { "class": "vacio", texto: "No hay reseñas pendientes." }));
    d.pendientes.forEach(function (r) {
      var verif = el("input", { type: "checkbox", id: "v-" + r.id });
      if (r.stripe === true) verif.checked = true;
      var fotos = el("div", { "class": "resena-fotos" });
      for (var i = 0; i < r.fotos; i++) (function (i) {
        api("/foto/" + r.id + "/" + i).then(function (x) { return x.blob(); }).then(function (b) {
          fotos.appendChild(el("img", { src: URL.createObjectURL(b), alt: "Foto " + (i + 1) }));
        });
      })(i);
      var pub = el("button", { type: "button", "class": "boton", texto: "Publicar" });
      var rec = el("button", { type: "button", "class": "boton boton--contorno", texto: "Rechazar" });
      pub.addEventListener("click", function () {
        pub.disabled = true;
        api("/" + r.id + "/publicar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ verificada: verif.checked }) }).then(cargar);
      });
      rec.addEventListener("click", function () {
        if (!confirm("¿Rechazar y borrar esta reseña? No se puede deshacer.")) return;
        api("/" + r.id + "/rechazar", { method: "POST" }).then(cargar);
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
      var q = el("button", { type: "button", "class": "boton boton--contorno", texto: "Quitar de la web" });
      q.addEventListener("click", function () {
        if (!confirm("¿Quitar esta reseña de la web? Se borra junto con sus fotos.")) return;
        api("/" + r.id + "/quitar", { method: "POST" }).then(cargar);
      });
      ulPub.appendChild(el("li", { "class": "item-panel" }, [
        el("p", {}, [el("strong", { texto: r.autor }), " · " + piezasTexto(r) + " · " + estrellas(r.estrellas) + " · " + r.fecha + (r.verificada ? " · Compra verificada" : "")]),
        el("p", { "class": "texto-panel", texto: r.texto }),
        el("div", { "class": "acciones-panel" }, [q])
      ]));
    });
  }

  fetch("/data/catalogo.json").then(function (r) { return r.json(); }).then(function (d) {
    d.piezas.forEach(function (p) { nombres[p.id] = p.nombre; });
    if (clave) cargar().catch(function () { sessionStorage.removeItem("sizygia-panel"); clave = ""; });
  });

  formClave.addEventListener("submit", function (e) {
    e.preventDefault();
    avisoClave.hidden = true;
    clave = document.getElementById("clave").value;
    cargar().catch(function (err) { avisoClave.textContent = err.message; avisoClave.hidden = false; });
  });
})();

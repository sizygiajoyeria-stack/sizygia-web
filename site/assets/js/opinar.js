// Sizygia · Formulario de reseñas (/opinar). Las fotos se reducen en el móvil antes de enviarse.
(function () {
  var form = document.querySelector("[data-opinar]");
  if (!form) return;
  var t0 = Date.now();
  var caja = form.querySelector("[data-piezas-elegir]");
  var inputFotos = form.querySelector("[data-fotos]");
  var previas = form.querySelector("[data-fotos-previas]");
  var aviso = form.querySelector("[data-aviso-form]");
  var boton = form.querySelector('button[type="submit"]');
  var fotos = []; // Blobs ya reducidos

  // Casillas por universo: una reseña puede hablar de varias piezas.
  fetch("/data/catalogo.json").then(function (r) { return r.json(); }).then(function (d) {
    var pre = new URLSearchParams(location.search).get("p");
    var universos = [["sol", "Sol"], ["tierra", "Tierra"], ["luna", "Luna"]];
    caja.innerHTML = "";
    universos.forEach(function (u) {
      var suyas = d.piezas.filter(function (p) { return p.universo === u[0]; });
      if (!suyas.length) return;
      var grupo = document.createElement("div"); grupo.className = "grupo-piezas";
      var t = document.createElement("p"); t.className = "grupo-piezas-titulo"; t.textContent = u[1];
      var ul = document.createElement("ul");
      suyas.forEach(function (p) {
        var li = document.createElement("li");
        var lab = document.createElement("label"); lab.className = "chip-pieza";
        var inp = document.createElement("input");
        inp.type = "checkbox"; inp.name = "pieza"; inp.value = p.id;
        if (p.id === pre) inp.checked = true;
        inp.addEventListener("change", function () { if (form.querySelector('input[name="pieza"]:checked')) aviso.hidden = true; });
        var span = document.createElement("span"); span.textContent = p.nombre;
        lab.appendChild(inp); lab.appendChild(span); li.appendChild(lab); ul.appendChild(li);
      });
      grupo.appendChild(t); grupo.appendChild(ul); caja.appendChild(grupo);
    });
  });

  function reducir(file) {
    var max = 1600;
    var cargar = window.createImageBitmap ? createImageBitmap(file, { imageOrientation: "from-image" }) : Promise.reject();
    return cargar.then(function (img) {
      var e = Math.min(1, max / Math.max(img.width, img.height));
      var c = document.createElement("canvas");
      c.width = Math.round(img.width * e); c.height = Math.round(img.height * e);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      return new Promise(function (ok) { c.toBlob(ok, "image/jpeg", 0.85); });
    }).catch(function () { return file.size <= 2000000 ? file : null; });
  }

  function pintarPrevias() {
    previas.innerHTML = "";
    fotos.forEach(function (b, i) {
      var li = document.createElement("li");
      var img = document.createElement("img"); img.src = URL.createObjectURL(b); img.alt = "Foto " + (i + 1);
      var q = document.createElement("button"); q.type = "button"; q.textContent = "Quitar"; q.setAttribute("aria-label", "Quitar foto " + (i + 1));
      q.addEventListener("click", function () { fotos.splice(i, 1); pintarPrevias(); });
      li.appendChild(img); li.appendChild(q); previas.appendChild(li);
    });
  }

  inputFotos.addEventListener("change", function () {
    var nuevos = Array.prototype.slice.call(inputFotos.files || []).slice(0, 3 - fotos.length);
    Promise.all(nuevos.map(reducir)).then(function (bs) {
      bs.forEach(function (b) { if (b) fotos.push(b); });
      inputFotos.value = "";
      pintarPrevias();
    });
  });

  function mostrarCodigo(g, d) {
    var caja = g.querySelector("[data-codigo-gracias]");
    caja.querySelector("[data-codigo-texto]").textContent = d.codigo;
    var fecha = new Date(d.caduca).toLocaleDateString("es-ES", { day: "numeric", month: "long", timeZone: "Europe/Madrid" });
    caja.querySelector("[data-codigo-detalle]").textContent =
      (d.repetido ? "Es el mismo código que ya te dimos. " : "") +
      "Envío gratis en una compra hasta el " + fecha + ". Escríbelo en la bolsa antes de pagar. Es personal y de un solo uso.";
    try { localStorage.setItem("sizygia-codigo-envio", d.codigo); } catch (e) { /* lo apuntará a mano */ }
    var b = caja.querySelector("[data-copiar-codigo]");
    b.addEventListener("click", function () {
      var hecho = function () { b.textContent = "Copiado"; setTimeout(function () { b.textContent = "Copiar código"; }, 2000); };
      if (navigator.clipboard) navigator.clipboard.writeText(d.codigo).then(hecho, function () {});
    });
    caja.hidden = false;
  }

  function error(msg) { aviso.textContent = msg; aviso.hidden = false; aviso.focus && aviso.scrollIntoView({ block: "center" }); }

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    aviso.hidden = true;
    if (!form.querySelector('input[name="pieza"]:checked')) {
      error("Elige al menos una pieza.");
      var primera = form.querySelector('input[name="pieza"]');
      if (primera) primera.focus();
      return;
    }
    if (!form.checkValidity()) {
      var mal = form.querySelector(":invalid");
      var etiqueta = mal && (mal.name === "estrellas" ? "las estrellas" : (form.querySelector('label[for="' + mal.id + '"]') || {}).textContent);
      error(mal && mal.name === "permiso" ? "Marca la casilla de permiso para poder publicarla." : "Revisa este campo: " + (etiqueta || "falta algo") + ".");
      if (mal) mal.focus();
      return;
    }
    var fd = new FormData(form);
    fd.delete("fotos");
    fotos.forEach(function (b, i) { fd.append("fotos", b, "foto-" + (i + 1) + ".jpg"); });
    fd.append("t", String(t0));
    boton.disabled = true; boton.textContent = "Enviando…";
    fetch("/api/resenas", { method: "POST", body: fd })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (x) {
        if (!x.ok) throw new Error(x.d.error || "No se ha podido enviar.");
        form.hidden = true;
        var g = document.querySelector("[data-opinar-gracias]");
        if (x.d.codigo) mostrarCodigo(g, x.d);
        else if (x.d.yaUsado) g.querySelector("[data-codigo-ya]").hidden = false;
        g.hidden = false; g.focus();
      })
      .catch(function (e) { error(e.message || "No se ha podido enviar. Prueba otra vez."); })
      .then(function () { boton.disabled = false; boton.textContent = "Enviar reseña"; });
  });
})();

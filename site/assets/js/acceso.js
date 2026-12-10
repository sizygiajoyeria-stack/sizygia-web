// Sizygia · Acceso desde la cabecera (icono de usuario).
// Dos entradas: el equipo (clave del panel → /admin/) y las colaboradoras (código + clave personal → /mi-progreso/).
// Se inserta solo: busca el botón de la bolsa y pone el icono justo antes. No necesita tocar el HTML de cada página.
(function () {
  if (window.__sizygiaAcceso) return;
  var anclaBolsa = document.querySelector(".bolsa-btn");
  if (!anclaBolsa) return;
  window.__sizygiaAcceso = true;

  if (!document.querySelector("link[href=\"/assets/css/acceso.css\"]")) {
    var hoja = document.createElement("link");
    hoja.rel = "stylesheet";
    hoja.href = "/assets/css/acceso.css";
    document.head.appendChild(hoja);
  }

  function el(tag, attrs, hijos) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "texto") e.textContent = attrs[k];
      else e.setAttribute(k, attrs[k]);
    });
    (hijos || []).forEach(function (h) { if (h) e.appendChild(h); });
    return e;
  }

  // Icono de usuario: trazo fino, sin relleno
  var boton = el("button", { type: "button", "class": "acc-btn", "aria-label": "Acceso privado", "aria-haspopup": "dialog" });
  boton.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8.2" r="3.7"/><path d="M4.9 20.2c1.5-3.7 4.1-5.4 7.1-5.4s5.6 1.7 7.1 5.4"/></svg>';
  anclaBolsa.parentNode.insertBefore(boton, anclaBolsa);

  // Ventana de acceso
  var velo = el("div", { "class": "acc-velo", "aria-hidden": "true" });
  var inputClaveEquipo = el("input", { id: "acc-clave", type: "password", autocomplete: "current-password", required: "" });
  var inputCodigo = el("input", { id: "acc-codigo", type: "text", autocomplete: "username", autocapitalize: "characters", spellcheck: "false", required: "" });
  var inputClaveColab = el("input", { id: "acc-clave-col", type: "password", autocomplete: "current-password", required: "" });
  var avisoEquipo = el("p", { "class": "acc-aviso", role: "alert" });
  var avisoColab = el("p", { "class": "acc-aviso", role: "alert" });
  var formEquipo = el("form", { "class": "acc-form", novalidate: "" }, [
    el("label", { "for": "acc-clave", texto: "Clave del panel" }), inputClaveEquipo,
    el("button", { type: "submit", texto: "Entrar al panel" }), avisoEquipo
  ]);
  var formColab = el("form", { "class": "acc-form", hidden: "", novalidate: "" }, [
    el("label", { "for": "acc-codigo", texto: "Tu código" }), inputCodigo,
    el("label", { "for": "acc-clave-col", texto: "Tu clave personal" }), inputClaveColab,
    el("button", { type: "submit", texto: "Ver mi progreso" }), avisoColab
  ]);
  var tabEquipo = el("button", { type: "button", role: "tab", "aria-selected": "true", texto: "Equipo" });
  var tabColab = el("button", { type: "button", role: "tab", "aria-selected": "false", texto: "Colaboradoras" });
  var cerrar = el("button", { type: "button", "class": "acc-cerrar", "aria-label": "Cerrar" });
  cerrar.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  var dialogo = el("div", { "class": "acc-dialogo", role: "dialog", "aria-modal": "true", "aria-label": "Acceso privado", "aria-hidden": "true" }, [
    el("div", { "class": "acc-caja" }, [
      el("div", { "class": "acc-nucleo" }, [
        cerrar,
        el("span", { "class": "eyebrow", texto: "Acceso privado" }),
        el("h2", { texto: "Entrar" }),
        el("div", { "class": "acc-tabs", role: "tablist" }, [tabEquipo, tabColab]),
        formEquipo,
        formColab
      ])
    ])
  ]);
  document.body.appendChild(velo);
  document.body.appendChild(dialogo);

  function mostrarPestana(cual) {
    var equipo = cual === "equipo";
    tabEquipo.setAttribute("aria-selected", equipo ? "true" : "false");
    tabColab.setAttribute("aria-selected", equipo ? "false" : "true");
    formEquipo.hidden = !equipo;
    formColab.hidden = equipo;
    (equipo ? inputClaveEquipo : inputCodigo).focus({ preventScroll: true });
  }
  function abrir() {
    velo.classList.add("abierto");
    dialogo.classList.add("abierto");
    dialogo.setAttribute("aria-hidden", "false");
    mostrarPestana("equipo");
  }
  function cerrarVentana() {
    velo.classList.remove("abierto");
    dialogo.classList.remove("abierto");
    dialogo.setAttribute("aria-hidden", "true");
    boton.focus({ preventScroll: true });
  }

  boton.addEventListener("click", abrir);
  velo.addEventListener("click", cerrarVentana);
  cerrar.addEventListener("click", cerrarVentana);
  tabEquipo.addEventListener("click", function () { mostrarPestana("equipo"); });
  tabColab.addEventListener("click", function () { mostrarPestana("colaboradora"); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && dialogo.classList.contains("abierto")) cerrarVentana();
  });

  formEquipo.addEventListener("submit", function (e) {
    e.preventDefault();
    avisoEquipo.textContent = "";
    var clave = inputClaveEquipo.value;
    fetch("/api/admin/resumen", { headers: { Authorization: "Bearer " + clave } }).then(function (r) {
      if (!r.ok) throw new Error("Clave incorrecta.");
      sessionStorage.setItem("sizygia-panel", clave);
      location.href = "/admin/";
    }).catch(function (err) { avisoEquipo.textContent = err.message; });
  });

  formColab.addEventListener("submit", function (e) {
    e.preventDefault();
    avisoColab.textContent = "";
    var codigo = inputCodigo.value.trim().toUpperCase().replace(/\s+/g, "");
    var clave = inputClaveColab.value.trim();
    fetch("/api/afiliada/progreso", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ codigo: codigo, clave: clave })
    }).then(function (r) {
      return r.json().then(function (d) {
        if (!r.ok) throw new Error(d.error || "No se pudo entrar.");
        sessionStorage.setItem("sizygia-afiliada", JSON.stringify({ codigo: codigo, clave: clave }));
        location.href = "/mi-progreso/";
      });
    }).catch(function (err) { avisoColab.textContent = err.message; });
  });
})();

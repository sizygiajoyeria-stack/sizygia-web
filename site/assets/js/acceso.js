// Sizygia · Acceso desde la cabecera (icono de usuario).
// Dos entradas: el equipo (clave del panel → /admin/) y las colaboradoras (código + clave personal → /mi-progreso/).
// Se inserta solo: busca el botón de la bolsa y pone el icono justo antes. No necesita tocar el HTML de cada página.
(function () {
  if (window.__sizygiaAcceso) return;
  var anclaBolsa = document.querySelector(".bolsa-btn");
  if (!anclaBolsa) return;
  window.__sizygiaAcceso = true;

  var ESTILOS = [
    ".acc-velo{position:fixed;inset:0;z-index:60;background:rgba(26,20,16,.28);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);opacity:0;pointer-events:none;transition:opacity .6s cubic-bezier(.32,.72,0,1)}",
    ".acc-velo.abierto{opacity:1;pointer-events:auto}",
    ".acc-dialogo{position:fixed;left:50%;top:50%;z-index:61;width:min(420px,calc(100vw - 2rem));transform:translate(-50%,-46%) scale(.98);opacity:0;pointer-events:none;transition:transform .8s cubic-bezier(.32,.72,0,1),opacity .6s cubic-bezier(.32,.72,0,1)}",
    ".acc-dialogo.abierto{transform:translate(-50%,-50%) scale(1);opacity:1;pointer-events:auto}",
    ".acc-caja{background:rgba(46,35,24,.035);border:1px solid rgba(46,35,24,.07);border-radius:2rem;padding:.4rem}",
    ".acc-nucleo{background:#fffdf9;border-radius:calc(2rem - .4rem);padding:1.6rem;box-shadow:inset 0 1px 0 rgba(255,255,255,.9),0 40px 80px -50px rgba(46,35,24,.5);font-family:Jost,system-ui,sans-serif;color:#1a1410}",
    ".acc-nucleo h2{font-family:'Cormorant Garamond',Georgia,serif;font-weight:500;font-size:1.9rem;line-height:1;margin:.7rem 0 1rem}",
    ".acc-tabs{display:flex;gap:.3rem;background:rgba(46,35,24,.05);border-radius:999px;padding:.25rem;margin-bottom:1.1rem}",
    ".acc-tabs button{flex:1;border:0;border-radius:999px;padding:.5rem .6rem;background:transparent;font:inherit;font-size:.9rem;cursor:pointer;color:#6b5a44;transition:background .6s cubic-bezier(.32,.72,0,1),color .6s cubic-bezier(.32,.72,0,1)}",
    ".acc-tabs button[aria-selected=true]{background:#2e2318;color:#fbf8f3}",
    ".acc-form{display:grid;gap:.6rem}",
    ".acc-form[hidden]{display:none}",
    ".acc-form label{font-size:.72rem;letter-spacing:.16em;text-transform:uppercase;color:#6b5a44}",
    ".acc-form input{border:1px solid rgba(46,35,24,.14);border-radius:999px;padding:.75rem 1.1rem;background:#fbf8f3;font:inherit;font-size:1rem;outline:none;transition:border-color .6s cubic-bezier(.32,.72,0,1)}",
    ".acc-form input:focus{border-color:#c8a96e}",
    ".acc-form button{margin-top:.5rem;border:0;border-radius:999px;padding:.8rem 1.2rem;background:#2e2318;color:#fbf8f3;font:inherit;cursor:pointer;transition:transform .6s cubic-bezier(.32,.72,0,1),background .6s cubic-bezier(.32,.72,0,1)}",
    ".acc-form button:hover{background:#1a1410}",
    ".acc-form button:active{transform:scale(.98)}",
    ".acc-aviso{min-height:1.2em;font-size:.9rem;color:#5a1f24;margin:.2rem 0 0}",
    ".acc-cerrar{position:absolute;top:1rem;right:1rem;width:2.2rem;height:2.2rem;border-radius:999px;border:0;background:rgba(46,35,24,.06);cursor:pointer;display:grid;place-items:center}",
    ".acc-nucleo{position:relative}",
    ".acc-btn{display:inline-grid;place-items:center;width:2.6rem;height:2.6rem;border:0;background:transparent;cursor:pointer;color:inherit}",
    ".acc-btn svg{width:22px;height:22px}",
    "@media (prefers-reduced-motion:reduce){.acc-velo,.acc-dialogo,.acc-tabs button,.acc-form input,.acc-form button{transition:none!important}}"
  ].join("");

  var estilo = document.createElement("style");
  estilo.textContent = ESTILOS;
  document.head.appendChild(estilo);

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

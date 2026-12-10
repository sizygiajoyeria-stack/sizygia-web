// Sizygia, Panel de administración (/admin). Inicio, inventario, colaboradoras, reseñas y movimientos.
// La clave vive solo en esta pestaña (sessionStorage). Las barras se animan al entrar en pantalla (IntersectionObserver).
(function () {
  var CLAVE_KEY = "sizygia-panel";
  var acceso = document.querySelector("[data-acceso]");
  var panel = document.querySelector("[data-panel]");
  var formClave = document.querySelector("[data-clave]");
  if (!panel || !formClave) return;
  var avisoClave = document.querySelector("[data-aviso-clave]");
  var buscar = document.querySelector("[data-buscar]");
  var clave = sessionStorage.getItem(CLAVE_KEY) || "";
  var nombres = {};
  var meta = {};
  var G = window.SizygiaGraficas;
  var moneda = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });

  // ── Utilidades ───────────────────────────────────────────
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
  function btn(texto, cls, fn) {
    var b = el("button", { type: "button", "class": "btn " + (cls || ""), texto: texto });
    if (fn) b.addEventListener("click", fn);
    return b;
  }
  function txt(sel, valor) { var n = document.querySelector(sel); if (n) n.textContent = valor; }
  function alertar(e) { alert(e && e.message ? e.message : e); }
  function euros(c) { return (Number(c || 0) / 100).toFixed(2).replace(".", ",") + " €"; }
  function fecha(iso) {
    return new Date(iso).toLocaleString("es-ES", { timeZone: "Europe/Madrid", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  }
  function estrellas(n) { return "★".repeat(n) + "☆".repeat(5 - n) + " (" + n + "/5)"; }
  function pct(valor, total) {
    if (!total) return 0;
    return Math.max(0, Math.min(100, Math.round((valor / total) * 100)));
  }
  function plural(n, uno, muchos) { return n + " " + (n === 1 ? uno : muchos); }
  function etiqueta(f) { return f.variante ? nombres[f.id] + " (" + f.variante + ")" : nombres[f.id] || f.id; }
  function barra(valor, bajo) {
    var b = el("div", { "class": "pn-barra" + (bajo ? " bajo" : "") });
    var i = el("i");
    i.style.setProperty("--p", (Math.max(0, Math.min(100, valor)) / 100).toFixed(3));
    b.appendChild(i);
    return b;
  }
  function indexar(d) {
    (d.piezas || []).forEach(function (p) { nombres[p.id] = p.nombre; meta[p.id] = { universo: p.universo }; });
    (d.filas || []).forEach(function (f) { nombres[f.id] = f.nombre; });
  }

  // Revelado al entrar en pantalla (sin listeners de scroll)
  var observador = "IntersectionObserver" in window
    ? new IntersectionObserver(function (entradas) {
        entradas.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add("is-visible"); observador.unobserve(e.target); }
        });
      }, { threshold: 0.12 })
    : null;
  function revelar(raiz) {
    if (!raiz) return;
    raiz.querySelectorAll(".reveal:not(.is-visible)").forEach(function (n) {
      if (observador) observador.observe(n); else n.classList.add("is-visible");
    });
  }

  // ── Pestañas ─────────────────────────────────────────────
  var tabs = document.querySelectorAll("[data-tab]");
  function mostrar(nombre) {
    tabs.forEach(function (b) { b.setAttribute("aria-selected", b.dataset.tab === nombre ? "true" : "false"); });
    document.querySelectorAll("[data-seccion]").forEach(function (s) { s.hidden = s.dataset.seccion !== nombre; });
    refrescar(nombre);
  }
  tabs.forEach(function (b) { b.addEventListener("click", function () { mostrar(b.dataset.tab); }); });

  function cargarSeccion(nombre) {
    if (nombre === "inicio") return inicio();
    if (nombre === "inventario") return inventario();
    if (nombre === "colaboradoras") return colaboradoras();
    if (nombre === "resenas") return resenas();
    if (nombre === "movimientos") return movimientos();
    return Promise.resolve();
  }
  function refrescar(nombre) {
    return cargarSeccion(nombre)
      .then(function () { revelar(document.querySelector('[data-seccion="' + nombre + '"]')); })
      .catch(alertar);
  }

  // ── Inicio ───────────────────────────────────────────────
  function inicio() {
    return apiJson("/api/admin/resumen").then(function (d) {
      txt("[data-ventas-n]", d.ventasMes ? d.ventasMes.pedidos : "—");
      txt("[data-ventas-eur]", d.ventasMes ? euros(d.ventasMes.cobrado) + " cobrados este mes" : "—");
      txt("[data-resenas-n]", d.reseñasPendientes);
      var aviso = document.querySelector("[data-ventas-aviso]");
      aviso.hidden = !d.errorVentas;
      aviso.textContent = d.errorVentas ? "No se pudieron leer las ventas de Stripe: " + d.errorVentas : "";
      var ul = document.querySelector("[data-stock-bajo]");
      ul.innerHTML = "";
      if (!d.stockBajo.length) ul.appendChild(el("li", { "class": "pn-vacio", texto: "Ninguna pieza con stock bajo." }));
      d.stockBajo.forEach(function (f) {
        ul.appendChild(el("li", { "class": "fila-stock" }, [
          el("span", { texto: etiqueta(f) }),
          el("span", { "class": "pn-num pn-aviso", texto: f.stock === 0 ? "Agotada" : "Quedan " + f.stock })
        ]));
      });
      return pintarSinAsignar(d.sinAsignar).then(graficasInicio);
    });
  }
  function pintarSinAsignar(n) {
    var bloque = document.querySelector("[data-bloque-sin-asignar]");
    var ul = document.querySelector("[data-sin-asignar]");
    ul.innerHTML = "";
    bloque.hidden = !n;
    if (!n) return Promise.resolve();
    return apiJson("/api/admin/sin-asignar").then(function (d) {
      d.items.forEach(function (it) {
        ul.appendChild(el("li", { "class": "fila-stock" }, [
          el("span", {}, [
            el("strong", { texto: it.descripcion || "Línea sin descripción" }),
            ", " + (it.cantidad || 1) + " ud., " + fecha(it.fecha)
          ]),
          btn("Resuelto", "contorno pequeno", function () {
            post("/api/admin/sin-asignar/resolver", { clave: it.clave }).then(function () { refrescar("inicio"); }).catch(alertar);
          })
        ]));
      });
    });
  }
  // Gráficas de Inicio: stock disponible (anillo) y pedidos por colaboradora (barras)
  function graficasInicio() {
    var stockCont = document.querySelector("[data-stock-anillo]");
    var colabCont = document.querySelector("[data-barras-colab]");
    return Promise.all([apiJson("/api/admin/inventario"), apiJson("/api/admin/colaboradoras")]).then(function (r) {
      var inv = r[0], col = r[1];
      var inicialTotal = 0, stockTotal = 0;
      inv.filas.forEach(function (f) {
        if (typeof f.stock === "number" && typeof f.inicial === "number" && f.inicial > 0) {
          inicialTotal += f.inicial;
          stockTotal += f.stock;
        }
      });
      stockCont.innerHTML = "";
      if (!inicialTotal) {
        stockCont.appendChild(el("p", { "class": "pn-vacio", texto: "Sin piezas con control de stock." }));
      } else {
        var porcentaje = pct(stockTotal, inicialTotal);
        stockCont.appendChild(el("div", { "class": "pn-centro" }, [
          G.anillo(porcentaje, { tamano: 200, grosor: 12, centro: porcentaje + " %", sub: stockTotal + " de " + inicialTotal + " unidades", aria: "Stock disponible " + porcentaje + " %" })
        ]));
        stockCont.appendChild(el("p", { "class": "pn-nota", texto: "Disponible frente al stock de partida. Las láminas no entran en este cálculo." }));
      }
      colabCont.innerHTML = "";
      var filas = col.colaboradoras.filter(function (c) { return c.progreso; }).map(function (c) {
        return { etiqueta: c.nombre, valor: c.progreso.pedidos, texto: plural(c.progreso.pedidos, "pedido", "pedidos") };
      });
      if (!filas.length) colabCont.appendChild(el("p", { "class": "pn-vacio", texto: "Todavía no hay pedidos de colaboradoras." }));
      else colabCont.appendChild(G.barrasHorizontales(filas));
      revelar(document.querySelector('[data-seccion="inicio"]'));
    }).catch(function (e) {
      [stockCont, colabCont].forEach(function (c) {
        c.innerHTML = "";
        c.appendChild(el("p", { "class": "pn-aviso", texto: "No se pudieron cargar las gráficas: " + e.message }));
      });
    });
  }

  // ── Inventario ───────────────────────────────────────────
  function inventario() {
    return apiJson("/api/admin/inventario").then(function (d) {
      indexar(d);
      var cont = document.querySelector("[data-inventario]");
      cont.innerHTML = "";
      var grupos = {}, orden = [];
      d.filas.forEach(function (f) {
        if (!grupos[f.id]) { grupos[f.id] = []; orden.push(f.id); }
        grupos[f.id].push(f);
      });
      orden.forEach(function (id, idx) {
        var filas = grupos[id];
        var m = meta[id] || {};
        cont.appendChild(el("div", { "class": "s-4 reveal", "data-pieza": filas[0].nombre.toLowerCase() }, [
          el("div", { "class": "caja" + (idx % 2 === 0 ? " oscura" : "") }, [
            el("div", { "class": "nucleo" }, [
              el("span", { "class": "pn-etiqueta", texto: m.universo || "Pieza" }),
              el("h3", { style: "margin:.8rem 0 .2rem", texto: filas[0].nombre })
            ].concat(filas.map(filaStock)))
          ])
        ]));
      });
      filtrar();
    });
  }
  function filaStock(f) {
    var conStock = typeof f.stock === "number";
    var inicial = typeof f.inicial === "number" ? f.inicial : null;
    var bajo = conStock && f.stock <= 2;
    var cuerpo = el("div", {}, [el("p", { texto: f.variante || "Única" })]);
    if (conStock && inicial) cuerpo.appendChild(barra(pct(f.stock, inicial), bajo));

    var acciones = [];
    if (conStock) {
      acciones.push(btn("Venta manual −1", "contorno pequeno", function () { ajustar(f, { cambio: -1, motivo: "Venta manual" }); }));
      acciones.push(btn("Reposición +1", "contorno pequeno", function () { ajustar(f, { cambio: 1, motivo: "Reposición" }); }));
    }
    acciones.push(btn("Fijar…", "contorno pequeno", function () {
      var n = prompt("Nuevo stock de " + etiqueta(f) + ":", conStock ? String(f.stock) : "0");
      if (n === null) return;
      ajustar(f, { fijar: Number(n), motivo: "Recuento" });
    }));

    var corr = el("details", { "class": "corr" }, [
      el("summary", { texto: "Corrección manual" }),
      el("div", { "class": "corr-acciones" }, acciones)
    ]);
    return el("div", { "class": "fila-stock" }, [
      cuerpo,
      el("div", { "class": "fila-num" }, [
        el("span", { "class": "pn-num" + (bajo ? " aviso" : ""), texto: conStock ? String(f.stock) : "Sin control" }),
        corr
      ])
    ]);
  }
  function ajustar(f, datos) {
    var cuerpo = { id: f.id, variante: f.variante, canal: "", motivo: datos.motivo };
    if (datos.fijar !== undefined) cuerpo.fijar = datos.fijar; else cuerpo.cambio = datos.cambio;
    return post("/api/admin/inventario/ajustar", cuerpo).then(function () { refrescar("inventario"); }).catch(alertar);
  }
  function filtrar() {
    var q = buscar.value.trim().toLowerCase();
    document.querySelectorAll("[data-pieza]").forEach(function (n) {
      n.hidden = !!q && n.dataset.pieza.indexOf(q) === -1;
    });
  }
  buscar.addEventListener("input", filtrar);

  // ── Colaboradoras ────────────────────────────────────────
  function colaboradoras() {
    return apiJson("/api/admin/colaboradoras").then(function (d) {
      var cont = document.querySelector("[data-colaboradoras]");
      cont.innerHTML = "";
      var conDatos = d.colaboradoras.filter(function (c) { return c.progreso; });
      if (conDatos.length) cont.appendChild(comparativa(conDatos));
      d.colaboradoras.forEach(function (c, i) { cont.appendChild(tarjetaColaboradora(c, i)); });
    });
  }
  function comparativa(lista) {
    return el("div", { "class": "s-12 reveal" }, [el("div", { "class": "caja" }, [el("div", { "class": "nucleo" }, [
      el("span", { "class": "pn-etiqueta", texto: "Comparativa" }),
      el("p", { texto: "Pedidos acumulados de cada colaboradora, y ventas atribuidas." }),
      G.barrasHorizontales(lista.map(function (c) {
        return { etiqueta: c.nombre, valor: c.progreso.pedidos, texto: plural(c.progreso.pedidos, "pedido", "pedidos") + ", " + moneda.format(c.progreso.ventas) };
      }))
    ])])]);
  }
  function tarjetaColaboradora(c, i) {
    var p = c.progreso;
    var zona = el("div", {});
    var nucleo = [
      el("div", { style: "display:flex;justify-content:space-between;gap:1rem;align-items:flex-start;flex-wrap:wrap" }, [
        el("div", {}, [el("span", { "class": "pn-etiqueta", texto: c.codigo }), el("h3", { style: "margin-top:.6rem", texto: c.nombre })]),
        el("span", { "class": "pn-etiqueta", texto: c.activa ? "Activa" : "Pausada" })
      ])
    ];
    if (c.error || !p) {
      nucleo.push(el("p", { "class": "pn-aviso", texto: c.error || "Sin datos todavía." }));
    } else {
      var n = p.niveles;
      var conversion = p.conversion === null ? "—" : p.conversion + "%";
      nucleo.push(el("div", { "class": "pn-nivel" }, [
        G.anillo(n.avance, {
          tamano: 130, grosor: 10,
          centro: n.actual.nombre,
          sub: n.siguiente ? "hacia " + n.siguiente.nombre : "completo",
          aria: "Nivel " + n.actual.nombre + ", avance " + n.avance + " %"
        }),
        el("div", { "class": "stats", style: "margin:0;flex:1 1 180px" }, [
          estadistica("Pedidos", String(p.pedidos)),
          estadistica("Ventas", moneda.format(p.ventas)),
          estadistica("Visitas", String(p.visitas)),
          estadistica("Conversión", conversion)
        ])
      ]));
      nucleo.push(G.lineaAcumulada(p.series.acumulado, {
        meta: n.siguiente ? p.pedidos + n.siguiente.faltan : 0,
        etiquetaMeta: n.siguiente ? n.siguiente.nombre : ""
      }));
      nucleo.push(el("span", { "class": "pn-etiqueta", style: "margin-top:.9rem", texto: "Pedidos por mes" }));
      nucleo.push(G.columnas(p.series.meses.map(function (m) { return { etiqueta: m.etiqueta, valor: m.pedidos }; })));
      var logrosHechos = p.logros.filter(function (l) { return l.desbloqueado; }).length;
      nucleo.push(el("span", { "class": "pn-etiqueta", style: "margin-top:.9rem", texto: "Logros: " + logrosHechos + " de " + p.logros.length }));
      nucleo.push(el("ul", { "class": "pn-barras" }, p.logros.map(function (l) {
        return el("li", {}, [
          el("div", { "class": "pn-barras-cab" }, [el("span", { texto: l.nombre }), el("span", { "class": "pn-num", texto: l.desbloqueado ? "Hecho" : l.valor + "/" + l.meta })]),
          barra(l.porcentaje)
        ]);
      })));
      nucleo.push(bloqueBarra("Siguiente joya", p.joyas.barra, "Joyas ganadas: " + p.joyas.ganadas + ", faltan " + plural(p.joyas.faltan, "pedido", "pedidos")));
      nucleo.push(el("p", { "class": "pn-nota", texto: "Comisión en dinero: " + moneda.format(p.comision.dinero) + " (" + p.comision.pctDinero + " %), en joyas: " + moneda.format(p.comision.joyas) + " (" + p.comision.pctJoya + " %)" }));
    }

    var generar = btn(c.tieneClave ? "Renovar clave" : "Generar clave", "contorno pequeno", function () {
      var accion = c.tieneClave ? "Renovar" : "Generar";
      if (!confirm(accion + " la clave de " + c.nombre + "? La anterior dejará de funcionar.")) return;
      post("/api/admin/colaboradoras/" + c.codigo + "/clave").then(function (r) {
        zona.innerHTML = "";
        zona.appendChild(claveMostrada(r.clave));
        c.tieneClave = true;
        generar.textContent = "Renovar clave";
      }).catch(alertar);
    });
    nucleo.push(el("div", { "class": "pn-acciones" }, [generar]));
    nucleo.push(zona);

    return el("div", { "class": "s-6 reveal" }, [el("div", { "class": "caja" + (i % 2 === 0 ? " oscura" : "") }, [el("div", { "class": "nucleo" }, nucleo)])]);
  }
  function estadistica(etiquetaTexto, valor) {
    return el("div", { "class": "stat" }, [el("span", { "class": "pn-etiqueta", texto: etiquetaTexto }), el("span", { "class": "stat-valor", texto: valor })]);
  }
  function bloqueBarra(titulo, valor, nota) {
    return el("div", { "class": "pn-avance" }, [
      el("div", { "class": "pn-avance-cab" }, [el("span", { "class": "pn-etiqueta", texto: titulo }), el("span", { "class": "pn-num", texto: valor + " %" })]),
      barra(valor, false),
      el("p", { "class": "pn-nota", texto: nota })
    ]);
  }
  function claveMostrada(valor) {
    var copiar = btn("Copiar", "contorno pequeno", function () {
      if (navigator.clipboard) navigator.clipboard.writeText(valor).then(function () { copiar.textContent = "Copiada"; });
    });
    return el("div", { "class": "clave-caja" }, [
      el("span", { "class": "pn-etiqueta", texto: "Clave nueva, se muestra una sola vez" }),
      el("code", { texto: valor }),
      copiar
    ]);
  }

  // ── Reseñas ──────────────────────────────────────────────
  function piezasTexto(r) {
    var ids = r.piezas && r.piezas.length ? r.piezas : (r.pieza ? [r.pieza] : []);
    return ids.map(function (id) { return nombres[id] || id; }).join(", ");
  }
  function resenas() {
    return apiJson("/api/admin/resenas").then(function (d) {
      var pend = document.querySelector("[data-pendientes]");
      var pub = document.querySelector("[data-publicadas]");
      pend.innerHTML = ""; pub.innerHTML = "";
      if (!d.pendientes.length) pend.appendChild(el("p", { "class": "pn-vacio", texto: "No hay reseñas pendientes." }));
      d.pendientes.forEach(function (r) {
        var verif = el("input", { type: "checkbox", id: "v-" + r.id });
        verif.checked = r.stripe === true;
        var fotos = el("div", { "class": "pn-fotos" });
        for (var i = 0; i < r.fotos; i++) (function (i) {
          api("/api/admin/resenas/foto/" + r.id + "/" + i).then(function (x) { return x.blob(); }).then(function (b) {
            fotos.appendChild(el("img", { src: URL.createObjectURL(b), alt: "Foto " + (i + 1) }));
          });
        })(i);
        var publicar = btn("Publicar", "pequeno", function () {
          publicar.disabled = true;
          post("/api/admin/resenas/" + r.id + "/publicar", { verificada: verif.checked }).then(function () { refrescar("resenas"); }).catch(function (e) { publicar.disabled = false; alertar(e); });
        });
        var rechazar = btn("Rechazar", "contorno pequeno", function () {
          if (!confirm("¿Rechazar y borrar esta reseña? No se puede deshacer.")) return;
          post("/api/admin/resenas/" + r.id + "/rechazar").then(function () { refrescar("resenas"); }).catch(alertar);
        });
        var estadoStripe = r.stripe === true ? "sí" : r.stripe === false ? "no encontrada (compruébalo a mano: Bizum, SumUp, en persona…)" : "no se pudo comprobar";
        pend.appendChild(el("div", { "class": "s-6 reveal" }, [el("div", { "class": "caja" }, [el("div", { "class": "nucleo" }, [
          el("p", {}, [el("strong", { texto: piezasTexto(r) }), ", " + estrellas(r.estrellas) + ", " + r.fecha]),
          el("p", { texto: "Nombre: " + r.nombre + ", Correo: " + r.correo }),
          el("p", { texto: "Saldrá como: " + r.autor }),
          el("p", { texto: "Compra en Stripe con ese correo: " + estadoStripe }),
          el("p", { "class": "pn-texto", texto: r.texto }),
          fotos,
          el("label", { "for": "v-" + r.id, "class": "pn-permiso" }, [verif, " Marcar como «Compra verificada»"]),
          el("div", { "class": "pn-acciones" }, [publicar, rechazar])
        ])])]));
      });
      if (!d.publicadas.length) pub.appendChild(el("p", { "class": "pn-vacio", texto: "Todavía ninguna." }));
      d.publicadas.forEach(function (r) {
        var quitar = btn("Quitar de la web", "contorno pequeno", function () {
          if (!confirm("¿Quitar esta reseña de la web? Se borra junto con sus fotos.")) return;
          post("/api/admin/resenas/" + r.id + "/quitar").then(function () { refrescar("resenas"); }).catch(alertar);
        });
        pub.appendChild(el("div", { "class": "s-6 reveal" }, [el("div", { "class": "caja" }, [el("div", { "class": "nucleo" }, [
          el("p", {}, [el("strong", { texto: r.autor }), ", " + piezasTexto(r) + ", " + estrellas(r.estrellas) + ", " + r.fecha + (r.verificada ? ", Compra verificada" : "")]),
          el("p", { "class": "pn-texto", texto: r.texto }),
          el("div", { "class": "pn-acciones" }, [quitar])
        ])])]));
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
        var canalTexto = [m.origen === "web" ? "Web" : "", m.canal].filter(Boolean).join(", ");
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
      acceso.hidden = true;
      panel.hidden = false;
      return apiJson("/api/admin/inventario").then(function (d) {
        indexar(d);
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

  if (clave) entrar().catch(function () { sessionStorage.removeItem(CLAVE_KEY); clave = ""; acceso.hidden = false; panel.hidden = true; });
})();

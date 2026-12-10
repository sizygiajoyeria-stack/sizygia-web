// Sizygia, Gráficas de los paneles privados (/admin y /mi-progreso). Sin librerías: SVG y HTML a mano.
// Los colores vienen de los tokens de panel.css (--pn-*). Nunca se inserta HTML de datos: todo es textContent.
(function () {
  var NS = "http://www.w3.org/2000/svg";

  function el(tag, attrs, hijos) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "texto") e.textContent = attrs[k];
      else e.setAttribute(k, attrs[k]);
    });
    (hijos || []).forEach(function (h) { if (h) e.appendChild(typeof h === "string" ? document.createTextNode(h) : h); });
    return e;
  }
  function svg(tag, attrs, texto) {
    var e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (texto !== undefined) e.textContent = texto;
    return e;
  }
  function fraccion(v) { return Math.max(0, Math.min(100, Number(v) || 0)) / 100; }

  // Anillo de porcentaje. o: { tamano, grosor, centro, sub, aria, clase }
  function anillo(valor, o) {
    o = o || {};
    var v = fraccion(valor);
    var R = 50;
    var C = 2 * Math.PI * R;
    var grosor = o.grosor || 10;
    var dibujo = svg("svg", { viewBox: "0 0 120 120", "aria-hidden": "true", focusable: "false" }, null);
    dibujo.appendChild(svg("circle", { "class": "pn-anillo-pista", cx: 60, cy: 60, r: R, fill: "none", "stroke-width": grosor }));
    dibujo.appendChild(svg("circle", {
      "class": "pn-anillo-valor", cx: 60, cy: 60, r: R, fill: "none", "stroke-width": grosor, "stroke-linecap": "round",
      "stroke-dasharray": C.toFixed(2), "stroke-dashoffset": (C * (1 - v)).toFixed(2), transform: "rotate(-90 60 60)"
    }));
    var textoCentro = o.centro !== undefined ? o.centro : Math.round(v * 100) + " %";
    var centro = el("div", { "class": "pn-anillo-centro" }, [
      el("strong", { texto: textoCentro }),
      o.sub ? el("span", { texto: o.sub }) : null
    ]);
    var caja = el("div", {
      "class": "pn-anillo" + (o.clase ? " " + o.clase : ""),
      role: "img",
      "aria-label": o.aria || (textoCentro + (o.sub ? ", " + o.sub : ""))
    }, [dibujo, centro]);
    if (o.tamano) caja.style.width = o.tamano + "px";
    return caja;
  }

  // Línea acumulada. puntos: [{ fecha (ms), n }] en orden. o: { meta (n), etiquetaMeta }
  function lineaAcumulada(puntos, o) {
    o = o || {};
    var W = 320, H = 160, pl = 10, pr = 10, pt = 22, pb = 30;
    var n = puntos.length;
    var max = Math.max(o.meta || 0, n ? puntos[n - 1].n : 0, 1);
    var x = function (i) { return n <= 1 ? W / 2 : pl + i * (W - pl - pr) / (n - 1); };
    var y = function (v) { return H - pb - (v / max) * (H - pb - pt); };
    var dibujo = svg("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": n ? "Pedidos acumulados: " + puntos[n - 1].n : "Sin pedidos todavía" }, null);
    dibujo.appendChild(svg("line", { "class": "pn-grafica-base", x1: pl, x2: W - pr, y1: H - pb, y2: H - pb }));
    if (o.meta && o.meta > 0) {
      dibujo.appendChild(svg("line", { "class": "pn-grafica-meta", x1: pl, x2: W - pr, y1: y(o.meta), y2: y(o.meta) }));
      dibujo.appendChild(svg("text", { "class": "pn-grafica-texto", x: W - pr, y: y(o.meta) - 6, "text-anchor": "end" }, o.etiquetaMeta || "Siguiente nivel"));
    }
    if (n) {
      var d = puntos.map(function (p, i) { return (i ? "L" : "M") + x(i).toFixed(1) + " " + y(p.n).toFixed(1); }).join(" ");
      dibujo.appendChild(svg("path", { "class": "pn-grafica-linea", d: d, fill: "none" }));
      puntos.forEach(function (p, i) {
        dibujo.appendChild(svg("circle", { "class": "pn-grafica-punto", cx: x(i).toFixed(1), cy: y(p.n).toFixed(1), r: i === n - 1 ? 5 : 3.2 }));
      });
      dibujo.appendChild(svg("text", { "class": "pn-grafica-valor", x: x(n - 1).toFixed(1), y: (y(puntos[n - 1].n) - 12).toFixed(1), "text-anchor": n > 1 ? "end" : "middle" }, String(puntos[n - 1].n)));
      var fmt = function (ms) { return new Date(ms).toLocaleDateString("es-ES", { timeZone: "Europe/Madrid", day: "numeric", month: "short" }); };
      dibujo.appendChild(svg("text", { "class": "pn-grafica-texto", x: pl, y: H - 8, "text-anchor": "start" }, fmt(puntos[0].fecha)));
      if (n > 1) dibujo.appendChild(svg("text", { "class": "pn-grafica-texto", x: W - pr, y: H - 8, "text-anchor": "end" }, fmt(puntos[n - 1].fecha)));
    } else {
      dibujo.appendChild(svg("text", { "class": "pn-grafica-texto", x: W / 2, y: H / 2, "text-anchor": "middle" }, "Aún sin pedidos: la línea empieza con la primera venta"));
    }
    return el("div", { "class": "pn-grafica" }, [dibujo]);
  }

  // Columnas. datos: [{ etiqueta, valor }]. Solo transform (scaleY) al entrar en pantalla.
  function columnas(datos) {
    var max = Math.max.apply(null, [1].concat(datos.map(function (d) { return d.valor; })));
    return el("div", { "class": "pn-columnas", role: "img", "aria-label": datos.map(function (d) { return d.etiqueta + ": " + d.valor; }).join(", ") },
      datos.map(function (d) {
        var barra = el("i");
        barra.style.setProperty("--p", (d.valor / max).toFixed(3));
        return el("div", { "class": "pn-columna", "aria-hidden": "true" }, [
          el("span", { "class": "pn-columna-valor", texto: String(d.valor) }),
          el("div", { "class": "pn-columna-pista" }, [barra]),
          el("span", { "class": "pn-columna-etiqueta", texto: d.etiqueta })
        ]);
      }));
  }

  // Barras horizontales. filas: [{ etiqueta, valor, texto, max }]
  function barrasHorizontales(filas) {
    var max = Math.max.apply(null, [1].concat(filas.map(function (f) { return f.valor; })));
    return el("ul", { "class": "pn-barras" }, filas.map(function (f) {
      var pista = el("div", { "class": "pn-barra" });
      var i = el("i");
      i.style.setProperty("--p", (f.valor / max).toFixed(3));
      pista.appendChild(i);
      return el("li", {}, [
        el("div", { "class": "pn-barras-cab" }, [el("span", { texto: f.etiqueta }), el("span", { "class": "pn-num", texto: f.texto })]),
        pista
      ]);
    }));
  }

  // Camino de niveles. escala: [{ numero, nombre, desde, alcanzado }]
  function camino(escala, numeroActual) {
    return el("ol", { "class": "pn-camino", "aria-label": "Niveles" }, escala.map(function (r) {
      var clases = "pn-camino-paso" + (r.numero === numeroActual ? " actual" : "") + (r.alcanzado ? " alcanzado" : "");
      return el("li", { "class": clases }, [
        el("span", { "class": "pn-camino-nodo", "aria-hidden": "true" }),
        el("div", {}, [
          el("strong", { texto: r.nombre }),
          el("span", { texto: r.desde === 0 ? "Desde el inicio" : "Desde " + r.desde + " ventas" })
        ])
      ]);
    }));
  }

  // Medalla de logro. l: { nombre, valor, meta, porcentaje, desbloqueado }
  function logro(l) {
    return el("div", { "class": "pn-logro" + (l.desbloqueado ? " desbloqueado" : "") }, [
      anillo(l.porcentaje, {
        tamano: 76, grosor: 9,
        centro: l.desbloqueado ? "Hecho" : l.valor + "/" + l.meta,
        clase: "pn-anillo-chico",
        aria: l.nombre + (l.desbloqueado ? ": desbloqueado" : ": " + l.valor + " de " + l.meta)
      }),
      el("div", {}, [
        el("strong", { texto: l.nombre }),
        el("span", { texto: l.desbloqueado ? "Desbloqueado" : "Pendiente: faltan " + (l.meta - l.valor) })
      ])
    ]);
  }

  window.SizygiaGraficas = {
    anillo: anillo,
    lineaAcumulada: lineaAcumulada,
    columnas: columnas,
    barrasHorizontales: barrasHorizontales,
    camino: camino,
    logro: logro
  };
})();

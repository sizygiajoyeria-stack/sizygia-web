#!/usr/bin/env python3
"""Genera las páginas HTML de sizygia.es (v3, estructura de tienda).
Uso: python3 generar.py  -> escribe en ./site"""
import json
from pathlib import Path

SITE = Path(__file__).parent / "site"
TEST = "/test"
WA = "https://wa.me/34638292643"
IG = "https://instagram.com/sizygia_"
MAIL = "sizygia.joyeria@gmail.com"
# Navidad: último día de pedido para que llegue a tiempo (prepararla 24-48 h + Correos 3 a 5 días laborables)
NAVIDAD = "15 de diciembre"
REYES = "22 de diciembre"

# Fotos de ambiente. Antes del 6/12/2026 hay que cambiarlas por /img/... (ver README)
FOTOS = {
    "portada": "/img/portada.jpg",
    "sol": "/img/sol.jpg",
    "tierra": "/img/tierra.jpg",
    "luna": "/img/luna.jpg",
}
INSTAGRAM = ["/img/instagram-%d.jpg" % i for i in range(1, 7)]

CATALOGO = json.loads((SITE / "data" / "catalogo.json").read_text(encoding="utf-8"))["piezas"]
TIPOS = [("pendientes", "Pendientes", "Pendientes"), ("colgantes", "Colgantes", "Colgante"),
         ("pulseras", "Pulseras", "Pulsera"), ("anillos", "Anillos", "Anillo")]


def foto_tipo(tipo):
    for p in CATALOGO:
        if p["tipo"] == tipo:
            return p["imagenes"][0]
    return FOTOS["portada"]


def ico(path, extra=""):
    return f'<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"{extra}>{path}</svg>'


I_MENU = ico('<path d="M4 7h16M4 12h16M4 17h10"/>')
I_BOLSA = ico('<path d="M5 8h14l-1 12H6Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>')
I_CERRAR = ico('<path d="M6 6l12 12M18 6 6 18"/>')
I_IZQ = ico('<path d="M15 5l-7 7 7 7"/>')
I_DER = ico('<path d="M9 5l7 7-7 7"/>')
I_SOL = ico('<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>')
I_TIERRA = ico('<circle cx="12" cy="12" r="8.5"/><path d="M5 9.5c2.5-1.6 5-1.6 7.2 0s4.6 1.6 6.8 0M4.2 14c2.6 1.4 5.2 1.4 7.6 0s4.8-1.4 8 0"/>')
I_LUNA = ico('<path d="M19.5 14.6A8 8 0 1 1 9.4 4.5a6.4 6.4 0 0 0 10.1 10.1Z"/>')
I_ICONO_U = {"sol": I_SOL, "tierra": I_TIERRA, "luna": I_LUNA}
GARANTIAS = [
    (ico('<path d="M12 3c3 3.5 6 6.6 6 10a6 6 0 0 1-12 0c0-3.4 3-6.5 6-10Z"/>'), "No da alergia", "Acero 304L: no se pone verde ni negra"),
    (ico('<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.6"/><circle cx="17.5" cy="17.5" r="1.6"/>'), "Sale en 24-48 h", "3,95 €, gratis desde 2 piezas"),
    (ico('<path d="M4 9h11a5 5 0 0 1 0 10H8"/><path d="M8 5 4 9l4 4"/>'), "30 días", "Para devolverla sin explicaciones"),
    (ico('<path d="M12 3.5 5 6v5.5c0 4.2 3 7.6 7 9 4-1.4 7-4.8 7-9V6Z"/><path d="M9 12l2 2 4-4"/>'), "Pago seguro", "Con tarjeta (Stripe) o en mano"),
]


def garantias_html():
    return "".join(f"<li>{i}<div><strong>{t}</strong><span>{s}</span></div></li>" for i, t, s in GARANTIAS)


UNIVERSOS = {
    "sol": {"nombre": "Sol", "lema": "Para quien brilla aunque no lo busque.", "claves": "Calidez, presencia, acento.",
            "retrato": "Alegre, segura y natural. Rompe el hielo sin proponérselo y hace que la gente se sienta vista.",
            "desc": "Universo Sol: joyas doradas de acero 304L para quien brilla aunque no lo busque.",
            "alt": "Colgante Sol irregular entre sombras de hojas"},
    "tierra": {"nombre": "Tierra", "lema": "Para quien lleva el otoño dentro.", "claves": "Cuerpo, raíz, tiempo lento.",
               "retrato": "Transmite hogar. Escucha antes de hablar y da confianza sin explicarse.",
               "desc": "Universo Tierra: joyas de acero 304L con piedra natural y formas de la naturaleza.",
               "alt": "Colgantes con piedra natural colgados de una rama seca"},
    "luna": {"nombre": "Luna", "lema": "Para las noches que importan.", "claves": "Misterio, intimidad, sofisticación.",
             "retrato": "Observadora e independiente. Se fía de su instinto y dice lo que nadie se atreve a decir.",
             "desc": "Universo Luna: joyas plateadas de acero 304L para las noches que importan.",
             "alt": "Pulsera Escamas de luna y pendientes Gotas de luna sobre seda negra"},
}


def pagina(ruta, titulo, descripcion, cuerpo, universo="", actual="", imagen_og="https://sizygia.es/img/portada.jpg", extra="", noindex=False):
    def a(h, t):
        return f'<a href="{h}"{" aria-current=\"page\"" if h == actual else ""}>{t}</a>'
    nav = (a("/joyas", "Joyas") + a("/sol", "Sol") + a("/tierra", "Tierra") + a("/luna", "Luna")
           + a("/laminas", "Láminas") + a("/para-regalar", "Para regalar") + a("/test", "El test") + a("/como-comprar", "Cómo comprar"))
    uni = f' data-universo="{universo}"' if universo else ""
    html = f"""<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{titulo}</title>
  <meta name="description" content="{descripcion}">
  <meta property="og:title" content="{titulo}">
  <meta property="og:description" content="{descripcion}">
  <meta property="og:image" content="{imagen_og}">
  <meta property="og:type" content="website">
  <meta name="theme-color" content="#fbf8f3">
{'  <meta name="robots" content="noindex, nofollow">\n' if noindex else ''}  <link rel="preload" href="/assets/fonts/jost-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/fonts/cormorant-garamond-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/assets/css/estilos.css">
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/assets/marca/apple-touch-icon.png">
  <script src="/assets/js/tienda.js" defer></script>
</head>
<body{uni}>
  <a class="saltar" href="#contenido">Ir al contenido</a>
  <div class="anuncios" role="region" aria-label="Anuncios">
    <p aria-hidden="false">Envío gratis desde 2 piezas</p>
    <p aria-hidden="true">30 días para devolver, sin explicaciones</p>
    <p aria-hidden="true">Para regalar: envuelta y con nota escrita a mano, gratis</p>
  </div>
  <header class="cabecera">
    <div class="envoltorio fila">
      <button class="icono-btn solo-movil" type="button" data-abre="panel-menu" aria-controls="panel-menu" aria-expanded="false" aria-label="Menú">{I_MENU}</button>
      <a class="logo" href="/" aria-label="Sizygia, inicio"><img src="/assets/marca/logo-marron.svg" alt="Sizygia" width="195" height="99"></a>
      <nav class="nav-escritorio" aria-label="Principal">{nav}</nav>
      <button class="icono-btn bolsa-btn" type="button" data-abre="panel-bolsa" aria-controls="panel-bolsa" aria-expanded="false" data-etiqueta-bolsa aria-label="Bolsa">{I_BOLSA}<span class="contador" data-n="0" aria-hidden="true">0</span></button>
    </div>
  </header>
  <main id="contenido">
{cuerpo}
  </main>
  <footer class="pie">
    <div class="envoltorio">
      <div class="columnas">
        <div><img class="pie-logo" src="/assets/marca/logo-marron.svg" alt="Sizygia" width="195" height="99" loading="lazy"><p class="firma">Joyas seleccionadas una a una, para decir quién eres.</p></div>
        <div><h2>Comprar</h2><ul>
          <li><a href="/joyas">Todas las joyas</a></li>
          <li><a href="/sol">Sol</a></li>
          <li><a href="/tierra">Tierra</a></li>
          <li><a href="/luna">Luna</a></li>
          <li><a href="/laminas">Láminas</a></li>
          <li><a href="{TEST}">¿Qué universo eres?</a></li>
        </ul></div>
        <div><h2>Ayuda</h2><ul>
          <li><a href="/como-comprar">Cómo comprar</a></li>
          <li><a href="/como-comprar#envios">Envíos</a></li>
          <li><a href="/como-comprar#devoluciones">Devoluciones</a></li>
          <li><a href="/material-y-cuidado">Material y cuidado</a></li>
          <li><a href="/sobre">Sobre Sizygia</a></li>
        </ul></div>
        <div><h2>Hablemos</h2><ul>
          <li><a href="{WA}">WhatsApp</a></li>
          <li><a href="{IG}">Instagram @sizygia_</a></li>
          <li><a href="mailto:{MAIL}">{MAIL}</a></li>
        </ul></div>
      </div>
      <div class="legal"><p>© 2026 Sizygia</p><p>Acero inoxidable 304L hipoalergénico</p><p><a href="/legal">Aviso legal, privacidad y condiciones</a></p></div>
    </div>
  </footer>
  <div class="velo" aria-hidden="true"></div>
  <aside class="panel-lateral izquierda" id="panel-menu" role="dialog" aria-modal="true" aria-label="Menú" inert>
    <div class="cab-panel"><h2>Menú</h2><button class="icono-btn" type="button" data-cierra aria-label="Cerrar menú">{I_CERRAR}</button></div>
    <div class="cuerpo">
      <p class="menu-titulo">Universos</p>
      <ul class="menu-lista">
        <li><a href="/sol">{I_SOL}Sol</a></li><li><a href="/tierra">{I_TIERRA}Tierra</a></li><li><a href="/luna">{I_LUNA}Luna</a></li>
      </ul>
      <p class="menu-titulo">Joyas</p>
      <ul class="menu-lista">
        <li><a href="/joyas">Todas las joyas</a></li>
        {"".join(f'<li><a href="/joyas?tipo={s}">{n}</a></li>' for s, n, _ in TIPOS)}
      </ul>
      <p class="menu-titulo">Más</p>
      <ul class="menu-lista">
        <li><a href="/laminas">Láminas</a></li><li><a href="/para-regalar">Para regalar</a></li><li><a href="{TEST}">¿Qué universo eres?</a></li><li><a href="/como-comprar">Cómo comprar</a></li><li><a href="/sobre">Sobre Sizygia</a></li>
      </ul>
    </div>
  </aside>
  <aside class="panel-lateral derecha" id="panel-bolsa" role="dialog" aria-modal="true" aria-label="Tu bolsa" inert>
    <div class="cab-panel"><h2>Tu bolsa</h2><button class="icono-btn" type="button" data-cierra aria-label="Cerrar bolsa">{I_CERRAR}</button></div>
    <div class="cuerpo" data-bolsa-cuerpo></div>
    <div class="pie-panel" data-bolsa-pie hidden>
      <p class="nota-bolsa" data-progreso-texto></p>
      <div class="totales"></div>
      <details class="codigo-bolsa" data-codigo>
        <summary>¿Tienes un código de envío gratis?</summary>
        <div class="codigo-fila">
          <label for="codigo-envio" class="solo-lector">Código de envío gratis</label>
          <input id="codigo-envio" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Tu código" maxlength="14" data-codigo-input>
          <button class="boton boton--contorno" type="button" data-codigo-aplicar>Aplicar</button>
        </div>
        <p class="nota-bolsa" data-codigo-estado role="status" aria-live="polite"></p>
      </details>
      <button class="boton boton--ancho" type="button" data-pagar data-texto="Pagar con tarjeta">Pagar con tarjeta</button>
      <p class="aviso-pago" data-aviso-pago role="alert" hidden></p>
      <p class="nota-bolsa">Pago seguro a través de Stripe. Recibes la confirmación por correo y te enviamos el pedido en 24-48 horas laborables.</p>
      <p class="nota-bolsa"><a data-pedir href="{WA}" target="_blank" rel="noopener">¿Dudas antes de comprar? Escríbenos por WhatsApp</a></p>
    </div>
  </aside>
  <div class="aviso-flotante" role="status" aria-live="polite"></div>
{extra}
</body>
</html>
"""
    destino = SITE / ruta
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(html, encoding="utf-8")


def portada():
    franjas = "".join(f'''<li class="franja franja--{k}">
          <a href="#capitulo-{k}">
            <span class="franja-foto"><img src="{FOTOS[k]}" alt="{u['alt']}" width="900" height="1125"{' fetchpriority="high"' if k == 'sol' else ''}></span>
            <span class="franja-nombre">{u['nombre']}</span>
            <span class="franja-lema">{u['lema']}</span>
          </a>
        </li>''' for k, u in UNIVERSOS.items())
    capitulos = "".join(f'''
    <section class="capitulo capitulo--{k}" id="capitulo-{k}" aria-labelledby="t-{k}">
      <div class="envoltorio capitulo-rejilla">
        <div class="capitulo-texto">
          <h2 id="t-{k}">{u['nombre']}</h2>
          <p class="capitulo-lema">{u['lema']}</p>
          <p class="capitulo-retrato">{u['retrato']}</p>
          <p class="capitulo-claves">{u['claves']}</p>
          <a class="boton boton--contorno" href="/{k}">Todo {u['nombre']}</a>
        </div>
        <ul class="rejilla capitulo-piezas" data-piezas data-universo="{k}" data-limite="3"></ul>
      </div>
    </section>''' for k, u in UNIVERSOS.items())
    mosaico = "".join(f'<a href="{IG}" aria-label="Ver en Instagram"><img src="{src}" alt="" loading="lazy" width="300" height="300"></a>' for src in INSTAGRAM[:4])
    cuerpo = f"""    <section class="portada" aria-labelledby="t-hero">
      <div class="envoltorio">
        <div class="portada-cab">
          <h1 id="t-hero">Elige qué dice de ti.</h1>
          <p>Joyas de acero hipoalergénico, seleccionadas una a una en tres universos.</p>
          <div class="botones"><a class="boton" href="/joyas">Ver las joyas</a><a class="enlace-suave" href="{TEST}">¿No lo tienes claro? Haz el test</a></div>
        </div>
        <ul class="franjas" aria-label="Los tres universos">{franjas}</ul>
      </div>
    </section>
{capitulos}

    <section class="seccion" aria-labelledby="t-ig">
      <div class="envoltorio">
        <div class="seccion-cab"><h2 id="t-ig">Llevadas de verdad</h2><p>Así quedan puestas. Más en <a class="enlace" href="{IG}">@sizygia_</a>.</p></div>
        <div class="mosaico">{mosaico}</div>
      </div>
    </section>

    <section class="seccion" aria-labelledby="t-resenas" data-resenas hidden>
      <div class="envoltorio">
        <div class="seccion-cab"><h2 id="t-resenas">Opiniones</h2><p>Tal como nos llegan, sin editar. Publicadas con permiso de quien las escribe. Quien nos deja su opinión recibe envío gratis en su próxima compra, sea cual sea su valoración.</p></div>
        <div class="resenas-caja">
          <div class="resenas-resumen"></div>
          <div class="resenas-lista">
            <div class="resenas-filtros" role="group" aria-label="Ordenar opiniones"></div>
            <ul class="resenas"></ul>
          </div>
        </div>
      </div>
    </section>

    <section class="seccion seccion--superficie" aria-labelledby="t-pagas">
      <div class="envoltorio">
        <div class="seccion-cab"><h2 id="t-pagas">Lo que pagas, explicado</h2><p>Sin letra pequeña. Esto es lo que hay detrás de cada precio.</p></div>
        <dl class="hechos">
          <div><dt>304L</dt><dd><strong>Acero inoxidable que no da alergia.</strong> No se pone verde ni negra y aguanta el uso diario. <a class="enlace" href="/material-y-cuidado">Material y cuidado</a></dd></div>
          <div><dt>3,95 €</dt><dd><strong>Envío a toda España.</strong> Gratis desde 2 piezas.</dd></div>
          <div><dt>30 días</dt><dd><strong>Para devolverla sin explicaciones.</strong> <a class="enlace" href="/como-comprar#devoluciones">Cómo devolver</a></dd></div>
          <div><dt>Stripe</dt><dd><strong>Pago seguro con tarjeta.</strong> No vemos ni guardamos tus datos. También en mano, en nuestros puestos.</dd></div>
        </dl>
      </div>
    </section>"""
    pagina("index.html", "Sizygia · Joyas de acero hipoalergénico por universo: Sol, Tierra y Luna",
           "Tienda de joyas de acero 304L hipoalergénico, seleccionadas una a una en tres universos: Sol, Tierra y Luna. Envío gratis desde 2 piezas.",
           cuerpo)


def chips(base, actual_tipo_url=True):
    out = f'<ul class="chips"><li><a href="{base}" data-chip="">Todas</a></li>'
    out += "".join(f'<li><a href="{base}?tipo={s}" data-chip="{s}">{n}</a></li>' for s, n, _ in TIPOS)
    return out + "</ul>"


def joyas():
    cuerpo = f"""    <div class="envoltorio">
      <nav class="migas" aria-label="Estás en"><a href="/">Inicio</a> / Joyas</nav>
      <div class="cab-categoria"><h1 data-titulo-tipo>Todas las joyas</h1><p class="lema">Acero 304L hipoalergénico. Elige por pieza o por universo.</p></div>
      {chips("/joyas")}
      <p class="recuento" data-recuento="lista"></p>
      <ul class="rejilla" id="lista" data-piezas data-tipo-url></ul>
    </div>
    <section class="bloque" aria-labelledby="t-uni2">
      <div class="envoltorio">
        <div class="cab-bloque"><h2 id="t-uni2">O elige por universo</h2></div>
        <div class="triptico">{"".join(f'<a href="/{k}"><img src="{FOTOS[k]}" alt="{u["alt"]}" loading="lazy" width="900" height="1260"><span class="texto-t"><span class="nombre-u">{u["nombre"]}</span><span class="lema-u">{u["lema"]}</span></span></a>' for k, u in UNIVERSOS.items())}</div>
      </div>
    </section>"""
    pagina("joyas.html", "Todas las joyas · Sizygia", "Pendientes, colgantes, pulseras y anillos de acero 304L hipoalergénico. Envío gratis desde 2 piezas.", cuerpo, actual="/joyas")


def universo(k):
    u = UNIVERSOS[k]
    otros = "".join(f'<a href="/{o}"><img src="{FOTOS[o]}" alt="{UNIVERSOS[o]["alt"]}" loading="lazy" width="900" height="1260"><span class="texto-t"><span class="nombre-u">{UNIVERSOS[o]["nombre"]}</span><span class="lema-u">{UNIVERSOS[o]["lema"]}</span></span></a>' for o in UNIVERSOS if o != k)
    cuerpo = f"""    <section class="cab-universo">
      <div class="envoltorio">
        <div class="texto-u">
          <nav class="migas" aria-label="Estás en"><a href="/">Inicio</a> / <a href="/joyas">Joyas</a> / {u['nombre']}</nav>
          <h1>{u['nombre']}</h1>
          <p class="lema">{u['lema']} {u['claves']}</p>
          <p class="retrato">{u['retrato']}</p>
        </div>
        <div class="foto-u"><img src="{FOTOS[k]}" alt="{u['alt']}" width="900" height="1125" fetchpriority="high"></div>
      </div>
    </section>
    <div class="envoltorio listado">
      {chips("/" + k)}
      <p class="recuento" data-recuento="lista"></p>
      <ul class="rejilla" id="lista" data-piezas data-universo="{k}" data-tipo-url></ul>
    </div>
    <section class="bloque" aria-labelledby="t-otros">
      <div class="envoltorio">
        <div class="cab-bloque"><div><h2 id="t-otros">¿No eres {u['nombre']}?</h2><p>Mira los otros universos o <a class="enlace" href="{TEST}">haz el test</a>.</p></div></div>
        <div class="triptico triptico--dos">{otros}</div>
      </div>
    </section>"""
    pagina(f"{k}.html", f"Universo {u['nombre']} · Sizygia", u["desc"], cuerpo, universo=k, actual=f"/{k}", imagen_og="https://sizygia.es" + FOTOS[k])


def pieza():
    cuerpo = f"""    <div class="envoltorio">
      <nav class="migas" aria-label="Estás en"><a href="/">Inicio</a> / <a href="/joyas" data-miga-universo>Joyas</a> / <span data-miga-pieza>Pieza</span></nav>
      <div class="ficha" id="ficha"><p>Cargando la pieza…</p></div>
    </div>
    <section class="seccion" id="opiniones" aria-labelledby="t-resenas-pieza" data-resenas data-resenas-pieza hidden>
      <div class="envoltorio">
        <div class="seccion-cab"><h2 id="t-resenas-pieza">Opiniones de esta pieza</h2><p>Tal como nos llegan, sin editar. Publicadas con permiso de quien las escribe. Quien nos deja su opinión recibe envío gratis en su próxima compra, sea cual sea su valoración.</p></div>
        <div class="resenas-caja">
          <div class="resenas-resumen"></div>
          <div class="resenas-lista">
            <div class="resenas-filtros" role="group" aria-label="Ordenar opiniones"></div>
            <ul class="resenas"></ul>
          </div>
        </div>
      </div>
    </section>
    <section class="bloque bloque--surface" data-carril aria-labelledby="t-relacionadas">
      <div class="envoltorio">
        <div class="cab-bloque"><h2 id="t-relacionadas">Del mismo universo</h2>
          <div class="flechas"><button type="button" data-mover="-1" aria-label="Anteriores">{I_IZQ}</button><button type="button" data-mover="1" aria-label="Siguientes">{I_DER}</button></div></div>
        <ul class="carril" data-piezas data-relacionadas></ul>
      </div>
    </section>
    <div class="barra-movil"><span data-barra-precio></span><button class="boton" type="button">Añadir a la bolsa</button></div>"""
    extra = f'  <template id="plantilla-garantias"><ul class="garantias">{garantias_html()}</ul></template>'
    pagina("pieza.html", "Pieza · Sizygia", "Joya de acero 304L hipoalergénico seleccionada por Sizygia.", cuerpo, extra=extra)


PASOS = """        <ol class="pasos">
          <li><h3>Elige tu pieza</h3><p>Por universo, o porque te ha mirado ella a ti. Si dudas, haz el test.</p></li>
          <li><h3>Añádela a la bolsa</h3><p>Puedes juntar varias piezas: desde 2 el envío es gratis.</p></li>
          <li><h3>Paga con tarjeta</h3><p>Desde la bolsa, en un pago seguro de Stripe. Ves el total con el envío antes de pagar y te llega la confirmación por correo.</p></li>
          <li><h3>Te llega a casa</h3><p>La preparamos en 1 o 2 días laborables y llega en 3 a 5 días más, con seguimiento.</p></li>
        </ol>"""


def como_comprar():
    cuerpo = f"""    <div class="texto">
      <section class="seccion">
        <div class="contenedor">
          <h1>Cómo comprar</h1>
          <p>Sin registro y sin contraseñas: llenas la bolsa, pagas con tarjeta y te la enviamos.</p>
{PASOS}
        </div>
      </section>
      <section class="seccion" id="pago">
        <div class="contenedor">
          <h2>Pago</h2>
          <ul>
            <li><strong>Con tarjeta en la web:</strong> pulsa «Pagar con tarjeta» en la bolsa, o «Comprar ahora con tarjeta» en la ficha de una pieza. El pago lo gestiona Stripe: no vemos ni guardamos los datos de tu tarjeta.</li>
            <li><strong>Si tienes dudas antes de comprar:</strong> escríbenos por WhatsApp y te respondemos en menos de 24 horas.</li>
            <li><strong>En nuestros mercados y pop-ups:</strong> con tarjeta o en efectivo.</li>
          </ul>
          <p>Los precios incluyen IVA.</p>
        </div>
      </section>
      <section class="seccion" id="envios">
        <div class="contenedor">
          <h2>Envíos</h2>
          <ul>
            <li>Enviamos a toda España: península, Baleares, Canarias, Ceuta y Melilla.</li>
            <li><strong>3,95 €</strong> por pedido. <strong>Gratis desde 2 piezas.</strong></li>
            <li>Preparamos el pedido en 24-48 horas laborables y Correos tarda de 3 a 5 días laborables más.</li>
            <li><strong>Navidad:</strong> para que llegue antes de Nochebuena, pide antes del {NAVIDAD}. Para Reyes, antes del {REYES}.</li>
            <li><strong>Si es un regalo,</strong> va envuelto, con una nota escrita a mano y sin precio dentro. Gratis. <a href="/para-regalar">Cómo funciona</a></li>
            <li>Te mandamos el número de seguimiento en cuanto sale.</li>
          </ul>
        </div>
      </section>
      <section class="seccion" id="devoluciones">
        <div class="contenedor">
          <h2>Devoluciones</h2>
          <ul>
            <li>Tienes <strong>30 días</strong> desde que la recibes para devolverla, sin dar explicaciones.</li>
            <li>Escríbenos por WhatsApp o a <a href="mailto:{MAIL}">{MAIL}</a> y te decimos cómo enviarla.</li>
            <li>La pieza tiene que volver sin usar y en su embalaje.</li>
            <li>El envío de vuelta lo pagas tú, salvo que la pieza llegue defectuosa o nos hayamos equivocado: entonces lo pagamos nosotros.</li>
            <li>Te devolvemos el dinero por el mismo medio de pago en un máximo de 14 días desde que nos avisas, una vez recibida la pieza.</li>
          </ul>
        </div>
      </section>
      <section class="seccion fondo-lino" id="preguntas">
        <div class="contenedor">
          <h2>Preguntas frecuentes</h2>
          <h3>¿Qué significan Sol, Tierra y Luna?</h3>
          <p>No son colecciones decorativas: son tres formas de ser. Sol es calidez y presencia; Tierra, raíz y tiempo lento; Luna, misterio e intimidad. No eliges un diseño: eliges qué dice de ti. Si dudas, <a href="{TEST}">haz el test</a>.</p>
          <h3>¿De qué están hechas las piezas?</h3>
          <p>De acero inoxidable 304L. No da alergia, no se pone verde ni negra y aguanta el uso diario. <a href="/material-y-cuidado">Más sobre el material</a>.</p>
          <h3>¿Puedo llevarlas en la ducha, el mar o la piscina?</h3>
          <p>Aguantan el agua del día a día, como lavarte las manos o la lluvia. En cinco meses llevándolas, el dorado no ha perdido color. Aun así, para que dure más, quítatelas para la ducha, la piscina y el mar.</p>
          <h3>¿Hacéis envíos fuera de España?</h3>
          <p>De momento, no.</p>
          <h3>¿Diseñáis vosotros las joyas?</h3>
          <p>No. Las seleccionamos de proveedores: buscamos cada pieza y solo se queda si encaja con uno de los tres universos y está hecha en acero 304L. Puede que veas piezas parecidas en otras tiendas. <a href="/sobre#como-elegimos">Cómo elegimos</a>.</p>
        </div>
      </section>
      <section class="seccion" id="contacto">
        <div class="contenedor">
          <h2>Contacto</h2>
          <p>Respondemos en menos de 24 horas.</p>
          <div class="botones">
            <a class="boton" href="{WA}">Escríbenos por WhatsApp</a>
            <a class="boton boton--contorno" href="{IG}">Instagram</a>
            <a class="boton boton--contorno" href="mailto:{MAIL}">Correo</a>
          </div>
        </div>
      </section>
    </div>"""
    pagina("como-comprar.html", "Cómo comprar · Sizygia",
           "Cómo comprar en Sizygia: pago seguro con tarjeta, envío a España por 3,95 € (gratis desde 2 piezas) y 30 días para devolver.",
           cuerpo, actual="/como-comprar")


def material():
    cuerpo = """    <div class="texto">
      <section class="seccion">
        <div class="contenedor">
          <h1>Material y cuidado</h1>
          <p>Todas nuestras piezas son de <strong>acero inoxidable 304L</strong>. Lo elegimos por tres razones:</p>
          <ul>
            <li><strong>Es hipoalergénico.</strong> Apto para pieles sensibles.</li>
            <li><strong>No se pone verde ni negra.</strong> No se oscurece como la plata. En cinco meses llevándolas, el dorado no ha perdido color.</li>
            <li><strong>Dura.</strong> Apenas se raya y aguanta el uso diario.</li>
          </ul>
          <p class="destacado">Por eso cuesta algo más que la bisutería de aleación y bastante menos que la plata. Es el precio de una joya pensada para llevarse, no para guardarse.</p>
        </div>
      </section>
      <section class="seccion">
        <div class="contenedor">
          <h2>Cómo cuidarla</h2>
          <h3>Limpieza de siempre</h3>
          <ol>
            <li>Agua tibia con unas gotas de jabón neutro.</li>
            <li>Déjala 5 a 10 minutos.</li>
            <li>Frota con un paño suave, o con un cepillo de cerdas blandas en los eslabones.</li>
            <li>Aclara con agua limpia.</li>
            <li>Sécala enseguida con un paño de microfibra: si se seca al aire, quedan marcas.</li>
          </ol>
          <h3>Si ha perdido brillo</h3>
          <p><strong>Vinagre blanco:</strong> una parte por tres de agua tibia, con un paño suave, y aclara bien. <strong>Bicarbonato:</strong> una pasta con unas gotas de agua sobre la zona, unos minutos, y aclara. Sécala siempre al terminar.</p>
          <h3>Qué evitar</h3>
          <ul>
            <li>Lejía, productos abrasivos y estropajos metálicos.</li>
            <li>La ducha, el cloro y el agua salada: quítatela antes. Así el dorado dura más.</li>
            <li>Perfume y cremas directamente sobre la pieza: póntelos primero y espera unos minutos.</li>
          </ul>
          <h3>Cómo guardarla</h3>
          <p>Cada pieza por separado, en su bolsa o estuche. Sueltas y juntas es como aparecen los arañazos.</p>
          <p>Y la regla de oro: cuanto más la uses, mejor. Está hecha para acompañarte, no para quedarse en un cajón.</p>
        </div>
      </section>
    </div>"""
    pagina("material-y-cuidado.html", "Material y cuidado · Sizygia",
           "Por qué usamos acero inoxidable 304L y cómo limpiar y cuidar tus joyas para que duren años.", cuerpo)


def sobre():
    cuerpo = f"""    <div class="texto">
      <section class="seccion">
        <div class="contenedor">
          <h1>Sobre Sizygia</h1>
          <p>En astronomía, una sizigia es el momento exacto en que tres cuerpos celestes se alinean: el Sol, la Tierra y la Luna en una misma línea. Pasa con cada luna llena y cada luna nueva. Cuando la alineación es perfecta, hay eclipse.</p>
          <p>Nos quedamos con la palabra porque describe lo que queríamos: tres elementos distintos que, alineados, forman algo con sentido. Y porque una sizigia solo se ve mirando hacia arriba, no a una pantalla.</p>
        </div>
      </section>
      <section class="seccion fondo-lino">
        <div class="contenedor">
          <h2 id="como-elegimos">Qué hacemos: seleccionar, no fabricar</h2>
          <p><strong>No fabricamos ni diseñamos las joyas.</strong> Las compramos a proveedores y las elegimos una a una. Puede que veas piezas parecidas en otras tiendas: no lo escondemos. Lo que hacemos nosotros es elegir.</p>
          <p>Elegimos según lo que transmite cada universo:</p>
          <ul>
            <li><strong>Sol:</strong> formas irregulares y finas.</li>
            <li><strong>Luna:</strong> joyas con textura.</li>
            <li><strong>Tierra:</strong> piezas sencillas que recuerdan a la naturaleza: hojas, flores, árboles, semillas, piedras.</li>
          </ul>
          <p>Y todas tienen que ser de acero inoxidable 304L. La que no cumple las dos cosas, no entra.</p>
          <p>Sol, Tierra y Luna no son colecciones de temporada, son tres formas de ser. Por eso no sacamos novedades cada semana ni perseguimos tendencias: preferimos pocas piezas que duren.</p>
        </div>
      </section>
      <section class="seccion">
        <div class="contenedor">
          <h2>Quiénes somos</h2>
          <p>Somos Alba y Fer. Empezamos Sizygia en 2026 juntando lo que mejor se nos da: a Alba, las joyas y la comunicación; a Fer, la parte creativa. A los dos nos tira la astronomía.</p>
          <p>Nos encontrarás en <a href="{IG}">Instagram</a> y en los mercados y pop-ups donde montamos mesa.</p>
        </div>
      </section>
    </div>"""
    pagina("sobre.html", "Sobre Sizygia", "Qué es una sizigia, por qué seleccionamos las joyas una a una y quiénes estamos detrás.",
           cuerpo, actual="/sobre")


def legal():
    cuerpo = f"""    <div class="texto">
      <section class="seccion">
        <div class="contenedor">
          <h1>Aviso legal, privacidad y condiciones</h1>
          <p>Última actualización: noviembre de 2026.</p>
        </div>
      </section>
      <section class="seccion" id="aviso-legal">
        <div class="contenedor">
          <h2>Aviso legal</h2>
          <p>Este sitio web, sizygia.es, pertenece a <strong>Fernando de la Sota Escriche</strong>, que vende joyas con el nombre comercial Sizygia.</p>
          <ul>
            <li>NIF: 50577203L</li>
            <li>Domicilio: C/ Modistas, 18, 28037 Madrid</li>
            <li>Correo electrónico: <a href="mailto:{MAIL}">{MAIL}</a></li>
          </ul>
          <p>Los textos, fotografías y elementos gráficos de este sitio pertenecen a Sizygia o se usan con permiso de sus autores. No pueden copiarse sin autorización.</p>
        </div>
      </section>
      <section class="seccion" id="privacidad">
        <div class="contenedor">
          <h2>Privacidad</h2>
          <p><strong>Esta web no usa cookies</strong> ni formularios. Para contar visitas usamos Cloudflare Web Analytics, que no instala cookies ni sigue a las personas entre sitios.</p>
          <p>Si nos escribes por WhatsApp, Instagram o correo, o nos compras, usamos tu nombre, contacto y dirección solo para atenderte, enviarte el pedido y cumplir nuestras obligaciones legales y fiscales. Los pagos con tarjeta los gestiona Stripe: no vemos ni guardamos los datos de la tarjeta.</p>
          <p>Responsable: Fernando de la Sota Escriche ({MAIL}). Base legal: la compra o tu consulta, y el cumplimiento de obligaciones legales. Guardamos los datos el tiempo que exige la ley y solo los compartimos con la empresa de transporte y la plataforma de pago para completar tu pedido.</p>
          <p>Puedes pedirnos ver tus datos, corregirlos, borrarlos u oponerte a su uso escribiendo a {MAIL}. Si crees que no los tratamos bien, puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).</p>
        </div>
      </section>
      <section class="seccion" id="condiciones">
        <div class="contenedor">
          <h2>Condiciones de venta</h2>
          <ul>
            <li>Los precios están en euros e incluyen IVA. El envío cuesta 3,95 € por pedido y es gratis desde 2 piezas.</li>
            <li>Enviamos solo a España: 1 o 2 días laborables de preparación y 3 a 5 días laborables de entrega.</li>
            <li>La compra se cierra cuando completas el pago y te llega la confirmación por correo.</li>
            <li><strong>Devoluciones:</strong> tienes 30 días naturales desde la entrega para devolver la pieza sin dar explicaciones (más de los 14 días que exige la ley). El envío de vuelta lo pagas tú, salvo defecto o error nuestro. Te devolvemos el dinero por el mismo medio de pago en un máximo de 14 días desde que nos avisas, una vez recibida la pieza.</li>
            <li><strong>Garantía:</strong> si una pieza tiene un defecto de origen, tienes la garantía que marca la ley de consumo.</li>
            <li>Para cualquier reclamación: {MAIL}.</li>
          </ul>
        </div>
      </section>
    </div>"""
    pagina("legal.html", "Aviso legal, privacidad y condiciones · Sizygia",
           "Aviso legal, política de privacidad y condiciones de venta de Sizygia.", cuerpo)


def test():
    reparto = "".join(f'<div class="reparto-fila" data-reparto="{k}"><span>{u["nombre"]}</span><output>0 %</output><span class="pista" aria-hidden="true"><span class="lleno"></span></span></div>' for k, u in UNIVERSOS.items())
    cuerpo = f"""    <section class="test" data-test aria-live="polite">
      <div class="envoltorio">
        <div class="test-paso test-intro" data-paso="intro">
          <h1 data-foco>¿Qué universo eres?</h1>
          <p class="test-entradilla">Siete preguntas, dos minutos. Al final sabrás si eres Sol, Tierra o Luna, y qué piezas van contigo.</p>
          <ul class="test-universos" aria-label="Los tres universos">
            <li class="u-sol"><span>Sol</span><em>{UNIVERSOS['sol']['claves']}</em></li>
            <li class="u-tierra"><span>Tierra</span><em>{UNIVERSOS['tierra']['claves']}</em></li>
            <li class="u-luna"><span>Luna</span><em>{UNIVERSOS['luna']['claves']}</em></li>
          </ul>
          <button class="boton" type="button" data-empezar>Empezar el test</button>
          <p class="test-nota">No pedimos ningún dato. Tu resultado se queda en tu pantalla.</p>
        </div>
        <div class="test-paso test-pregunta" data-paso="pregunta" hidden>
          <div class="test-progreso"><span data-progreso>Pregunta 1 de 7</span><span class="pista" aria-hidden="true"><span class="lleno" data-barra></span></span></div>
          <p class="test-tema" data-tema></p>
          <h2 data-foco data-enunciado></h2>
          <div class="test-opciones" data-opciones></div>
          <button class="enlace-atras" type="button" data-atras hidden>Volver a la pregunta anterior</button>
        </div>
        <div class="test-paso test-resultado" data-paso="resultado" hidden>
          <div class="test-tarjeta">
            <p class="test-soy">Tu universo es</p>
            <h2 class="test-nombre" data-foco data-nombre></h2>
            <p class="test-frase" data-frase></p>
            <p class="test-texto" data-texto></p>
            <div class="reparto" aria-label="Tu reparto entre los tres universos">{reparto}</div>
          </div>
          <div class="test-acciones">
            <a class="boton" data-ver href="/joyas">Ver el universo</a>
            <button class="boton boton--contorno" type="button" data-compartir>Compartir mi resultado</button>
            <button class="boton boton--contorno" type="button" data-descargar>Descargar imagen para historias</button>
            <p class="aviso-test" data-aviso-compartir role="status" hidden></p>
            <button class="enlace-atras" type="button" data-repetir>Repetir el test</button>
          </div>
          <div class="test-piezas">
            <h3>Piezas para ti</h3>
            <p data-piezas-texto></p>
            <ul class="rejilla" data-piezas data-limite="4" data-universo=""></ul>
          </div>
        </div>
      </div>
    </section>"""
    pagina("test.html", "¿Qué universo eres? Test de Sizygia",
           "Siete preguntas para saber si eres Sol, Tierra o Luna y qué joyas de Sizygia van contigo.",
           cuerpo, actual="/test", extra='<script src="/assets/js/test.js" defer></script>')


def pedido_confirmado():
    cuerpo = f"""    <div class="texto" data-vaciar-bolsa><section class="seccion">
      <div class="contenedor">
        <h1>Pedido confirmado</h1>
        <p>Gracias por tu compra. Te hemos enviado el recibo por correo.</p>
        <ul>
          <li>Preparamos tu pedido en 1 o 2 días laborables.</li>
          <li>Cuando salga, te mandamos el número de seguimiento.</li>
          <li>Llega en 3 a 5 días laborables más.</li>
        </ul>
        <p>Si quieres cambiar algo del pedido, escríbenos cuanto antes por <a href="{WA}">WhatsApp</a> o a <a href="mailto:{MAIL}">{MAIL}</a>.</p>
        <div class="botones">
          <a class="boton" href="/joyas">Seguir viendo joyas</a>
          <a class="boton boton--contorno" href="{IG}">Síguenos en Instagram</a>
        </div>
      </div>
    </section></div>"""
    pagina("pedido-confirmado.html", "Pedido confirmado · Sizygia", "Tu pedido en Sizygia está confirmado.", cuerpo)


def error404():
    cuerpo = """    <div class="texto"><section class="seccion">
      <div class="contenedor">
        <h1>Esta página no existe</h1>
        <p>Puede que el enlace sea antiguo. Las joyas siguen aquí:</p>
        <div class="botones">
          <a class="boton" href="/">Ir a la portada</a>
          <a class="boton boton--contorno" href="/sol">Sol</a>
          <a class="boton boton--contorno" href="/tierra">Tierra</a>
          <a class="boton boton--contorno" href="/luna">Luna</a>
        </div>
      </div>
    </section></div>"""
    pagina("404.html", "Página no encontrada · Sizygia", "Esta página no existe.", cuerpo)


def para_regalar():
    cuerpo = f"""    <section class="portada portada--regalo" aria-labelledby="t-regalo">
      <div class="envoltorio">
        <div class="portada-cab">
          <h1 id="t-regalo">Para regalar.</h1>
          <p>Va envuelta, con una nota escrita a mano y sin precio dentro. Sin coste extra.</p>
          <div class="botones"><a class="boton" href="#hasta-15">Ver ideas</a><a class="enlace-suave" href="{TEST}">¿No sabes cuál? Haz el test pensando en ella</a></div>
        </div>
      </div>
    </section>

    <section class="seccion seccion--superficie" aria-labelledby="t-fechas">
      <div class="envoltorio">
        <div class="seccion-cab"><h2 id="t-fechas">Para que llegue a tiempo</h2><p>La preparamos en 24-48 horas laborables y Correos tarda de 3 a 5 días laborables más.</p></div>
        <dl class="hechos">
          <div><dt>{NAVIDAD.split(" ")[0]} dic</dt><dd><strong>Nochebuena.</strong> Pide antes del {NAVIDAD} para tenerla el 24.</dd></div>
          <div><dt>{REYES.split(" ")[0]} dic</dt><dd><strong>Reyes.</strong> Pide antes del {REYES} para tenerla el 5 de enero.</dd></div>
          <div><dt>Nota</dt><dd><strong>Escrita a mano.</strong> Al pagar, escribe el mensaje en «Nota de regalo». Si la envías directamente, pon la dirección de quien la recibe.</dd></div>
          <div><dt>30 días</dt><dd><strong>Si no acierta,</strong> tiene 30 días para devolverla. <a class="enlace" href="/como-comprar#devoluciones">Cómo devolver</a></dd></div>
        </dl>
      </div>
    </section>

    <section class="seccion" aria-labelledby="t-hasta-15" id="hasta-15">
      <div class="envoltorio">
        <div class="seccion-cab"><h2 id="t-hasta-15">Menos de 15 €</h2><p>Un detalle que se lleva todos los días.</p></div>
        <ul class="rejilla" data-piezas data-precio-max="15"></ul>
      </div>
    </section>

    <section class="seccion" aria-labelledby="t-15-25">
      <div class="envoltorio">
        <div class="seccion-cab"><h2 id="t-15-25">De 15 a 25 €</h2><p>Con envío gratis si eliges dos piezas.</p></div>
        <ul class="rejilla" data-piezas data-precio-min="15" data-precio-max="25"></ul>
      </div>
    </section>

    <section class="seccion" aria-labelledby="t-lam-regalo">
      <div class="envoltorio">
        <div class="seccion-cab"><h2 id="t-lam-regalo">Y para acompañarla, una lámina</h2><p>Dibujadas por nosotros, en A5. Una por 4,50 € o las tres por 12 €, y con una joya en la bolsa cuentan para el envío gratis.</p></div>
        <p><a class="boton boton--contorno" href="/laminas">Ver las láminas</a></p>
      </div>
    </section>

    <section class="seccion seccion--superficie" aria-labelledby="t-segun">
      <div class="envoltorio">
        <div class="seccion-cab"><h2 id="t-segun">O regala según cómo es</h2><p>No elijas un diseño: elige qué dice de ella.</p></div>
        <div class="triptico">{"".join(f'<a href="/{k}"><img src="{FOTOS[k]}" alt="{u["alt"]}" loading="lazy" width="900" height="1260"><span class="texto-t"><span class="nombre-u">{u["nombre"]}</span><span class="lema-u">{u["lema"]}</span></span></a>' for k, u in UNIVERSOS.items())}</div>
      </div>
    </section>"""
    pagina("para-regalar.html", "Para regalar · Sizygia",
           f"Joyas de acero 304L para regalar: envueltas, con nota escrita a mano y sin precio dentro, gratis. Para Nochebuena, pide antes del {NAVIDAD}.",
           cuerpo, actual="/para-regalar")

def laminas():
    cuerpo = """    <div class="envoltorio">
      <nav class="migas" aria-label="Estás en"><a href="/">Inicio</a> / Láminas</nav>
      <div class="cab-categoria">
        <h1>Láminas</h1>
        <p class="lema">Las joyas las elegimos; las láminas las dibujamos nosotros.</p>
      </div>
      <div class="precios-laminas">
        <ul aria-label="Precios">
          <li><strong>4,50 €</strong> una lámina</li>
          <li><strong>8 €</strong> dos láminas</li>
          <li><strong>12 €</strong> las tres</li>
        </ul>
        <p>Mézclalas como quieras: el precio se ajusta solo en la bolsa.</p>
        <button class="boton" type="button" data-laminas-todas>Añadir las tres por 12 €</button>
      </div>
      <ul class="rejilla rejilla--laminas" data-laminas></ul>
    </div>
    <section class="seccion seccion--superficie" aria-labelledby="t-papel">
      <div class="envoltorio dos-columnas-lam">
        <img src="/img/laminas-las-tres.jpg" alt="Las tres láminas impresas sobre una mesa: café con sombra, tendedero y azulejos con aceitunas" width="1400" height="788" loading="lazy">
        <div>
          <h2 id="t-papel">Así son en papel</h2>
          <p>Ilustraciones de <a class="enlace" href="https://www.instagram.com/ictum_/" target="_blank" rel="noopener">@ictum_</a>, nuestra cuenta de dibujo, impresas en A5 (14,8 × 21 cm) en papel con textura.</p>
          <p>Van en sobre rígido para que lleguen planas. Si en la bolsa hay alguna joya, cuentan como pieza para el envío gratis.</p>
          <p>Son las mismas que llevamos al Rastro.</p>
        </div>
      </div>
    </section>"""
    pagina("laminas.html", "Láminas ilustradas A5 · Sizygia",
           "Láminas A5 dibujadas por nosotros: tendedero, café con sombra y azulejos con aceitunas. Una por 4,50 €, dos por 8 €, las tres por 12 €.",
           cuerpo, actual="/laminas", imagen_og="https://sizygia.es/img/laminas-las-tres.jpg")


def opinar():
    estrellas = "".join(
        f'<input type="radio" name="estrellas" id="e{n}" value="{n}" required><label for="e{n}" title="{n} de 5">'
        f'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5l2.6 5.5 6 .8-4.4 4.1 1.1 5.9L10 14.9l-5.3 2.9 1.1-5.9L1.4 7.8l6-.8z"/></svg>'
        f'<span class="solo-lector">{n} {"estrella" if n == 1 else "estrellas"}</span></label>'
        for n in range(5, 0, -1))
    cuerpo = f"""    <section class="seccion opinar" aria-labelledby="t-opinar">
      <div class="envoltorio estrecho">
        <h1 id="t-opinar">Cuéntanos qué tal tu joya</h1>
        <p class="lema">Tu opinión ayuda a otras personas a elegir. Te llevará un minuto y, como agradecimiento, te damos envío gratis en tu próxima compra, valores lo que valores.</p>
        <form class="form-opinar" data-opinar novalidate>
          <fieldset class="campo campo-piezas" data-campo-piezas>
            <legend>¿Qué piezas tienes? <span class="opcional">(marca todas de las que quieras hablar)</span></legend>
            <div class="piezas-elegir" data-piezas-elegir><p class="ayuda">Cargando las piezas…</p></div>
          </fieldset>
          <fieldset class="campo campo-estrellas">
            <legend>¿Cuántas estrellas le das?</legend>
            <div class="estrellas-elegir">{estrellas}</div>
          </fieldset>
          <div class="campo">
            <label for="texto">Tu reseña</label>
            <textarea id="texto" name="texto" rows="6" required minlength="10" maxlength="3000" placeholder="Qué te gustó, cómo la llevas, qué te dicen cuando la ves puesta…"></textarea>
          </div>
          <div class="campo">
            <span class="etiqueta-campo" id="t-fotos">Fotos con tus joyas <span class="opcional">(opcional, hasta 3)</span></span>
            <span class="subir-fotos"><span class="boton boton--contorno" aria-hidden="true">Añadir fotos</span><input id="fotos" name="fotos" type="file" accept="image/*" multiple data-fotos aria-labelledby="t-fotos"></span>
            <ul class="fotos-previas" data-fotos-previas></ul>
            <p class="ayuda">Son lo que más confianza da a quien todavía no nos conoce.</p>
          </div>
          <div class="campo">
            <label for="correo">Correo con el que hiciste la compra</label>
            <input id="correo" name="correo" type="email" autocomplete="email" required>
            <p class="ayuda">En la reseña solo se verán las primeras letras (por ejemplo, sar***@gmail.com) para que se vea que es una compra real.</p>
          </div>
          <div class="campo">
            <label for="nombre">Tu nombre <span class="opcional">(no se publica)</span></label>
            <input id="nombre" name="nombre" type="text" autocomplete="given-name" required maxlength="80">
          </div>
          <div class="campo-oculto" aria-hidden="true"><label for="web">No rellenes este campo</label><input id="web" name="web" type="text" tabindex="-1" autocomplete="off"></div>
          <label class="permiso"><input type="checkbox" name="permiso" value="si" required> Doy permiso a Sizygia para publicar mi reseña, mis fotos y las primeras letras de mi correo en sizygia.es y en Instagram.</label>
          <p class="aviso-form" role="alert" data-aviso-form hidden></p>
          <button class="boton boton--ancho" type="submit">Enviar reseña</button>
          <p class="ayuda">Revisamos cada reseña antes de publicarla, sin cambiar lo que escribes. <a href="/legal">Privacidad</a></p>
        </form>
        <div class="opinar-gracias" data-opinar-gracias hidden tabindex="-1">
          <h2>Gracias por tu opinión</h2>
          <p>La revisaremos y la publicaremos en unos días, tal como la has escrito.</p>
          <div class="regalo-codigo" data-codigo-gracias hidden>
            <p>Guarda este código: tu próximo envío corre de nuestra cuenta.</p>
            <p class="codigo-grande"><span data-codigo-texto></span></p>
            <button class="boton boton--contorno" type="button" data-copiar-codigo>Copiar código</button>
            <p class="ayuda" data-codigo-detalle></p>
          </div>
          <p class="ayuda" data-codigo-ya hidden>Ya te dimos tu código de envío gratis con una opinión anterior: es uno por persona.</p>
          <a class="boton boton--ancho" href="/joyas">Ver las joyas</a>
        </div>
      </div>
    </section>"""
    pagina("opinar.html", "Cuéntanos qué tal tu joya · Sizygia", "Deja tu reseña de una joya Sizygia.",
           cuerpo, extra='<script src="/assets/js/opinar.js" defer></script>', noindex=True)


def resenas_pendientes():
    cuerpo = """    <section class="seccion panel-resenas">
      <div class="envoltorio">
        <h1>Reseñas pendientes</h1>
        <form class="form-clave" data-clave>
          <label for="clave">Clave del panel</label>
          <input id="clave" type="password" autocomplete="current-password" required>
          <button class="boton" type="submit">Entrar</button>
          <p class="aviso-form" role="alert" data-aviso-clave hidden></p>
        </form>
        <div data-panel hidden>
          <p class="ayuda">Comprueba que es una compra real antes de marcar «Compra verificada». El nombre y el correo completos se borran al publicar o rechazar.</p>
          <h2>Pendientes</h2>
          <ul class="lista-panel" data-pendientes></ul>
          <h2>Publicadas desde este panel</h2>
          <ul class="lista-panel" data-publicadas></ul>
        </div>
      </div>
    </section>"""
    pagina("resenas-pendientes.html", "Reseñas pendientes · Sizygia", "Panel privado.", cuerpo,
           extra='<script src="/assets/js/panel-resenas.js" defer></script>', noindex=True)


def afiliadas():
    cuerpo = """    <section class="seccion panel-resenas panel-afiliadas">
      <div class="envoltorio">
        <h1>Afiliadas</h1>
        <form class="form-clave" data-clave>
          <label for="clave">Clave del panel</label>
          <input id="clave" type="password" autocomplete="current-password" required>
          <button class="boton" type="submit">Entrar</button>
          <p class="aviso-form" role="alert" data-aviso-clave hidden></p>
        </form>
        <div data-panel hidden>
          <p class="ayuda">Visitas que llegan por el enlace de cada colaboradora (una por navegador y día) y pedidos pagados en la web con su código. La base de la comisión es lo pagado por productos, sin envío. Las ventas por Instagram o WhatsApp no salen aquí: se apuntan a mano.</p>
          <div data-afiliadas></div>
        </div>
      </div>
    </section>"""
    pagina("afiliadas.html", "Afiliadas · Sizygia", "Panel privado.", cuerpo,
           extra='<script src="/assets/js/panel-afiliadas.js" defer></script>', noindex=True)


if __name__ == "__main__":
    portada()
    joyas()
    for k in UNIVERSOS:
        universo(k)
    pieza()
    como_comprar()
    material()
    sobre()
    para_regalar()
    laminas()
    opinar()
    resenas_pendientes()
    afiliadas()
    legal()
    test()
    pedido_confirmado()
    error404()
    print("Páginas generadas en", SITE)

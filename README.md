# Hogueras de Drangleic (ds2bonfires)

Menú de viaje entre hogueras de Dark Souls II (77 hogueras, 34 áreas, DLC incluidos), multiidioma (ES/EN) y con una URL indexable por hoguera.

## Estructura
- `src/hogueras.json`: datos (áreas y hogueras, nombres ES/EN).
- `src/detalles.json`: datos opcionales por id de hoguera: `como_llegar {es,en}`, `youtube` (id), `wiki` (URL), `imagen` (ruta en `public/`), `datos {es:{},en:{}}`.
- `src/i18n.json`: textos de la interfaz por idioma (añadir un idioma = añadir su bloque y su código en `LANGS` de `build.mjs`).
- `build.mjs`: genera `dist/` con `/{lang}/`, `/{lang}/{area}/`, `/{lang}/{area}/{hoguera}/`, `sitemap.xml` (con hreflang), `robots.txt` y `404.html`.
- `public/`: fuentes (EB Garamond, licencia OFL), `og.png` e imágenes del juego en `public/img/`.

## Imágenes
Capturas de la [wiki de Fextralife](https://darksouls2.wiki.fextralife.com): miniatura de cada área (`public/img/areas/`, sacadas con `node scripts/imagenes.mjs`), de cada hoguera (`public/img/hogueras/`, lista en `scripts/hogueras-img.txt`). El menú en sí sale de una captura propia del juego (Scholar of the First Sin, 2560x1440): `public/img/fondo-menu.jpg` es esa captura con el menú vacío (sin textos, miniaturas ni números), y de ella salen también las 10 primeras miniaturas de área en orden de menú, la imagen de la hoguera de Majula y los iconos de los botones (`public/img/btn-*.png`). En escritorio la web dibuja encima, a las mismas coordenadas, solo lo que cambia. Todas las imágenes van en WebP (el build elige `.webp` antes que `.png`/`.jpg`); para convertir una nueva: `ffmpeg -i in.png -vf "scale='min(362,iw)':-2" -c:v libwebp -quality 82 out.webp`. Faltan imágenes de 14 hogueras (Undead Refuge, King's Gate, Brume Tower, Iron Passage, Frozen Eleum Loyce y Grand Cathedral); sus ranuras salen vacías como en el juego. Las de Shrine of Amana y Shulva usan la de su primera hoguera, y Grand Cathedral la de Frozen Eleum Loyce (la wiki solo tiene un mapa).

## Rutas y mapa de desbloqueo

`src/rutas.json` guarda, para cada hoguera, la hoguera que hay que encender antes en la ruta habitual (`from`), el requisito (`req`: objeto, palanca, PNJ) y el jefe (`jefe`) que hay entre medias, el texto de «Cómo llegar» (`ruta`, ES y EN), si es opcional (`opt`) y la confianza del dato (`conf`: `a` alta, `m` media, `b` por confirmar; las `b` muestran un aviso en la ficha). Se redactó a partir de las guías de Fextralife (Game Progress Route y las páginas de cada zona), con texto propio. Los nombres en español de jefes y objetos son provisionales.

Con eso el build genera, en cada ficha, la cadena de hogueras desde el inicio, y `/{idioma}/rutas.json`, que usa el **mapa de rutas** (botón «Mapa de rutas», tecla M o X en el mando): un árbol en el que la rama más grande sigue en la misma columna y las demás cuelgan sangradas, con el camino a la hoguera elegida en dorado.

## Controles

- **Teclado:** flechas para moverse, Enter para aceptar, Esc para volver, M para el mapa de rutas; en la ficha, ← → pasan a la hoguera anterior o siguiente. E marca la hoguera como encendida.
- **Mando** (Gamepad API, cualquier mando con distribución estándar: Xbox, PlayStation, Switch Pro…): cruceta o stick izquierdo para moverse, A para aceptar y B para volver (desde la ficha vuelve a la fila de hogueras, y otra vez B a la rejilla). LB/RB cambian de área, o de hoguera con la ficha abierta. En la ficha, arriba/abajo recorre sus enlaces y desplaza el texto; el stick derecho desplaza. X abre el mapa de rutas, Y marca la hoguera como encendida, Start pone o quita la música y View/Select cambia de idioma.

## Mi partida
En la ficha, «Marcar como encendida» (o E en el teclado, Y en el mando) guarda la hoguera en el navegador (`localStorage` `ds2-lit`). Con alguna marcada, el contador pasa a «encendidas/77», las áreas sin ninguna encendida se oscurecen como en el juego, y la ruta y el mapa muestran ✓ en las encendidas. «Reiniciar mi partida», en el menú superior, lo borra.

## Vídeos
Un vídeo completo por idioma, con el segundo exacto de cada hoguera, en `src/videos.json` (`es` / `en`: `videos` = id → autor, `marks` = hoguera → `[idVídeo, segundo]`). La ficha carga el reproductor (youtube-nocookie) solo al pulsar y arranca en ese segundo; si un idioma no tiene vídeo para una hoguera, usa el del otro idioma y lo avisa; si no hay ninguno, enseña el botón de búsqueda en YouTube. `scripts/gen-videos-es.mjs` saca los tiempos de los capítulos de la descripción del vídeo español.
`scripts/check-videos.mjs` se ejecuta en el Dockerfile antes de construir: si un vídeo fue borrado, es privado, ya no deja incrustarse o algún segundo supera su duración, el despliegue falla y se queda la versión anterior; si YouTube no responde solo avisa.

## Ruta y jefes
`src/paginas.mjs` (igual en las dos webs) genera, en cada idioma, `/es/ruta/` · `/en/route/` (todas las zonas y hogueras en orden) y `/es/jefes/` · `/en/bosses/` (todos los jefes, con filtros). Los jefes salen de `src/jefes.json`: orden, tipo (`m` obligatorio, `o` opcional, `a` uno de los dos), hoguera más cercana y consejo en ES y EN; la vida y las debilidades se leen de su ficha en `src/wiki.json`. El mismo archivo alimenta «Jefes cerca de aquí» en cada hoguera y «Cómo vencerlo» en cada ficha de jefe.

`src/partida.js` guarda lo marcado en el navegador: hogueras en `ds2-lit` (la misma clave que el menú) y jefes en `ds2-boss`. «Guardar copia» y «Cargar copia» lo pasan a otro dispositivo con un archivo `.json`.

## Mi partida, móvil y sin conexión
- `/es/partida/` · `/en/progress/`: qué hoguera y qué jefe tocan ahora, avance por zonas, objetos (`src/coleccionables.json`), misiones, notas y varias partidas a la vez. Todo se guarda en `localStorage` (`ds2-lit`, `-boss`, `-col`, `-mis`, `-notas`, `-perfiles`); la partida activa usa siempre las mismas claves que el menú.
- `src/comun.css` y `src/comun.js` van en todas las páginas: barra inferior en el móvil, buscador emergente (tecla `/`), «Sigue por aquí» y la portada que hay bajo el menú (en la home y en cada zona, para que tengan contenido visible; la genera `land()` en `src/paginas.mjs`).
- `src/sw.js` permite usarla sin conexión: páginas, primero la red; imágenes, CSS y JS, primero la copia. nginx sirve `/sw.js` sin caché.
- La música no arranca sola en pantallas táctiles, y si la paras se recuerda.

## Inglés
Todo existe en español y en inglés, con su `hreflang`. Los textos de `misiones.json`, `blog.json` y `wiki.json` se escriben en español y su traducción va en `src/en.json` (texto en español → texto en inglés, y `slugs` con la URL inglesa de cada guía). Si añades o cambias un texto y falta su traducción, el build se para y dice cuál. Los enlaces dentro de los textos se escriben siempre con la ruta en español: el build los adapta.

## Buscadores
Tras un despliegue con páginas nuevas, `node scripts/indexnow.mjs` avisa a Bing y a los demás buscadores con IndexNow. Google las recoge del sitemap. El inglés es la versión `x-default`.

## Equipo e imágenes para compartir
- `/es/equipo/` · `/en/gear/` (`equipo()` en `src/paginas.mjs`, `src/equipo.js`): qué armas, escudos y hechizos puedes usar con tus atributos. Sale todo lo que en `src/wiki.json` tenga el dato `Requisitos` («Fuerza 16, Destreza 10» o «ninguno»).
- `/es/online/` · `/en/online/` (`online()` en `src/paginas.mjs`, `src/online.js`): calculadora para saber si dos jugadores se pueden invocar. En DS1 mira nivel y arma; en DS2, la memoria de almas. Las tablas están en `online()` y los textos en la clave `online` de `src/i18n.json`.
- En `src/wiki.json`, `es` es el nombre oficial en español y `en` el inglés; las guías usan el inglés, que se enlaza con `alias`.
- `public/img/og/`: imagen de 1200x630 de cada página principal, guía y misión. Al añadir páginas: `node build.mjs && node scripts/og-paginas.mjs && node build.mjs` (con `--todas` las rehace).
- Las muertes por jefe se guardan en `ds2-muertes` y los atributos en `ds2-stats`.

## Blog
Cada sección de `src/blog.json` admite, además de `p`, `pasos` y `equipo`: `lista` (viñetas), `tabla` (`cab` y `filas`) y `widget: "agilidad"` (calculadora, `src/agilidad.js`). En los textos, `**x**` es negrita. Con más de tres secciones sale un índice, y al final tres guías relacionadas. `/es/blog/rss.xml` se genera solo.

## Local
```
node build.mjs && npx http-server dist -p 8080
```
`SITE_URL` cambia el dominio de canónicas y sitemap (por defecto `https://ds2bonfires.romandev.app`).

## Música
`majula.mp3` no se versiona (derechos de Bandai Namco / FromSoftware). Si existe en la raíz al construir, se copia a `dist/`; si no, la web permite cargar un archivo. Suena en bucle desde el primer clic o tecla.

## Coolify
Build Pack **Dockerfile** (compila con Node y sirve con nginx), puerto 80.

> Dark Souls II y su música son propiedad de FromSoftware / Bandai Namco. Proyecto de fans sin ánimo de lucro. Nombres: Fextralife, Wikidot y EliteGuias. Imágenes: Fextralife.

# Hogueras de Drangleic (ds2bonfires)

Menú de viaje entre hogueras de Dark Souls II (77 hogueras, 34 áreas, DLC incluidos), multiidioma (ES/EN) y con una URL indexable por hoguera.

## Estructura
- `src/hogueras.json`: datos (áreas y hogueras, nombres ES/EN).
- `src/detalles.json`: datos opcionales por id de hoguera: `como_llegar {es,en}`, `youtube` (id), `wiki` (URL), `imagen` (ruta en `public/`), `datos {es:{},en:{}}`.
- `src/i18n.json`: textos de la interfaz por idioma (añadir un idioma = añadir su bloque y su código en `LANGS` de `build.mjs`).
- `build.mjs`: genera `dist/` con `/{lang}/`, `/{lang}/{area}/`, `/{lang}/{area}/{hoguera}/`, `sitemap.xml` (con hreflang), `robots.txt` y `404.html`.
- `public/`: fuentes (Courier Prime para el menú y EB Garamond para las fichas, ambas con licencia OFL), `og.png` e imágenes del juego en `public/img/`.

## Imágenes
Capturas de la [wiki de Fextralife](https://darksouls2.wiki.fextralife.com): miniatura de cada área (`public/img/areas/`, sacadas con `node scripts/imagenes.mjs`), de cada hoguera (`public/img/hogueras/`, lista en `scripts/hogueras-img.txt`) y el fondo de Majula (`public/img/majula-bg.jpg`, recorte de una captura de la página de Majula). Faltan imágenes de 14 hogueras (Undead Refuge, King's Gate, Brume Tower, Iron Passage, Frozen Eleum Loyce y Grand Cathedral); sus ranuras salen vacías como en el juego. Las de Shrine of Amana y Shulva usan la de su primera hoguera, y Grand Cathedral la de Frozen Eleum Loyce (la wiki solo tiene un mapa).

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

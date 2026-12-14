# Hogueras de Drangleic (ds2bonfires)

Menú de viaje entre hogueras de Dark Souls II (77 hogueras, 34 áreas, DLC incluidos), multiidioma (ES/EN) y con una URL indexable por hoguera.

## Estructura
- `src/hogueras.json`: datos (áreas y hogueras, nombres ES/EN).
- `src/detalles.json`: datos opcionales por id de hoguera: `como_llegar {es,en}`, `youtube` (id), `wiki` (URL), `imagen` (ruta en `public/`), `datos {es:{},en:{}}`.
- `src/i18n.json`: textos de la interfaz por idioma (añadir un idioma = añadir su bloque y su código en `LANGS` de `build.mjs`).
- `build.mjs`: genera `dist/` con `/{lang}/`, `/{lang}/{area}/`, `/{lang}/{area}/{hoguera}/`, `sitemap.xml` (con hreflang), `robots.txt` y `404.html`.
- `public/`: fuentes (EB Garamond, licencia OFL) y `og.png`.

## Local
```
node build.mjs && npx http-server dist -p 8080
```
`SITE_URL` cambia el dominio de canónicas y sitemap (por defecto `https://ds2bonfires.romandev.app`).

## Música
`majula.mp3` no se versiona (derechos de Bandai Namco / FromSoftware). Si existe en la raíz al construir, se copia a `dist/`; si no, la web permite cargar un archivo o usa una melodía provisional.

## Coolify
Build Pack **Dockerfile** (compila con Node y sirve con nginx), puerto 80.

> Dark Souls II y su música son propiedad de FromSoftware / Bandai Namco. Proyecto de fans sin ánimo de lucro. Nombres: Fextralife, Wikidot y EliteGuias.

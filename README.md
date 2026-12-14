# Hogueras de Drangleic

Web estática e interactiva con las 77 hogueras de Dark Souls II (34 áreas), con la música de Majula de fondo.

## Archivos
- `index.html`: la página (sin build, todo en un archivo).
- `hogueras.json`: datos que carga la página (`fetch('hogueras.json')`).
- `majula.mp3`: música de fondo en bucle. **No está en el repo** (tiene derechos de Bandai Namco); sin ella la web permite cargar el archivo desde el navegador.
- `data/hogueras-ds2.json`: copia de origen de los datos.
- `Dockerfile` + `nginx.conf`: imagen nginx para desplegar en Coolify.

## Local
```
python3 -m http.server 8080
# o
docker build -t hogueras . && docker run -p 8080:80 hogueras
```

## Coolify
Nuevo recurso → este repo → Build Pack **Dockerfile**, puerto **80**. Dominio: `https://tu-dominio`.

> Dark Souls II y su música son propiedad de FromSoftware / Bandai Namco. Proyecto de fans sin ánimo de lucro.

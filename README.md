# Amigo invisible lector

Web para que el grupo deje su lista de libros para el amigo invisible. Las portadas y fichas salen de Google Books (y de Open Library si Google no encuentra nada).

## Cómo está hecha
- `public/index.html`: la página entera (HTML, CSS y JS sin dependencias).
- `netlify/functions/listas.mjs`: API `/api/listas` que guarda las listas en **Netlify Blobs**. Cada lista tiene un token secreto que se queda en el móvil de quien la creó; sin él no se puede editar ni borrar.

## Publicar
1. En Netlify: **Add new site → Import an existing project → GitHub** y elige este repo.
2. Deja la configuración por defecto (la lee de `netlify.toml`) y pulsa **Deploy**.
3. Comparte el enlace en el grupo.

## Varios grupos
Añade `?g=nombre` al enlace para tener otro grupo separado, por ejemplo `?g=familia`.

## Editar desde otro móvil
En «Editar mi lista» hay un botón que copia un enlace privado para editar tu lista desde otro dispositivo.

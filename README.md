# Daver Inmobiliaria — nueva web

La web pública lee las propiedades de Firestore (`daver-inmobiliaria-65e82`). Las fichas y el sitemap usan funciones de Node.js en Vercel; el navegador mantiene el listado y las fichas sincronizados con Firestore.

## Vista local

El servidor PHP local conserva una versión de las fichas y el sitemap para previsualización:

```sh
php -S localhost:4173
```

Abrir `http://localhost:4173/`. Los archivos PHP se excluyen del despliegue en Vercel mediante `.vercelignore`.

## Vercel

Importar este repositorio como proyecto independiente del panel de administración. Usar el directorio raíz del repositorio y la configuración de `vercel.json`. No se requieren variables de entorno para las lecturas públicas actuales de Firestore.

`/property.php?id=<id>` se reescribe a la función `api/property.js`, que entrega HTML con metadatos y datos estructurados. `/sitemap.php` se reescribe a `api/sitemap.js`. Las URLs públicas existentes se conservan y `robots.txt` apunta al sitemap.

Probar primero el dominio de vista previa de Vercel. Después conectar `daverinmobiliaria.com`, revisar la configuración DNS y enviar el sitemap a Google Search Console. El dominio actual no cambia hasta completar ese paso.

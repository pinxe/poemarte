# Poemarte

Web de Poemarte — *Banda Sonora de Palabras*.

## Stack

- **Astro** (output: static) — generación estática + endpoints SSR para Keystatic
- **Tailwind CSS v4** — estilos
- **GSAP + ScrollTrigger** — animaciones
- **Keystatic CMS** — edición visual de contenido
- **i18n** — castellano, catalán, inglés
- **Vercel adapter** — hosting

## Estructura

```
src/
├── components/      # Hero, Footer, Nav, Cursor + secciones por página
│   ├── sobre/       # secciones de /sobre
│   └── servicios/   # secciones de /servicios
├── content/         # colaboraciones (gestionadas por Keystatic)
│   └── colaboraciones/{es,ca,en}/
├── i18n/            # es.json, ca.json, en.json + helper t()
├── layouts/
│   └── Layout.astro # layout base con SEO, hreflang, cursor, transición
├── pages/
│   ├── index.astro          # HOME (es por defecto)
│   ├── sobre.astro          # SOBRE
│   ├── servicios.astro      # SERVICIOS
│   ├── contacto.astro       # CONTACTO
│   ├── ca/                  # versiones en catalán
│   ├── en/                  # versiones en inglés
│   ├── keystatic/[...].astro     # panel CMS
│   └── api/keystatic/[...].ts    # endpoints CMS
└── styles/
    └── global.css   # paleta, tipografías, scrollbar, cursor
```

## Comandos

```sh
npm run dev      # localhost:4321
npm run build    # comprueba las imágenes y hace el build de producción
npm run check:images  # solo la comprobación de imágenes
npm run preview  # preview del build
```

## CMS

Editor visual en `/keystatic` (solo dev por ahora).

**Imágenes:** Keystatic solo encuentra una imagen en la ruta que deduce del campo (su carpeta y, en una colección, el slug: `/images/cms/{slug}/image.jpg`). Si pones o renombras una imagen a mano en otra ruta, el campo sale vacío en el CMS y al guardar esa entrada sale "A path was requested for deletion which does not exist". `npm run build` lo comprueba antes de cada deploy (`scripts/check-images.mjs`) y para el deploy si hay alguna mal.

## Deploy

Configurado con `@astrojs/vercel`. Push a `main` → deploy automático.

# Josué's Room × WaifuOS

Portafolio de Josué Trujillo. Una habitación en 3D lleva a un escritorio web con nueve aplicaciones, y una vista rápida ofrece lo mismo sin JavaScript. Está en español e inglés.

**Sitio:** https://josuetrujillo-vr.github.io/waifuos/

![La habitación](docs/capturas/habitacion.png)

## Requisitos

- Node 22.22 o posterior de la rama 22.
- npm, incluido con Node. El único lockfile es `package-lock.json`.
- `ffmpeg`, solo para volver a generar el video de fondo y la música.

Astro está fijado en 7.4.1 porque las versiones 7.4.2 y posteriores piden Node 22.23.4. TypeScript está en 6.0.3 porque `@astrojs/check` y `typescript-eslint` aún no admiten la 7.

## Comandos

```bash
npm ci                 # instalar
npm run dev            # desarrollo en http://localhost:4321
npm run check          # Astro y TypeScript
npm run lint
npm test               # pruebas unitarias
npm run build          # genera dist/
npm run preview        # sirve dist/ en http://localhost:4321
npm run test:e2e       # navegador; necesita un build previo
npm run medir          # fps, triángulos y descarga, con el preview abierto
npm run capturas       # actualiza docs/capturas, con el preview abierto
```

La primera vez, las pruebas de navegador necesitan `npx playwright install chromium`.

## Cómo está organizado

| Carpeta | Contenido |
| --- | --- |
| `src/content` | Textos, proyectos, experiencia y habilidades |
| `src/apps` | Las nueve aplicaciones y su registro |
| `src/components/desktop` | Ventanas, barra, Inicio y ajustes |
| `src/components/stage` | Portada, habitación y paso entre estados |
| `src/room` | Escena 3D: geometría, Nami, gato, cámara y selección |
| `src/lib` | Ventanas, rutas, estados, ajustes y audio como funciones comprobables |
| `src/assistant` | Reglas y respuestas locales de Nami |
| `tools/nami` | Construye el modelo de Nami a partir de bases CC0 |
| `tools/studio` | Genera póster, fondos, retratos y música desde la escena |

El motor 3D se descarga solo al pulsar «Explorar habitación». Si falla, el visitante recibe los mismos accesos en 2D.

## Cambiar el contenido

- **Datos y contacto:** `src/content/profile.ts`. Un campo en `null` no se muestra.
- **Proyectos:** `src/content/projects.ts`. Los textos llevan `es` y `en`.
- **Borradores:** van en `src/drafts/`, que git ignora, con `published: false`. No entran en el repositorio ni en el build. Para verlos en local, define `SHOW_DRAFTS=1` antes de `npm run dev`.
- **CV en PDF:** guarda los archivos en `public/cv/` y escribe sus rutas en `resumeFiles`, por ejemplo `{ es: 'cv/josue-es.pdf', en: 'cv/josue-en.pdf' }`. Mientras sea `null` se usa la versión web imprimible.

No publiques datos internos de una empresa, nombres de compañeros, claves, direcciones de servidores ni capturas privadas.

## Cambiar los recursos

Los archivos están en `public/assets` y su origen en [ASSETS.md](ASSETS.md). Si cambias la escena, regenera las imágenes para que el póster siga coincidiendo:

```bash
# terminal 1 (en PowerShell: $env:STUDIO='1'; npx astro dev --port 4399)
STUDIO=1 npx astro dev --port 4399
# terminal 2: todo, o solo una parte
npm run studio
npm run studio -- poster social
```

Partes disponibles: `poster`, `wallpaper`, `nami`, `music` y `social`. La ruta `/studio` no existe en el build público.

## Añadir una aplicación

1. Añade su id a `APP_IDS` en `src/lib/wm.ts`.
2. Crea el componente en `src/apps/`.
3. Regístralo en `src/apps/registry.tsx` con su nombre, etiqueta e importación.
4. Define su tamaño en `APP_SIZE`, en `src/lib/store.ts`.
5. Dibuja su icono en `src/components/icons.tsx`.

TypeScript avisa si falta alguno de los tres últimos pasos. Inicio, la terminal y los enlaces `#app=…` la reconocen sin más cambios.

## Enlaces directos

- `#app=projects&project=qrono`
- `#app=experience&section=education`
- `#app=skills&group=backend`
- `#view=desktop`
- `vista-rapida/`, `en/quick-view/`, `cv/` y `en/resume/`

## Publicar en GitHub Pages

El flujo `.github/workflows/pages.yml` publica con cada cambio en `main`. Antes, en el repositorio, abre **Settings → Pages** y elige **GitHub Actions** como origen.

El flujo obtiene la dirección y la subruta de Pages. Para probar una subruta en local:

```bash
BASE_PATH=repo SITE_URL=https://usuario.github.io npm run build
BASE_PATH=repo npm run preview      # http://localhost:4321/repo/
```

`SITE_URL` activa la URL canónica y la imagen social. Sin ella no se generan.

## Licencias

Three.js, React Three Fiber, React, Astro y Zustand usan la licencia MIT. Inter, Space Grotesk y JetBrains Mono usan la SIL Open Font License 1.1. La base 3D de Nami es CC0; su origen está en [ASSETS.md](ASSETS.md). El código y los recursos propios no tienen todavía una licencia pública.

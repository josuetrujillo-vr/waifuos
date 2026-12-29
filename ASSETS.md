# Recursos

Todo se creó para este sitio, salvo la base 3D de Nami y las tipografías. No hay personajes, logotipos ni música de otras obras.

| Archivo | Origen |
| --- | --- |
| `assets/poster/habitacion.webp`, `habitacion-movil.webp` | Capturas de la propia escena 3D con el encuadre inicial |
| `assets/wallpaper/estudio.webp`, `estudio.webm` | Escena 3D con un ventanal; bucle silencioso de 11 s |
| `assets/wallpaper/gato.webp` | Escena 3D, rincón del gato |
| `assets/nami/nami.glb` | Modelo de Nami, montado con `tools/nami` sobre bases CC0 de VRoid Studio |
| `assets/nami/nami-sheet.webp`, `nami-mini.webp` | Siete poses de Nami, con ojos abiertos y cerrados |
| `assets/social.png` | Póster con texto, 1200×630 |
| `assets/audio/lluvia-2240.mp3` | Pieza original de 80 s, sintetizada en `tools/studio/music.ts` |
| `assets/audio/cafe-frio.mp3` | Pieza original de 72 s, sintetizada en `tools/studio/music.ts` |
| `favicon.svg` e iconos | Dibujados en SVG en `src/components/icons.tsx` |
| Lluvia y teclado de ambiente | Generados en el navegador con Web Audio |
| Tipografías | Fontsource: Inter, Space Grotesk y JetBrains Mono, SIL OFL 1.1 |

## Escena 3D

La habitación, el gato y los objetos se escriben en código en `src/room`.

## Nami

Nami es una personaje adulta con diseño propio. Su modelo parte de tres muestras de VRoid Studio beta, de pixiv, publicadas como CC0. Esa licencia permite modificarlas y usarlas también con fines comerciales, sin exigir crédito.

| Base | Qué aporta | SHA-256 |
| --- | --- | --- |
| `Sendagaya_Shino.vrm` | Esqueleto, cara, piernas, moño, zapatos y brillo del pelo | `1e177c1a7b14f783a9c48395831db8616260d3bddd4154cb2784b779adca49b5` |
| `Vivi.vrm` | Ojos más grandes y redondos, mezclados al 42 % | `eaf902e041a7a810f1423599ae75682f61184ab6ef0206da9a8ed9caa8ec3a9d` |
| `HairSample_Female.vrm` | Flequillo, recogido de la nuca, manos, blusa y textura de la falda | `adfd242317aaabc773f31f7fff7b013979fbb5baa47e97427a78913d9cb4e979` |

- Descarga: [madjin/vrm-samples, carpeta `vroid/beta`](https://github.com/madjin/vrm-samples/tree/master/vroid/beta).
- Licencia: cada archivo la declara en sus metadatos (`licenseName: CC0`). El conversor rechaza cualquier base que no diga CC0.

Lo propio es la mezcla de rasgos, el iris ámbar, las coletas largas con su física, el color turquesa, la falda con encaje, las medias, los audífonos, el broche, las poses y la animación. El peinado se inspira en las coletas de Hatsune Miku; no usa ningún modelo, textura ni logotipo de ese personaje.

Para rehacer el modelo se necesita Python con NumPy y Pillow:

```bash
python -I tools/nami/build.py carpeta-con-los-vrm
```

## Pendiente

- Luz indirecta horneada en texturas. Ahora es luz en tiempo real con sombras de contacto pintadas.

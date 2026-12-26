# Animura — Sistema visual y de interacción

**Versión:** 1.0  
**Dirección:** Street / editorial / cartografía urbana  
**Estado:** Especificación inicial; ajustar tokens después de comparar con las pantallas de referencia aprobadas.

## 1. Dirección de arte

Animura debe sentirse como un archivo vivo de arte urbano: contemporáneo, directo, gráfico y cercano a la calle. Evitar la estética de dashboard SaaS, mapas turísticos genéricos y exceso de tarjetas redondeadas.

La dirección visual combina:
- Cartografía oscura o neutra, reconocible y de bajo ruido.
- Tipografía display contundente para titulares.
- Tipografía legible para lectura y metadatos.
- Fotografía de las obras como foco principal.
- Acentos cálidos de señalética / pintura / stencil.
- Bordes, separadores y geometría de inspiración editorial.

## 2. Jerarquía de marca

1. **Animura:** identidad de plataforma, navegación, Explorer y elementos comunes.
2. **Artista:** tema y lenguaje visual de su portafolio.
3. **Obra:** color, imágenes y metadatos propios.

No aplicar automáticamente el tema del artista al mapa global completo. El mapa global debe mantener una identidad Animura estable; los pines pueden usar una codificación discreta por artista si mejora la identificación.

## 3. Tokens existentes

El proyecto ya contiene presets `papel`, `noche`, `barda`, `cempasuchil` y `maguey`, tipografías `cartel` y `limpia`, además de variables CSS de tema en `apps/web/src/styles/tema.css`.

Antes de crear tokens nuevos:
1. Inspeccionar las variables actuales.
2. Reutilizar las que cumplen el propósito.
3. Documentar cualquier token nuevo.
4. Evitar valores de color hardcodeados dentro de componentes de perfil.

Paleta de referencia de Animura:
- Tinta / contorno: `#3A2925`.
- Crema: `#F5F1E8`.
- Acento señalético: naranja cálido, referencia `#FF6A2A`.
- Texto claro: crema.
- Superficies oscuras: café casi negro / carbón cálido.

Los valores exactos del tema de plataforma deben centralizarse como custom properties CSS, no repetirse por componente. Los colores de artista provienen de `artistas.json → tema`.

## 4. Tipografía

El proyecto ya incluye Anton y Archivo:
- Display: Anton para titulares de alto impacto.
- Texto/UI: Archivo para lectura, navegación, filtros y metadatos.
- Respetar `tema.tipografia` del artista (`cartel` o `limpia`).
- Evitar usar display en párrafos, descripciones largas o controles pequeños.
- No introducir nuevas fuentes sin justificar peso, carga y beneficio.

## 5. Geometría y componentes

- Preferir esquinas rectas o radios moderados; reservar píldoras para filtros y etiquetas.
- Bordes visibles y contraste alto.
- Sombras cortas y funcionales; no usar sombras difusas decorativas como lenguaje dominante.
- Botones táctiles con área mínima recomendada de 44 × 44 px.
- Estados hover, focus-visible, active y disabled diferenciados.
- Animaciones breves, respetar `prefers-reduced-motion`.
- No depender solo del color para comunicar estado.

## 6. Layout responsive

### Escritorio (>= 1024 px)
- Explorer: panel lateral persistente + mapa amplio.
- Portafolio: composición editorial con ancho máximo de lectura y galerías amplias.
- Evitar paneles con scroll anidado innecesario.

### Tablet (768–1023 px)
- Panel de filtros plegable o adaptable.
- Mantener el mapa interactivo y lista accesible.
- No comprimir tarjetas hasta hacer ilegibles sus metadatos.

### Móvil (< 768 px)
- Mapa a pantalla completa cuando Explorer sea la vista principal.
- Buscador y filtros accesibles sin tapar controles cartográficos.
- Lista en bottom sheet con estados contraído, medio y expandido.
- Los controles principales deben permanecer visibles y no depender de hover.
- Respetar safe areas de iOS y evitar inputs con tamaño de fuente menor a 16 px.

Los breakpoints son orientativos; validar con contenido real y no basar la maquetación solo en tamaños de dispositivo concretos.

## 7. Estados comunes

Todos los módulos deben definir:
- Cargando.
- Error recuperable.
- Sin resultados.
- Sin imagen.
- Datos parciales.
- Acción deshabilitada.
- Focus visible.
- Movimiento reducido.

No usar textos de error técnicos para el público. Los mensajes deben explicar qué ocurrió y qué puede hacer la persona.

## 8. Accesibilidad

- Contraste WCAG AA como objetivo mínimo para texto normal.
- HTML semántico y jerarquía correcta de encabezados.
- Controles con nombre accesible.
- Operación por teclado.
- Foco visible y no oculto por overlays.
- Imágenes con `alt` significativo; imágenes decorativas con `alt=""`.
- No usar color como único diferenciador.
- El mapa debe tener una alternativa en lista con el mismo contenido esencial.
- Anunciar cambios de resultados con `aria-live` de forma moderada.

## 9. Motion

- Transiciones de 120–220 ms para estados UI.
- Evitar parallax o animaciones continuas que distraigan de las obras.
- Animar apertura de paneles y selección de marcador sin bloquear interacción.
- Respetar `prefers-reduced-motion: reduce`.
- No cargar librerías de animación pesadas para efectos simples.

## 10. Reglas de implementación

- Tokens en CSS global/tema; no estilos visuales complejos inline desde TypeScript.
- Componentes Angular standalone siguiendo el estilo actual del proyecto.
- No añadir una librería de componentes completa.
- No introducir una dependencia nueva sin explicar qué resuelve y su coste.
- Mantener las hojas de estilo existentes (`mapa.css`, `perfil.css`, `obra.css`) o reorganizarlas solo si se reduce complejidad real.
- La UI debe seguir funcionando si no se carga el mapa: la lista HTML es una alternativa funcional.

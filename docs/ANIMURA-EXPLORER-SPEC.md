# Animura — Especificación de Explorer

**Versión:** 1.0  
**Motor actual:** MapLibre GL JS 5.x  
**Datos:** `OBRAS_REPOSITORY` alimentado por JSON en fase actual  
**Estado:** Especificación funcional para evolucionar la implementación existente.

## 1. Objetivo

Explorer permite descubrir murales y obras de Animura en un mapa y en una lista sincronizada. Debe funcionar como una experiencia global y como una vista filtrada por artista, reutilizando el mismo motor y componentes.

## 2. Rutas

Conservar las rutas públicas actuales:
> **Desde el 27 de diciembre de 2026** todas las rutas públicas llevan el idioma: `/es`, `/es/:artista`, `/es/:artista/mapa`, `/es/m/:slug`, `/es/m/:slug/vivo` (y `/es?obra=<slug>` en el mapa). Las URLs sin idioma redirigen con 301. Ver `docs/INTERNATIONALIZATION-SEO-ROADMAP.md` §13.

- `/` — Explorer global.
- `/:artista/mapa` — Explorer individual.
- `/:artista` — portafolio.
- `/m/:slug` — ficha de obra.
- `/m/:slug/vivo` — visor AR servido por la infraestructura actual, no por Angular.

No renombrar ni retirar rutas. Cualquier ruta nueva debe ser adicional y documentada. Mantener la configuración correspondiente en `app.routes.server.ts` para prerender.

## 3. Comportamiento global e individual

### Global Explorer
- Lista todas las obras publicadas que deban ser visibles públicamente.
- El mapa solo dibuja ubicaciones públicas con coordenadas válidas.
- La lista puede incluir obras sin coordenadas, con etiqueta “Ubicación por confirmar” o “Ubicación privada”, según los datos.
- La lista debe dejar claro el alcance geográfico actual de los datos. No afirmar cobertura nacional si el conjunto real es regional.

### Artist Explorer
- Recibe el handle desde la ruta y muestra únicamente obras vinculadas a ese artista según `autores`.
- Incluye navegación de regreso al portafolio.
- El título, metadatos y tema se derivan del artista resuelto, no de condiciones hardcodeadas por handle.
- Debe incluir coautorías y colaboraciones según el modelo de autoría existente.

## 4. Modelo de datos y reglas geográficas

Usar los tipos existentes de `@animura/shared`:
- `Obra`
- `Artista`
- `Ubicacion`
- `PuntoGeo`

Reglas:
- GeoJSON usa `[lng, lat]`, nunca `[lat, lng]`.
- Un pin requiere `ubicacion.punto` y `ubicacion.publica === true`.
- `publica === false`: no mostrar coordenadas, dirección ni pin.
- `porConfirmar === true` o punto nulo: no crear pin; la obra puede seguir apareciendo en la lista.
- No inferir coordenadas desde municipio, dirección o texto.
- Validar que longitud esté entre -180 y 180 y latitud entre -90 y 90 antes de pasar datos al mapa.
- No mostrar dirección exacta salvo que los datos indiquen explícitamente que es pública y apropiada para publicación.
- No alterar las coordenadas originales para resolver colisiones visuales. Si se aplica spiderfy/offset visual, la ficha debe conservar la ubicación real y el comportamiento debe ser reversible.

## 5. Funcionalidades

### 5.1 Mapa
- Mantener MapLibre GL.
- Mantener carga exclusivamente en navegador mediante `afterNextRender` o patrón SSR-safe equivalente.
- Mantener atribución visible del proveedor de cartografía.
- Controles de zoom y geolocalización deben ser accesibles y no quedar cubiertos por cabecera/paneles.
- Al seleccionar pin, actualizar selección en lista.
- Al seleccionar tarjeta, resaltar pin y opcionalmente ajustar cámara sin saltos bruscos.
- Ajustar bounds solo cuando sea útil; no recentrar al mapa en cada cambio menor de filtro.
- En caso de fallo de tiles o de inicialización, la lista debe seguir operativa.

### 5.2 Marcadores
- Mantener una identidad visual consistente de Animura.
- Se permite usar el acento del artista como variación secundaria; debe existir contraste suficiente.
- El marcador debe tener área táctil mínima de 44 px.
- Incluir nombre de obra/artista/municipio en el nombre accesible.
- Selección visual clara y estado programático.
- No crear un marcador por obra si se implementa clustering; el clustering debe ser estable y usable.

### 5.3 Clustering
- Evaluar clustering con API nativa de fuentes GeoJSON de MapLibre antes de añadir Supercluster como dependencia adicional.
- Activarlo cuando el solapamiento o volumen real de puntos lo justifique.
- Cluster muestra cantidad y permite acercar/desagrupar.
- Asegurar que obras con la misma coordenada exacta se puedan distinguir al seleccionar el punto.
- No dispersar permanentemente las coordenadas almacenadas.

### 5.4 Búsqueda
Buscar por:
- Título de obra.
- Nombre/handle de artista.
- Categoría y tipo.
- Municipio y estado.
- Lugar público si está disponible.

Reglas:
- Normalizar mayúsculas, minúsculas y acentos.
- No hacer petición de red por cada pulsación en esta fase.
- Mostrar cantidad de resultados.
- Búsqueda vacía restaura el conjunto del ámbito actual.
- Un resultado sin coordenadas sigue apareciendo en lista, pero no crea pin.

### 5.5 Filtros
Filtros mínimos:
- Artista (solo Global Explorer; Artist Explorer ya está acotado).
- Tipo: mural, ilustración, lienzo.
- Categoría.
- Solo obras con ubicación pública.
- AR disponible.

Los filtros deben poder combinarse. Deben tener una acción visible para limpiar filtros. No añadir filtros que no se puedan derivar de los datos reales.

### 5.6 Lista sincronizada
- Cada tarjeta incluye imagen de portada, título, autoría y municipio si existe.
- Indicar si la obra tiene AR.
- Mostrar un estado de ubicación cuando no exista pin.
- Click/tap abre `/m/:slug`.
- Selección de pin desplaza la tarjeta correspondiente a la vista, sin quitar el foco del teclado de forma inesperada.
- Mantener una alternativa accesible a todas las acciones del mapa.

### 5.7 URL compartible
Como mejora dentro de esta fase, sincronizar filtros y búsqueda con query params solo si se puede hacer sin alterar rutas QR ni causar navegación excesiva.
- Parámetros recomendados: `q`, `artista`, `tipo`, `categoria`, `ubicacion`, `ar`.
- Validar y normalizar parámetros desconocidos.
- El enlace debe reconstruir el mismo estado de Explorer.
- No introducir coordenadas privadas en URL.

## 6. Diseño responsive

### Escritorio
- Columna lateral aproximada de 340–400 px.
- Mapa ocupa el espacio restante.
- Buscador y filtros en panel lateral o cabecera del panel.
- Lista con scroll propio solo si resulta necesario; evitar doble scroll confuso.

### Móvil
- Mapa ocupa el viewport disponible.
- Cabecera compacta para búsqueda/filtros.
- Bottom sheet con tres estados: contraído (resumen), intermedio (lista parcial), expandido (lista).
- Arrastrar el panel no debe interferir con los gestos del mapa cuando el usuario interactúa sobre el mapa.
- La lista debe poder abrirse sin gesto de arrastre, con botón accesible.

## 7. Estados y errores

- Loading del mapa: mostrar indicador sin bloquear lista.
- Error de MapLibre/tiles: mensaje discreto y lista funcional.
- Sin resultados: explicar cómo limpiar o cambiar búsqueda/filtros.
- Sin coordenadas: obra solo en lista.
- Sin foto: placeholder de marca no roto; no inventar imagen.
- Ubicación privada: nunca mostrar pin/dirección.
- Geolocalización denegada: no impedir el uso del mapa.
- Sin permiso: no solicitar ubicación automáticamente; solo ante acción explícita.

## 8. Rendimiento

- No destruir y recrear todos los marcadores en cada cambio si se puede actualizar una fuente GeoJSON de forma eficiente.
- Medir antes de optimizar; evitar abstracciones prematuras.
- No descargar imágenes grandes para miniaturas: usar `imageUrl(id, 480)` o tamaño apropiado.
- Lazy loading para imágenes de lista.
- Evitar listeners duplicados y liberar mapa, marcadores y listeners en `ngOnDestroy`.
- Carga dinámica de MapLibre solo en navegador.
- Si el volumen futuro lo requiere, evaluar carga por viewport y API; no implementar API/PostGIS ahora.

## 9. Arquitectura sugerida compatible con el proyecto

No crear todos estos archivos por obligación. Reutilizar el componente existente y extraer solo cuando haya una responsabilidad real.

- `features/mapa/mapa.page.ts`: contenedor/ruta y coordinación de estado.
- `shared/ui/mapa-murales.ts`: motor visual MapLibre, sin lógica de negocio de artistas.
- `core/data/obras-repository.token.ts`: contrato de datos.
- `core/data/json-obras.repository.ts`: implementación actual.
- `core/data/resolvers.ts`: datos de ruta.
- `core/tema/tema.service.ts`: tema del artista cuando aplique.
- `styles/mapa.css`: estilos del Explorer.

Si el componente actual acumula responsabilidades, se puede separar en componentes presentacionales (toolbar, filtros, lista, tarjeta, bottom sheet), pero no fragmentar por estética ni duplicar la lógica del mapa.

## 10. Criterios de aceptación

- `/` y `/:artista/mapa` siguen funcionando y prerenderizan.
- Global muestra todas las obras que corresponden al alcance público.
- Individual solo muestra obras vinculadas al artista de la ruta.
- Obras sin ubicación pública nunca generan pin.
- Las obras sin pin siguen accesibles en la lista.
- Buscar por título, autor y municipio funciona con acentos y sin ellos.
- Selección mapa/lista está sincronizada.
- Filtros combinables y limpiables.
- La ficha abre en la ruta actual `/m/:slug`.
- El mapa no se inicializa durante SSR/prerender.
- Si el mapa falla, la lista permanece usable.
- No se modifica `apps/ar`.
- Pruebas y build pasan.

## 11. Implementación (Fase 2)

- **Lógica pura con tests**: `core/data/filtros.ts` (pin, ubicación, autoría, búsqueda) y `core/data/explorer.ts` (filtros combinables, opciones derivadas de los datos, query params).
- **Ámbito**: `mapaResolver` entrega murales, ilustraciones y lienzos. Solo `tienePin()` (pública, confirmada, coordenadas en rango) crea pin; las demás quedan en la lista con «Ubicación privada», «Ubicación por confirmar» o «Sin ubicación en el mapa».
- **Marcadores**: se conservan como `<button>` HTML (nombre accesible, `aria-pressed`, 44 px, operables con teclado) en lugar de capas GeoJSON de canvas, que no son enfocables. Se crean una vez por obra y los filtros solo agregan, quitan o reacomodan; no se recrean por tecla.
- **Clustering**: no se activa. Con el volumen actual (5 pines, 2 en el mismo punto) no se justifica; los pines que comparten punto se abren en abanico visual sin mover sus coordenadas. Reevaluar con la API nativa de MapLibre cuando crezcan los datos.
- **Cámara**: encuadre automático una sola vez al cargar; después solo se mueve con «Ver en el mapa» (respeta `prefers-reduced-motion`).
- **Filtros**: artista (solo global), tipo, categoría, «En el mapa» y «Con realidad aumentada»; solo se ofrecen los que existen en el ámbito. Panel desplegable (celular y escritorio), chips de filtros aplicados con botón para quitar cada uno y «Limpiar». Conteo en `aria-live`.
- **URL**: `q`, `artista`, `tipo`, `categoria`, `ubicacion=1`, `ar=1`. Se lee después de hidratar (el HTML prerenderizado no tiene query) y se actualiza con `Location.replaceState` (sin navegación ni historial extra). Valores desconocidos se ignoran.
- **`obra=<slug>`** (Fase 5): la obra seleccionada. Lo usa «Ver en el mapa» de la ficha: abre el mapa con su tarjeta marcada y su pin centrado en cuanto el mapa carga. Solo aplica si la obra existe, tiene pin y pasa los filtros; si no, se ignora. La selección también se escribe en la URL (no son coordenadas, solo el slug público).
- **Hoja inferior (celular)**: contraída, intermedia y expandida; flota sobre el mapa sin redimensionarlo. Se abre con el botón del asa (accesible) o arrastrándola desde el asa; el arrastre no captura gestos del mapa.
- **Errores**: si MapLibre no inicia (p. ej. sin WebGL) se muestra un aviso y la hoja se expande; si las teselas no cargan, un aviso discreto. La lista funciona en ambos casos.
- **Pruebas**: `e2e/explorer.spec.ts` cubre los criterios de §10.

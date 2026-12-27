# Animura — Guía de implementación para Claude Code

**Versión:** 1.0  
**Objetivo:** instrucciones operativas para implementar el rediseño en el repositorio existente.

## 1. Instrucción principal

Trabaja sobre el código que existe. No reconstruyas Animura desde cero, no sustituyas el stack y no asumas que una propuesta de arquitectura ya está implementada.

Antes de cada tarea:
1. Lee `CLAUDE.md` y los documentos de `docs/ANIMURA-*.md`.
2. Inspecciona los archivos reales implicados y sus consumidores.
3. Resume qué vas a cambiar y qué no vas a cambiar.
4. Implementa una unidad pequeña y verificable.
5. Ejecuta pruebas/build relevantes.
6. Informa archivos modificados, decisiones, pruebas y pendientes.

No empieces la siguiente fase si la anterior deja fallos o regresiones.

## 2. Inventario técnico confirmado en el snapshot recibido

- Monorepo npm workspaces.
- Angular `^22.3.0` en `apps/web`.
- Angular SSR/prerender configurado.
- MapLibre GL `^5.0.0`.
- Fuentes Anton y Archivo ya instaladas.
- `apps/api` NestJS existe, pero en esta etapa no es la fuente de datos de la web pública.
- `apps/ar` usa A-Frame + MindAR y JavaScript vanilla; no tiene build step de Angular.
- `data/artistas.json` y `data/obras.json` son fuente de verdad.
- Tipos compartidos en `libs/shared/src/index.ts`.
- Acceso de componentes a datos mediante `OBRAS_REPOSITORY`.
- `JsonObrasRepository` es la implementación actual.
- `MapaPage` usa `MapaMurales`.
- `MapaMurales` carga MapLibre con import dinámico dentro de `afterNextRender`.
- Rutas actuales: `/`, `/m/:slug`, `/404`, `/:artista`, `/:artista/mapa`, fallback. *(Desde el 27 de diciembre de 2026, bajo `/es/`: ver `docs/INTERNATIONALIZATION-SEO-ROADMAP.md` §13.)*
- Rutas prerender definidas en `app.routes.server.ts`.
- Los estilos están divididos en `styles/base.css`, `tema.css`, `mapa.css`, `perfil.css`, `obra.css`.

Este inventario corresponde al ZIP analizado. Verifica siempre el estado actual del checkout de Claude Code antes de modificar.

## 3. Restricciones no negociables

- No reescribir `apps/ar`.
- No romper rutas públicas ni enlaces QR.
- No cambiar slugs o handles existentes.
- No introducir una API como dependencia de la web en esta fase.
- No cambiar JSON fuente sin validar `scripts/build-data.mjs` y los tipos.
- No acceder a datos desde componentes saltándose `OBRAS_REPOSITORY`.
- No construir URL de imágenes manualmente; usar `imageUrl`.
- No intercambiar orden de coordenadas: GeoJSON es `[lng, lat]`.
- No mostrar ubicación no pública.
- No introducir condición especial `if (handle === 'btaj')` para Premium.
- No introducir secretos, tokens o claves privadas en el repositorio.
- No usar `window`, `document` o `localStorage` durante SSR; seguir el patrón SSR-safe existente.
- No añadir dependencias sin justificar beneficio, tamaño, mantenimiento y alternativa.
- No eliminar tests existentes para hacer pasar el build.

## 4. Archivos de referencia

Inspeccionar antes de cambiar:
- `CLAUDE.md`
- `PLAN.md`
- `apps/web/src/app/app.routes.ts`
- `apps/web/src/app/app.routes.server.ts`
- `apps/web/src/app/features/mapa/mapa.page.ts`
- `apps/web/src/app/shared/ui/mapa-murales.ts`
- `apps/web/src/app/features/perfil/perfil.page.ts`
- `apps/web/src/app/features/obra/obra.page.ts`
- `apps/web/src/app/core/data/*`
- `apps/web/src/app/core/tema/tema.service.ts`
- `apps/web/src/styles.css`
- `apps/web/src/styles/*.css`
- `libs/shared/src/index.ts`
- `data/artistas.json`
- `data/obras.json`
- `package.json`

## 5. Fases y tareas

### Fase 0 — Auditoría de estado y baseline
- Revisar `git status`, branch y commits recientes.
- Instalar dependencias solo si el entorno lo requiere.
- Ejecutar `npm test` y `npm run build`.
- Registrar fallos preexistentes por separado.
- Capturar o describir las pantallas actuales en desktop y móvil si el entorno permite navegador.
- Revisar rutas prerender generadas.
- No modificar código en esta fase salvo corrección de bloqueo acordada.

**Salida:** informe de baseline y lista de riesgos.

### Fase 1 — Fundaciones visuales Animura
- Definir tokens de plataforma separados de los temas de artista.
- Consolidar tipografía, escala, espaciado, bordes, radios, capas y estados.
- Mantener presets de artista actuales.
- Rediseñar navegación y elementos comunes.
- Validar contraste, foco, responsive y movimiento reducido.

**Aceptación:** sistema visual consistente, sin regresiones en rutas y temas actuales.

### Fase 2 — Explorer global
- Evolucionar `MapaPage` y `MapaMurales` en lugar de sustituirlos.
- Establecer identidad visual propia de Animura para mapa global.
- Implementar filtros de tipo/categoría/artista/AR/ubicación según datos disponibles.
- Sincronizar lista y selección de mapa.
- Mejorar panel desktop y bottom sheet móvil.
- Mantener lista accesible aunque MapLibre falle.
- Mantener privacidad geográfica.

**Aceptación:** cumplir `ANIMURA-EXPLORER-SPEC.md`, pruebas y build.

### Fase 3 — Explorer individual
- Resolver artista por ruta existente.
- Filtrar por autoría usando el modelo real.
- Aplicar tema del artista sin alterar el tema global de Animura.
- Añadir navegación clara al portafolio.
- Probar artista con una obra, varias obras, coautorías y obras sin ubicación.

**Aceptación:** el mapa individual solo contiene obras atribuibles al artista según los datos.

### Fase 4 — Portafolios Standard / Premium
- Primero documentar el modelo de configuración que permita seleccionar la variante.
- No usar handles hardcodeados.
- Mantener estructura de datos compartida.
- Implementar Standard como base común.
- Implementar Premium como composición extendida y configurable.
- Usar BTAJ MX como primer caso de contenido/diseño Premium solo mediante configuración explícita y reusable.
- Asegurar fallback a Standard si falta configuración Premium.

**Aceptación:** un nuevo artista puede usar Standard o Premium cambiando datos/configuración, sin duplicar la aplicación ni obras.

### Fase 5 — Fichas de obra
- Mejorar jerarquía editorial, galería, autoría, proceso, datos técnicos y ubicación.
- Mantener `/m/:slug`.
- Mantener botón/flujo AR cuando `obra.ar` exista.
- Ocultar secciones sin datos.
- No alterar configuración de AR ni rutas servidas por Nginx.

**Aceptación:** todas las fichas prerenderizadas y accesibles; AR existente sigue funcionando.

**Implementado (diciembre 2026):**
- `features/obra/ficha.vista.ts` (puro, con tests) deriva proceso, más fotos, autores con rol y enlace, datos técnicos, ubicación y obras relacionadas. Las secciones viven en `features/obra/secciones/`.
- Barra de Animura arriba. En escritorio (>= 1024 px), dos columnas: historia y fotos a la izquierda; ficha técnica, «Dónde está» y encargo en un panel fijo. En el celular, una columna con el proceso como fila deslizable.
- «Dónde está» solo con ubicación pública. «Cómo llegar» y «Ver en el mapa» (`/?obra=<slug>`), solo con pin. En ubicaciones privadas, el encabezado muestra solo el municipio.
- «Más de [artista]»: hasta 3 obras del autor principal, cargadas en `obraResolver` para que salgan prerenderizadas.
- Pruebas: `e2e/fichas.spec.ts` recorre todas las obras (prerender, accesibilidad básica, secciones según datos, botón AR) y `e2e/explorer.spec.ts` cubre `?obra=`.

### Fase 6 — Calidad y optimización
- Probar Chrome, Safari móvil y Firefox cuando sea posible.
- Revisar responsive en anchos pequeños y grandes.
- Auditar accesibilidad básica.
- Revisar tamaño de bundle, imágenes y carga de mapa.
- Verificar SEO y metadatos prerenderizados.
- Ejecutar `npm run data`, `npm test` y `npm run build`.

**Aceptación:** sin errores críticos, sin regresiones conocidas y con checklist de QA completado.

**Implementado (diciembre 2026):** checklist, mediciones y pendientes en `docs/ANIMURA-QA.md`.
- nginx con gzip y caché inmutable solo para archivos con hash. `docker/probar-nginx.sh` lo verifica en CI.
- CSS de MapLibre solo con el mapa; presupuestos de tamaño más estrictos; imágenes de 240 px, WebP 72 y `sizes` ajustados.
- `robots.txt` y `sitemap.xml` generados; `og:image` JPG de 1200×630; JSON-LD.
- axe sin hallazgos en todas las rutas; «Saltar al contenido»; landmarks.
- Firefox y WebKit en CI; sin desborde a 320 ni a 1920 px.

## 6. Estrategia de pruebas

### Unitarias
- Filtros de obras.
- Asociación de obras a artistas por autoría.
- Normalización de búsqueda.
- Visibilidad de ubicaciones.
- Transformación GeoJSON `[lng, lat]`.
- Resolución de variante Standard/Premium y fallback.

### Componentes / integración
- Selección de pin sincroniza tarjeta.
- Tarjeta navega a `/m/:slug`.
- Filtros combinados y limpieza.
- Lista disponible cuando el mapa no carga.
- Mapa no se inicializa en SSR.
- Tema individual no contamina otras rutas.

### Regresión
- `/`
- `/:artista`
- `/:artista/mapa`
- `/m/:slug`
- `/m/:slug/vivo` (comprobación de que el enlace sigue apuntando al visor existente)
- QR existentes y URLs de producción cuando el entorno permita validarlas.

## 7. Definition of Done por tarea

Una tarea solo está terminada si:
- Cumple el comportamiento solicitado.
- No viola las restricciones de este documento.
- Tiene pruebas apropiadas o explicación de por qué no son viables.
- No introduce errores de consola relevantes.
- Mantiene responsive y accesibilidad.
- Build y tests relacionados pasan.
- Se actualiza documentación si cambió arquitectura, contrato o comportamiento.
- Claude informa exactamente qué verificó; no afirmar pruebas que no ejecutó.

## 8. Formato de reporte de Claude Code

Al terminar cada tarea, responder con:
1. **Resultado:** qué quedó implementado.
2. **Archivos:** lista de archivos creados/modificados.
3. **Decisiones:** decisiones técnicas relevantes y alternativas descartadas.
4. **Verificación:** comandos ejecutados y resultado real.
5. **Pendientes/riesgos:** lo que falta o no pudo verificarse.
6. **Siguiente tarea propuesta:** una sola tarea concreta.

## 9. Prompt inicial recomendado

Pega esto en Claude Code desde la raíz del repositorio:

> Lee `CLAUDE.md`, `PLAN.md` y todos los documentos `docs/ANIMURA-*.md`. No modifiques archivos todavía. Inspecciona el estado actual del repositorio, valida el inventario técnico descrito en `ANIMURA-IMPLEMENTATION.md` y ejecuta o identifica cómo ejecutar las pruebas y build. Devuélveme un informe de baseline: arquitectura real, diferencias respecto a la documentación, rutas críticas, riesgos de SSR/AR/mapa, pruebas existentes y un plan de tareas ordenadas. No implementes nada hasta que te confirme el plan.

## 10. Decisiones expresamente aplazadas

No decidir ni implementar sin una tarea posterior:
- Proveedor definitivo de tiles / estilo cartográfico de producción.
- Geocoding externo.
- API de obras y artistas.
- Base de datos espacial/PostGIS.
- Autenticación y panel de artista.
- Rutas de murales.
- Analítica avanzada.
- Modelo comercial, pagos o contratación.

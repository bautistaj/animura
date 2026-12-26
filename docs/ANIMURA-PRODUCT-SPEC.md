# Animura — Especificación de producto

**Versión:** 1.0  
**Fecha:** 26 de diciembre de 2026  
**Estado:** Base de implementación para Claude Code  
**Alcance:** Evolución de la web pública existente; no es una reescritura.

## 1. Visión

Animura es una plataforma para descubrir artistas, murales y obras, conocer sus historias y visitar sus portafolios. La experiencia combina:

1. **Explorer:** descubrimiento geográfico y editorial de obras.
2. **Artist Portfolios:** páginas públicas de artistas construidas sobre una estructura común y tematizable.
3. **Artwork Pages:** fichas individuales de obras, con historia, autoría, medios y acceso a AR cuando exista.
4. **Animura AR:** visor independiente existente. Debe preservarse.

La plataforma debe poder incorporar artistas sin crear una aplicación o sitio independiente por artista.

## 2. Objetivos del rediseño

- Hacer que descubrir obras sea la experiencia central de Animura.
- Dar más protagonismo visual a las fotografías y a las historias de las obras.
- Ofrecer una experiencia coherente en escritorio y móvil.
- Diferenciar la marca/plataforma Animura de la identidad visual de cada artista.
- Mantener una base de componentes, datos y rutas compartida.
- Preparar la evolución futura hacia cuentas, panel y API sin implementarlos ahora.

## 3. Usuarios y necesidades

### Visitante / público
- Explorar obras en un mapa.
- Buscar por título, artista, categoría o municipio.
- Abrir una ficha y conocer su historia.
- Encontrar un portafolio de artista.
- Abrir la experiencia AR cuando la obra la tenga habilitada.

### Artista
- Presentar su trabajo y trayectoria.
- Mostrar obras, autoría, proceso y enlaces.
- Facilitar contacto para colaboraciones o encargos.
- Mantener una identidad visual propia dentro de Animura.

### Administrador de Animura (fase futura)
- Gestionar artistas, obras, ubicaciones, publicación y medios.
- No se implementa en este alcance.

## 4. Arquitectura de producto

Una aplicación web Angular compartida consume los datos del repositorio `OBRAS_REPOSITORY`. En esta fase, `JsonObrasRepository` obtiene los datos estáticos. La interfaz no debe leer `artistas.json` u `obras.json` directamente desde componentes.

- **Global Explorer:** todas las obras públicas elegibles para el mapa.
- **Artist Explorer:** obras asociadas al artista de la ruta.
- **Artist Portfolio Standard:** estructura común con personalización temática.
- **Artist Portfolio Premium:** misma fuente de datos y contratos, con mayor libertad de composición visual.
- **Artwork Page:** ficha pública por slug.
- **AR Viewer:** aplicación independiente en `apps/ar`; no migrar ni reescribir.

Premium no es una segunda aplicación ni una copia de datos. Es una variante de presentación dentro de la plataforma compartida.

## 5. Modelo Standard / Premium

### Standard
Debe incluir:
- Portada con nombre, biografía corta y foto/obra destacada.
- Galería de obras.
- Datos disponibles de técnica, año, categoría y ubicación.
- Sección biográfica si hay información.
- Enlaces públicos y contacto si existen.
- Acceso al mapa individual.
- Diseño responsive y accesible.

### Premium
Incluye todo lo anterior y habilita una composición editorial ampliada:
- Hero y portada con tratamiento visual propio.
- Obra destacada con mayor jerarquía.
- Galería con presentaciones alternativas.
- Sección de proceso / detrás de la obra cuando existan medios.
- Bloques editoriales configurables a partir de datos.
- CTA de contacto/contratación más prominente.
- Tema visual más expresivo.

La selección Standard/Premium debe modelarse explícitamente en los datos/configuración del artista cuando se implemente. No inferirla por handle, nombre, número de obras ni por `handle === 'btaj'`. Mientras no exista ese campo, mantener el comportamiento actual y no introducir una excepción codificada para un artista.

## 6. Principios de experiencia

- La obra es protagonista; la interfaz no debe competir con ella.
- La identidad Animura debe ser reconocible, mientras que el tema del artista se aplica en su portafolio y en elementos contextuales.
- El mapa debe ser legible antes que decorativo.
- No ocultar contenido esencial detrás de hover.
- Toda interacción debe poder operarse con teclado y tacto.
- La ubicación privada o no confirmada nunca debe mostrarse como pin exacto.
- No inventar autorías, ubicaciones, historias ni datos faltantes.
- Las secciones sin datos se ocultan o muestran un estado vacío intencional, no placeholders engañosos.

## 7. Alcance de esta iniciativa

### Incluido
- Rediseño visual de la web pública.
- Explorer global y por artista.
- Portafolios Standard/Premium sobre la misma arquitectura.
- Mejora de fichas de obra.
- Diseño responsive, accesibilidad, SEO y rendimiento.
- Documentación y pruebas.

### Excluido
- Login, registro y roles.
- Panel administrativo/CMS.
- API de gestión completa.
- Pagos, reservas o contratación transaccional.
- Comentarios, likes o red social.
- Rutas de murales con navegación paso a paso.
- Reescritura del visor AR.
- Migración de datos a PostGIS.
- Aplicación móvil nativa.

## 8. Restricciones y compatibilidad

- Mantener Angular y SSR/prerender actuales.
- Mantener MapLibre GL como motor cartográfico salvo que una prueba técnica documente una razón concreta para cambiarlo.
- Mantener `data/artistas.json` y `data/obras.json` como fuente de verdad en esta fase.
- Mantener `OBRAS_REPOSITORY` como única abstracción de acceso a datos.
- Mantener `imageUrl(id, tamaño)` para construir URLs de medios.
- Mantener las rutas públicas estables descritas en `CLAUDE.md`.
- No cambiar contratos compartidos sin revisar todos sus consumidores.
- No modificar `apps/ar` salvo corrección indispensable, justificada y aprobada explícitamente.

## 9. Métricas de éxito cualitativas

- Un visitante entiende qué es Animura y cómo explorar en pocos segundos.
- Puede encontrar una obra mediante mapa o lista.
- Puede pasar de mapa a ficha y de ficha a portafolio sin perder contexto.
- El mapa es usable en móvil sin tapar el contenido con controles.
- Añadir un artista nuevo requiere datos y tema, no duplicar páginas/componentes.
- Las páginas siguen funcionando con JavaScript limitado gracias al HTML prerenderizado.

## 10. Definición de terminado del producto

La iniciativa se considera lista cuando:
- Explorer global e individual funcionan con los datos reales.
- Las páginas de artista Standard y Premium comparten repositorio, contratos y componentes base.
- Las fichas de obra y enlaces AR existentes siguen funcionando.
- Las rutas públicas antiguas permanecen válidas.
- Build, tests y prerender pasan.
- Se han revisado los estados loading, vacío, error, sin imagen y sin ubicación.
- Se valida en móvil y escritorio.

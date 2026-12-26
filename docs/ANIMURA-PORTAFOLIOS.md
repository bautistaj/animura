# Animura — Portafolios Standard y Premium

**Estado:** modelo aprobado el 26 de diciembre de 2026 (Fase 4). Implementación por pasos; ver §6.

## 1. Principio

Standard y Premium usan la misma ruta (`/:artista`), el mismo repositorio (`OBRAS_REPOSITORY`), las mismas obras, SEO, tema y componentes de sección. Premium no es otra aplicación ni una copia de datos: es otra composición de las mismas piezas.

La variante se elige **solo** con el campo `portafolio` de `data/artistas.json`. Nunca por handle, nombre ni número de obras.

## 2. Modelo (`libs/shared`)

```ts
type VariantePortafolio = 'standard' | 'premium';
type EstiloPortada = 'foto-completa' | 'dividida' | 'tipografica';
type PresentacionGaleria = 'mosaico' | 'lista-grande';

interface PortafolioArtista {
  variante: VariantePortafolio;
  premium?: ConfigPremium;        // solo con variante 'premium'
}
interface ConfigPremium {
  portada?: { estilo: EstiloPortada };
  galeria?: { presentacion: PresentacionGaleria };
  bloques?: BloquePremium[];      // si falta: orden Premium por defecto
}
type BloquePremium =
  | { tipo: 'murales' } | { tipo: 'ilustraciones' }
  | { tipo: 'proceso'; obra?: Slug }     // sin obra: la primera con boceto y trazo
  | { tipo: 'destacada'; obra: Slug }
  | { tipo: 'cita'; texto: string; fuente?: string }
  | { tipo: 'cifras' } | { tipo: 'mapa' } | { tipo: 'firma' } | { tipo: 'contacto' };
```

Ejemplo:

```json
"portafolio": {
  "variante": "premium",
  "premium": {
    "portada": { "estilo": "foto-completa" },
    "galeria": { "presentacion": "mosaico" },
    "bloques": [{ "tipo": "cifras" }, { "tipo": "murales" }, { "tipo": "destacada", "obra": "la-ofrenda-que-regresa" }, { "tipo": "contacto" }]
  }
}
```

## 3. Reglas de resolución

Implementadas en `apps/web/src/app/core/portafolio/portafolio.ts` (`resolverPortafolio`, con tests).

| Caso | Resultado |
|---|---|
| Sin `portafolio`, o `variante: 'standard'` | Standard |
| `variante: 'premium'` sin objeto `premium` | Standard (`motivo: 'premium sin configuración'`) |
| Premium cuyos bloques no tienen datos | Standard (`motivo: 'premium sin bloques con datos'`) |
| Premium sin `bloques` | Orden por defecto: cifras, murales, proceso, ilustraciones, mapa, firma, contacto |
| Estilo de portada o galería inválido | `foto-completa` / `mosaico` |

- Un bloque sin datos se omite: murales o ilustraciones sin obras, proceso sin boceto y trazo, destacada que no es del artista, cita vacía, mapa sin ubicaciones públicas, firma sin `bioLarga`, contacto sin canales.
- Bloques únicos (todos salvo `cita` y `destacada`) aparecen una sola vez; se toma el primero.
- No se inventa contenido. `cita` es el único texto editorial libre y lo escribe el artista.

## 4. Qué incluye cada variante

| Sección | Standard | Premium |
|---|---|---|
| Portada | Estilo fijo | `foto-completa`, `dividida` o `tipografica` |
| Murales e ilustraciones | Cuadrícula | `mosaico` o `lista-grande` |
| Datos de obra, bio, enlaces, contacto, franja del mapa | Sí | Sí |
| Reconocimientos | Una línea | Bloque `cifras` |
| Proceso, obra destacada, cita | No | Sí |
| Botón de encargo | Normal | Más prominente |
| Barra de Animura, «Más artistas», pie | Sí | Sí |

Ningún bloque repite la foto de portada cuando su única obra es la de la portada: se muestra compacto (título, lugar y «cobra vida», sin imagen). Aplica a Standard y Premium.

Orden de Standard: murales, mapa, ilustraciones, firma, contacto (el del portafolio original), con la línea de trayectoria bajo la portada.

## 5. Validación de datos

`scripts/lib/validar-portafolio.mjs` (tests con `node --test`, en `npm test`) corre dentro de `npm run data` y rompe el build si:
- `variante` no es `standard` o `premium`;
- `portada.estilo` o `galeria.presentacion` no son válidos;
- un bloque tiene tipo desconocido;
- `proceso` o `destacada` apuntan a una obra inexistente o de otro artista;
- `destacada` no tiene `obra`, o `cita` tiene `texto` vacío.

## 6. Pasos de implementación

1. Tipos, resolución y validación. **Hecho.**
2. Extraer las secciones del perfil a componentes, sin cambio visible. **Hecho.**
3. Standard con orden fijo y sin foto repetida. **Hecho.**
4. Premium: bloques, estilos de portada y galería; configuración de BTAJ MX.
5. Pruebas e2e (BTAJ Premium, La Calle del Café Standard, Premium inválido → Standard).

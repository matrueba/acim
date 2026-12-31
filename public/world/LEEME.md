# Pedroso de Acim para la web: qué hay en esta carpeta y cómo cargarlo

Todo está listo para three.js (también con React Three Fiber). En total son 49 MB. No hay coches ni personajes.

| Archivo | Peso | Contenido |
|---|---|---|
| `pueblo.glb` | 21,0 MB | Casas, muros, calles y suelo del casco |
| `monumentos.glb` | 9,1 MB | 12 edificios y zonas singulares, un nodo con nombre para cada uno |
| `camino.glb` | 5,8 MB | Subida a El Palancar |
| `palancar.glb` | 5,6 MB | Entorno del convento |
| `laguna.glb` | 1,0 MB | Laguna de San Juan y dos charcas al oeste del pueblo, con su terreno |
| `modelos.glb` | 3,1 MB | Árboles, matas, hierba, rocas, faroles, macetas, mesas, sillas y sombrillas, una sola vez cada uno |
| `instancias.json` | 0,6 MB | Dónde va cada copia de `modelos.glb` |
| `fondo.glb` | 1,3 MB | Terreno sencillo de alrededor y relieve lejano para el horizonte |
| `colisiones.glb` | 1,4 MB | Mallas simples e invisibles para el juego y para detectar clics |
| `sitios.json` | 6 KB | 13 lugares pulsables: texto, cámara aérea y punto de inicio a pie |
| `escena.json` | 12 KB | Sol, cielo, tono de imagen, medidas del jugador y límites |
| `cielo.hdr` | 0,2 MB | Cielo e iluminación ambiente |

Para la primera carga bastan `pueblo`, `monumentos`, `modelos` y los JSON. `camino`, `palancar`, `laguna` y `fondo` pueden llegar después.

## Copiar a la web

Copia los 12 archivos de datos (los 8 `.glb`, los 3 `.json` y `cielo.hdr`) a una sola carpeta pública, por ejemplo `public/pedroso/`, y sustituye los que hubiera. Van juntos: forman una misma versión, revisada el 31 de diciembre de 2026, y no conviene mezclarlos con versiones anteriores.

## Coordenadas

- 1 unidad es 1 metro. Y hacia arriba, X hacia el este y −Z hacia el norte.
- El origen es ETRS89 / UTM 29N (721500, 4411500) a 440 m de altitud: `este = 721500 + x`, `norte = 4411500 − z`, `altitud = 440 + y`.
- Todos los archivos comparten el origen. Se añaden a la escena sin moverlos.

## Cargar los modelos

Los GLB usan compresión Meshopt y texturas WebP. `GLTFLoader` necesita el decodificador:

```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
```

`useGLTF` de drei ya lo incluye.

## Luz y tono

Con estos valores, que están en `escena.json`, la imagen se parece a la de Blender:

```js
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 0.62;

scene.background = scene.environment = hdr;            // cielo.hdr
hdr.mapping = THREE.EquirectangularReflectionMapping;

const sol = new THREE.DirectionalLight(new THREE.Color(...escena.sol.color_lineal), escena.sol.intensidad);
sol.position.copy(centro).addScaledVector(new THREE.Vector3(...escena.sol.direccion), 600);
sol.target.position.copy(centro);                      // el punto que mira la cámara
```

React Three Fiber usa `ACESFilmicToneMapping` si no se indica otro. Con `AgXToneMapping` los colores salen lavados.

## Detalle del suelo

Vista desde el aire, la textura del suelo es suficiente. A pie se ve borrosa, así que cada material `Suelo_*` lleva una segunda textura repetida, guardada en el canal de oclusión. Hay que multiplicarla por el color:

```js
gltf.scene.traverse((o) => {
  const m = o.material;
  if (!o.isMesh || !m.name.startsWith('Suelo_') || m.userData.detalle) return;
  m.userData.detalle = true;
  m.aoMapIntensity = 0;
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      '#include <map_fragment>\n diffuseColor.rgb *= texture2D(aoMap, vAoMapUv).r / 0.72;'
    );
  };
});
```

Esto funciona con `WebGLRenderer`, no con `WebGPURenderer`.

## Árboles, plantas y mobiliario

`instancias.json` se organiza por grupo, modelo y zona. `datos` es una lista plana con 6 números por copia: `x, y, z, giroY, escala, escalaY`.

| Grupo | Copias | Nodo en `modelos.glb` |
|---|---|---|
| `arboles` | 5 525 | `encina_a_0`, `encina_a_1`, `encina_a_2`… |
| `hierba` | 7 200 | igual que la clave |
| `matas` | 1 624 | igual que la clave |
| `rocas` | 1 188 | igual que la clave |
| `mobiliario` | 444 | igual que la clave |

```js
function copias(nodo, datos) {
  const n = datos.length / 6, giro = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4();
  nodo.traverse((o) => {
    if (!o.isMesh) return;
    const im = new THREE.InstancedMesh(o.geometry, o.material, n);
    for (let i = 0; i < n; i++) {
      const [x, y, z, g, e, ey] = datos.slice(i * 6, i * 6 + 6);
      im.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), giro.setFromAxisAngle(Y, g), new THREE.Vector3(e, ey, e)));
    }
    scene.add(im);
  });
}
```

Cada árbol tiene tres niveles según la distancia a la cámara:

| Nivel | Triángulos | Distancia probada |
|---|---|---|
| `_0` | unos 500 | menos de 35 m |
| `_1` | unos 140 | de 35 a 130 m |
| `_2` | 10 | más de 130 m |

La hierba se ha probado hasta 70 m, y las matas y rocas hasta 140 m. Conviene recalcular el reparto cuando la cámara se haya movido unos metros, no en cada fotograma.

## Sitios pulsables

Cada entrada de `sitios.json` tiene:

- `id`, `nombre`, `tipo` y `texto`.
- `nodo`: nombre del nodo en `monumentos.glb`. Es `null` en la plaza, el ayuntamiento, la Calle Real, la subida y la laguna, que no son un edificio suelto de ese archivo.
- `marcador`: punto para colocar el icono.
- `vuelo`: `camara` y `objetivo` para la vista aérea inclinada.
- `a_pie`: `posicion` de los pies y `giroY` de la cámara para empezar a caminar.

Para que se pueda pulsar cualquier casa, lanza el rayo contra `colisiones.glb`: cada `Colision_Casa_*` guarda en `userData` la referencia catastral, el año, el uso y las plantas. En `pueblo.glb` las casas van unidas en bloques para dibujar más rápido.

## Caminar en primera persona

Con Rapier, cada malla de `colisiones.glb` es un cuerpo fijo de tipo *trimesh*. Las posiciones están en metros y sin transformaciones:

```js
const desc = RAPIER.ColliderDesc.trimesh(vertices, indices, RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES);
```

- **Jugador:** cápsula de 1,75 m de alto y 0,30 m de radio, ojos a 1,65 m, escalón de 0,35 m y pendiente máxima de 50°.
- **`Colision_limite`:** muro invisible que impide salir de la zona modelada. El mismo contorno está en `escena.json` como `limite_xz`.
- **Sin colisión:** árboles, plantas, rocas, faroles, mesas y sillas. Si quieres que frenen al jugador, crea cilindros con las posiciones de `instancias.json`.
- **Agua de la laguna:** no tiene colisión. El fondo de `colisiones.glb` está unos 40 cm bajo el agua, así que el jugador puede vadearla sin hundirse.
- **Interiores:** no hay. El jugador no puede entrar en los edificios.

## Qué se ha comprobado

- El validador oficial de glTF no da errores en ninguno de los 8 archivos.
- La carga y las 13 vistas aéreas y 13 a pie, con three.js en Chrome y una gráfica integrada AMD, a 960 × 600: entre 10 y 20 ms por fotograma y de 0,6 a 1,6 millones de triángulos, con las sombras recalculadas cada vez.
- El paseo, con una cápsula de Rapier sin gráficos: desde los 13 puntos de inicio en 8 direcciones, sin caídas. Tampoco se sale por ninguno de los 58 puntos probados del límite.

No se ha probado en móvil ni con React Three Fiber.

## Si va lento

1. Calcula las sombras una sola vez, o solo cerca de la cámara (`renderer.shadowMap.autoUpdate = false`).
2. Limita `setPixelRatio` a 1,5.
3. Acorta las distancias de los árboles y quita la hierba en la vista aérea.
4. En móvil, reduce las texturas a la mitad o conviértelas a KTX2, que ocupa mucha menos memoria de vídeo: `npx @gltf-transform/cli`. Para KTX2 hace falta instalar KTX-Software.

## Qué es inventado o estimado

- **Inventado:** posición de mesas, sillas, macetas, faroles, cables, señales y parque infantil. Se pueden quitar sin tocar lo demás: son los nodos `Mobiliario_*`, `Parque_infantil_*`, `Cables_*` y `Rotulos_*`, y el grupo `mobiliario`.
- **Estimado:** la puerta de madera de la casa blanca de la esquina de la calle Machurro; en la piscina, la rampa y la barandilla de entrada al bar, la puerta del porche y las fachadas que no salen en la foto del Catastro; en el pabellón, todo salvo el frontal que mira al bar; profundidad, nivel del agua y plantas de orilla de la laguna; alturas de los edificios, fachadas sin foto, laterales del convento e interior del cementerio.
- **Textos de `sitios.json`:** son breves y conviene que alguien del pueblo los revise. No se ha encontrado una fuente sobre la Torre del Reloj.

## Créditos que debe mostrar la web

- © Colaboradores de OpenStreetMap (licencia ODbL).
- Instituto Geográfico Nacional (relieve y ortofoto PNOA).
- Dirección General del Catastro (edificios y parcelas).

Las texturas y plantas de Poly Haven son CC0 y no exigen crédito. Comprueba la fórmula exacta de cada organismo antes de publicar.

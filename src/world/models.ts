import { useLoader } from '@react-three/fiber'
import { Mesh, type MeshStandardMaterial, type Object3D, type Texture } from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader, type GLTFParser } from 'three/addons/loaders/GLTFLoader.js'
import { useStore } from '../store.ts'
import { worldUrl } from './data.ts'
import { Heightmap } from './heightmap.ts'
import { remodelPoolBar } from './poolBar.ts'

/** The GLBs keep the names they are exported from Blender with. */
const FILES = ['pueblo', 'camino', 'palancar', 'monumentos', 'fondo', 'modelos', 'colisiones'] as const

/** All the GLBs at once, so that no section has to wait for another. */
export function useModels() {
  const gltfs = useLoader(loader, FILES.map((file) => worldUrl(`${file}.glb`)))
  const [village, road, palancar, landmarks, background, props, collisions] = gltfs.map((gltf) => gltf.scene)
  return { village, road, palancar, landmarks, background, props, collisions }
}

const heightmaps = new WeakMap<Object3D, Heightmap>()

/** How high the terrain is at any point. */
export function useHeightmap() {
  const { collisions } = useModels()
  let heightmap = heightmaps.get(collisions)
  if (!heightmap) {
    heightmap = new Heightmap(collisions)
    heightmaps.set(collisions, heightmap)
  }
  return heightmap
}

const downloads = new Map<string, { bytes: number; total: number }>()

function trackDownload(url: string, { loaded, total }: ProgressEvent) {
  downloads.set(url, { bytes: loaded, total })
  if (downloads.size < FILES.length) return
  let bytes = 0
  let all = 0
  for (const download of downloads.values()) {
    bytes += download.bytes
    all += download.total
  }
  if (all > 0) useStore.setState({ progress: Math.min(bytes / all, 1) })
}

/*
 * The GLBs repeat textures between them (roof tiles, granite, wood...).
 * Sharing them takes GPU memory from about 1,000 MB down to 665 MB.
 */
const textures = new Map<string, Promise<Texture>>()

function shareTextures(parser: GLTFParser) {
  const loadImage = parser.loadTextureImage.bind(parser)

  parser.loadTextureImage = (textureIndex, imageIndex, imageLoader) => {
    const { images, textures: definitions, samplers, bufferViews } = parser.json
    const { name, bufferView } = images[imageIndex]
    const load = () =>
      loadImage(textureIndex, imageIndex, imageLoader).then((texture) => {
        // Without this, the ground and the walls blur when seen at an angle.
        // (A failed image arrives as null, even if the types say otherwise.)
        if (texture) texture.anisotropy = 8
        return texture
      })
    if (!name) return load()

    const sampler = samplers?.[definitions[textureIndex].sampler]
    const key = JSON.stringify([name, bufferViews?.[bufferView]?.byteLength, sampler])
    let shared = textures.get(key)
    if (!shared) {
      shared = load()
      textures.set(key, shared)
    }
    return shared
  }

  return { name: 'SHARED_TEXTURES' }
}

const materials = new Map<string, MeshStandardMaterial>()

/** A single roof tile material for the whole village: fewer changes when drawing. */
function shareMaterial(m: MeshStandardMaterial) {
  const key = [
    m.name, m.vertexColors, m.flatShading, m.side, m.transparent, m.opacity, m.alphaTest,
    m.color.getHexString(), m.roughness, m.metalness, m.map?.uuid, m.normalMap?.uuid,
  ].join('|')
  const shared = materials.get(key) ?? m
  materials.set(key, shared)
  return shared
}

/**
 * The ground photo has 9 cm per pixel: up close it is a smudge. The fine grain
 * comes in a texture that repeats every 2.4 m, stored in the occlusion slot
 * because glTF has no other. There it would only affect the shade, so it is
 * multiplied by the colour. 0.714 is its mean grey: from afar the tone is the same.
 */
function addGroundDetail(ground: MeshStandardMaterial) {
  ground.aoMapIntensity = 0
  ground.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      #ifdef USE_AOMAP
        diffuseColor.rgb *= texture2D( aoMap, vAoMapUv ).r / 0.714;
      #endif`,
    )
  }
}

function prepare(root: Object3D) {
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return
    object.material = shareMaterial(object.material)
    if (object.material.name.startsWith('Suelo_')) addGroundDetail(object.material)
    object.receiveShadow = true
    // The ground casts no shadow on anything, and that of the cables is just noise.
    object.castShadow = !/Suelo|Fondo|Cables/.test(`${object.parent?.name} ${object.name}`)
  })
}

class ModelLoader extends GLTFLoader {
  constructor() {
    super()
    this.setMeshoptDecoder(MeshoptDecoder)
    this.register(shareTextures)
  }

  override load(...[url, onLoad, , onError]: Parameters<GLTFLoader['load']>) {
    super.load(
      url,
      (gltf) => {
        prepare(gltf.scene)
        remodelPoolBar(gltf.scene)
        onLoad(gltf)
      },
      (event) => trackDownload(url, event),
      onError,
    )
  }
}

const loader = new ModelLoader()

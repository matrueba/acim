import { use } from 'react'

/*
 * The JSON files are exported from Blender along with the GLBs, with their keys
 * in Spanish. They are translated here, and nothing else has to know about it.
 * 1 unit = 1 metre, Y is up, X is east and -Z is north.
 */

export type Vec3 = [x: number, y: number, z: number]
type Range = [min: number, max: number]

export interface SceneData {
  sun: { direction: Vec3; intensity: number; color: Vec3 }
  environment: { file: string; intensity: number }
  exposure: number
  /** Measurements of whoever walks around the village. `start` is a place id. */
  walk: { eyeHeight: number; radius: number; height: number; step: number; maxSlope: number; start: string }
  /** Limits of the aerial camera. The pitch is in degrees above the horizon. */
  flight: { pitch: Range; distance: Range; center: Vec3 }
  /** Outline of the area one can move around in. */
  boundary: [x: number, z: number][]
}

export interface Place {
  id: string
  name: string
  text: string
  /** Name of the building in monumentos.glb, if it has one. */
  node: string | null
  marker: Vec3
  flight: { camera: Vec3; target: Vec3 }
  onFoot: { position: Vec3; heading: number }
}

/** Numbers per copy in the instance lists: x, y, z, heading, scale, height scale. */
export const INSTANCE_SIZE = 6

/** For each kind of thing, every model and the list of its copies. */
export type Instances = Record<'trees' | 'grass' | 'bushes' | 'rocks' | 'furniture', Record<string, number[]>>

interface RawScene {
  sol: { direccion: Vec3; intensidad: number; color_lineal: Vec3 }
  entorno: { archivo: string; intensidad: number }
  render: { exposicion: number }
  paseo: {
    altura_ojos: number
    radio: number
    altura: number
    escalon: number
    pendiente_max: number
    inicio: string
  }
  vuelo: { inclinacion_grados: Range; distancia: Range; centro: Vec3 }
  limite_xz: [x: number, z: number][]
}

const toScene = ({ sol, entorno, render, paseo, vuelo, limite_xz }: RawScene): SceneData => ({
  sun: { direction: sol.direccion, intensity: sol.intensidad, color: sol.color_lineal },
  environment: { file: entorno.archivo, intensity: entorno.intensidad },
  exposure: render.exposicion,
  walk: {
    eyeHeight: paseo.altura_ojos,
    radius: paseo.radio,
    height: paseo.altura,
    step: paseo.escalon,
    maxSlope: paseo.pendiente_max,
    start: paseo.inicio,
  },
  flight: { pitch: vuelo.inclinacion_grados, distance: vuelo.distancia, center: vuelo.centro },
  boundary: limite_xz,
})

interface RawPlace {
  id: string
  nombre: string
  texto: string
  nodo: string | null
  marcador: Vec3
  vuelo: { camara: Vec3; objetivo: Vec3 }
  a_pie: { posicion: Vec3; giroY: number }
}

const toPlaces = ({ sitios }: { sitios: RawPlace[] }): Place[] =>
  sitios.map(({ id, nombre, texto, nodo, marcador, vuelo, a_pie }) => ({
    id,
    name: nombre,
    text: texto,
    node: nodo,
    marker: marcador,
    flight: { camera: vuelo.camara, target: vuelo.objetivo },
    onFoot: { position: a_pie.posicion, heading: a_pie.giroY },
  }))

/** Every model has its copies split by zone. */
type RawGroup = Record<string, Record<string, { datos: number[] }>>
type RawInstances = Record<'arboles' | 'hierba' | 'matas' | 'rocas' | 'mobiliario', RawGroup>

const joinZones = (group: RawGroup) =>
  Object.fromEntries(
    Object.entries(group).map(([model, zones]) => [model, Object.values(zones).flatMap(({ datos }) => datos)]),
  )

export const toInstances = (raw: RawInstances): Instances => ({
  trees: joinZones(raw.arboles),
  grass: joinZones(raw.hierba),
  bushes: joinZones(raw.matas),
  rocks: joinZones(raw.rocas),
  furniture: joinZones(raw.mobiliario),
})

export const worldUrl = (file: string) => `${import.meta.env.BASE_URL}world/${file}`

const reads = new Map<string, Promise<unknown>>()

function read<Raw, Data>(file: string, translate: (raw: Raw) => Data) {
  let data = reads.get(file)
  if (!data) {
    data = fetch(worldUrl(file)).then(async (response) => {
      if (!response.ok) throw new Error(`Could not read ${file} (${response.status})`)
      return translate(await response.json())
    })
    reads.set(file, data)
  }
  return data as Promise<Data>
}

export const useSceneData = () => use(read('escena.json', toScene))
export const usePlaces = () => use(read('sitios.json', toPlaces))
export const useInstances = () => use(read('instancias.json', toInstances))

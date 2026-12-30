import { INSTANCE_SIZE, useInstances, type Instances } from './data.ts'
import { isInside, nearestOnLine, type Point } from './geometry.ts'
import type { Heightmap } from './heightmap.ts'
import { useHeightmap } from './models.ts'
import trees from './trees.json' with { type: 'json' }

/*
 * instancias.json scatters plants all the way from the village to El Palancar.
 * Here they are thinned out to the ones worth seeing, and around the village the
 * trees go where they really are. The exported file is not touched: the next one
 * will go through the same process.
 */

/** The village and the land around it that keeps its plants. */
const VILLAGE: Point[] = [
  [-110, -600], [405, -600], [402, -468], [372, -452], [340, -374], [230, -298], [152, -207], [138, -105],
  [137, 70], [118, 186], [88, 218], [42, 232], [-106, 230], [-140, 206], [-163, 166], [-170, 116],
  [-198, 98], [-231, 22], [-239, -22], [-229, -256], [-204, -282], [-136, -312], [-121, -400],
]

/** The same around the convent, the restaurant and the way up to them. */
const PALANCAR: Point[] = [
  [862, 182], [905, 170], [985, 172], [1022, 206], [1084, 470], [1078, 555], [1040, 612], [840, 612],
  [822, 560], [828, 480], [820, 420],
]

/** The middle of the road that joins them. */
const ROAD: Point[] = [
  [333, -447], [337, -424], [353, -398], [421, -350], [446, -339], [465, -334], [479, -334], [550, -342],
  [563, -341], [632, -349], [655, -354], [682, -354], [700, -348], [775, -302], [831, -255], [849, -244],
  [909, -223], [937, -222], [948, -218], [955, -212], [964, -200], [970, -188], [971, -163], [956, -136],
  [918, -81], [912, -58], [912, -42], [914, -29], [931, 25], [928, 101], [936, 122], [969, 162],
  [984, 185], [993, 205], [1000, 235], [1004, 301],
]

/** How far from the middle of the road there are plants: just a line on each side. */
const ROADSIDE = 10

/** The area where the trees were counted one by one on a satellite photo... */
const COUNTED: Point[] = [[-322, -322], [215, -338], [234, 212], [-303, 229]]

/** ...except between the houses, where the ones in instancias.json fit better. */
const STREETS: Point[] = [
  [-152, -264], [-36, -264], [-33, -197], [2, -190], [10, -132], [33, -112], [40, -50], [37, 18],
  [27, 60], [30, 166], [-4, 178], [-62, 122], [-106, 22], [-101, -68], [-151, -74], [-152, -117],
  [-110, -122], [-113, -226], [-152, -234],
]

/**
 * Models for each species in trees.json, which has the x and z of the trees in that
 * photo and of a few more that fill the gaps along the road.
 */
const MODELS = { oaks: ['encina_a', 'encina_b'], olives: ['olivo_a'] }

/** Metres that the trunks go into the ground, so that none is left hanging. */
const ROOTS = 0.06

/** Looks random, but it is always the same for the same plant. From 0 to 1. */
function chance(x: number, z: number, seed: number) {
  const n = Math.sin(x * 127.1 + z * 311.7 + seed * 74.7) * 43758.5453
  return n - Math.floor(n)
}

/** Moves a point up to 15 m, or the woods would look cut along a ruler. */
const fray = ([x, z]: Point): Point => [x + (chance(x, z, 4) - 0.5) * 30, z + (chance(x, z, 5) - 0.5) * 30]

const isNearRoad = (at: Point) => {
  const [x, z] = nearestOnLine(at, ROAD)
  return Math.hypot(at[0] - x, at[1] - z) < ROADSIDE
}

const isWorthSeeing = (at: Point) => {
  const nearby = fray(at)
  return isInside(nearby, VILLAGE) || isInside(nearby, PALANCAR) || isNearRoad(at)
}

const isCounted = (at: Point) => isInside(at, COUNTED) && !isInside(at, STREETS)

function select(models: Record<string, number[]>, keep: (at: Point) => boolean) {
  const selection: Record<string, number[]> = {}
  for (const [model, copies] of Object.entries(models)) {
    selection[model] = []
    for (let i = 0; i < copies.length; i += INSTANCE_SIZE) {
      if (keep([copies[i], copies[i + 2]])) selection[model].push(...copies.slice(i, i + INSTANCE_SIZE))
    }
  }
  return selection
}

function plant(models: Record<string, number[]>, positions: number[], heightmap: Heightmap, names: string[]) {
  for (let i = 0; i < positions.length; i += 2) {
    const [x, z] = [positions[i], positions[i + 1]]
    const name = names[Math.floor(chance(x, z, 0) * names.length)]
    const heading = chance(x, z, 1) * Math.PI * 2
    const width = 0.75 + chance(x, z, 2) * 0.5
    const height = width * (0.9 + chance(x, z, 3) * 0.2)
    models[name] ??= []
    models[name].push(x, heightmap.at(x, z) - ROOTS, z, heading, width, height)
  }
}

/** Takes out the plants that are not needed and puts in the trees that were missing. */
export function landscape(instances: Instances, heightmap: Heightmap): Instances {
  const kept = select(instances.trees, (at) => isWorthSeeing(at) && !isCounted(at))
  plant(kept, trees.oaks, heightmap, MODELS.oaks)
  plant(kept, trees.olives, heightmap, MODELS.olives)

  return {
    ...instances,
    trees: kept,
    bushes: select(instances.bushes, isWorthSeeing),
    grass: select(instances.grass, isWorthSeeing),
  }
}

const landscaped = new WeakMap<Instances, Instances>()

/** What instancias.json places on the map, with the plants already sorted out. */
export function useScenery() {
  const instances = useInstances()
  const heightmap = useHeightmap()
  let scenery = landscaped.get(instances)
  if (!scenery) {
    scenery = landscape(instances, heightmap)
    landscaped.set(instances, scenery)
  }
  return scenery
}

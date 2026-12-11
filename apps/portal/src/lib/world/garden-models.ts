import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry } from 'three'
import { fieldPlots, gardenBedZ, gardenEntrance, plantStage, plotPlant, plotPositions, plotSize, type Crop, type Garden, type GardenPlot } from './garden'

export function createGardenModels() {
  const root = new Group()
  const box = new BoxGeometry(1, 1, 1)
  const sphere = new SphereGeometry(1, 12, 8)
  const stem = new CylinderGeometry(1, 1, 1, 8)
  const cone = new ConeGeometry(1, 1, 10)
  const palette = {
    dirt: new MeshStandardMaterial({ color: 0xab7048, roughness: 0.95 }),
    wet: new MeshStandardMaterial({ color: 0x79492e, roughness: 0.95 }),
    furrow: new MeshStandardMaterial({ color: 0x70462e, roughness: 0.95 }),
    wood: new MeshStandardMaterial({ color: 0xc88b50, roughness: 0.9 }),
    darkWood: new MeshStandardMaterial({ color: 0x805232, roughness: 0.91 }),
    leaf: new MeshStandardMaterial({ color: 0x4a9f51, roughness: 0.9 }),
    stem: new MeshStandardMaterial({ color: 0x256941, roughness: 0.9 }),
    orange: new MeshStandardMaterial({ color: 0xf79948, roughness: 0.84 }),
    red: new MeshStandardMaterial({ color: 0xeb664b, roughness: 0.84 }),
    seed: new MeshStandardMaterial({ color: 0xf0c274, roughness: 0.89 }),
    selected: new MeshStandardMaterial({ color: 0xffdf83, roughness: 0.84 }),
  }

  function part(
    parent: Group, geometry: BoxGeometry | SphereGeometry | CylinderGeometry | ConeGeometry,
    material: MeshStandardMaterial, position: [number, number, number], scale: [number, number, number],
  ) {
    const mesh = new Mesh(geometry, material)
    mesh.position.set(...position)
    mesh.scale.set(...scale)
    mesh.castShadow = true
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }

  function carrot(parent: Group, x: number, y: number, z: number, scale: number) {
    const carrot = new Group()
    carrot.position.set(x, y, z)
    carrot.scale.setScalar(scale)
    part(carrot, cone, palette.orange, [0, -0.105, 0], [0.15, 0.35, 0.15]).rotation.z = Math.PI
    for (const side of [-1, 0, 1]) {
      part(carrot, sphere, palette.leaf, [side * 0.075, 0.17, 0], [0.046, 0.15, 0.034]).rotation.z = -side * 0.56
    }
    parent.add(carrot)
    return carrot
  }

  function tomato(parent: Group, x: number, y: number, z: number, scale: number) {
    const tomato = new Group()
    tomato.position.set(x, y, z)
    tomato.scale.setScalar(scale)
    part(tomato, sphere, palette.red, [0, 0, 0], [0.14, 0.116, 0.14])
    part(tomato, sphere, palette.leaf, [0, 0.1, 0], [0.064, 0.027, 0.066])
    parent.add(tomato)
    return tomato
  }

  for (let index = 0; index < plotPositions.length; index += 4) {
    const center = (plotPositions[index].x + plotPositions[index + 1].x) / 2
    part(root, box, palette.darkWood, [center, 0.095, gardenBedZ], [1.98, 0.18, 1.98])
    for (const side of [-1, 1]) {
      part(root, box, palette.wood, [center + side * 0.96, 0.17, gardenBedZ], [0.11, 0.18, 2.03])
      part(root, box, palette.wood, [center, 0.17, gardenBedZ + side * 0.96], [2.03, 0.18, 0.11])
    }
  }

  function makePlot(x: number, z: number, field: boolean) {
    const group = new Group()
    group.position.set(x, field ? -0.176 : 0, z)
    root.add(group)
    const highlight = part(group, box, palette.selected, [0, 0.184, 0], [plotSize + 0.11, 0.046, plotSize + 0.11])
    highlight.castShadow = false
    const soil = part(group, box, palette.dirt, [0, 0.201, 0], [plotSize, 0.088, plotSize])
    for (const row of [-0.22, 0, 0.22]) {
      part(group, box, palette.furrow, [0, 0.246, row], [0.61, 0.012, 0.028])
    }
    const seeds = new Group()
    for (const [dx, dz] of [[-0.17, -0.04], [0.02, 0.15], [0.17, -0.13]]) {
      part(seeds, sphere, palette.seed, [dx, 0.267, dz], [0.055, 0.027, 0.044])
    }
    group.add(seeds)

    const foliage = new Group()
    foliage.position.y = 0.25
    part(foliage, stem, palette.stem, [0, 0.24, 0], [0.027, 0.48, 0.027])
    for (const [dx, y, dz] of [[0.14, 0.18, 0.06], [-0.15, 0.29, 0.06], [0.14, 0.39, -0.06]]) {
      part(foliage, sphere, palette.leaf, [dx, y, dz], [0.19, 0.056, 0.092]).rotation.z = dx > 0 ? 0.36 : -0.41
    }
    group.add(foliage)
    const tomatoes = new Group()
    for (const [dx, y, dz] of [[-0.12, 0.48, 0.13], [0.16, 0.55, 0.05], [0.03, 0.66, -0.05]]) {
      tomato(tomatoes, dx, y, dz, 0.75)
    }
    group.add(tomatoes)
    const carrots = new Group()
    carrot(carrots, -0.11, 0.3, 0.09, 0.85)
    carrot(carrots, 0.14, 0.3, -0.08, 0.72)
    group.add(carrots)

    return { group, highlight, soil, seeds, foliage, tomatoes, carrots }
  }

  const plots = new Map<GardenPlot, ReturnType<typeof makePlot>>()
  plotPositions.forEach(({ x, z }, index) => plots.set(index, makePlot(x, z, false)))
  for (const [id, { x, z }] of fieldPlots) plots.set(id, makePlot(x, z, true))

  const grid = new Group()
  const outline = new PlaneGeometry(0.91, 0.046).rotateX(-Math.PI / 2)
  const gridMaterial = new MeshBasicMaterial({ color: 0xfff1af, transparent: true, opacity: 0.62, depthWrite: false })
  const selectedMaterial = new MeshBasicMaterial({ color: 0xffdf83, transparent: true, opacity: 0.54, depthWrite: false })
  const square = new PlaneGeometry(0.84, 0.84).rotateX(-Math.PI / 2)
  const cursor = new Mesh(square, selectedMaterial)
  cursor.visible = false
  root.add(grid, cursor)
  for (const { x, z } of fieldPlots.values()) {
    for (const side of [-1, 1]) {
      const edge = new Mesh(outline, gridMaterial)
      edge.position.set(x, 0.022, z + side * 0.44)
      const flank = new Mesh(outline, gridMaterial)
      flank.position.set(x + side * 0.44, 0.022, z)
      flank.rotation.y = Math.PI / 2
      grid.add(edge, flank)
    }
  }

  const sign = new Group()
  sign.position.set(gardenEntrance.x - 0.62, 0, gardenEntrance.z)
  part(sign, box, palette.darkWood, [0, 0.51, 0], [0.095, 1.02, 0.1])
  part(sign, box, palette.wood, [0, 1.05, 0], [0.74, 0.48, 0.105])
  part(sign, box, palette.seed, [0, 1.05, 0.058], [0.56, 0.36, 0.021])
  carrot(sign, 0.02, 1.06, 0.095, 0.69).rotation.z = -0.66
  root.add(sign)

  const stand = new Group()
  stand.position.set(-8.95, 0, 1.78)
  for (const side of [-1, 1]) {
    part(stand, box, palette.darkWood, [side * 0.53, 0.3, 0], [0.1, 0.6, 0.56])
  }
  part(stand, box, palette.wood, [0, 0.59, 0], [1.44, 0.12, 0.68])
  const display: Record<Crop, Group[]> = { tomato: [], carrot: [] }
  for (const [i, crop] of (['tomato', 'carrot'] as const).entries()) {
    const x = i === 0 ? -0.35 : 0.35
    part(stand, box, palette.darkWood, [x, 0.77, 0], [0.61, 0.24, 0.51])
    part(stand, box, palette.wood, [x, 0.85, 0.02], [0.64, 0.1, 0.5])
    for (const offset of [-0.17, 0, 0.17]) {
      const model = crop === 'tomato' ? tomato(stand, x + offset, 0.97, 0, 0.62) : carrot(stand, x + offset, 1.0, 0.02, 0.59)
      if (crop === 'carrot') model.rotation.z = -0.8
      display[crop].push(model)
    }
  }
  root.add(stand)

  let displayed = ''
  function update(garden?: Garden) {
    const shown = [...plots.keys()].map(id => {
      const plant = plotPlant(garden, id)
      return [plant?.crop, plantStage(plant)].join(':')
    }).join('|')
    const key = shown + ':' + (garden?.delivered.carrot ?? 0) + ':' + (garden?.delivered.tomato ?? 0)
    if (key === displayed) return false
    displayed = key
    for (const [i, plot] of plots.entries()) {
      const plant = typeof i === 'number' && !garden ? null : plotPlant(garden, i)
      const stage = plantStage(plant)
      plot.group.visible = stage !== 'grass'
      plot.soil.material = stage === 'sprout' || stage === 'leafy' ? palette.wet : palette.dirt
      plot.seeds.visible = stage === 'seed'
      plot.foliage.visible = stage === 'sprout' || stage === 'leafy' || (stage === 'ripe' && plant?.crop === 'tomato')
      plot.foliage.scale.setScalar(stage === 'sprout' ? 0.35 : stage === 'leafy' ? 0.7 : 1)
      plot.tomatoes.visible = stage === 'ripe' && plant?.crop === 'tomato'
      plot.carrots.visible = stage === 'ripe' && plant?.crop === 'carrot'
    }
    for (const crop of ['tomato', 'carrot'] as const) {
      for (const [i, model] of display[crop].entries()) model.visible = i < (garden?.delivered[crop] ?? 0)
    }
    return true
  }

  let selection: GardenPlot | undefined
  function highlight(near: GardenPlot | undefined, showGrid: boolean) {
    const plot = near === undefined ? undefined : plots.get(near)
    const showCursor = Boolean(showGrid && plot && !plot.group.visible)
    if (selection === near && grid.visible === showGrid && cursor.visible === showCursor) return false
    if (selection !== undefined) plots.get(selection)!.highlight.visible = false
    selection = near
    grid.visible = showGrid
    cursor.visible = showCursor
    if (plot) {
      plot.highlight.visible = true
      if (showCursor) cursor.position.set(plot.group.position.x, 0.023, plot.group.position.z)
    }
    return true
  }

  for (const plot of plots.values()) plot.highlight.visible = false
  grid.visible = false
  update()
  return { root, targets: new Map([...plots].map(([id, plot]) => [plot.group, id])), update, highlight }
}

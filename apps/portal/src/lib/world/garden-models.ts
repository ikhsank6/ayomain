import { BoxGeometry, BufferGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, Vector2 } from 'three'
import { cropTypes, fieldPlots, gardenBedZ, gardenEntrance, plantStage, plotPlant, plotPositions, plotSize, type Crop, type Garden, type GardenPlot } from './garden'

export function createGardenModels() {
  const root = new Group()
  const box = new BoxGeometry(1, 1, 1)
  const sphere = new SphereGeometry(1, 12, 8)
  const stem = new CylinderGeometry(1, 1, 1, 8)
  const cone = new ConeGeometry(1, 1, 10)
  const berry = new LatheGeometry([
    new Vector2(0, -0.16), new Vector2(0.056, -0.137), new Vector2(0.103, -0.077),
    new Vector2(0.145, 0.012), new Vector2(0.137, 0.076), new Vector2(0.086, 0.109), new Vector2(0, 0.112),
  ], 14)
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
    berry: new MeshStandardMaterial({ color: 0xdc3e56, roughness: 0.82 }),
    seed: new MeshStandardMaterial({ color: 0xf0c274, roughness: 0.89 }),
    selected: new MeshStandardMaterial({ color: 0xffdf83, roughness: 0.84 }),
  }

  function part(
    parent: Group, geometry: BufferGeometry,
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

  function strawberry(parent: Group, x: number, y: number, z: number, scale: number) {
    const fruit = new Group()
    fruit.position.set(x, y, z)
    fruit.scale.setScalar(scale)
    part(fruit, berry, palette.berry, [0, 0, 0], [1, 1, 1])
    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 2 / 5
      const dx = Math.sin(angle)
      const dz = Math.cos(angle)
      part(fruit, sphere, palette.leaf, [dx * 0.063, 0.107, dz * 0.063], [0.038, 0.014, 0.074]).rotation.y = angle
      part(fruit, sphere, palette.seed, [dx * 0.142, 0.032, dz * 0.142], [0.012, 0.016, 0.012])
      const lowerAngle = angle + 0.56
      part(fruit, sphere, palette.seed, [Math.sin(lowerAngle) * 0.101, -0.08, Math.cos(lowerAngle) * 0.101], [0.011, 0.014, 0.011])
    }
    parent.add(fruit)
    return fruit
  }

  function makeStrawberries(parent: Group) {
    const fruit = new Group()
    strawberry(fruit, -0.17, 0.396, 0.12, 0.76).rotation.z = -0.25
    strawberry(fruit, 0.16, 0.37, 0.1, 0.71).rotation.z = 0.29
    strawberry(fruit, 0.02, 0.45, -0.12, 0.79)
    parent.add(fruit)
    return fruit
  }

  const frond = new BufferGeometry()
  const leaflets: number[] = []
  const arch = (z: number) => z * (0.58 - z * 0.86)
  for (let i = 0; i < 7; i++) {
    const z = 0.08 + i * 0.085
    const end = z + 0.16
    const length = 0.20 * Math.sin((i + 1) * Math.PI / 9)
    for (const side of [-1, 1]) {
      leaflets.push(0, arch(z), z, side * length, arch(end) - 0.07, end, 0, arch(z + 0.115), z + 0.115)
    }
  }
  leaflets.push(-0.025, 0, 0, 0.025, 0, 0, 0, arch(0.84), 0.84)
  frond.setAttribute('position', new Float32BufferAttribute(leaflets, 3))
  frond.computeVertexNormals()
  const palmLeaf = new MeshStandardMaterial({ color: 0x47994d, roughness: 0.9, side: DoubleSide })
  const youngLeaf = new MeshStandardMaterial({ color: 0x78b854, roughness: 0.9, side: DoubleSide })
  const palmFruit = new MeshStandardMaterial({ color: 0x9a3826, roughness: 0.84 })
  const palmTrunk = new CylinderGeometry(0.081, 0.13, 1.26, 8)

  function palmBunch(parent: Group, x: number, y: number, z: number, scale: number) {
    const bunch = new Group()
    bunch.position.set(x, y, z)
    bunch.scale.setScalar(scale)
    part(bunch, sphere, palmFruit, [0, 0, 0], [0.15, 0.17, 0.14])
    for (const side of [-1, 1]) {
      part(bunch, sphere, palette.orange, [side * 0.094, 0.05, 0.062], [0.055, 0.061, 0.053])
      part(bunch, sphere, palette.red, [side * 0.062, -0.065, 0.094], [0.057, 0.073, 0.052])
    }
    parent.add(bunch)
    return bunch
  }

  function makePalm(parent: Group) {
    const tree = new Group()
    tree.position.y = 0.247
    part(tree, palmTrunk, palette.darkWood, [0, 0.63, 0], [1, 1, 1]).rotation.z = 0.05
    for (const y of [0.25, 0.48, 0.71, 0.94]) {
      part(tree, stem, palette.wood, [-y * 0.05, y, 0], [0.132 - y * 0.035, 0.043, 0.132 - y * 0.035])
    }
    for (let i = 0; i < 9; i++) {
      const leaf = new Mesh(frond, i % 3 ? palmLeaf : youngLeaf)
      leaf.position.set(-0.055, 1.25 + (i % 3) * 0.055, 0)
      leaf.rotation.set(i % 3 ? -0.16 : -0.54, i * Math.PI * 2 / 9, 0, 'YXZ')
      leaf.scale.setScalar(i % 3 ? 1.03 : 0.78)
      leaf.castShadow = true
      tree.add(leaf)
    }
    const fruit = new Group()
    for (const [x, z] of [[-0.19, 0.04], [0.11, 0.12], [-0.03, -0.18]]) palmBunch(fruit, x, 1.13, z, 0.82)
    tree.add(fruit)
    parent.add(tree)
    return { tree, fruit }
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

    return {
      group, highlight, soil, seeds, foliage, tomatoes, carrots,
      strawberries: undefined as Group | undefined,
      palm: undefined as ReturnType<typeof makePalm> | undefined,
    }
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
  stand.position.set(-9.24, 0, 1.78)
  for (const side of [-1, 1]) {
    part(stand, box, palette.darkWood, [side * 0.53, 0.3, 0], [0.1, 0.6, 0.56])
  }
  part(stand, box, palette.wood, [0, 0.59, 0], [2.12, 0.12, 0.68])
  const display: Record<Crop, Group[]> = { tomato: [], carrot: [], strawberry: [], palm: [] }
  const produceModels = { tomato, carrot, strawberry, palm: palmBunch }
  for (const [i, crop] of cropTypes.entries()) {
    const x = (i - (cropTypes.length - 1) / 2) * 0.52
    part(stand, box, palette.darkWood, [x, 0.77, 0], [0.47, 0.24, 0.51])
    part(stand, box, palette.wood, [x, 0.85, 0.02], [0.5, 0.1, 0.5])
    for (const offset of [-0.137, 0, 0.137]) {
      const model = produceModels[crop](stand, x + offset, crop === 'carrot' ? 1.0 : 0.97, 0.01, 0.49)
      if (crop === 'carrot') model.rotation.z = -0.8
      display[crop].push(model)
    }
  }
  root.add(stand)

  let displayed = ''
  function update(garden?: Garden) {
    const shown = [...plots.keys()].map(id => {
      const plant = plotPlant(garden, id)
      return [plant?.crop, plantStage(plant), plant?.regrowing].join(':')
    }).join('|')
    const key = shown + ':' + cropTypes.map(crop => garden?.delivered[crop] ?? 0).join(':')
    if (key === displayed) return false
    displayed = key
    for (const [i, plot] of plots.entries()) {
      const plant = typeof i === 'number' && !garden ? null : plotPlant(garden, i)
      const stage = plantStage(plant)
      plot.group.visible = stage !== 'grass'
      plot.soil.material = stage === 'sprout' || stage === 'leafy' ? palette.wet : palette.dirt
      plot.seeds.visible = stage === 'seed'
      const isStrawberry = plant?.crop === 'strawberry'
      const strawberryRipe = stage === 'ripe' && isStrawberry
      plot.foliage.visible = plant?.crop !== 'palm' && (stage === 'sprout' || stage === 'leafy' || strawberryRipe || (stage === 'ripe' && plant?.crop === 'tomato'))
      const foliageScale = stage === 'sprout' ? 0.35 : stage === 'leafy' ? 0.7 : 1
      plot.foliage.scale.set(foliageScale, foliageScale * (isStrawberry ? 0.55 : 1), foliageScale)
      plot.tomatoes.visible = stage === 'ripe' && plant?.crop === 'tomato'
      plot.carrots.visible = stage === 'ripe' && plant?.crop === 'carrot'
      if (strawberryRipe) plot.strawberries ??= makeStrawberries(plot.group)
      if (plot.strawberries) plot.strawberries.visible = strawberryRipe
      const palmVisible = plant?.crop === 'palm' && stage !== 'seed'
      if (palmVisible) plot.palm ??= makePalm(plot.group)
      if (plot.palm) {
        plot.palm.tree.visible = palmVisible
        plot.palm.tree.scale.setScalar(plant?.regrowing || stage === 'ripe' ? 1 : stage === 'sprout' ? 0.32 : 0.65)
        plot.palm.fruit.visible = stage === 'ripe'
      }
    }
    for (const crop of cropTypes) {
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

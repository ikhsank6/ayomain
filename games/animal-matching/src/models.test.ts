import { Box3, Mesh, type MeshStandardMaterial, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { ANIMALS, type AnimalId } from './matching'
import { makeAnimal, silhouette } from './models'

const ids = Object.keys(ANIMALS) as AnimalId[]

function colors(model: ReturnType<typeof makeAnimal>) {
  const found: number[] = []
  model.traverse(part => {
    if (part instanceof Mesh) found.push((part.material as MeshStandardMaterial).color.getHex())
  })
  return found
}

test.each(ids)('%s stands on the ground and fits its spot', id => {
  const box = new Box3().setFromObject(makeAnimal(id), true)
  const size = box.getSize(new Vector3())
  expect(Math.abs(box.min.y)).toBeLessThanOrEqual(0.02)
  expect(Math.max(size.x, size.y, size.z)).toBeLessThanOrEqual(1.7001)
})

test('a silhouette is one flat colour and leaves the animal untouched', () => {
  const cow = makeAnimal('sapi')
  const before = colors(cow)
  const shadow = silhouette(cow)
  expect(new Set(colors(shadow)).size).toBe(1)
  expect(colors(cow)).toEqual(before)
  expect(new Set(before).size).toBeGreaterThan(1)
})

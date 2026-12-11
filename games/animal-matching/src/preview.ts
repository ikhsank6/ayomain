// Development-only page for judging the figurines. Not part of the game bundle.
import { DirectionalLight, HemisphereLight, OrthographicCamera, Scene, Vector3, WebGLRenderer } from 'three'
import { ANIMALS, type AnimalId } from './matching'
import { makeAnimal, silhouette } from './models'

const scene = new Scene()
scene.add(new HemisphereLight(0xfff8e5, 0x9e9678, 1.7))
const sun = new DirectionalLight(0xffe0b1, 2.2)
sun.position.set(3, 6, 5)
scene.add(sun)

const width = innerWidth
const height = innerHeight
const columns = 4
const cellWidth = 2.1
const cellHeight = 2.15
const spanY = Math.max(4 * cellHeight + 0.3, columns * cellWidth * height / width)
const spanX = spanY * width / height
const camera = new OrthographicCamera(-spanX / 2, spanX / 2, spanY / 2, -spanY / 2, 0.1, 100)
camera.position.set(0, 3, 12)
camera.lookAt(0, 0, 0)
camera.updateMatrixWorld()

;(Object.keys(ANIMALS) as AnimalId[]).forEach((id, index) => {
  const model = makeAnimal(id)
  model.rotation.y = -0.85
  const x = (index % columns - 1.5) * cellWidth
  const top = 2 * cellHeight - 1.75
  const y = top - Math.floor(index / columns) * cellHeight
  model.position.set(x, y, 0)
  const shadow = silhouette(model)
  shadow.position.y = y - 2 * cellHeight
  scene.add(model, shadow)
  const label = document.createElement('span')
  label.textContent = id
  const point = new Vector3(x, y - 0.1, 0).project(camera)
  label.style.left = `${(point.x + 1) * width / 2}px`
  label.style.top = `${(1 - point.y) * height / 2}px`
  document.body.append(label)
})

const renderer = new WebGLRenderer({ antialias: true, alpha: true })
renderer.setPixelRatio(devicePixelRatio)
renderer.setSize(width, height)
document.body.prepend(renderer.domElement)
renderer.render(scene, camera)

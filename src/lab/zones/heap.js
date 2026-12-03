export function createHeap() {
  return { keys: [], values: [] }
}

function swap(heap, first, second) {
  const key = heap.keys[first]
  const value = heap.values[first]
  heap.keys[first] = heap.keys[second]
  heap.values[first] = heap.values[second]
  heap.keys[second] = key
  heap.values[second] = value
}

function siftUp(heap, index) {
  let child = index
  while (child > 0) {
    const parent = (child - 1) >> 1
    if (heap.keys[parent] <= heap.keys[child]) return
    swap(heap, parent, child)
    child = parent
  }
}

function smallerChild(heap, parent) {
  const left = parent * 2 + 1
  const right = left + 1
  if (right < heap.keys.length && heap.keys[right] < heap.keys[left]) return right
  return left
}

function siftDown(heap, index) {
  let parent = index
  while (parent * 2 + 1 < heap.keys.length) {
    const child = smallerChild(heap, parent)
    if (heap.keys[parent] <= heap.keys[child]) return
    swap(heap, parent, child)
    parent = child
  }
}

export function pushHeap(heap, key, value) {
  heap.keys.push(key)
  heap.values.push(value)
  siftUp(heap, heap.keys.length - 1)
}

export function popHeap(heap) {
  const value = heap.values[0]
  const lastKey = heap.keys.pop()
  const lastValue = heap.values.pop()
  if (heap.keys.length > 0) {
    heap.keys[0] = lastKey
    heap.values[0] = lastValue
    siftDown(heap, 0)
  }
  return value
}

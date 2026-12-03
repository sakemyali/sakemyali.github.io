import { layerList, layersShown } from '../../lib/plan.js'
import { usePlanVersion } from './usePlanVersion.js'

export function PlanLayers() {
  usePlanVersion()
  const shown = layersShown()
  const layers = layerList()
  const built = layers.filter((layer) => layer.built).length

  return (
    <aside aria-hidden="true" className="plan-layers" data-open={shown ? '' : undefined}>
      <div className="plan-layers-head label">
        <span>Layers</span>
        <span>
          {built} / {layers.length} built
        </span>
      </div>
      <ul>
        {layers.map((layer) => (
          <li key={layer.id} data-built={layer.built ? '' : undefined}>
            <i />
            {layer.name}
          </li>
        ))}
      </ul>
    </aside>
  )
}

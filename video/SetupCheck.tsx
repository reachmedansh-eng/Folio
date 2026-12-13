import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion'
import '../src/index.css'
import { TemplateRenderer } from '../src/templates/registry'
import { EXAMPLE_FOLIOS } from '../src/folio/examples'
import { folioFromDoc, styleFor } from '../src/folio/site'

/** Proves the video setup can render Folio's real components: one example Folio, fading in. */
export function SetupCheck() {
  const frame = useCurrentFrame()
  const example = EXAMPLE_FOLIOS[0]
  const opacity = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill style={{ background: '#050505', opacity, overflow: 'hidden' }}>
      <TemplateRenderer templateId={example.templateId} folio={folioFromDoc(example.doc)} mode="full" look={styleFor(example.doc.site, example.templateId)} />
    </AbsoluteFill>
  )
}

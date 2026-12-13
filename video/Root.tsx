import { Composition } from 'remotion'
import { SetupCheck } from './SetupCheck'

/** Every video composition. Open them with `npm run video`, render with `npm run video:render`. */
export function Root() {
  return <Composition id="SetupCheck" component={SetupCheck} durationInFrames={90} fps={30} width={1920} height={1080} />
}

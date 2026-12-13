import { appPath } from '../lib/appPath'
import { SCENES, SCENE_FOR_PIECE, type PieceKey } from './scenes'

/**
 * Scene 10 uses the supplied files exactly as uploaded (public/brand/scene10).
 * Nothing here alters them; these numbers only say where each file sits.
 */
export const ICON = { src: appPath('/brand/scene10/folio-icon.png'), width: 209, height: 313 }

/** Visible area of the icon file (its transparent margin excluded), in file pixels */
const ICON_BOX = { left: 23, top: 22, width: 165, height: 267 }

/** Icon file placed so that its visible area fills the figure box used by scenes 01–09 */
export const ICON_IN_BOX = {
  left: (-ICON_BOX.left / ICON_BOX.width) * 100,
  top: (-ICON_BOX.top / ICON_BOX.height) * 100,
  width: (ICON.width / ICON_BOX.width) * 100,
  height: (ICON.height / ICON_BOX.height) * 100,
}

export interface Scene10Piece {
  key: PieceKey
  src: string
  /** Where the file sits over the icon, as % of the icon file (best fit, measured at 6× the icon's resolution) */
  inIcon: { left: number; top: number; width: number; height: number }
  /** Settled position of the piece centre, in design units from the screen centre */
  desktop: [number, number]
  mobile: [number, number]
}

/** Ordered as the categories were introduced in scenes 03–09 */
export const SCENE10_PIECES: Scene10Piece[] = [
  {
    key: 'cap',
    src: appPath('/brand/scene10/mortarboard.png'),
    inIcon: { left: 12.121, top: -2.929, width: 77.831, height: 43.876 },
    desktop: [0, -392],
    mobile: [0, -700],
  },
  {
    key: 'headRight',
    src: appPath('/brand/scene10/face-right.png'),
    inIcon: { left: 38.038, top: 18.264, width: 42.982, height: 32.588 },
    desktop: [560, -300],
    mobile: [190, -470],
  },
  {
    key: 'headLeft',
    src: appPath('/brand/scene10/face-left.png'),
    inIcon: { left: 20.654, top: 17.519, width: 43.541, height: 32.961 },
    desktop: [-560, -300],
    mobile: [-190, -470],
  },
  {
    key: 'torsoLeft',
    src: appPath('/brand/scene10/body-upper-left.png'),
    inIcon: { left: 8.692, top: 44.249, width: 52.472, height: 30.351 },
    desktop: [-770, -10],
    mobile: [-205, 430],
  },
  {
    key: 'torsoRight',
    src: appPath('/brand/scene10/body-upper-right.png'),
    inIcon: { left: 43.142, top: 46.592, width: 57.416, height: 32.055 },
    desktop: [770, -10],
    mobile: [205, 430],
  },
  {
    key: 'baseLeft',
    src: appPath('/brand/scene10/body-lower-left.png'),
    inIcon: { left: 3.429, top: 64.217, width: 53.429, height: 30.937 },
    desktop: [-560, 300],
    mobile: [-190, 665],
  },
  {
    key: 'baseRight',
    src: appPath('/brand/scene10/body-lower-right.png'),
    inIcon: { left: 41.707, top: 67.732, width: 51.276, height: 28.594 },
    desktop: [560, 300],
    mobile: [190, 665],
  },
]

/** A piece's box inside the figure box, derived from its place in the icon file */
export function boxInFigure(p: Scene10Piece) {
  const x = (p.inIcon.left / 100) * ICON.width
  const y = (p.inIcon.top / 100) * ICON.height
  const w = (p.inIcon.width / 100) * ICON.width
  const h = (p.inIcon.height / 100) * ICON.height
  return {
    left: ((x - ICON_BOX.left) / ICON_BOX.width) * 100,
    top: ((y - ICON_BOX.top) / ICON_BOX.height) * 100,
    width: (w / ICON_BOX.width) * 100,
    height: (h / ICON_BOX.height) * 100,
  }
}

/** Same accents as scenes 03–09 */
export const accentFor = (key: PieceKey) => SCENES[SCENE_FOR_PIECE[key]].accent!

/** Size of the figure while it is centred and then separated */
export const SCENE10_SCALE = { desktop: 0.8, mobile: 0.66 }

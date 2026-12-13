import { appPath } from '../../lib/appPath'
/**
 * Hero visual: the supplied editorial image of faceless people connecting, already cut into
 * a completed jigsaw (public/brand/dashboard/hero-puzzle.webp). Used as provided; swap `src`
 * to replace it without touching the layout, which reserves its 2 : 1 shape.
 */
export const HERO_PUZZLE = { src: appPath('/brand/dashboard/hero-puzzle.webp'), width: 1774, height: 887 }

export function HeroPuzzle({
  src = HERO_PUZZLE.src,
  alt = 'Students talking and working together in a bright shared space, shown as a completed jigsaw puzzle',
}: {
  src?: string
  alt?: string
}) {
  return (
    <figure className="hero-puzzle">
      <img src={src} alt={alt} width={HERO_PUZZLE.width} height={HERO_PUZZLE.height} decoding="async" fetchPriority="high" />
    </figure>
  )
}

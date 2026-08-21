import type { SVGAttributes } from 'react'

/**
 * Neutral mark: a rounded square with three ascending bars — the image of total
 * debt trending down toward the green goal. Kept as <rect> elements so the
 * Sidebar's `[&_rect]` theme overrides keep working.
 */
const Logo = (props: SVGAttributes<SVGElement>) => {
  return (
    <svg width='1em' height='1em' viewBox='0 0 24 24' fill='none' xmlns='http://www.w3.org/2000/svg' {...props}>
      <rect x='1' y='1' width='22' height='22' rx='6' fill='currentColor' />
      <rect x='5.5' y='13' width='3.2' height='6.5' rx='1' fill='var(--card)' />
      <rect x='10.5' y='10' width='3.2' height='9.5' rx='1' fill='var(--card)' />
      <rect x='15.5' y='6.5' width='3.2' height='13' rx='1' fill='var(--card)' />
    </svg>
  )
}

export default Logo

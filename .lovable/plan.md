

## Cursor-Reactive Gravitational Field Effect for Hero Section

Great concept — a gravitational field effect where elements warp subtly toward the cursor creates a visceral "singularity" metaphor that ties directly to the research themes. Here's the approach:

### What We'll Build

1. **Cursor-reactive floating orbs** — The existing three gradient orbs will be pulled toward the cursor position with spring physics, creating a gravitational attraction effect. Closer orbs react more strongly (inverse-square falloff, like real gravity).

2. **Grid distortion near cursor** — The grid pattern gets a radial gradient mask centered on the cursor that increases opacity near the pointer, as if the cursor is "illuminating" the mathematical field lines around it.

3. **Gravitational lensing glow** — A soft radial light follows the cursor, simulating the glow of a gravitational lens or singularity point.

### Technical Approach

- Track mouse position via `onMouseMove` on the hero `<section>` element
- Use `framer-motion`'s `useSpring` for smooth, physics-based interpolation of orb positions toward cursor
- Each orb gets a different "mass" (spring stiffness) so they react at different speeds — creating layered depth
- The grid overlay gets a CSS `radial-gradient` mask dynamically positioned at cursor coordinates
- A subtle radial glow `div` follows the cursor with lower spring stiffness for a trailing effect
- All effects are percentage-based relative to the section, so they work at any viewport size
- On mobile/touch devices, the effect gracefully disables (no hover) — orbs fall back to their current ambient animation

### Files Modified

- `src/components/home/HeroSection.tsx` — Add mouse tracking, spring-animated orbs, cursor glow, and dynamic grid mask


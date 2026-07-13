Three coordinated changes this turn: (1) build the "In the News" hybrid, (2) polish homepage aesthetics and spacing, (3) make the hero grid react to the cursor like gravity.

## 1. In the News — hybrid (Option C)

Content source is a hardcoded array for now (user will upload manually). First entry: the Podbean podcast at `https://www.podbean.com/ei/pb-7j6sw-1b06cf2`.

**Data shape** (`src/data/mediaMentions.ts`):

```ts
export type MediaMention = {
  title: string;
  outlet: string;      // "Podbean", "The Atlantic", etc.
  date: string;        // ISO
  url: string;
  type: "podcast" | "article" | "video" | "social";
  featuredMember?: string; // optional
  summary?: string;
};
```

Seed with the Podbean episode. Title/outlet placeholder until user confirms (we'll label it as a podcast interview, outlet "Podbean" — user can rename in the file).

**Homepage teaser** — `src/components/home/InTheNews.tsx`

- Section placed in `src/pages/Index.tsx` between `<FeaturedWork />` and `<CTASection />`.
- Shows the 3 most recent items in a light editorial row (matches Newsreader heading + Inter body). Each card: type icon (podcast = Mic, article = Newspaper, video = PlayCircle, social = AtSign), outlet · date meta line, title in `font-heading`, one-line summary, external-link affordance.
- Footer link: "View all coverage →" pointing to `/press`.
- If only 1 item exists, render a single wider card centered rather than a lonely 1-of-3 grid.

**Archive page** — `src/pages/Press.tsx` + route in `src/App.tsx`

- Standard dark hero + light body. Title "In the News", subtitle "Where the lab and its members have been featured."
- Body groups mentions by year (same pattern as `Research.tsx`), simple type filter chips.
- Footer gets a "Press" link in the Explore column (`src/components/Footer.tsx`). Top nav stays untouched per project memory.
- SEO meta + JSON-LD (`CollectionPage`).

No admin table, no migration. Adding future items = edit `src/data/mediaMentions.ts`.

## 2. Homepage aesthetic + spacing polish

Small, targeted — no refactors, no new sections beyond the one above.

- **Vertical rhythm:** `AboutSection.tsx` currently stacks two `bg-muted/40` sections back-to-back ("Our Mission" + "What We Do") with no visual break. Alternate them: Mission stays `bg-muted/40`, "Research Programs" moves to `bg-background`, then Philosophy already alternates. Uniform `py-24 md:py-32` across homepage sections so the beat is consistent.
- **Redundant header in AboutSection:** the first section shows an "About the Lab" pill with no h2 following it; the Mission section shows both a pill *and* an h2 that both say "Our Mission". Drop the duplicate pill so each section has one label.
- **FeaturedWork:** currently caps at `max-w-4xl` with 3 cards — feels cramped in 3-col. Widen to `max-w-6xl`, slightly larger card padding, and use a warmer surface (`bg-[hsl(40,30%,97%)]` warm ivory) to break up the sea of cool blues per user preference for lighter/warmer palettes. Keep gradients on CTA only.
- **CTASection:** shrink top padding, keep the dark treatment (it's the natural bookend before the footer).
- **Section labels:** unify the pill style (currently mixes blue and purple randomly) — blue pills for "what we do" sections, purple pills for "who we are / philosophy" sections. Small consistency win.

No token changes, no font changes, no layout refactors — just spacing, surface alternation, and label consistency.

## 3. Cursor-reactive hero grid (gravity warp)

Current `HeroSection.tsx` has a static `bg-grid-pattern` and a soft glow that follows the cursor. We'll make the grid itself warp toward the cursor.

**Approach:** replace the static CSS grid div with an SVG grid rendered once, then use a radial CSS `mask-image` centered on the cursor to *brighten* grid lines near the cursor and fade them at distance. Combine with a subtle `transform: scale` and `filter: blur` gradient so lines near the cursor feel pulled forward. All driven by two CSS custom properties (`--mx`, `--my`) updated via `requestAnimationFrame`, so no React re-renders and no layout thrash.

Sketch:

```tsx
// In HeroSection: keep existing mouseX/mouseY springs.
// Add a <div className="hero-grid" style={{ '--mx': `${x*100}%`, '--my': `${y*100}%` }} />
```

```css
.hero-grid {
  position: absolute; inset: 0; pointer-events: none;
  background-image:
    linear-gradient(to right, hsl(221 83% 65% / 0.18) 1px, transparent 1px),
    linear-gradient(to bottom, hsl(221 83% 65% / 0.18) 1px, transparent 1px);
  background-size: 48px 48px;
  mask-image: radial-gradient(
    circle 380px at var(--mx, 50%) var(--my, 50%),
    black 0%, rgba(0,0,0,0.35) 45%, transparent 75%
  );
  -webkit-mask-image: same;
  transition: mask-position 0.05s linear;
}
```

Plus a second layer with slightly larger `background-size` and opposite mask that gives a subtle "pinch" — closer to the cursor the fine grid dominates, farther out the coarse grid does. Optional third layer: 16 short SVG line segments arranged radially that rotate to point at the cursor via a single CSS variable (`--angle`) — this is the "lines being pulled toward it" flavor. Kept opt-in; will implement the mask approach first and only add the radial lines if it doesn't feel explicit enough.

Guarantees:

- Disabled on mobile (already `isMobile` gated).
- Respects `prefers-reduced-motion` — grid stays static, no mask animation.
- Compositor-only properties (mask position, transform). No layout, no paint of the whole hero.
- Keeps the existing glow orb; the warping grid becomes the primary tell.

## Files touched

- **new** `src/data/mediaMentions.ts` (seed: Podbean episode)
- **new** `src/components/home/InTheNews.tsx`
- **new** `src/pages/Press.tsx`
- **edit** `src/pages/Index.tsx` — insert `<InTheNews />`
- **edit** `src/App.tsx` — add `/press` route
- **edit** `src/components/Footer.tsx` — add Press link
- **edit** `src/components/home/AboutSection.tsx` — surface alternation, drop duplicate pill, unify labels
- **edit** `src/components/home/FeaturedWork.tsx` — widen, warmer surface, spacing
- **edit** `src/components/home/CTASection.tsx` — spacing tweak
- **edit** `src/components/home/HeroSection.tsx` — new cursor-warped grid
- **edit** `src/index.css` — `.hero-grid` mask utility + reduced-motion override

## Open questions before I build

1. For the Podbean episode, do you have the actual **title** and **date**? Right now I'll seed it as "Podcast interview" / today's date and you can rename in `mediaMentions.ts`.
  1. The title is "**Unscripted with Augusto Gonzalez"** and it was aired on July 6, 2026. 
2. Page URL: `**/press**` or `**/media**`? Section heading on both homepage and archive: **"In the News"** (my recommendation for an academic audience).


## Audit Results & Development Plan (5 Tasks)

### Issues Found

**Link preview (your screenshot):** The `og-image.png` in `/public` is literally a screenshot of the Lovable homepage — that's what shows when you share links. We need to generate a proper branded OG image.

**Security scan (1 error):** The `team_members` table is publicly readable and exposes personal email addresses. The public Team page displays them, but they should be protected from bulk scraping via the API.

**Navbar overlap:** The nav sits at the very top of the hero with minimal spacing. The `pt-16` spacer on the homepage pushes content down but the hero itself starts at the very top, making the nav feel cramped against the hero content.

**Dead code:** `src/App.css` is a Vite scaffold leftover — never imported, contains irrelevant styles.

**og:description truncation:** The description in the WhatsApp preview cuts off at "Large Language" — needs to be shorter to fit preview character limits.

---

### 5 High-ROI Tasks

#### 1. Generate a branded OG image (critical — fixes link previews)
- Create a 1200x630px OG image programmatically: dark gradient background matching the hero (navy-to-purple), "EconLLM Lab" in large white text, tagline "AI × Economics Research" below, the lab's domain at the bottom
- Replace `public/og-image.png` with the generated image
- This single fix addresses the core link preview problem you showed

#### 2. Fix og:description truncation
- Shorten `og:description` to under 120 characters so it doesn't get cut off in WhatsApp/LinkedIn previews
- Proposed: "Pioneering AI × Economics research through Large Language Models — synthetic agents, cultural alignment, and more."
- Also shorten `twitter:description` to match

#### 3. Fix navbar spacing on homepage
- Remove `pt-16` from the homepage wrapper in `App.tsx` since the hero is full-bleed and already accounts for the nav
- Adjust the hero section to add internal top padding (`pt-24` or similar) so content starts below the fixed nav without extra whitespace
- Keep `pt-16` on other pages where content sections need the offset

#### 4. Secure team member emails (security error)
- Create a database view `public_team_members` that excludes the `email` column
- Update the public-facing RLS policy: restrict SELECT on `team_members` to authenticated users only
- Create a permissive SELECT policy on the view for anonymous access
- Update `src/pages/Team.tsx` to fetch from the view for public display (emails only shown to logged-in admins)

#### 5. Remove dead App.css
- Delete `src/App.css` — it's never imported and contains only Vite scaffold boilerplate

---

### Files Modified
- `public/og-image.png` — replaced with branded image (generated via script)
- `index.html` — shorter og:description
- `src/App.tsx` — remove pt-16 from homepage route
- `src/components/home/HeroSection.tsx` — add top padding for nav clearance
- `src/pages/Team.tsx` — use public view, hide emails from unauthenticated users
- `src/App.css` — deleted
- Database migration: create `public_team_members` view, update RLS policies


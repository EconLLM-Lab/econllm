

## SEO, Discoverability & Performance Plan (8 Tasks)

**Domain:** `https://www.econllm-lab.com`

---

### 1. Open Graph + Twitter Meta Tags
**File:** `index.html`
- Add OG tags: `og:title` ("EconLLM Lab — AI × Economics Research"), `og:description`, `og:image` (`/og-image.png`), `og:url` (`https://www.econllm-lab.com`), `og:type` ("website"), `og:site_name` ("EconLLM Lab")
- Add Twitter tags: `twitter:card` ("summary_large_image"), matching title/description/image
- Add `<link rel="canonical" href="https://www.econllm-lab.com" />`

### 2. robots.txt
**New file:** `public/robots.txt`
- Content derived from actual routes in `App.tsx`:
  - Allow all crawlers on `/`, `/research`, `/team`, `/workshops`, `/contact`
  - Disallow `/admin`, `/admin/*`
  - Sitemap: `https://www.econllm-lab.com/sitemap.xml`

### 3. sitemap.xml
**New file:** `public/sitemap.xml`
- 5 public routes from `App.tsx`: `/`, `/research`, `/team`, `/workshops`, `/contact`
- All URLs prefixed with `https://www.econllm-lab.com`
- `lastmod` set to current date, `changefreq` weekly for `/`, monthly for others

### 4. llms.txt
**New file:** `public/llms.txt`
- Content sourced from hardcoded text in `AboutSection.tsx` and `HeroSection.tsx`:
  - Lab name: EconLLM Lab
  - Tagline: "Where AI Meets Economic Science"
  - Description: "Building the next generation of behavioral and experimental research through Large Language Models"
  - Four research programs (from `AboutSection.tsx` `researchAreas` array): Synthetic Cultural Agents, LLMs as Economic Agents, Cultural Alignment & Measurement, High-Dimensional Econometrics
  - Contact: econllmlabcgu@gmail.com, Claremont CA
  - GitHub: `https://github.com/orgs/EconLLM-Lab/repositories`
  - Links to public pages

### 5. JSON-LD Structured Data
**File:** `index.html`
- `Organization` schema: name "EconLLM Lab", url `https://www.econllm-lab.com`, logo, description (from hero), `sameAs` array with GitHub link
- Type `ResearchOrganization` for richer representation

### 6. Route-Based Lazy Loading
**File:** `src/App.tsx`
- Wrap `Workshops`, `Research`, `Team`, `Contact`, and all admin pages in `React.lazy()`
- Add `Suspense` with minimal loading fallback
- Keep `Home` eagerly loaded (landing page)

### 7. Dynamic Page Titles
**New file:** `src/hooks/usePageTitle.ts` — sets `document.title`
- Apply in each page:
  - `/` → "EconLLM Lab — AI × Economics Research"
  - `/research` → "Research — EconLLM Lab"
  - `/team` → "Team — EconLLM Lab"
  - `/workshops` → "Workshops — EconLLM Lab"
  - `/contact` → "Contact — EconLLM Lab"

### 8. Image Alt Text & Accessibility Audit
**Files:** `src/pages/Team.tsx`, `src/components/home/HeroSection.tsx`
- Add descriptive `alt` text to circuit graphic and any images with empty alt attributes
- Verify team member images use `member.name` (already the case)
- Add `aria-label` to icon-only links

---

### Implementation Order
Tasks 1–5 are independent static file additions (parallel). Task 6 touches `App.tsx`. Task 7 creates a hook + touches each page. Task 8 is a quick pass on existing files.


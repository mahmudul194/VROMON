# VROMON — Motion, Animation & Zero-Lag Performance Architecture (`animation.md`)

> **Scope:** Full-stack frontend motion & perceived-performance system across all **25** Next.js 14 routes in `apps/web` (Consumer Travel App + Standalone Stitch Admin Console).
> **Core Principle:** *"Lightweight Editorial Breeze"* — every transition runs strictly on the GPU compositor (`transform`, `opacity`, `stroke-dashoffset`), respects `prefers-reduced-motion`, and centers on VROMON's custom rotating Emerald & Amber Compass identity.

---

## 1. Root-Cause Audit: Why Pages Felt Laggy Previously

During full profiling of `apps/web/src/`, four specific rendering bottlenecks were identified:

| Bottleneck | Where Found | Why It Caused Frame Drops | Architectural Fix Applied |
|---|---|---|---|
| **Oversized CSS Gaussian Blur Filters** (`blur-[120px]` to `blur-[150px]`) | `page.tsx`, `loading.tsx`, `logged-out/page.tsx`, `admin/login/page.tsx` | Computing dynamic `filter: blur(150px)` over `640px x 640px` ambient layers forces Chromium/Windows GPU offscreen texture passes during every scroll frame. | Replaced all dynamic `blur-[...]` glow blobs with pre-baked zero-cost **CSS `radial-gradient(...)` glow classes** (`.vromon-glow-green`, `.vromon-glow-amber`) producing identical Bengal Verve ambience at **0ms filter cost**. |
| **Stacked `backdrop-blur` Inside Scrollable Grids** | `page.tsx` arc/seasonal cards, `results/page.tsx`, `plan/page.tsx`, `destinations/[id]/page.tsx` | Multiple `backdrop-filter: blur(...)` surfaces inside scrolling lists trigger repeated compositor readbacks per frame. | Removed heavy `backdrop-blur` from repeated card pills/badges (replaced with high-contrast semi-opaque surfaces `bg-white/95` & `bg-[#1F2A1F]/85`), keeping `backdrop-blur` strictly on single sticky chrome (`Navbar`, modals, compare dock). |
| **Generic `Loader2` Spinners & Abrupt Route Jumps** | 20+ files across Consumer & Admin routes | Generic thin icons lacked brand identity and gave zero top-bar feedback when navigating between Next.js routes, making navigation feel unresponsive. | Built `TopRouteProgress` + `PageTransition` + unified **`VromonCompassLoader`** (`inline`, `card`, `page` sizes) across every loading state, button, and overlay. |
| **Static SVG Score Rings & Un-choreographed Sections** | `ScoreRing.tsx`, `page.tsx`, `/plan`, `/results`, `/trips`, `/admin/*` | Elements snapped statically without spatial continuity (`translateY` entrance, modal scale-in, drawer slide-in). | Added GPU-composited entrance, scroll reveal (`Reveal`), hover lift (`.vromon-card-hover`), and smooth SVG arc draw animations. |

---

## 2. Motion Tokens & Physics Contract

All timings live in `apps/web/src/app/globals.css` and `apps/web/src/components/MotionPrimitives.tsx`:

| Token / Class | Curve & Duration | Animated Properties | Usage |
|---|---|---|---|
| **`--ease-vromon`** | `cubic-bezier(0.22, 1, 0.36, 1)` | `transform`, `opacity` | Editorial ease-out (snappy launch, silk deceleration, zero bounce overshoot). |
| **`.vromon-page-enter`** | `240ms var(--ease-vromon)` | `translate3d(0, 10px, 0) -> 0`, `opacity: 0 -> 1` | Top-level route wrapper (`PageTransition`) on every route switch. |
| **`.vromon-reveal`** | `420ms var(--ease-vromon)` | `translate3d(0, 14px, 0) -> 0`, `opacity: 0 -> 1` | Viewport `IntersectionObserver` scroll reveals with `60ms` sibling stagger. |
| **`.vromon-card-hover`** | `220ms var(--ease-vromon)` | `translateY(-4px)` + shadow warmth | Destination cards, trip dossiers, KPI summary pods, trending picks. |
| **`.vromon-press`** | `120ms ease-out` | `scale(0.97)` on `:active` | Tactile spring press on all primary CTA pills, filter chips & buttons. |
| **`.vromon-float-slow`** | `5.5s ease-in-out infinite` | `translate3d(0, ±5px, 0)` | Hero floating AI badges (`6-factor AI scoring`, `Fits your budget`). |
| **`.vromon-modal-in`** | `200ms var(--ease-vromon)` | `scale(0.96 -> 1)`, `opacity` | Logout modal, session expired overlay, Delete confirmation dialogs. |
| **`.vromon-sheet-up` / `.vromon-drawer-in`** | `240ms var(--ease-vromon)` | `translate3d(0, 100%, 0)` / `translate3d(24px, 0, 0)` | Mobile Filter/Logout bottom sheets, Admin Destination slide-over editor. |
| **Reduced Motion Guard** | `@media (prefers-reduced-motion: reduce)` | All infinite/reveal motion collapsed cleanly | Accessibility compliance for vestibular-sensitive travelers. |

---

## 3. Unified Custom Loader: `VromonCompassLoader`

Location: [`apps/web/src/components/VromonCompassLoader.tsx`](./apps/web/src/components/VromonCompassLoader.tsx)

Replaces every generic `Loader2` spinner in the entire repository with VROMON's custom **Bengal Leaf-Compass SVG Emblem** (`#2F6B2F` forest emerald, `#145219` deep emerald, `#FFCB3D` Bengal amber needle):

| Variant (`size`) | Dimensions | Motion Behavior | Used For |
|---|---|---|---|
| **`inline`** | `16px`–`20px` | Crisp outer arc spin (`1.1s`) + smooth alternating compass needle alignment sweep | Inside all submit/save/import/diagnostic buttons (`Login`, `Register`, `Forgot Password`, `Profile`, `Share`, `Admin Edit/Transport/Climate/Import`). Automatically inherits `currentColor` or high-contrast white/emerald/amber palettes. |
| **`card`** | `56px`–`72px` | Smooth rotating emerald-amber orbital halo + sweeping compass needle + status label | Section loading states (`/admin` chart overlay, `/admin` loading blocks, `/results` 4-step AI Thinking active node, `/itinerary` step pill). |
| **`page`** | `208px` halo (`Stitch #30/#59`) | Counter-orbiting amber & green particles + conic-gradient outer orbital sweep + `160px` tactile center compass pod + standalone `vromon_logo.png` + smooth indeterminate shimmer track | Full-screen Next.js route boundary (`loading.tsx`), `/plan`, `/results`, `/destinations/[id]`, `/compare`, `/trips`, `/plan/[shareId]`, `/profile`, `/auth/callback`, and `/admin/(console)/layout.tsx` auth gate. |

---

## 4. Per-Screen Choreography Matrix

1. **Global Chrome (`Navbar`, `Footer`, `TopRouteProgress`, `PageTransition`):**
   - Instant `TopRouteProgress` bar (`#2F6B2F` -> `#FFCB3D`) engages the moment any internal link is clicked, eliminating perceived dead-clicks during navigation.
   - Smooth glass `Navbar` pill hover transitions, active tab background glides, and animated mobile bottom sheet (`#38`) + Logout modal (`#36/#58`).
2. **Landing Page (`/`):**
   - Instant hero entry, interactive 5-card tilted landscape arc (smooth GPU `hover:rotate-0 hover:-translate-y-2 hover:scale-[1.03]`), floating hero status badges (`.vromon-float-slow`), `Reveal` scroll stagger on *How It Works*, *Core Features* Bento tiles, *Where to Go Right Now* carousel, *Algorithmic Transparency*, and *Testimonials*.
3. **Planner (`/plan`) & Results (`/results`):**
   - Immediate interactive press states on Vibe pills, month pills, and filter chips.
   - Animated 4-step *AI Thinking State* (`#33`) with sweeping compass orb + `#31` smooth skeleton shimmer sweep (`@keyframes shimmer`).
   - Interactive `ScoreRing` (`stroke-dashoffset` transition) and smooth card hover elevation on recommended destinations.
4. **Detail (`/destinations/[id]`), Day Plan (`/itinerary`), Compare (`/compare`), Shared Plan (`/plan/[shareId]`), Trips (`/trips`) & Profile (`/profile`):**
   - Stitch `#29` Curating Expedition Loader features continuous rotating VROMON Compass needle.
   - Day timeline cards, Radar suitability charts, saved trip cards, and floating unsaved-changes Profile pill animate in smoothly without layout shifts.
5. **Admin Console (`/admin/(console)/*`):**
   - Page transitions inside the fixed `260px` sidebar shell keep navigation & search bar rock-steady while only the main canvas fades cleanly between `Overview`, `Destinations`, `Transport Tariffs`, `Climate and Crowd`, `Dataset Import`, `Ingestion Logs`, and `Users`.
   - Slide-over `Edit Destination` drawer (`#24`) and delete dialogs enter via `.vromon-drawer-in` / `.vromon-modal-in`.

---

## 5. Verification Checklist

- Zero `Loader2` imports anywhere in `apps/web/src/`.
- Zero dynamic `blur-[100px+]` GPU bottlenecks on full-page ambient layers.
- Strictly Inter font & Bengal Verve tokens preserved (`zero` emojis).
- All 25 Next.js routes verified cleanly via `npm run lint --workspace=apps/web`, `npm run build:web`, and `npm run test:e2e`.

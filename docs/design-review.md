# Design review: visual, copy and usability pass

Written 2026-12-17. The storefront was reviewed by four Design personas from The Agency (agency-agents): **UI Designer** for the visual design, **Brand Guardian** for the copy, **UX Researcher** with the **Persona Walkthrough** method for usability and accessibility, and **UI Finish-Gate Reviewer** to decide PASS or HOLD after each round. The site was improved, not redesigned: the design system in `src/app/globals.css` (olive, ivory, gold and terracotta; Zodiak and Switzer; the lot ticket as the recurring motif) was already specific to this business and is kept.

Screenshots before and after are in `docs/design-review/`.

## 1. Brief

**Who and what.** Someone who cooks, reads labels and has been let down by supermarket oil arrives to buy a bottle, or to check what is behind the lot number on one they already have. The first thing they must find is the bottle and its proof (the lot); the primary action is "Shop the oil", the second is "Trace a bottle".

**Design contract.**

| | |
| --- | --- |
| First-read object | The promise ("Every bottle knows where it came from") and the bottle |
| Primary action | Shop the oil; secondary, trace a lot number |
| Density | Spacious and editorial, but a section must not leave a screen empty |
| Hierarchy | One display line per section; long sentences are set as sub-headings, not display type |
| Interaction model | Editorial scroll with a shop grid; forms inline |
| Responsive priority | Logo, cart and menu always reachable; nothing scrolls sideways |
| Forbidden defaults | Placeholder reviews, invented imagery of a grove or mill of our own, gradients for decoration, focus rings that disappear on dark grounds |
| Finish evidence | Screens at 1440 and 390 px, nine languages for the header, axe on ten pages, keyboard focus contrast measured, unit and end-to-end suites |

**Rules carried in from `CLAUDE.md` and `docs/brand-content-seo-audit.md`.** "We" means the two owners, never "the house". No grower's detail ("our grove", "the mill") and nothing a customer reads describes a producer, grove or mill. No figure, certificate or review that is not on record. Every visible string in the shop components exists in all nine message files.

## 2. Findings, round 1

### Visual (UI Designer)

| # | Finding | Evidence | Change |
| --- | --- | --- | --- |
| V1 | The header's six links ran into the logo | Measured gap between the last link and the logo: 0 px at 1280 and 1440 px in English | See round 2 |
| V2 | Sections left a screen of empty ground between them | `--spacing-section` reached 13rem (208 px) each side; two sections meeting left over 400 px of nothing; the home page was 15,045 px tall at 1440 | Section spacing now `clamp(5rem, 9vw, 9.5rem)`; home page 12,934 px |
| V3 | The 25-word "We are a husband and wife…" sentence was set as display type, seven lines tall at 1440 | Screenshot `home-desktop-before.jpg` | Set as a sub-heading (`text-h2`, 24ch): four lines, still the largest text in its section |
| V4 | Captions on illustrated plates were unreadable over the dark lower hills | "Photograph to come — the grove at midday" in ink on olive | A caption over an illustration gets its own ivory ground |

### Copy (Brand Guardian)

| # | Finding | Change |
| --- | --- | --- |
| C1 | The home page showed three empty review cards ("A verified customer's own words will be set here"). The brand audit already recommended removing them: an empty reviews block tells a visitor nobody has bought | Section removed. The product page keeps its own honest "No reviews yet" |
| C2 | Home section "In the grove", with plates for "the mill", "nets under the trees" and "hands sorting fruit", describes a grove and mill that are either the owners' (not yet described by them) or a producer's (secret) | Heading "Following the harvest"; plates now ask for "olives at harvest", "a lot being tasted at our table", "olive trees at midday", "olives just picked", "oil poured over bread" |
| C3 | "Lots are not blended to hide a weak one" sits awkwardly beside the owners' future house blend | "Each lot is kept apart under its own number, so what you read about a bottle is about that bottle." |
| C4 | Footer column titled "The house" in every language (voice rule 1) | "About us" and its equivalents (Über uns, À propos, Chi siamo, Sobre nosotros, Over ons; Japanese, Korean and Chinese already said "About Azzopardi") |
| C5 | Footer line "chosen with care": an adjective where a fact will do | "chosen by the two of us", in all nine languages |
| C6 | Navigation said "Our Story" while every other label is in sentence case | "Our story" |

### Usability and accessibility (UX Researcher)

Automated: axe-core (WCAG 2.0, 2.1 and 2.2 A and AA) on ten pages at 1440 and 390 px. Manual: keyboard through every focusable element with the focus ring's contrast measured against the ground behind it.

| # | Finding | Evidence | Change |
| --- | --- | --- | --- |
| U1 | Focus ring invisible on dark grounds | Gold 700 measured 2.39:1 on the footer and 2.1:1 on olive; 1.15:1 on terracotta (WCAG 1.4.11 needs 3:1) | `--focus-ring` set per ground with `data-ground`: gold 300 on olive (7.4:1), ivory on terracotta (5.5:1). The footer, the menu, the announcement bar, the trace and newsletter sections and editorial dark bands carry it; the language dialog resets it |
| U2 | Large statements set as a paragraph were read as nothing by screen readers | axe `aria-prohibited-attr` on `/our-story`: SplitText named the `<p>` with `aria-label` (not allowed on a paragraph) and hid its lines | `SplitHeading` leaves a paragraph's text as it is |
| U3 | A field error on a dark ground was terracotta on olive (2.2:1) | `Field.tsx` | Ivory, medium weight, on dark grounds |
| U4 | A select with an error was not marked invalid | `SelectField` lacked `aria-invalid` | Added |
| U5 | Persona walkthrough: a German visitor on a 1440 laptop | "Rückverfolgbarkeit" and "Journal" run into the logo; the first thing they see looks broken | See round 2 |

**Finish gate, round 1: HOLD.** V1/U5 not solved.

## 3. Round 2

A breakpoint does not solve V1. Moving the inline links to 1536 px fixed English but measured 0 px in German, French, Italian, Spanish and Dutch even at 1920 px. The header now measures: when the links would come within 32 px of the logo, it keeps the Menu button, in every language and at every width (`Header.tsx`, a ResizeObserver on the nav). Measured gaps afterwards: English 34 px at 1536 and 103 px at 1920; Korean and Chinese from 1280; the five European languages use the menu, as they need to.

Placing the menu button at desktop widths first pushed the icons to a second row; every header item now has an explicit grid cell.

**Finish gate, round 2: PASS.**

- First-read object and primary action visible in the first screen at 1440 and 390 px.
- No placeholder reviews; no grove or mill of our own or a producer's described.
- axe: 0 violations on `/`, `/shop`, the product page, `/our-story`, `/quality-traceability`, `/harvest-production`, `/olive-groves`, `/journal`, `/de-de`, `/ja-jp`, at both widths.
- Every focus ring measured at 3:1 or more against its ground.
- `npm run typecheck`, `npm run lint`, `npm test` (302 tests) and `npm run test:e2e` (25 tests, including its own WCAG, reduced-motion, phone-width and menu checks) pass.

## 4. Not changed, and why

These need the owners or real data, not design work:

- **Photographs.** Every plate still says "Photograph to come". Real pictures of the two owners, a bottle and a table would do more than any change here.
- **Product data.** One product called "Extra Virgin Olive Oil" with "Placeholder description"; the breadcrumb repeats the name because the category has the same one. Both are catalogue entries, not code.
- **The editorial pages** (harvest and production, the "In the grove" journal draft) describe olive growing in general terms. Worth a second read once the owners have said what their own production is.
- **Translations** of the new footer text have not had a native review, like the rest of the non-English text.
- **The cookie notice** sits over the open mobile menu until it is dismissed. Minor; left as is.

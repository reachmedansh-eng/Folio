# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

School students aged roughly 12 to 16 who are starting to collect what they do (projects, achievements, skills, leadership, experiences, interests, extracurriculars) and want a personal website that shows it. They build in the Folio dashboard; the finished Folio is visited by the people they share it with (teachers, programme selectors, family, peers, and later admissions).

## Product Purpose

Folio turns a student's scattered pieces into a single-scroll personal website. The student adds structured entries per category; a template renders them as a designed site. Success is a student looking at a template and wanting a Folio because the resulting website looks worth having, not because it formats a CV.

## Positioning

Not a CV builder, résumé template, LinkedIn profile or Notion page. The same structured data renders through five art-directed templates, each a complete website with its own composition, motion and story, so a young student gets a site that looks professionally designed without designing it. Brand line: "Every piece, builds your story."

## Operating Context

Flow (future): Dashboard → Choose Template → AI/Data Sync → Generated Folio → Editor → Preview → Publish → Share. Today: Dashboard, Build (entries), Template Selection with live previews, full-screen Template Preview. Templates must also render as live scaled thumbnails.

## Capabilities and Constraints

- Seven categories, each 0–5 entries, five is a hard maximum.
- Data model is separate from presentation (`src/folio/model.ts`); every template renders the same `FolioData` and must handle empty and partial data.
- Five templates: Maison (Editorial), Vertex (Tech), Linen (Minimal), Monarch (Institutional), Atelier (Artistic).
- Stack: React 19, TypeScript, Vite, Tailwind v4, GSAP + ScrollTrigger, Three.js where it earns its place.
- Design reference 1920×1080; must recompose for tablet and phone.
- Images are usually present for projects and interests; templates may lean on imagery but every media slot needs a finished empty state.
- The future Website Editor will let students change content, imagery, typography and selected layout properties; templates provide the art direction.
- Undecided: AI sync, editor, publishing, custom domains.

## Brand Commitments

- Typefaces: Poppins primary, Montserrat selectively.
- Tagline "Every piece, builds your story." — templates express the idea of pieces combining into an identity in their own language, not by reusing onboarding puzzle art.
- The existing product (onboarding, Credentials, Dashboard) is locked; template work does not restyle it.

## Evidence on Hand

No real student content. Templates use neutral placeholders only ("Project Title", "Organisation", "Role", "Skill", "Description"). Never use real names or projects (no Medansh, FINTIX, Northbound).

## Product Principles

1. The template is the product: it must be the most desirable thing in Folio.
2. Curate, don't list: categories are composed per template, never seven identical sections.
3. The student's work leads; chrome recedes.
4. Every state is designed, from zero entries to five.
5. Young authors: the site must flatter modest content without inventing claims.

## Accessibility & Inclusion

WCAG 2.2 AA is a hard requirement: text contrast, visible focus, keyboard reachability, and prefers-reduced-motion honoured by every template (motion and WebGL degrade to static).

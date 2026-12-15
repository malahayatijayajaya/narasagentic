---
name: taste-skill-classics
description: >-
  Optional alternative design specialist and classic visual styles (minimalist-ui, industrial-brutalist-ui,
  high-end-visual-design/soft-skill, stitch-design-taste). Use only when an alternative or specialized visual
  direction is explicitly requested by the user. It must NOT automatically override the primary design system.
disable-model-invocation: true
---

# Taste-Skill Classics: Alternative Visual Styles

This skill acts as an optional design specialist offering alternative visual aesthetics when a project specifically demands a non-standard visual direction.

## Priority & Rules
- **Secondary / Optional:** Do not activate this skill by default. The default design authority is `design-taste-frontend` (`taste-skill`).
- **Explicit Opt-in:** Use one of these classic styles only when requested by the user or when the project brief explicitly calls for a specific visual archetype.
- **Never Mix:** Do not combine multiple competing design styles into a single project.

## Available Classic Styles

| Style | Folder | Concept & Archetype |
| :--- | :--- | :--- |
| **Soft Skill** (`high-end-visual-design`) | [`styles/soft-skill/SKILL.md`](./styles/soft-skill/SKILL.md) | Calm, polished look with soft contrast, generous whitespace, and spring motion (Apple/Linear tier). |
| **Minimalist UI** (`minimalist-ui`) | [`styles/minimalist-skill/SKILL.md`](./styles/minimalist-skill/SKILL.md) | Premium utilitarian minimalism, warm monochrome palette, editorial typography, and flat bento grids. |
| **Industrial Brutalist** (`industrial-brutalist-ui`) | [`styles/brutalist-skill/SKILL.md`](./styles/brutalist-skill/SKILL.md) | Hard mechanical language: Swiss type, rigid grids, tactical telemetry, sharp contrast, utilitarian accents. |
| **Stitch Design Taste** (`stitch-design-taste`) | [`styles/stitch-skill/SKILL.md`](./styles/stitch-skill/SKILL.md) | Rules and architecture for Google Stitch with `DESIGN.md` export. |
| **GPT Taste** (`gpt-taste`) | [`styles/gpt-tasteskill/SKILL.md`](./styles/gpt-tasteskill/SKILL.md) | Stricter layout variance and strong motion direction optimized for OpenAI/Codex prompts. |
| **Taste-Skill v1** (`design-taste-frontend-v1`) | [`styles/taste-skill-v1/SKILL.md`](./styles/taste-skill-v1/SKILL.md) | Original 1-10 dial-driven taste skill. |
| **Taste-Skill v2 Experimental** | [`styles/taste-skill-v2-experimental/SKILL.md`](./styles/taste-skill-v2-experimental/SKILL.md) | Single-file dial-driven rewrite. |

## Workflow

1. Determine whether the user requested an explicit alternative style (e.g. "make it brutalist", "give it a minimalist editorial look", "soft luxurious feel").
2. Open the corresponding style guide from `styles/<chosen-style>/SKILL.md`.
3. Apply the specific typography, spacing, palette, and component constraints defined in that guide.
4. Keep the design internally consistent across the entire application.

---
name: imagegen-skills
description: >-
  Visual asset creation, brand-identity kits, website comps, mobile app screen generation, and image-guided
  design pipelines. Invoke only when visual assets, image generation, brand references, or image-guided
  workflows are relevant to the task.
disable-model-invocation: true
---

# ImageGen Skills: Visual Assets & Image-Guided Design

Image generation workflows for website comps, mobile UI flows, brand kits, and image-to-code pipelines.

## Priority & Rules
- **Optional Specialist:** Activate this skill only when generating visual assets, mockups, brand guidelines, or implementing an image-to-code workflow.
- **Do Not Pollute Code Tasks:** If a task only involves frontend code without requiring visual asset generation, use `design-taste-frontend` (`taste-skill`) instead.

## Available Specialized Workflows

| Workflow | Path | Description |
| :--- | :--- | :--- |
| **Website Comps** | [`workflows/imagegen-frontend-web/SKILL.md`](./workflows/imagegen-frontend-web/SKILL.md) | Generate one separate horizontal reference image PER section for landing pages, with varied composition and readable type. |
| **Mobile App Screens** | [`workflows/imagegen-frontend-mobile/SKILL.md`](./workflows/imagegen-frontend-mobile/SKILL.md) | Cohesive mobile app screens and UX flows for iOS, Android, and cross-platform mobile apps. |
| **Brand Kit** | [`workflows/brandkit/SKILL.md`](./workflows/brandkit/SKILL.md) | Complete brand identity boards: logo systems, color palettes, typography, and visual assets. |
| **Image to Code Pipeline** | [`workflows/image-to-code/SKILL.md`](./workflows/image-to-code/SKILL.md) | Two-phase workflow: generate section design images first, then build the website code to faithfully match them. |

## Workflow

1. Identify the requested asset type: Web landing page sections, mobile app flows, brand kit, or image-to-code.
2. Follow the detailed prompt engineering guidelines and hard rules in the selected workflow document.
3. Review and inspect generated images before committing them to code implementation.

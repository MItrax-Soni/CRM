# Cognitive CRM

An AI-assisted sales workspace: pipeline forecasting, deal intelligence, meeting debriefs and an outreach copilot, built with React 19, TypeScript, Vite and Tailwind CSS.

It runs entirely in the browser. There is no backend: data starts from a sample dataset and every change you make is saved to `localStorage`, so it survives reloads. **Settings → Reset demo data** restores the original sample.

## Getting started

Requires Node.js 20 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
```

| Script              | What it does                                  |
| ------------------- | --------------------------------------------- |
| `npm run dev`       | Start the dev server with hot reload          |
| `npm run build`     | Type-check and build to `dist/`               |
| `npm run preview`   | Serve the production build locally            |
| `npm run typecheck` | Type-check only                               |
| `npm run lint`      | Lint with oxlint                              |

## Features

- **Pipeline & Pulse**: open pipeline, value-weighted win probability, probability-weighted forecast against the quarterly target, an at-risk intervention banner, a forecast chart per period, priority deals and a live activity feed. Every figure is calculated from the current deals.
- **Deals & Intelligence**: filter tabs with live counts, search, toggleable presets, sorting, pagination and CSV export. Expand a deal to see its stakeholders, warm connections and copilot recommendation, move it between stages (Closed Won, At Risk, and so on) or delete it.
- **Copilot & Accounts**: pick any account to get a tailored outreach draft in three tones, with formatting tools, version history, copy, schedule and send. Sends are logged to the activity feed and update deal health.
- **Meeting Debriefs**: audio player with seek, playback speed and live captions; a searchable transcript that jumps playback to the selected line; editable AI-extracted CRM field updates that sync into the deal; action items you can dispatch.
- **Analytics**: pipeline by stage, win-probability bands, top weighted contributors and CSV export.
- **Settings**: inference engine, intervention threshold (validated), residency and automation guardrails, integration toggles, and reset.
- **Global**: command palette (`Ctrl/⌘ + K`, arrow keys, Enter), a copilot drawer that answers from live pipeline data, notifications, and new-lead creation. `Esc` closes any overlay.

## Project structure

```
src/
  App.tsx                 Layout and view switching
  types.ts                Domain types
  context/
    CrmContext.tsx        State provider: deals, actions, telemetry, settings, persistence
    useCrm.ts             Context type and useCrm() hook
  data/
    seed.ts               Sample deals, actions, telemetry, notifications, settings
    transcript.ts         Sample meeting transcript
  lib/
    deal.ts               Pipeline metrics, colour classes, contact helpers, CSV export
    copilot.ts            Rule-based copilot that answers from pipeline data
    storage.ts            usePersistentState (localStorage)
    format.ts, csv.ts     Formatting and CSV download helpers
  components/             Sidebar, TopNav, overlays, ForecastChart, DealInsightPanel
  views/                  One file per screen
```

## Notes

- The copilot is a local, rule-based engine, not an LLM. It recognises account names, risk, forecast and pipeline questions, and computes its answers from the same data the dashboards use. To use a real model, replace `generateCopilotReply` in `src/lib/copilot.ts` with a call to your own backend. Never put an API key in front-end code.
- Phone, LinkedIn and email delivery are simulated; nothing leaves the browser.
- Sample company and contact names are fictional demo data.
- The layout is designed for desktop screens (1280px and wider).

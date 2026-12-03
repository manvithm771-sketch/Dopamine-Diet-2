# Dopamine Diet

Unified digital wellbeing web application built with React, TypeScript, Vite, and Tailwind CSS. Combines Reels and Shorts scroll tracking with Brainrot progression, weekly screen-time and network analytics, focus sessions, and app/website restriction controls.

## Features

- **Scroll**: Real-time Reels & Shorts counter backed by the ported `Detector`, `IndexStrategy`, and `SignalRecorder` state machine, 7-stage Brainrot progression (`Fresh` through `Brain rot`), weekly bar chart, monthly/all-time summaries, capture JSON replay, and debug capture export.
- **Screen time**: Monday-to-Sunday interactive screen time and network usage bar charts, week navigation, metric toggles (`Screen time`, `Network data`, `A–Z`), and per-app restriction & usage detail views.
- **Settings**: Unified hub for Focus sessions (with live SVG dial timer, 21 profile types, enforcement, streaks, and reflections), App restrictions (per-app rules, restriction groups, short-form feature toggles, and blocked websites), tracking/permission toggles, and local data management.

## Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run lint
npm run build
```

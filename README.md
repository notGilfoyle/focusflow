# FocusFlow

FocusFlow is a minimalist productivity dashboard for a distraction-free workspace. It provides a live clock, focus timer, stopwatch, countdown, personalization settings, and local focus statistics.

## Features

- Live date and clock with 12-hour and 24-hour formats.
- Pomodoro focus, short-break, and long-break sessions with custom durations and automatic transitions.
- Timestamp-based stopwatch and configurable countdown.
- Dark themes, sound alerts, and fullscreen mode.
- Local statistics for completed focus sessions, accumulated focus time, daily activity, and recent session history.
- Keyboard shortcuts: Space starts or pauses the active timer, R resets it, and Escape exits fullscreen or closes settings.

Settings and focus session records are stored in browser `localStorage`. FocusFlow has no backend, authentication, or remote database.

## Technology

- React 19 and JavaScript
- Vite 8
- CSS
- React hooks
- Browser `localStorage`
- Node.js and npm for development and builds

## Requirements

Use Node.js 22.12 or newer and npm. Vite 8's engine requirements are documented in the [Vite guide](https://v8.vite.dev/guide/).

## Setup

```sh
npm ci
npm run dev
```

Vite prints the local development address after the server starts.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server. |
| `npm test` | Run the Node.js built-in test suite. |
| `npm run build` | Create the production build in `dist/`. |
| `npm run preview` | Preview the production build locally. |

## Production deployment

FocusFlow is configured for a root-hosted static build. See [DEPLOYMENT.md](./DEPLOYMENT.md) for AWS Amplify Hosting settings, artifacts, and SPA rewrite guidance.

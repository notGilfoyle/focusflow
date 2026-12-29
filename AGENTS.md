# FocusFlow Project Instructions

## Project objective

FocusFlow is a minimalist productivity dashboard designed for people who want a distraction-free workspace on their primary or secondary monitor.

## Technology stack

- React
- Vite
- JavaScript
- CSS (prefer modular and maintainable styling)
- React hooks for state management
- Browser localStorage for persistence
- Git and GitHub for version control
- AWS Amplify Hosting for production deployment

## Engineering principles

1. Write clean, maintainable, production-quality code.
2. Prefer reusable React components.
3. Keep components focused on a single responsibility.
4. Use functional components and React hooks.
5. Avoid unnecessary dependencies.
6. Handle edge cases and invalid user inputs.
7. Ensure responsive layouts for desktop, tablet and mobile.
8. Follow accessibility best practices.
9. Never hardcode secrets or credentials.
10. Keep business logic separate from presentation wherever practical.
11. Use semantic HTML.
12. Add meaningful comments only where necessary.

## Application requirements

The MVP will contain:

1. Digital clock
   - Live time and date.
   - 12/24-hour format.
   - Full-screen mode.
2. Pomodoro timer
   - 25-minute focus sessions.
   - 5-minute short breaks.
   - 15-minute long breaks.
   - Start, pause, reset and session completion.
   - Customizable durations.
3. Stopwatch
   - Start, pause and reset.
4. Countdown timer
   - Custom duration.
   - Start, pause and reset.
5. Personalization
   - Multiple themes.
   - Settings persistence.
   - Notification sound toggle.
6. Focus statistics
   - Completed focus sessions.
   - Total focus time.
   - Daily session count.
   - Local session history.

## Persistence

Use localStorage for preferences and session history. No backend, database or authentication in the MVP.

## Deployment considerations

The application must be deployable through AWS Amplify Hosting.

The production build command is `npm run build`, and the output directory is `dist`.

Ensure SPA routing and production asset paths are compatible with static hosting.

## Development workflow

- Make changes incrementally.
- Run relevant tests after implementation.
- Run npm run build before declaring a milestone complete.
- Do not silently remove existing functionality.
- Explain significant architectural decisions.

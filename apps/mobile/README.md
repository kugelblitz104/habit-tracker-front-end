# Habit Tracker mobile

Expo (React Native) client for the `habit-tracker` backend.

The data layer (API client, query hooks, KPI maths) comes from the private package
`@kugelblitz104/habit-tracker-data` on GitHub Packages, shared with the web app. `.npmrc`
reads a personal access token with `read:packages` from `GITHUB_TOKEN`.

```bash
export GITHUB_TOKEN=<token with read:packages>
bun install
bun run android      # or: bun run web
bunx tsc --noEmit
```

The API defaults to `http://localhost:8080`. On a phone or emulator set it explicitly:

```bash
EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:8080 bun run android      # Android emulator
EXPO_PUBLIC_API_BASE_URL=http://<your-lan-ip>:8080 bun run android  # physical device
```

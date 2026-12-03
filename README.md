# Habit Tracker mobile

Expo (React Native) client for the `habit-tracker` backend.

The data layer is imported from the sibling `habit-tracker-front-end/src` through the `@/`
alias (`metro.config.js` at runtime, `tsconfig.json` for types), so both repos must be
checked out side by side. Packages those shared files import resolve from this app's
`node_modules`.

```bash
bun install
bun run android      # or: bun run web
bunx tsc --noEmit
```

The API defaults to `http://localhost:8080`. On a phone or emulator set it explicitly:

```bash
EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:8080 bun run android      # Android emulator
EXPO_PUBLIC_API_BASE_URL=http://<your-lan-ip>:8080 bun run android  # physical device
```

# Habit Tracker mobile

Expo (React Native) client for the `habit-tracker` backend.

The data layer (API client, query hooks, KPI maths) comes from
[`packages/data`](../../packages/data), shared with the web app.

```bash
bun install           # from the repo root
bun run android       # from here, or: bun run web
bun run typecheck
```

React, React DOM, TanStack Query and Axios versions come from the root `catalog`. React has to
match the version React Native expects, so change it there when upgrading Expo.

The API defaults to `http://localhost:8080`. On a phone or emulator set it explicitly:

```bash
EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:8080 bun run android      # Android emulator
EXPO_PUBLIC_API_BASE_URL=http://<your-lan-ip>:8080 bun run android  # physical device
```

If the emulator or a USB-connected phone can't reach those addresses, tunnel over adb and keep the
default `localhost` address (add `-s <serial>` when several devices are attached):

```bash
adb reverse tcp:8080 tcp:8080
adb reverse tcp:8081 tcp:8081   # Metro; open exp://127.0.0.1:8081 in Expo Go
```

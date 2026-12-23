# Habit Tracker

Bun workspaces for the Habit Tracker clients. The FastAPI backend is a separate repo,
[habit-tracker](https://github.com/kugelblitz104/habit-tracker).

| Path                             | What it is                                                |
| -------------------------------- | --------------------------------------------------------- |
| [`apps/web`](apps/web)           | React Router web app, deployed to Railway                 |
| [`packages/data`](packages/data) | API client, query hooks and KPI maths, imported as source |

```bash
bun install            # once, for everything
bun run dev            # web dev server on :5173
bun run typecheck      # every workspace
bun run test:unit      # every workspace
bun run format:check
bun run generate-api   # regenerate the API client from the backend on :8080
```

React, React DOM, TanStack Query and Axios are pinned once, in the `catalog` of the root
`package.json`. Change them there, never in one app: two copies break hooks and contexts.

`Dockerfile` and `railway.toml` are at the root because the web build needs `packages/data`.

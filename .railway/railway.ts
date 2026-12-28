import { defineRailway, github, project, service } from 'railway/iac';

// Setup: bun install in .railway. Preview: railway config plan --environment <name>.
//
// The API is managed from the habit-tracker repo, and Postgres in the dashboard.
export const partial = 'front-end';

// Each apply deletes any variable that is set in Railway but missing here, and
// removing the service from this file deletes it.
export default defineRailway((ctx) => {
    const production = ctx.isEnvironment('production');
    const apiUrl = production
        ? 'https://habit-tracker-production-9233.up.railway.app'
        : 'https://habit-tracker-staging.up.railway.app';

    const web = service('habit-tracker-front-end', {
        source: github('kugelblitz104/habit-tracker-front-end', {
            branch: production ? 'main' : 'staging',
            checkSuites: false
        }),
        build: {
            buildEnvironment: 'V3',
            // Railway builds the Dockerfile at the repo root whatever the builder says.
            builder: 'RAILPACK',
            // Changes to apps/mobile alone do not redeploy the web app. The staging
            // branch predates the apps/ layout, so it has no watch patterns.
            ...(production && {
                watchPatterns: [
                    '/apps/web/**',
                    '/packages/data/**',
                    '/package.json',
                    '/bun.lock',
                    '/bunfig.toml',
                    '/Dockerfile',
                    '/.dockerignore'
                ]
            })
        },
        healthcheck: '/',
        healthcheckTimeout: 300,
        replicas: { 'us-east4-eqdc4a': 1 },
        deploy: { restartPolicyMaxRetries: 3 },
        domains: production ? ['app.checkbox.top', 'www.ergosphere.app'] : [],
        env: { API_BASE_URL: apiUrl, VITE_API_BASE_URL: apiUrl }
    });

    return project('Checkbox.top', { resources: [web] });
});

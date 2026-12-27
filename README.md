# Arnold Split

A customizable 3-day Arnold Split workout app: plan each day, log every set, rest with a timer and
watch your lifts go up. It installs on a phone and works offline. Data stays in your browser.

Live site: https://andrick-mercado.dev/arnold-split-workout/

## Run it

You need Node.js 22.22 or newer.

```sh
cd app
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run build` | Type-checks and builds to `app/dist` |
| `npm run lint` / `npm run format` | Checks / fixes style with Biome |
| `npm test` | Unit and component tests |
| `npm run test:e2e` | Browser tests against the production build. Run `npx playwright install chromium` once first |

## How it is organized

- `app/`: the React front end
- `api/`: reserved for the Azure Functions API
- `docs/architecture.md`: the code structure and how to move it to Azure
- `.github/workflows/ci-cd.yml`: tests every pull request, and deploys `main` to GitHub Pages

Exercise demos come from [ExerciseGymGifsDB](https://github.com/JahelCuadrado/ExerciseGymGifsDB).

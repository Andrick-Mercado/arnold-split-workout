# Architecture

## Layers

```
app/src/
  domain/       Rules: plans, workouts, records, units. No React, no browser, no network.
  data/         Loading and saving: the repository interface, localStorage, backups, validation.
  state/        The app store. Applies domain rules, then saves through the repository.
  features/     One folder per screen: plan, workout, progress, settings.
  components/   Shared UI. components/ui holds the shadcn/ui components.
  main.tsx      Wires everything together and picks the repository.
```

Each layer uses only the ones above it in this list. `components` and `features` both sit on top of
`state`.

## Data

Saved data has three parts, described in `domain/types.ts` and validated in `data/schema.ts`:

| Part | localStorage key | Later, in Cosmos DB |
|---|---|---|
| Profile: plan, typed-in numbers, custom exercises, settings | `arnoldSplit:v2:profile` | One item per user |
| Each finished workout | `arnoldSplit:v2:workout:<id>` | One item per workout, same partition key |
| Workout in progress | `arnoldSplit:v2:draft` | Stays on the device |

- Weights are always stored in pounds and converted for display.
- PRs are worked out from the logs and the typed-in PR, so they are never stored twice.
- Data from the original site (`arnoldSplitPlan_v1`, `arnoldSplitProgress_v1`) is converted on first
  load. The old keys are left in place.
- If the saved shape changes, raise `schemaVersion` and convert old data in `data/`.

## Moving to Azure

The screens do not know where data is stored, so the move touches these places:

1. **API:** add the Azure Functions project in `api/`.
2. **Data:** add `data/apiRepository.ts` implementing `WorkoutRepository` from
   `data/repository.ts`. Keep the localStorage version for signed-out use and for the draft.
3. **Wiring:** choose the repository in `main.tsx` based on whether the user is signed in.
   `createBackup` and `parseBackup` already produce and read everything a first upload needs.
   `updatePlan` and `setBaseline` save on every keystroke, so delay those saves in the API version.
4. **Hosting:** replace the `deploy` job in `.github/workflows/ci-cd.yml` with
   `Azure/static-web-apps-deploy`, using `app_location: app`, `api_location: api` and
   `output_location: dist`.

Three things are already prepared:

- The build uses relative links, so it works in a subfolder and at the root of a domain. The browser
  tests cover both.
- Pages use `#/` addresses, so no rewrite rules are needed on any host.
- The service worker ignores `/api` and `/.auth`, which Azure uses for the API and sign-in.

Browser data belongs to one web address. When the address changes, people need Export on the old site
and Import on the new one.

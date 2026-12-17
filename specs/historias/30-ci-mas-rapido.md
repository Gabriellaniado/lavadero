# H30 CI más rápido

Reescribe `.github/workflows/ci.yml` (H28). Hoy es un job de 2m23s y corre dos veces por el mismo commit (en `demo` y en `master`).

## Criterios de aceptación
1. Trigger: `push` con `branches-ignore: [master]` (a `master` sólo llegan commits ya probados, lo exige un ruleset) y `pull_request` a `demo` y `master` como hoy.
2. Tres jobs en paralelo, cada uno con checkout, Node 24 con cache de npm y `npm ci`:
   - `unit`: `npm run typecheck` y `npm run test:coverage`.
   - `integration`: `npm run test:integration`. Sin service de Postgres (usa PGlite).
   - `e2e`: service `postgres:17` como hoy, Chromium y `npm run e2e`. Es el único con Postgres.
3. Un cuarto job con id y nombre `tests` (es el check que exige el ruleset de `master`), con `needs: [unit, integration, e2e]` e `if: ${{ always() }}`, que termina con error salvo que el `result` de los tres sea exactamente `success`. Sin checkout. Nunca puede quedar `skipped`.
4. Cache de `~/.cache/ms-playwright` con `actions/cache@v4`, key con `runner.os` y `hashFiles('package-lock.json')`. Con hit: `npx playwright install-deps chromium`; sin hit: `npx playwright install --with-deps chromium`.
5. Cache de `.next/cache` en el job `e2e`, key con `runner.os`, `hashFiles('package-lock.json')` y `github.sha`, con `restore-keys` sin el sha.
6. Se mantienen `permissions: contents: read`, `concurrency`, sin secretos, sin artifacts, sin `pull_request_target`. `timeout-minutes: 20` en los jobs de tests.

# H00 Fundaciones

Como equipo quiero la base del proyecto lista para que las demás historias se hagan en paralelo sin pisarse.

- **Ola:** 0
- **Depende de:** ninguna
- **Archivos y firmas:** ver [spec.md](../spec.md)

## Criterios de aceptación

- Dado un clon limpio, cuando corro `npm install`, `npm run typecheck` y `npm run build`, entonces terminan sin errores.
- Dado `crearDbDeTest()`, cuando lo llamo, entonces tengo las 4 tablas vacías con las restricciones de la spec (usuario único, número único por lavadero, teléfono único por lavadero sólo si no es null).
- Dadas dos llamadas a `crearDbDeTest()`, entonces no comparten datos.
- Dado `hashPassword("x")`, entonces `verificarPassword("x", hash)` es true y con otra contraseña es false; dos hashes de la misma contraseña son distintos.
- Dado un pedido de 8000 con pagos vigentes de 3000 y uno anulado de 1000, entonces `saldoDePedido` da 5000. Con un lavaderoId ajeno lanza `NO_ENCONTRADO`.
- Dado `docker compose up -d`, `npm run db:migrate` y `npm run db:seed`, entonces existe el lavadero `demo` con contraseña `demo`. El seed se puede correr dos veces sin duplicar.
- Los helpers de `tests/helpers/db.ts` de la spec existen y funcionan; una transacción (`tx`) se puede pasar donde se espera `Db` (lo verifica el typecheck).
- El Chromium de Playwright queda instalado (`npx playwright install chromium`).
- Existen todos los stubs de la spec, las páginas vacías de cada ruta, el layout con navegación (Pedidos, Nuevo, Caja), `.env.example`, `.gitignore` (incluye `.env*` salvo el ejemplo), `vitest.config.ts` con `maxWorkers: '50%'` y `playwright.config.ts`.

# H27 Conectar con Neon y Vercel

## Criterios de aceptación
1. `db/client.ts` sigue con postgres.js + Drizzle y crea el cliente con `postgres(url, { prepare: false, max: 5, idle_timeout: 20 })`: la app se conecta por el pooler de Neon (PgBouncer en modo transacción).
2. Existe `vercel.json` con `"regions": ["gru1"]` (San Pablo, junto a la base).
3. Las migraciones se corren a mano con la conexión directa (`DATABASE_URL=$DATABASE_URL_UNPOOLED`), nunca en el build. Sin cambios en `db/migrate.ts`.
4. `neon.ts` es la política que generó `neon init`: sólo Postgres.

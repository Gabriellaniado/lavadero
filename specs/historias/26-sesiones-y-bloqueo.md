# H26 Antes de internet: bloqueo por IP y sesiones revocables

Resuelve las dos decisiones abiertas de H13. Deploy: Vercel + Neon.

## A. Límite de intentos por usuario + IP
1. Dado que desde la IP A se erró 5 veces la contraseña de `juan`, cuando desde A se prueba de nuevo se rechaza con el mensaje actual de demasiados intentos, pero desde la IP B `juan` entra con su contraseña.
2. Dado que desde la IP A fallaron 20 intentos en 15 minutos (con los usuarios que sea), el intento 21 desde A se rechaza. Otra IP no se ve afectada.
3. Un login bueno borra el contador de ese usuario + IP, y no cuenta como fallo de la IP ni borra los fallos anteriores de la IP.
4. El conteo se hace antes de verificar la contraseña y de forma atómica (como hoy). Ventana de 15 minutos que no se extiende.
5. Las filas con ventana vencida se borran al registrar un intento.

Diseño: misma tabla `intentos_login`, sin migración; la columna `usuario` guarda la clave `u:<usuario normalizado>|<ip>` o `ip:<ip>`. API en `lib/intentos-login.ts`: `registrarIntento(db, usuario, ip, ahora): Promise<boolean>` (cuenta en las dos claves; false si alguna superó su tope; `MAX_INTENTOS = 5`, `MAX_FALLOS_IP = 20`) y `registrarExito(db, usuario, ip)` (borra la clave usuario+IP y descuenta 1 de la clave IP, nunca bajo 0). `limpiarIntentos` desaparece.
IP: `lib/ip.ts`, `ipDelCliente(headers: Headers): string`: primer valor de `x-real-ip`, si no primer valor de `x-forwarded-for` (en Vercel los escribe la plataforma y pisa lo que mande el cliente), recortado; sin ninguno, `"local"`. La action la obtiene con `headers()` de `next/headers`.

## B. Salir invalida la sesión
6. Al entrar se crea una fila en `sesiones` y la cookie lleva `lavaderoId` y `sesionId`.
7. Al tocar Salir se borra esa fila: una copia de la cookie hecha antes deja de servir (páginas y server actions).
8. Salir en un celular no cierra la sesión de otro celular con la misma cuenta.
9. Con una cookie revocada, vencida, sin `sesionId` o cuyo `sesionId` es de otro lavadero, pedir `/pedidos` termina en `/login` con la cookie borrada, sin loop de redirects.
10. Entrar a `/sesion-vencida` con una sesión válida no la cierra (redirige a `/pedidos`).

Diseño:
- Tabla `sesiones` (migración 0003 generada con drizzle-kit): `id text primary key`, `lavadero_id integer not null references lavaderos`, `expira_at timestamptz not null`.
- `lib/sesiones.ts`: `DURACION_SESION_S = 30 días`; `crearSesion(db, lavaderoId, ahora): Promise<string>` (id aleatorio de 32 bytes, borra las vencidas); `sesionVigente(db, sesionId, lavaderoId, ahora): Promise<boolean>`; `revocarSesion(db, sesionId): Promise<void>`.
- `SessionData = { lavaderoId?: number; sesionId?: string }`; `sessionOptions.ttl = DURACION_SESION_S`.
- `requireLavaderoId` valida contra la base (consulta envuelta en `cache` de React, una por request). Sin cookie: `redirect("/login")`. Con cookie pero sin sesión vigente: `redirect("/sesion-vencida")`.
- Route handler `app/sesion-vencida/route.ts` (GET): si la sesión es vigente redirige a `/pedidos`; si no, destruye la cookie y redirige a `/login`. Es lo que evita el loop, porque `proxy.ts` manda `/login` a `/pedidos` mientras la cookie exista y un Server Component no puede borrarla.
- `cerrarSesion` revoca antes de `session.destroy()`.

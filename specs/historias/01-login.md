# H01 Entrar

Como lavadero quiero entrar con mi usuario para que sólo yo vea mis pedidos.

- **Ola:** 1
- **Depende de:** H00
- **Archivos y firmas:** ver [spec.md](../spec.md)

## Criterios de aceptación

- Dado el lavadero `ana` / `secreta`, cuando `autenticar(db, "ana", "secreta")`, entonces devuelve su `lavaderoId`.
- Dada una contraseña incorrecta o un usuario inexistente, entonces devuelve `null` en ambos casos.
- Dado el usuario escrito `" Ana "`, entonces entra igual (se recorta y se compara en minúsculas).
- Dados dos lavaderos, entonces cada credencial devuelve sólo su propio id.
- (UI) Sin sesión, `/pedidos`, `/pedidos/nuevo`, `/pedidos/1` y `/caja` redirigen a `/login`. Con sesión, hay un botón Salir que la cierra. (Se verifica en el e2e de H08.)

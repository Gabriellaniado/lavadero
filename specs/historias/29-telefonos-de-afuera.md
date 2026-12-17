# H29 Teléfonos de otros países

Turistas o clientes con chip de afuera hoy sólo se pueden cargar sin teléfono.

## Criterios de aceptación
Todo en `normalizarTelefono` (`lib/telefono.ts`), que ya usan el alta, la búsqueda y la validación del servidor. Ningún otro archivo de producción cambia.

1. Sin `+` adelante (después de recortar espacios), se comporta exactamente igual que hoy.
2. Con `+54`, se sigue normalizando como argentino (`+54 11 15 2345-6789` → `5491123456789`), y uno argentino inválido sigue dando `null` (`+54 2345 6789`).
3. Con `+` y otro código, devuelve sólo los dígitos, que es lo que espera wa.me: `+598 99 123 456` → `59899123456`, `+55 (11) 91234-5678` → `5511912345678`.
4. Con `+` y otro código, da `null` si quedan menos de 8 o más de 15 dígitos (E.164), si el primer dígito es `0`, o si hay algo que no sea dígitos, espacios, `-`, `.`, `(`, `)` o el `+` inicial (`+598 99 hola 123456`, `++598 99 123 456`).

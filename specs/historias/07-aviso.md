# H07 Avisar que está listo

Como empleado quiero avisarle al cliente por WhatsApp con un toque.

- **Ola:** 2
- **Depende de:** H00, H02
- **Archivos y firmas:** ver [spec.md](../spec.md)

## Criterios de aceptación

- Dados teléfono `5491123456789`, cliente `Ana`, número 142 y lavadero `Burbujas`, `linkAviso` devuelve `https://wa.me/5491123456789?text=` seguido de `encodeURIComponent("Hola Ana, tu pedido #142 ya está listo para retirar. ¡Gracias! Burbujas")`.
- Dado un nombre con `&`, `#` o emoji, entonces queda codificado y no corta la URL.
- Dado `telefono` null, devuelve `null`.
- (depende de H02, ya mergeada en ola 1) Un teléfono ingresado como `011 15-2345-6789`, pasado por `normalizarTelefono`, produce un link a `5491123456789`.
- (UI) `<SeccionAviso>` muestra el botón "Avisar por WhatsApp" (abre en pestaña nueva) sólo si el pedido está `listo`. Si está listo y no hay teléfono, muestra "No se le puede avisar: el cliente no dejó teléfono".

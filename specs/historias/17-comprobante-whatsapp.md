# H17 Comprobante por WhatsApp

Reemplaza la copia en papel con la que hoy el cliente retira la ropa.

- **Depende de:** H16

## Criterios de aceptación
- En `/pedidos/[id]/guardado` y en `/pedidos/[id]` (mientras el pedido esté Recibido o Listo) hay un botón `Mandarle el comprobante`, con el logo de WhatsApp, que abre `wa.me` con el mensaje escrito. Lo envía el empleado.
- El mensaje incluye nombre del lavadero, nombre del cliente, número de pedido y total. Si hay pagos vigentes dice `Seña: $3.000` y `Resta: $5.000`; si está todo pago, `Pagado`; si no hay pagos, no menciona la seña.
- En el dominio, lo que el cliente deja a cuenta se llama **seña** (agregar a `GLOSSARY.md` como un **Pago** parcial hecho antes de retirar, y ajustar el _Avoid_ que hoy la menciona). La app no dice "dejaste".
- Se puede volver a mandar, por ejemplo después de cargar la seña.
- Sin teléfono no hay botón: se muestra `Sin teléfono: anotale el #42 en un papelito para que retire.`

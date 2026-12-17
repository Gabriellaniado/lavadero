# H23 Confirmar a la derecha

En toda pregunta de confirmación con dos botones, el que confirma va a la derecha (segundo en el DOM) y el que vuelve atrás a la izquierda (primero en el DOM). Sin `flex-row-reverse` ni `order`: se cambia el orden en el DOM, así coincide con el del foco.

## Criterios de aceptación
1. Anular pago: `Cancelar` · `Confirmar`.
2. Entregar: `No` · `Sí, entregar`.
3. Cancelar pedido: `No, volver` · `Sí, cancelar`.
4. Salir: `No` · `Sí, salir`.
5. Ningún otro cambio de textos, estilos ni comportamiento.

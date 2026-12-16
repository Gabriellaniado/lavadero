# H12 Podar e2e y llegar a 80% de cobertura

Como desarrollador quiero una suite rápida, con la mayoría de las pruebas abajo de la pirámide.

- **Estado:** pendiente. Arranca después de mergear H09 y H10.

## Criterios de aceptación
- E2E sólo para los flujos indispensables (unos 15 o menos): login, cargar un pedido, cobrar, anular un pago, avisar por WhatsApp, entregar, cancelar, caja, teléfono de otra persona, corte de red al cobrar.
- Antes de borrar un e2e que cubre una regla, esa regla queda cubierta por un test unitario o de integración en verde.
- Integración (Vitest + PGlite): server actions y consultas, incluido el aislamiento entre lavaderos (404 / `NO_ENCONTRADO`) y los redirects.
- Unitarios: reglas de `lib/` y qué botón corresponde según estado y saldo.
- **Cobertura de 80% o más con los tests unitarios**, medida con `@vitest/coverage-v8` y puesta como umbral en la config de Vitest, para que falle si baja. Reportar la cobertura de unitarios por separado de la de integración. No excluir archivos con lógica para llegar al número.
- Documentar en `package.json` los scripts para correr cada nivel y la cobertura.

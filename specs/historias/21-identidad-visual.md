# H21 Identidad visual: burbujas y talonario

Elegida sobre maquetas. Referencia: `21-referencia/D2-celeste.png`; los valores exactos están en `21-referencia/mix.cjs` (variante `D2-celeste`).

## Sistema
- Colores: fondo `#e8f6f5`, tinta `#0f3d46`, acción principal `#0d7c86`, superficie `#ffffff`, texto secundario `#5d7b80`, burbuja `#d5f1f0` → `#9fdedd`, número `#0a5f67`, deuda `#a33a1d`, pagado `#1d7a4a`. Definidos una vez como tokens en `app/globals.css` (`@theme`) y usados desde ahí.
- Tipografía: monoespaciada, JetBrains Mono con `next/font/google`, fallback `ui-monospace, monospace`, en toda la app.
- Formas: botones, buscador y filtros en píldora; tarjetas con radio ~28px y sombra suave teñida de turquesa.
- El rojo de deuda se usa sólo para plata que se debe y para acciones destructivas. Ningún botón principal es rojo ni `sky`.

## Criterios de aceptación
1. Cada tarjeta de la lista muestra el número de pedido dentro de una burbuja, con el rótulo `BOLSA` arriba y el número grande abajo (`data-testid="burbuja"`). Ya no muestra `#47` ni el avatar con la inicial.
2. El estado de pago en la tarjeta es un sello (borde doble, levemente rotado, mayúsculas por CSS): `Falta $7.500` en color deuda o `Pagado` en verde. El texto pasa de `Pago` a `Pagado`.
3. Debajo del nombre se lee `{estado} · {hace cuánto}`, por ejemplo `Listo · hace 3 días`. Se mantienen nombre y total.
4. La pantalla `guardado` muestra el número para la bolsa dentro de una burbuja grande con el mismo rótulo `BOLSA`.
5. Header, barra inferior, filtros, buscador, formularios, detalle, cobrar, pagos, caja, login, not-found y siluetas de carga usan los mismos tokens: no quedan clases `sky-*`.
6. Sin cambios de comportamiento, rutas, roles ni textos fuera de los indicados. Áreas táctiles de 44px o más. Contraste de texto AA. Animaciones nuevas, ninguna.

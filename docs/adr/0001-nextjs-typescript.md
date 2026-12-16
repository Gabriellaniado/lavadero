# Next.js y TypeScript en todo el stack

La app se hace entera en TypeScript, con Next.js para front y back y PostgreSQL como base, aunque su autor ya sabe Go. El motivo es doble: en su trabajo se planea migrar a TypeScript y este proyecto es la forma de aprenderlo, y un solo proyecto con un solo deploy acorta el camino hasta una demo para mostrarle a un lavadero.

## Considered Options

- **React + Vite con API en Go**: aprovecha lo que ya sabe y da un binario barato de operar, pero deja el backend fuera de TypeScript.
- **Next.js con API en Go**: dos servicios para desplegar, y Next aporta poco en una app con login.

# Calidosos QA Hub

Plataforma colaborativa de conocimiento y consultas QA.
_Preguntar, compartir, responder y aprender._

En desarrollo.

## Tecnologías

Next.js, TypeScript, Tailwind CSS, shadcn/ui, Supabase, Zod y React Hook Form.

## Puesta en marcha

Requiere Node.js 24 o superior y un proyecto de Supabase.

```bash
npm install
cp .env.example .env.local   # completar con los datos del proyecto
npm run dev
```

## Comandos

| Comando             | Uso                                             |
| ------------------- | ----------------------------------------------- |
| `npm run dev`       | Desarrollo en http://localhost:3000             |
| `npm run build`     | Compilación de producción                       |
| `npm run lint`      | Revisión de estilo y errores comunes            |
| `npm run typecheck` | Revisión de tipos                               |
| `npm test`          | Pruebas unitarias                               |
| `npm run test:e2e`  | Pruebas en navegador, en escritorio y móvil     |
| `npm run test:db`   | Pruebas de las reglas de acceso (se revierten)  |
| `npm run db:types`  | Genera los tipos a partir de la base de datos   |

La primera vez, las pruebas en navegador necesitan `npx playwright install chromium`.
Usan el proyecto de Supabase de `.env.local`: crean cuentas temporales y las borran
al terminar, así que también necesitan `SUPABASE_SECRET_KEY`.

Los comandos de base de datos usan la CLI de Supabase con la sesión iniciada
(`supabase login`). Las migraciones están en `supabase/migrations`.

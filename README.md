# Budget WTF

Un dashboard personal en pareja para salir de deuda: cargás tus deudas y pagos, ves el **camino al verde** (deuda total → $0), y un **resumen mensual** de ingresos vs egresos para saber cuánta plata te queda disponible para atacar las deudas.

Construido con **Next.js 16 (App Router) + shadcn/ui + Tailwind v4**, apilado sobre el template AdminCN. Los datos viven en **Cloudflare D1** (en producción) o en un **SQLite local** (desarrollo, sin configuración).

## Stack

- Next.js 16 · React 19 · TypeScript · Tailwind v4 · shadcn/ui (shell AdminCN)
- Cloudflare D1 (serverless SQLite) vía su API HTTP
- pnpm

## Setup

```bash
pnpm install
pnpm db:migrate     # crea la tabla local data/budget.db (o migra D1 si hay credenciales)
pnpm dev
```

### Variables de entorno (`.env.local`)

Creá un archivo `.env.local` en la raíz con:

```bash
# Frase de acceso para abrir la app (solo la saben vos y tu pareja)
BUDGET_PASSPHRASE=tu-frase-secreta

# Secreto para firmar las cookies de sesión (generá uno aleatorio)
BUDGET_SESSION_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
```

**Sin credenciales de Cloudflare** la app usa una base SQLite local en `data/budget.db` (auto-migrada al arrancar). Ideal para probar al toque.

**Con Cloudflare D1** (para producción), agregá:

```bash
CLOUDFLARE_ACCOUNT_ID=xxx
D1_DATABASE_ID=xxx
CLOUDFLARE_API_TOKEN=xxx
```

El driver elige solo: si están las tres variables D1 → usa D1; si no → SQLite local. El esquema y las queries son idénticos.

### Datos de ejemplo

```bash
pnpm db:seed   # carga deudas, pagos y movimientos de ejemplo en la base local
```

> Nota: `db:seed` es solo para la base local de desarrollo. En D1 cargás tus datos reales desde la UI.

## Uso

1. Abrí `/` → te redirige al dashboard (sí estás logueado) o a `/unlock`.
2. En **unlock** ingresás la frase de acceso.
3. **Dashboard**: hero del camino al verde (deuda restante vs original, % eliminado), stats y gráfico de deuda restante en el tiempo.
4. **Deudas**: cargás/editás/borrás deudas, y en cada detalle registrás pagos. La deuda se marca **salda automáticamente** cuando el restante llega a cero.
5. **Resumen mensual**: ingresos y egresos por mes. Los movimientos **recurrentes** (alquiler, sueldo fijo) se cuentan todos los meses; los variables solo en su mes. El superávit/déficit te dice cuánta plata tenés para atacar las deudas.

## Modelo de datos

- `debts` — nombre, monto original (entero en centavos), estado activa/salda.
- `payments` — pagos por deuda (FK con cascade). El restante SIEMPRE se deriva: `original − Σ pagos`.
- `transactions` — ingresos y egresos con tipo, categoría y flag de recurrencia.

Los montos se guardan como **enteros en centavos** (nunca floats) para evitar errores de redondeo.

## Desplegar con Cloudflare D1

1. Creá la base y copiá su id:

   ```bash
   npx wrangler d1 create budget-wtf
   ```

2. Aplicá el esquema:

   ```bash
   CLOUDFLARE_ACCOUNT_ID=xxx D1_DATABASE_ID=xxx CLOUDFLARE_API_TOKEN=xxx pnpm db:migrate
   ```

3. Deploy de Next.js en el host que prefieras (Workers vía OpenNext, o cualquier host Node) con las 4 variables de entorno.

## Scripts

| Comando            | Qué hace                            |
| ------------------ | ----------------------------------- |
| `pnpm dev`         | servidor de desarrollo              |
| `pnpm build`       | build de producción                 |
| `pnpm check-types` | chequeo de tipos                    |
| `pnpm lint`        | eslint                              |
| `pnpm db:migrate`  | aplica `db/schema.sql` (D1 o local) |
| `pnpm db:seed`     | datos de ejemplo (local)            |

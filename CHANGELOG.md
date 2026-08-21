# Changelog

All notable changes to Budget WTF are documented in this file.

## 1.0.0 (2026-08-20)

### Added

- **Dashboard**: hero "camino al verde" con deuda restante vs original, % eliminado y estado verde en cero, más stats y gráfico de deuda restante en el tiempo.
- **Deudas**: alta, edición y borrado de deudas; registro y borrado de pagos; saldo derivado automáticamente (`original − Σ pagos`); saldado automático al llegar a cero.
- **Resumen mensual**: ingresos y egresos por mes con selector de mes; movimientos recurrentes contados todos los meses; superávit/déficit del mes.
- **Acceso**: frase de acceso compartida (cookie de sesión firmada por HMAC) con protección de rutas.
- **Infraestructura**: Cloudflare D1 vía HTTP API con respaldo local en `node:sqlite`; montos en enteros (centavos).

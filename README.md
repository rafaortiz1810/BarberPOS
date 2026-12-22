# Barber POS — edicion de portafolio

Proyecto de Rafael Ricardo Ortiz Cortes. Edicion de demostracion derivada de un POS desarrollado y utilizado en una barberia real. Aqui no se incluyen ventas, clientes, trabajadores, precios, reportes, respaldos, credenciales ni identidad visual reales. Los importes y registros de ejemplo son ficticios. No hay conexion al sistema del negocio.

## Funciones
- Caja: registro de servicios, productos, propinas y formas de pago, incluidos pagos mixtos.
- Dashboard semanal, historial, comisiones de ejemplo, inventario y gastos.
- Administracion, metricas, conciliacion de caja, exportacion de reportes en Excel y PDF.
- Next.js, React, TypeScript, Prisma/SQLite, Tailwind, Recharts y Decimal.js.

## Ejecutar localmente
Requiere Node.js compatible con la version de Next.js declarada y npm. Solo para demostracion local, no para despliegue publico.

1. Ejecutar `npm install`.
2. Copiar `.env.example` a `.env`. Definir un password de demo propio (12 caracteres como minimo) y un secreto aleatorio de al menos 32 caracteres; no reutilizar credenciales.
3. Ejecutar `npm run db:setup` (crea una base nueva de demostracion con registros ficticios).
4. Ejecutar `npm run dev` y abrir http://localhost:3000.
5. Para las vistas administrativas, ingresar con el password de demostracion.

No se incluyen sincronizacion externa, respaldos operativos, apagado del equipo ni gestion de credenciales de produccion. Tampoco se copia el historial Git original. La base local generada y los secretos estan excluidos del control de versiones.

Validacion de esta edicion: esquema SQLite generado y poblado con datos ficticios; comprobacion TypeScript y compilacion de Next.js completadas en un entorno aislado.

Este repositorio es evidencia de desarrollo, no una certificacion de seguridad ni una entrega lista para produccion.

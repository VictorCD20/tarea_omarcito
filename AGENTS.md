# AGENTS.md — Sistema de gestión de clientes, ventas y abonos

**Proyecto académico:** Formulación de Proyectos de TI  
**Repositorio:** https://github.com/VictorCD20/tarea_omarcito.git  
**Backlog:** https://trello.com/b/xPNM0aMl/proyecto-u2-formulacion-de-proyectos  
**Versión de especificación:** 1.0 — 30/11/2026  
**Estado:** planificación; implementación pendiente.

## 1. Mandato para Claude Code, Devin y desarrolladores

Actúa como desarrollador full-stack y colaborador de un equipo universitario. Implementa solamente la fase o historia asignada. Lee este archivo y el estado real del repositorio antes de editar. Consulta el criterio de aceptación de Trello correspondiente cuando tengas acceso. Si no puedes acceder, utiliza la matriz de este documento e informa la limitación. No confundas este proyecto académico con otros repositorios o negocios. No inventes resultados, servicios, credenciales, pruebas ni despliegues. No hagas push, merge, publicaciones ni cambios de configuración externos sin autorización. Mantén respuestas de trabajo concisas y evita leer archivos ajenos a la tarea.

## 2. Contexto, problemática y objetivos

Los microemprendimientos que venden mediante pagos parciales pueden utilizar registros manuales dispersos. Esto dificulta identificar clientes, comprobar pagos, calcular deudas y consultar ventas históricas. No se dispone de una investigación de campo que cuantifique el problema; se trata del escenario planteado para la demo.

**Objetivo general:** desarrollar una aplicación web demostrativa que centralice clientes, productos, ventas y abonos, automatice saldos y facilite la consulta de indicadores comerciales.

**Objetivos específicos:** permitir inicio y cierre de sesión simulados; administrar clientes y productos; registrar y consultar ventas; aplicar y anular abonos con trazabilidad; generar comprobantes PDF no fiscales; visualizar indicadores y deudores; verificar los 20 requerimientos mediante pruebas reproducibles.

**Usuario:** administrador de un solo microemprendimiento. Interfaz en español, moneda MXN y zona horaria de negocio America/Merida.

## 3. Alcance y decisiones

Confirmado: Next.js, demo con datos ficticios, backend CRUD funcional, verificación de acceso simulada, flujos completos y 20 historias. Propuesta técnica de trabajo: TypeScript estricto, App Router, Route Handlers, Tailwind CSS, Zod para validación, SQLite mediante una biblioteca compatible con Node y migraciones versionadas. Elegir versiones estables compatibles al iniciar; fijarlas en package.json y lockfile. Usar npm salvo que el repositorio establezca otra convención. No introducir dependencias sin justificar.

### Persistencia: decisión propuesta

Para que el CRUD sea realmente servidor-side, utilizar SQLite local con datos semilla ficticios, persistencia en disco y transacciones. Ejecutar Next.js en runtime Node, no Edge. El archivo de BD generado queda en .gitignore; versionar esquema, migraciones y seed. Reiniciar el servidor no debe perder operaciones. Para una demo publicada, usar un servidor Node con volumen persistente o sustituir el adaptador por una BD gestionada si el equipo lo autoriza. No usar SQLite en filesystem efímero de Vercel ni prometer persistencia allí. Si se exige Vercel sin BD, acordar explícitamente una variante browser-local con limitaciones y sin afirmar que posee persistencia de servidor. No mantener dos arquitecturas activas en paralelo.

### Fuera de alcance

CFDI/SAT, cobros bancarios reales, pasarelas, comercio electrónico, inventario avanzado, proveedores, contabilidad, múltiples sucursales, roles avanzados, registro público, recuperación de contraseña, aplicación móvil nativa, datos reales y garantías productivas. No implementar multiusuario concurrente como requisito de negocio; sí preservar integridad ante solicitudes duplicadas o simultáneas.

## 4. Arquitectura y estructura propuesta

Navegador → interfaz Next.js → Route Handlers /api → servicios de dominio → repositorios → SQLite. La autenticación demostrativa verifica sesión en servidor. Los PDF se generan a partir de registros persistidos; los indicadores se derivan de ventas y pagos, nunca de cifras fijas.

```text
AGENTS.md
CLAUDE.md
README.md
docs/
  arquitectura.md
  modelo-datos.md
  api.md
  manual-usuario.md
  pruebas-uat.md
  despliegue.md
  cierre-proyecto.md
src/
  app/
    login/page.tsx
    (admin)/layout.tsx
    (admin)/dashboard/page.tsx
    (admin)/clientes/
    (admin)/productos/
    (admin)/ventas/
    (admin)/abonos/
    (admin)/comprobantes/
    api/
  components/
  features/
  services/
  lib/
  data/
    migrations/
    seed/
    repositories/
  types/
tests/
public/
.env.example
.gitignore
package.json
```

Los nombres son contratos iniciales propuestos. Evitar recrear módulos existentes; documentar cambios de estructura aprobados. Separar presentación, validación, lógica de negocio y persistencia. Componentes de servidor por defecto; usar componentes cliente para interacción cuando corresponda. No exponer acceso directo a la BD al navegador.

## 5. Fase de datos: modelo lógico

Usar identificadores únicos, timestamps y claves foráneas. Activar integridad referencial. Todas las cantidades monetarias se almacenan como enteros en centavos MXN; cantidades de productos enteras positivas. No confiar en totales enviados por el navegador.

| Entidad | Campos principales propuestos | Restricciones |
|---|---|---|
| users | id, name, email, password_hash, role, active | correo único; rol admin; solo cuentas ficticias |
| customers | id, name, phone, email nullable, active, created_at, updated_at | nombre obligatorio; teléfono único de 10 dígitos |
| products | id, name, price_cents, description nullable, active, created_at, updated_at | precio positivo |
| sales | id, customer_id, created_at, cancelled_at nullable, cancellation_reason nullable | cliente válido; cancelación conserva registro |
| sale_items | id, sale_id, product_id, product_name_snapshot, unit_price_cents, quantity | precio histórico; cantidad positiva |
| payments | id, sale_id, kind (initial/installment), amount_cents, created_at, voided_at nullable, void_reason nullable | importe positivo; máximo un pago inicial por venta; anulación conserva registro |

Relaciones: cliente 1:N ventas; venta 1:N detalles; producto 1:N detalles; venta 1:N pagos. Los comprobantes pueden generarse bajo demanda; no requieren tabla adicional. Total = suma de detalles. Pagado = suma de pagos vigentes. Saldo = total − pagado. Estado derivado: CANCELADA si cancelled_at existe; PAGADA si saldo cero y no cancelada; PENDIENTE en otro caso. Mostrar importes históricos de venta cancelada, pero excluir su saldo de cobranza. No borrar registros comerciales.

### Reglas transaccionales

- Alta/edición de cliente: normalizar teléfono, validar campos y unicidad; correo opcional válido si se proporciona. Impedir desactivar cliente con deuda vigente. No modificar sus operaciones previas.
- Productos: alta y edición con precio positivo; confirmar desactivación; no vender productos inactivos; preservar precios y nombres históricos.
- Registrar venta: cliente activo, al menos un producto activo, cantidades válidas. Calcular precios desde BD. Crear venta, detalles y pago inicial en una transacción. Pago inicial cero significa que no se crea movimiento de pago. No permitir importes negativos ni pagos superiores al total.
- Registrar abono: solo venta pendiente; importe positivo <= saldo vigente. Validar dentro de transacción. Si liquida, estado derivado Pagada. Proteger contra doble envío desde UI y usar clave de idempotencia en operaciones financieras si se habilitan reintentos; documentar mecanismo.
- Cancelar venta: confirmación y motivo obligatorio. Conservar detalles y pagos; bloquear abonos posteriores. No simular devolución bancaria. Mostrar que la cancelación es administrativa; tratamiento de devoluciones reales fuera de alcance.
- Anular abono: confirmación y motivo; solo abono no anulado de venta no cancelada; recalcular saldo y estado; conservar movimiento identificado. El pago inicial no se anula mediante US16 (propuesta de delimitación; revisar con equipo si desea incluirlo).
- Historial: ordenar cronológicamente con desempate por ID/secuencia; mostrar pago inicial y abonos, estado anulado y saldo posterior. Definir saldo histórico como acumulado de pagos vigentes en el orden original; aclarar que es historial recalculado tras anulaciones.
- Dashboard: filtro de mes. Propuesta: vendido = ventas no canceladas creadas en el mes; cobrado = pagos vigentes recibidos en el mes de ventas no canceladas; por cobrar = saldo actual de ventas no canceladas originadas en el mes. Etiquetar estas bases explícitamente; no asumir que vendido menos cobrado del mes equivale al saldo. Lista de deudores: saldo actual acumulado de todas las ventas vigentes, orden descendente. Validar con equipo antes de cambiar estas definiciones.

## 6. Dataset reproducible y login de demostración

Crear seed determinista (IDs y fechas fijas), con personas y negocio ficticios, correos example.test y teléfonos de prueba no destinados a contacto. No usar datos de compañeros o clientes reales. Propuesta: negocio Demo Comercial, 8 clientes (uno inactivo sin deuda), 12 productos (uno inactivo), 10 ventas con estados variados y pagos iniciales/parciales. Fechas en al menos dos meses. Documentar expected totals en fixture y probarlos. Incluye estos casos mínimos, separados de otros datos o en fixture dedicado:

| Venta | Total MXN | Pago inicial | Abonos vigentes | Saldo | Estado |
|---|---:|---:|---:|---:|---|
| V001 | 1500 | 500 | 300 | 700 | Pendiente |
| V002 | 800 | 800 | 0 | 0 | Pagada |
| V003 | 1200 | 0 | 0 | 1200 | Pendiente |
| V004 | 600 | 0 | 0 | 0 para cobranza | Cancelada |

V001 y V003 pertenecen a clientes diferentes. V004 conserva su total histórico de 600. Si las cuatro ventas pertenecen al mismo mes y los pagos también: vendido vigente 3500, cobrado 1600, por cobrar 1900. Probar abono de 700 a V001, anulación posterior y rechazo de abono superior al saldo. Probar reset del dataset solo en entorno demo explícito, con confirmación y sin borrar datos de producción.

Login: una cuenta ficticia admin@example.test, contraseña de demo definida por entorno o seed documentado como exclusivamente ficticia. No publicar secretos reales. Validar en servidor; hash de contraseña; cookie de sesión firmada HttpOnly, SameSite, Secure en HTTPS y expiración; cerrar sesión invalida el acceso. Proteger páginas y API, no solo ocultar enlaces. Una sesión válida sobrevive a recarga; una inválida se rechaza. Mensajes genéricos y control básico de intentos. Esta autenticación es una simulación académica, no una certificación de seguridad ni un sistema de identidad productivo. No almacenar contraseñas en localStorage. No permitir registro público.

## 7. Rutas de interfaz y API propuestas

| Pantalla | Ruta |
|---|---|
| Login | /login |
| Dashboard | /dashboard |
| Clientes / detalle | /clientes, /clientes/[id] |
| Productos | /productos |
| Ventas / nueva / detalle | /ventas, /ventas/nueva, /ventas/[id] |
| Abonos | /abonos (historial y acceso a registro desde venta) |
| Comprobantes | /comprobantes (consulta y generación desde registros) |

API: GET consulta, POST creación/acción, PATCH edición. Sin DELETE físico de historial.

| Método y ruta | Función |
|---|---|
| POST /api/auth/login | Verifica credenciales demo y crea sesión |
| POST /api/auth/logout | Cierra sesión |
| GET /api/auth/session | Verifica sesión |
| GET/POST /api/customers | Listar/crear, filtro search |
| GET/PATCH /api/customers/[id] | Consultar/editar |
| POST /api/customers/[id]/deactivate | Desactivar |
| GET /api/customers/[id]/statement | Estado de cuenta |
| GET/POST /api/products | Listar/crear |
| GET/PATCH /api/products/[id] | Consultar/editar |
| POST /api/products/[id]/deactivate | Desactivar |
| GET/POST /api/sales | Listar/crear; filtros status/customerId |
| GET /api/sales/[id] | Detalle |
| POST /api/sales/[id]/cancel | Cancelar con motivo |
| GET/POST /api/sales/[id]/payments | Historial/registrar abono |
| POST /api/payments/[id]/void | Anular abono |
| GET /api/sales/[id]/receipt | PDF de venta |
| GET /api/payments/[id]/receipt | PDF de pago |
| GET /api/dashboard?month=YYYY-MM | Indicadores |
| GET /api/dashboard/debtors | Deudores |

JSON uniforme: éxito {data: ...}, error {error: {code, message, fields?}}. HTTP 200/201, 400 entrada inválida, 401 no autenticado, 403 no autorizado, 404 recurso ausente, 409 conflicto de negocio, 500 error interno sin detalles sensibles. PDF: application/pdf y nombre seguro; si cancelado/anulado, identificar claramente ese estado. Validar IDs, fechas, montos y filtros. No introducir rutas ficticias en documentación final; actualizarla conforme se implementen.

Ejemplo POST /api/sales: {customerId, items:[{productId,quantity}], initialPaymentCents:50000}. El servidor calcula total, precio de cada detalle y saldo. POST de abono: {amountCents:30000}. Cancelación/anulación: {reason:"Error de captura"}. Los nombres de campos quedan fijados al implementar el contrato compartido; cambios posteriores requieren coordinación.

## 8. Flujos y experiencia de usuario

1. Acceso: abrir /login → validar → dashboard; error visible sin perder contexto; cerrar sesión → login; acceso directo sin sesión redirige o devuelve 401.
2. Clientes: listado/búsqueda → nuevo → validar → guardar → detalle; editar o desactivar con confirmación; consultar estado de cuenta.
3. Productos: catálogo → crear/editar → guardar; desactivar con confirmación y conservar historial.
4. Ventas: seleccionar cliente activo → añadir productos activos → cantidades → total → pago inicial opcional → confirmar → detalle.
5. Abonos: venta pendiente → importe → validar → confirmar → nuevo saldo → comprobante; anular con motivo y recalcular.
6. Cancelación: detalle de venta → confirmar motivo → estado cancelada → actualizar indicadores.
7. Dashboard: seleccionar mes → indicadores y lista de deudores → detalle de cliente. No usar cifras decorativas incongruentes.

Diseño: interfaz administrativa limpia, sidebar en escritorio y navegación adaptable en móvil, encabezado y cierre de sesión, tablas con búsqueda y estados, formularios con etiquetas y mensajes por campo, confirmaciones para acciones sensibles, estados de carga/vacío/error/éxito, enfoque visible, teclado, contraste suficiente y lectura en 360px, 768px y escritorio. Usar una identidad neutral académica, sin copiar marcas ajenas. Etiqueta visible «DEMO — datos ficticios».

## 9. Matriz de historias y aceptación mínima

La numeración respeta el tablero académico. Estas pruebas son especificaciones, no resultados ejecutados. Contrastar con checklist de Trello y conservar sus requisitos más restrictivos compatibles.

| US | Historia | Validaciones mínimas |
|---|---|---|
| US01 | Iniciar/cerrar sesión | credenciales válidas; inválidas; campos vacíos; sesión persistente válida; cuenta inactiva; rutas protegidas; logout |
| US02 | Registrar cliente | nombre obligatorio; teléfono 10 dígitos; teléfono único; correo opcional; aparece en lista; confirmación |
| US03 | Buscar clientes | listar activos con nombre/teléfono; buscar por ambos campos; sin resultados; consulta no modifica |
| US04 | Editar cliente | editar nombre/teléfono/correo; validar como alta; evitar duplicados; conservar ventas; cancelar sin cambios |
| US05 | Desactivar cliente | confirmar; impedir si deuda; excluir de nuevas ventas; preservar historial; no afectar otros |
| US06 | Registrar producto | nombre y precio positivo; descripción opcional; aparece en catálogo; confirmar; inválido no guarda |
| US07 | Consultar productos | activos con nombre/precio; búsqueda por nombre; estado vacío; consulta no modifica |
| US08 | Editar/desactivar producto | editar datos válidos; confirmar baja; excluir de nuevas ventas; preservar precios históricos |
| US09 | Registrar venta | cliente activo; al menos un producto activo; cantidades válidas; total correcto; inicial 0..total; saldo y fecha correctos |
| US10 | Consultar ventas | fecha/cliente/total/pagado/saldo; estado; filtro por cliente; filtro por estado; no alterar datos |
| US11 | Detalle venta | cliente/fecha; artículos/cantidades/precios; total; inicial y abonos; saldo; acceso a abono/comprobante cuando proceda |
| US12 | Cancelar venta | confirmación/motivo; conservar registro; excluir saldo de deuda/dashboard; bloquear abonos; no afectar otras ventas |
| US13 | Registrar abono | venta pendiente; importe positivo; no exceder saldo; fecha; actualizar saldo; liquidación cambia estado |
| US14 | Historial abonos | inicial y abonos; fecha/monto; saldo posterior; identificar anulados; solo venta elegida; consulta sin mutación |
| US15 | Estado de cuenta | ventas del cliente; saldo por venta; suma vigente; excluir canceladas; actualizar con abonos; acceso desde cliente |
| US16 | Anular abono | confirmar/motivo; conservar registro anulado; recalcular saldo y estado; no afectar otros movimientos |
| US17 | PDF venta | registro existente; negocio/cliente/fecha; productos/total; pago/saldo; descargar; no fiscal; sin mutación |
| US18 | PDF abono | registro existente; cliente/venta/fecha; monto; saldo previo/posterior; descargar; no fiscal; sin duplicar pago |
| US19 | Dashboard | vendido/cobrado/pendiente; filtro mes; coherencia con fixture; excluir canceladas según regla; vacío; solo lectura |
| US20 | Deudores | saldo positivo; total correcto; orden descendente; excluir canceladas; actualizar tras abono; vacío |

## 10. Organización del equipo y fases

Asignar responsables reales antes de comenzar. Los bloques siguientes son paquetes de trabajo, no nombres de integrantes ni estimaciones cerradas.

| Fase | Entrega | Dependencias | Responsable propuesto |
|---|---|---|---|
| F0 | Inicializar Next.js, lockfile, layout, lint, scripts y documentación | Ninguna | Integración/arquitectura |
| F1 | Esquema, migración, seed, repositorios, servicios comunes y US01 | F0 | Datos/backend |
| F2 | US02–US08, clientes y productos, UI y API | F1 | Equipo catálogos |
| F3 | US09–US12, ventas y detalle | F2 | Equipo ventas |
| F4 | US13–US16, pagos y saldos | F3 | Equipo abonos |
| F5 | US17–US20, PDF y dashboard | F3/F4 | Equipo reportes |
| F6 | Pruebas integradas, UAT, documentación y demo | F1–F5 | QA e integración |

UI puede avanzar con fixtures compartidos una vez fijados tipos y API. No crear modelos alternativos por módulo. F1 debe publicar contrato y seed antes de integrar F2/F3. El coordinador asigna un propietario por archivo compartido (esquema, layout, contratos, package.json). Evitar que dos agentes editen los mismos archivos a la vez.

## 11. Git y colaboración

Repositorio consultado el 30/11/2026: privado, tamaño 0, rama predeterminada configurada main y API de contenidos devuelve «This repository is empty». No hay código ni commit inicial verificado. No se efectuaron cambios remotos durante esta revisión.

1. Un único coordinador realiza la inicialización y primer commit en main cuando se autorice. No clonar y crear scaffolds independientes en cada máquina.
2. Tras existir el primer commit, crear develop si el equipo adopta rama de integración. Ramas feature/us02-clientes, feature/us09-ventas, fix/us13-validacion, docs/cierre. Cada tarea parte de la rama de integración actualizada.
3. Commits pequeños: feat(clientes): US02 registro; fix(ventas): validar saldo; test(abonos): cubrir anulación. No mezclar refactors no solicitados.
4. PR hacia develop (o main si se acuerda flujo simplificado). Incluir US, cambios, pruebas, capturas cuando aplique y riesgos. Sin merge automático ni force push; resolver conflictos con responsable del archivo.
5. Integrar por dependencias. Versionar release demo v1.0.0 solo tras aprobación y evidencia real de pruebas. Nunca afirmar que una etiqueta o PR existe sin comprobarlo.

Trello: Backlog → Seleccionado para hacer → En proceso → En pruebas → Finalizado. Mantener criterios en checklists reales, no duplicados en descripción. Marcar solo pruebas realmente superadas. No cambiar Trello sin autorización. Última consulta de estado anterior: 20 historias en Backlog; revalidar antes de reportar avance.

## 12. Pruebas y Definition of Done

Configurar scripts documentados para dev, build, lint, typecheck, test, test:e2e, db:migrate y db:seed; confirmar nombres y comandos reales en README. Probar con herramientas compatibles elegidas por el equipo (p. ej. Vitest y Playwright). No fingir ejecución. Pruebas unitarias: dinero en centavos, saldos, estados, dashboard y validadores. Integración: API con SQLite temporal aislada; autenticación; unicidad, FK, transacciones, pagos inválidos, solicitudes duplicadas/concurrentes, cancelación y anulación. E2E: login → cliente/producto → venta → abono → PDF → dashboard → logout. Probar navegación móvil, errores, carga y vacío. Verificar PDF legible y datos correctos. Ejecutar build y regresión de módulos afectados.

Una historia queda lista cuando tiene UI/API funcional si aplica, reglas de negocio verificadas, persistencia comprobada, criterios de aceptación satisfechos, pruebas registradas, revisión de código y documentación actualizada; no tiene defectos bloqueantes. No se considera completada solo por tener pantalla o datos estáticos. Registrar por prueba ID, US, datos iniciales, pasos, esperado, obtenido, resultado, evidencia y fecha. Si no se ejecutó, marcar pendiente.

## 13. Entregables académicos y cierre

El documento de actividad «Tarea de cierre proyecto.pdf» exige: A) infraestructura y costos (50%); B) liberación y artefactos (30% en conjunto con C); C) inventario; D) acta formal y formato (20%). Preparar documentación de arquitectura, diagrama con entornos, requisitos, backups/DRP, costos estimados con fuente y supuestos, ventana de liberación, preproducción y rollback, RTO/RPO propuestos, código y release, scripts BD y diccionario, manuales, evidencias UAT, comparativa alcance/cronograma/presupuesto, lecciones y formato de firmas. Diferenciar demo local de entorno productivo propuesto. No presentar costos estimados como pagos reales ni firmas simuladas como aceptación. Si SQLite local, respaldar con método consistente de SQLite y probar restauración; para nube documentar proveedor y volumen/BD gestionada antes de asegurar recuperación. RTO/RPO y metas de rendimiento son propuestas hasta medirlas. Cada integrante entrega el mismo PDF por separado según la actividad.

## 14. Protocolo de ejecución de agentes

Entrada: historia/fase asignada + archivos autorizados + rama. Antes de modificar: revisar AGENTS.md, git status, rama, estructura, scripts y contratos existentes. Resumir plan breve y dependencias; no asumir que el scaffold existe. Durante: cambios mínimos, reutilizar componentes, verificar reglas del dominio, proteger secretos, no usar datos reales. Al cerrar: informar US, archivos, comandos ejecutados, resultado real, evidencia, pendientes y riesgos; indicar cómo reproducir. No afirmar que el proyecto está terminado si quedan fases. No generar documentación extensa repetida en cada respuesta.

### Pendientes de aprobación

Asignación real de integrantes; identidad visual final; biblioteca SQLite/PDF/pruebas y versiones; destino de despliegue persistente; presupuesto y cronograma; tratamiento temporal de anulaciones y cancelaciones en métricas; estrategia exacta de sesión demo; aceptación formal. Si no bloquean la fase asignada, aplicar únicamente las propuestas reversibles de este documento y registrar la decisión.

### Fuentes utilizadas

- Conversación académica y alcance acordado (Next.js, demo mock, CRUD y login simulado).
- Tablero Trello: https://trello.com/b/xPNM0aMl/proyecto-u2-formulacion-de-proyectos (historias US01–US20 consultadas previamente).
- GitHub: https://github.com/VictorCD20/tarea_omarcito (metadata y raíz consultadas el 30/11/2026).
- Tarea de cierre proyecto.pdf, secciones A–D y criterios de evaluación proporcionados por el usuario.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

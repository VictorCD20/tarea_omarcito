# Cierre de proyecto

El documento de entrega y cierre formal (secciones A–D: infraestructura y costos, plan de liberación, inventario de artefactos, acta de cierre) lo mantiene el equipo como **documento maestro PDF** fuera de este repositorio. Este archivo solo lo referencia para que el contrato de `docs/` esté completo.

## Estado real del repositorio al cierre

- **Historias implementadas:** US01–US18 + indicadores de dashboard — ver `docs/pruebas-uat.md`
- **Release:** tag `v1.0.0` sobre `main`
- **Artefactos acreditados:** este repo (código + migraciones + seed + docs + evidence), `README.md`, `docs/{modelo-datos,arquitectura,api,despliegue,manual-usuario,pruebas-uat}.md`, `tests/` (16 casos), capturas `docs/evidence/`
- **Demo pública:** Vercel (efímera, ver `docs/despliegue.md`) — exhibición, no el escenario productivo documentado

## Pendientes que solo el equipo puede completar

- Datos de portada: institución, docente, integrantes, cronograma F0–F6
- Firmas del acta de cierre y registro de autorización
- Reconciliación explícita en el documento maestro: topología propuesta (VPS con persistencia) vs. demo de exhibición en Vercel

## Nota de honestidad

Nada en este repo declara despliegues, firmas ni pruebas que no ocurrieron. Lo verificado aparece en `docs/pruebas-uat.md`; lo propuesto/pendiente se marca como tal.

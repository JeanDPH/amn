# MEMORY.md
Memoria del proyecto entre sesiones. Máximo ~50 líneas: resume o elimina lo que ya no aporte.

## Estado actual
- Frontend React/Vite completo y local-first (`localStorage`); todavía NO consume la API.
- Backend FastAPI funcionando contra PostgreSQL 17 en el contenedor `amn-postgres`
  (Docker/OrbStack; `docker compose up -d postgres`). `backend/.env` creado (ignorado por git).
- Esquema: `usuarios`, `listas` (catálogo fijo), `generos`, `items`, `sesiones`.
  Biblioteca y géneros personalizados por usuario; fecha reforzada por trigger en BD.
- 68 pruebas pytest (SQLite temporal) y ruff en verde; verificado en vivo con PostgreSQL.

## Decisiones (y por qué)
- Local-first: el frontend funciona sin servidor; único punto de integración futura:
  `frontend/src/hooks/useAuth.ts` y `useLibrary.ts`.
- Biblioteca y géneros personalizados por usuario (los predefinidos son globales); el CSV
  exporta solo los ítems del usuario autenticado.
- Sesiones en tabla con token opaco aleatorio; en BD solo el hash SHA-256; logout revoca.
  Se eliminó `AMN_SECRET_KEY` y los tokens HMAC stateless.
- Trigger de BD para `fecha_actualizacion` (PostgreSQL `BEFORE UPDATE`; SQLite dos `AFTER`)
  porque la regla debe cumplirse aunque se escriba por SQL directo.
- Sin Alembic: `create_all` + triggers idempotentes + seed al arrancar; cambios de esquema
  exigen BD nueva o migración manual.
- Semillas en `data/` vacías a propósito; usuario demo documentado en README (no repetir aquí).

## Aprendizajes y errores a evitar
- `Settings` usa `@lru_cache` y el engine se crea al importar `app.database`: fijar env `AMN_*`
  en `conftest.py` antes de importar `app`.
- SQLite ignora `ON DELETE CASCADE` sin `PRAGMA foreign_keys=ON` (ya activado en `database.py`).
- En SQLite no hay `BEFORE UPDATE` que modifique `NEW`: el trigger `AFTER` de "conservar" no
  debe incluir `fecha_actualizacion` en su `UPDATE OF` o revierte el trigger de cambio.
- Triggers SQLite con `strftime('%f')` dan milisegundos: dormir >10 ms en tests de fecha.
- Docker no estaba disponible al inicio; ahora sí (OrbStack). El contenedor de prueba quedó
  limpio (solo semillas) tras las verificaciones.

## Próximos pasos
- Conectar el frontend a la API (hoy local-first) y añadir E2E Playwright en el repo.
- Añadir Alembic si el esquema sigue creciendo.

# AGENTS.md

AMN: aplicación web en español para registrar animes, mangas y novelas. Frontend React/Vite + backend FastAPI; ambos implementan las mismas reglas de negocio. Ver `README.md` (en español) para la documentación completa de endpoints y reglas.

## Estructura y arquitectura

- `data/usuarios.json`, `data/listas.json`: única fuente de verdad de las semillas. El frontend las importa en tiempo de build (`frontend/src/data/seed.ts`; requiere `server.fs.allow` de Vite para `../data`); el backend las lee al arrancar. Usuario de prueba `yhan` / `0013010`. Las listas están vacías a propósito.
- `frontend/`: React 19 + Vite 7 + Tailwind v4 + shadcn/ui + TanStack Query. **Local-first: `localStorage` es la fuente de verdad y la API todavía NO se consume.** Claves `amn:usuarios`, `amn:sesion`, `amn:biblioteca`. El único punto de integración son `src/hooks/useAuth.ts` y `src/hooks/useLibrary.ts` (Vite ya tiene proxy de `/api` y `/uploads` hacia `127.0.0.1:8000`).
- `backend/`: FastAPI + SQLAlchemy 2 + psycopg v3 + Pydantic v2 + Pillow, gestionado con uv (Python 3.13 fijado en `.python-version`). Nombres de tablas e identificadores en español (`items`, `listas`, `usuarios`, `sesiones`, `generos`, `FabricaSesiones`). Routers en `app/routers/`; entrada `app.main:app`. **Biblioteca por usuario**: ítems, géneros personalizados, sesiones y CSV se filtran por `usuario_id` (ítems ajenos → 404); los predefinidos y el catálogo de listas son globales. PostgreSQL corre en el contenedor `amn-postgres` (`docker compose up -d postgres`).

## Convenciones

- Todo el texto visible de la UI, errores, toasts y etiquetas va en español. Los comentarios e identificadores también en español; seguir el estilo del código circundante.
- Género: predefinidos globales `Isekai`/`Gore`/`Romance`; vacío = `Nulo` guardado como `null` (`genero_id`); los personalizados solo admiten letras (máx. 24) y son únicos por usuario sin distinguir mayúsculas ni tildes.
- UI: fondo crema cálido, sidebar color tinta, acento coral `#e65c36`; Tailwind v4 con variables CSS en `src/index.css`; primitivas shadcn en `src/components/ui/` (no reescribirlas). Alias de importación `@/` → `src/`.
- El alcance del producto es estricto: no añadir funciones fuera de lo pedido. "Cerrar sesión" en `UserView.tsx` es una adición intencional.
- Directorios generados/ignorados: `frontend/node_modules`, `frontend/dist`, `backend/.venv`, `backend/uploads/*`, cachés. El repo no es un repositorio git.
- Diseño limpio y responsive; cualquier pantalla nueva debe verse bien en el móvil.

## Comandos

- Frontend (desde `frontend/`): `npm run dev` (5173), `npm run typecheck` (`tsc -b --pretty false`), `npm run build`. No hay tests ni lint en el frontend; las pruebas E2E se hicieron con scripts temporales de Playwright que no están en el repo.
- Backend (desde `backend/`): `uv run pytest` (uno solo: `uv run pytest tests/test_items.py::test_crear_item_devuelve_estructura_camel_case`), `uv run ruff check app tests`, `uv run ruff format --check app tests`.
- En esta máquina `uv` no está en el PATH: usar `export PATH="$HOME/Library/Python/3.15/bin:$PATH"` (venv en `backend/.venv`).
- Backend con Postgres (Docker vía OrbStack): `docker compose up -d postgres`, luego `cd backend && uv run uvicorn app.main:app --reload --port 8000` (usa `backend/.env`, ya creado; `psql`: `docker compose exec postgres psql -U amn -d amn`). Backend sin Postgres: `AMN_DATABASE_URL="sqlite+pysqlite:///./amn-dev.db" uv run uvicorn app.main:app --reload --port 8000`.

## Trampas del backend

- `Settings` usa `@lru_cache` (`app/config.py`, prefijo de entorno `AMN_`, lee `backend/.env`) y el engine de SQLAlchemy se crea **al importar** (`app/database.py`). Por eso los tests fijan las variables `AMN_*` al inicio de `tests/conftest.py` antes de importar `app`; hacer lo mismo en cualquier módulo de test nuevo.
- Cada test parte de `drop_all` + `create_all` + seed mediante la fixture `cliente`. La URL de BD por defecto es PostgreSQL; los tests usan un SQLite temporal y un directorio de uploads temporal (con `PRAGMA foreign_keys=ON` para que los `ON DELETE CASCADE` se comporten como en Postgres).
- Sin Alembic: el lifespan de arranque ejecuta `Base.metadata.create_all`, instala los triggers de forma idempotente y siembra (catálogo de listas y géneros predefinidos si faltan; usuarios solo si la tabla está vacía; ítems solo si no hay ítems). Cambios de esquema no migran una BD existente: hace falta BD nueva o migración manual.
- Contraseñas: el backend guarda PBKDF2-SHA256; la semilla del frontend (`data/usuarios.json`) está en texto plano a propósito; las iteraciones se bajan en tests con `AMN_ITERACIONES_PBKDF2` (600k por defecto es lento). Sesiones: token opaco aleatorio (`secrets.token_urlsafe(32)`); en `sesiones` solo se guarda su SHA-256; `POST /api/auth/logout` marca `revocada_en`; `/me` valida hash, expiración y revocación. `AMN_SECRET_KEY` ya no existe.
- Contrato de API: las respuestas van en **camelCase** (alias de Pydantic), los errores son `{ "detail": "..." }` en español; los errores de validación de Pydantic se traducen en `app/main.py` (`MENSAJES_VALIDACION`, `ETIQUETAS_CAMPO`). Excepciones propias `ErrorValidacion` 422 / `ErrorConflicto` 409 / `ErrorNoEncontrado` 404. `PATCH /api/items/{id}` es parcial.
- `fechaActualizacion` cambia **solo** cuando cambian los `capitulos` al editar — no "corregir" esto. La regla la impone un trigger de BD (`app/triggers.py`): en PostgreSQL `BEFORE UPDATE` (`NEW.fecha_actualizacion` = `now()` si `capitulos` cambia, si no `OLD`), en SQLite dos `AFTER UPDATE` equivalentes (se instalan con `after_create` y al arrancar). La app nunca asigna `fecha_actualizacion` al editar; tras el `PATCH` hace `db.refresh(item)`. Los triggers de SQLite tienen precisión de milisegundos: en tests de cambio de fecha hay que esperar > 10 ms.
- Imágenes subidas: campo multipart `archivo`; se guardan en `backend/uploads` (ignorado por git salvo `.gitkeep`) y se sirven en `/uploads/...`; `imagen` contiene la URL pública.

## Invariantes a mantener sincronizados

Las reglas de negocio están duplicadas a propósito; cambiar ambos lados a la vez:

- Filtrado/orden/géneros: `frontend/src/lib/library.ts` ↔ `backend/app/domain.py`.
- Regla de fecha de actualización: `frontend/src/lib/dates.ts` ↔ trigger de BD en `backend/app/triggers.py` (el router ya no toca la fecha).
- Procesamiento de imágenes (recorte central 3:4, JPEG 420×560): `frontend/src/lib/image.ts` ↔ `backend/app/images.py`.
- Exportación CSV (BOM UTF-8, CRLF, RFC 4180, columnas `Lista, Nombre, Autor, Género, Capítulos, Sinopsis, Fecha de actualización, Imagen` donde Imagen es solo `Sí`/`No`, nombre `amn-datos-YYYY-MM-DD.csv`): `frontend/src/lib/csv.ts` ↔ `backend/app/csv_export.py`.



## Memoria 
- Al empezar, lee `MEMORY.md` para conocer el estado del proyecto y las decisiones 
tomadas. 
- Al terminar una tarea, actualízalo: estado actual, decisiones importantes (con su 
porqué) y errores a evitar. 
- Mantenlo breve (máximo ~50 líneas): resume o elimina lo que ya no aporte. 
- Si algo se convierte en una regla permanente, propón moverlo a `AGENTS.md` en lugar de 
dejarlo en la memoria. 
- No guardes nunca datos sensibles (claves, tokens, datos personales).
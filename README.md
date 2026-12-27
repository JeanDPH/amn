# AMN — Animes, Mangas y Novelas

Aplicación web en español para registrar y consultar **animes, mangas y novelas**. Incluye un
frontend React + Vite (local-first, con `localStorage`) y una API FastAPI preparada para
PostgreSQL con las mismas reglas de negocio.

## Estructura

```
.
├── data/                    # Semillas JSON compartidas (usuarios y listas)
│   ├── usuarios.json
│   └── listas.json
├── frontend/                # React 19 + Vite + Tailwind CSS v4 + shadcn/ui + TanStack Query
├── backend/                 # FastAPI + SQLAlchemy 2 + psycopg v3 + Pydantic v2 + Pillow
│   ├── app/
│   ├── tests/               # pytest (68 pruebas)
│   ├── uploads/             # Imágenes subidas por la API (se sirven en /uploads)
│   ├── pyproject.toml
│   └── uv.lock
├── docker-compose.yml       # PostgreSQL 17 para desarrollo
└── README.md
```

## Frontend

Requiere Node 20 o superior (probado con Node 26).

```bash
cd frontend
npm install
npm run dev
```

Abre <http://localhost:5173> e inicia sesión con el usuario de prueba:

- **Usuario:** `yhan`
- **Contraseña:** `0013010`

El frontend **no necesita el backend encendido**: la fuente de verdad es `localStorage`. En la
primera visita copia las semillas de `data/usuarios.json` y `data/listas.json` a estas claves:

| Clave           | Contenido                                                    |
| --------------- | ------------------------------------------------------------ |
| `amn:usuarios`  | Usuarios registrados                                         |
| `amn:sesion`    | Sesión activa (`{ "usuarioId": "..." }`)                     |
| `amn:biblioteca`| Listas `animes`, `mangas`, `novelas`, sus ítems y géneros    |

Las listas semilla están vacías a propósito: al entrar en cada una se ve el estado vacío con el
signo **+** para agregar el primer elemento.

Otros comandos:

```bash
npm run build       # tsc -b && vite build
npm run preview     # sirve dist/
npm run typecheck   # solo comprobación de tipos
```

`vite.config.ts` ya deja un proxy `/api` y `/uploads` hacia `http://127.0.0.1:8000` para una
integración futura con la API.

## Backend

Requiere Python 3.12+ y [uv](https://docs.astral.sh/uv/). El proyecto fija Python 3.13 en
`.python-version`; `uv sync` lo descarga automáticamente si no está instalado.

### Con PostgreSQL (Docker)

Desde la raíz del proyecto:

```bash
docker compose up -d postgres
```

Después:

```bash
cd backend
cp .env.example .env      # apunta al PostgreSQL del contenedor por defecto
uv sync
uv run uvicorn app.main:app --reload --port 8000
```

El contenedor `amn-postgres` (PostgreSQL 17) guarda los datos en el volumen
`amn_postgres_data` y expone el puerto `5432`. Para inspeccionar la base de datos:

```bash
docker compose exec postgres psql -U amn -d amn
```

- Documentación interactiva (Swagger): <http://127.0.0.1:8000/docs>
- Salud: <http://127.0.0.1:8000/api/salud>
- Usuario de prueba: `yhan` / `0013010`

Al arrancar, la API crea las tablas y los triggers (si no existen) y carga
`data/usuarios.json` y `data/listas.json` cuando las tablas están vacías: usuarios, catálogo de
listas y géneros predefinidos una sola vez, e ítems semilla asignados al usuario `yhan`. Las
contraseñas de la semilla se guardan con hash PBKDF2-SHA256, nunca en claro.

### Sin PostgreSQL (SQLite, para desarrollo rápido)

```bash
cd backend
uv sync
AMN_DATABASE_URL="sqlite+pysqlite:///./amn-dev.db" \
  uv run uvicorn app.main:app --reload --port 8000
```

El proyecto incluye `psycopg[binary]` v3 y el esquema compila para PostgreSQL; SQLite solo se
usa aquí como atajo de desarrollo y en las pruebas automáticas.

### Pruebas y lint

```bash
cd backend
uv run pytest                # 68 pruebas con SQLite temporal; no necesitan PostgreSQL
uv run ruff check app tests  # lint
uv run ruff format --check app tests
```

Las pruebas cubren: login, cierre y caducidad de sesión, hash de contraseñas, CRUD de ítems,
validaciones, géneros personalizados por usuario, aislamiento de la biblioteca entre usuarios,
regla de fecha de actualización (incluido el trigger con SQL directo), subida/reemplazo/
eliminación de imágenes con Pillow, edición de usuario, exportación CSV y compilación del DDL y
los triggers para PostgreSQL.

### Endpoints

Todas las respuestas usan **camelCase** (igual que los JSON de `data/` y los tipos del
frontend). Los errores tienen la forma `{ "detail": "mensaje en español" }`. Salvo `/api/salud`
y `/api/auth/login`, requieren `Authorization: Bearer <token>`. Cada usuario solo ve y modifica
su propia biblioteca; los ítems de otro usuario responden 404.

| Método   | Ruta                         | Descripción                                                       |
| -------- | ---------------------------- | ----------------------------------------------------------------- |
| `GET`    | `/api/salud`                 | Estado de la API                                                  |
| `POST`   | `/api/auth/login`            | Inicia sesión; devuelve `{ usuario, token }`                      |
| `POST`   | `/api/auth/logout`           | Revoca la sesión actual (204)                                     |
| `GET`    | `/api/auth/me`               | Usuario de la sesión actual                                       |
| `PATCH`  | `/api/usuarios/{id}`         | Edita `nombreUsuario` y/o `password` del propio usuario           |
| `GET`    | `/api/biblioteca`            | Listas del usuario con sus ítems + sus `generosPersonalizados`    |
| `GET`    | `/api/listas/{listaId}`      | Una lista con los ítems del usuario                               |
| `POST`   | `/api/listas/{listaId}/items`| Crea un ítem del usuario (`nombre`, `autor`, `genero`, `capitulos`, `sinopsis`) |
| `GET`    | `/api/items/{id}`            | Consulta un ítem propio                                           |
| `PATCH`  | `/api/items/{id}`            | Edita un ítem propio (parcial); la fecha solo cambia si cambian capítulos |
| `DELETE` | `/api/items/{id}`            | Elimina el ítem propio y su imagen si tiene                       |
| `POST`   | `/api/items/{id}/imagen`     | Sube o reemplaza la imagen de un ítem propio (`multipart`, campo `archivo`) |
| `DELETE` | `/api/items/{id}/imagen`     | Quita la imagen de un ítem propio                                 |
| `GET`    | `/api/export/csv`            | Exporta las listas e ítems del usuario a CSV                      |

Ejemplo rápido:

```bash
TOKEN=$(curl -s -X POST http://127.0.0.1:8000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"nombreUsuario":"yhan","password":"0013010"}' | python3 -c 'import sys,json; print(json.load(sys.stdin)["token"])')

curl -s -X POST http://127.0.0.1:8000/api/listas/animes/items \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"nombre":"Solo Leveling","autor":"Chugong","genero":"isekai","capitulos":12}'
```

### Configuración (`backend/.env` o variables de entorno)

| Variable                      | Valor por defecto                                            |
| ----------------------------- | ------------------------------------------------------------ |
| `AMN_DATABASE_URL`            | `postgresql+psycopg://amn:amn@localhost:5432/amn`            |
| `AMN_DURACION_SESION_HORAS`   | `168` (7 días)                                               |
| `AMN_ORIGENES_CORS`           | `["http://localhost:5173","http://127.0.0.1:5173"]`         |
| `AMN_DIRECTORIO_DATOS`        | `../data` (relativo a `backend/`)                            |
| `AMN_DIRECTORIO_UPLOADS`      | `./uploads`                                                  |
| `AMN_ITERACIONES_PBKDF2`      | `600000`                                                     |
| `AMN_TAMANO_MAXIMO_IMAGEN`    | `8388608` (8 MB)                                             |

### Modelo de datos (PostgreSQL)

- `usuarios`: `id`, `nombre_usuario`, `nombre_usuario_normalizado` (único), `password_hash`,
  `fecha_creacion`.
- `listas`: catálogo fijo de 3 filas (`id`, `nombre`, `tipo` `anime`/`manga`/`novela`, `orden`).
- `generos`: `id`, `nombre`, `nombre_normalizado`, `es_predefinido`, `usuario_id` (NULL solo
  para los predefinidos `Isekai`/`Gore`/`Romance`; los personalizados son de cada usuario y
  únicos por usuario sin distinguir mayúsculas ni tildes), `fecha_creacion`.
- `items`: `id`, `usuario_id` (FK `ON DELETE CASCADE`), `lista_id` (FK `ON DELETE RESTRICT`),
  `nombre`, `autor`, `genero_id` (FK `ON DELETE SET NULL`; NULL = «Nulo»), `capitulos`
  (CHECK 0–99999), `sinopsis`, `imagen` (ruta pública), `fecha_creacion`,
  `fecha_actualizacion`. Índice `(usuario_id, lista_id, fecha_creacion DESC, id DESC)`.
- `sesiones`: `id`, `usuario_id` (FK `ON DELETE CASCADE`), `token_hash` (SHA-256 único del
  token; el token en claro no se guarda), `creada_en`, `expira_en`, `revocada_en`.
- **Trigger de fecha:** `trg_items_fecha_actualizacion` (PostgreSQL, `BEFORE UPDATE`) conserva
  `fecha_actualizacion` si `capitulos` no cambia y la pone en `now()` si cambia. En SQLite
  (pruebas) se instalan dos triggers `AFTER UPDATE` equivalentes. Se crean al crear la tabla y
  de forma idempotente al arrancar la API.

## Reglas de negocio (frontend y backend)

- **Listas:** Animes, Mangas y Novelas. Campos del ítem: nombre, autor, género y capítulos
  obligatorios; género y sinopsis opcionales. Capítulos: entero entre 0 y 99999.
- **Género:** predefinidos `Isekai`, `Gore`, `Romance`; «Nulo» se guarda como `null`. Un género
  personalizado solo admite letras (sin espacios, números ni símbolos), hasta 24 caracteres, y
  se registra una sola vez por usuario (comparación sin distinguir mayúsculas ni tildes). Los
  predefinidos son globales.
- **Fechas:** `fechaActualizacion` se crea con el ítem y solo cambia al editar los capítulos; en
  la API lo garantiza un trigger de base de datos.
- **Imagen:** opcional. Si el ítem no tiene imagen se muestra la primera letra del nombre (sin
  símbolos). El frontend recorta al centro en proporción 3:4, redimensiona a 420×560, guarda un
  JPEG en `localStorage` como data URL (máx. 8 MB, JPG/PNG/WEBP/GIF/AVIF). El backend replica
  el proceso con Pillow y guarda el archivo en `backend/uploads`, sirviéndolo en `/uploads/...`.
- **Búsqueda y filtros:** la búsqueda de texto no distingue mayúsculas ni tildes, mira solo
  Nombre y/o Autor según los campos activos y filtra en vivo. El panel de filtros permite
  combinar campos (Nombre, Autor, Capítulos, Género), filtros adicionales de autor, género y
  capítulos (mayor, menor o rango inclusivo), orden por cualquiera de los campos activos
  (ascendente por defecto) y visualización en cuadrícula (por defecto) o lista. «Sin género»
  queda siempre al final al ordenar por género.
- **CSV:** columnas `Lista, Nombre, Autor, Género, Capítulos, Sinopsis, Fecha de actualización,
  Imagen`; la columna Imagen vale `Sí` o `No` (no incluye los datos de la imagen), con BOM UTF-8
  y escape RFC 4180. El nombre del archivo es `amn-datos-AAAA-MM-DD.csv`.

## Decisiones y límites

- **Frontend local-first:** el backend existe y funciona, pero el frontend todavía no lo
  consume. Las consultas y mutaciones de TanStack Query en `src/hooks/useAuth.ts` y
  `src/hooks/useLibrary.ts` son el único punto a cambiar para conectar la API.
- **Contraseña de demostración:** en `localStorage` se guarda en claro para poder validar el
  login sin servidor; en la API se guarda con hash PBKDF2-SHA256. Las sesiones viven en la tabla
  `sesiones` con un token opaco aleatorio del que solo se guarda el hash SHA-256; cerrar sesión
  lo revoca. No uses el login local como seguridad real.
- **Biblioteca por usuario:** en la API cada usuario tiene sus propios ítems, géneros
  personalizados, sesiones y exportación CSV. En el frontend local siguen compartidos en
  `amn:biblioteca` (modo local-first, un solo navegador).
- **Cerrar sesión:** se añadió en la pantalla *Usuario* como complemento imprescindible del login.
- **Semillas vacías:** no se incluyen ítems de ejemplo para que la primera visita muestre las
  listas vacías y su botón **+**.
- **Esquema sin migraciones:** el backend usa `create_all` al arrancar; si el modelo crece, el
  siguiente paso natural es añadir Alembic.
- No se añadieron funciones fuera de las pedidas.

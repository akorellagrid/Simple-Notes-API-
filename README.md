## Simple Notes API (FastAPI + Postgres + Docker)

Small REST API for creating, reading, updating, and deleting notes. Notes are stored in a PostgreSQL database via SQLAlchemy.

### Run locally (without Docker)

1. Start Postgres however you like, and set `DATABASE_URL`, for example:

```bash
export DATABASE_URL="postgresql+psycopg2://notes_user:notes_password@localhost:5432/notes_db"
```

2. Create a virtualenv and run the app:

```bash
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

Open `http://127.0.0.1:8000/docs` for Swagger UI.

### API endpoints

- `GET /notes`
- `POST /notes`
- `GET /notes/{note_id}`
- `PUT /notes/{note_id}` (replace)
- `PATCH /notes/{note_id}` (partial update)
- `DELETE /notes/{note_id}`

### Example curl

```bash
curl -sS -X POST "http://127.0.0.1:8000/notes" \
  -H "Content-Type: application/json" \
  -d '{"title":"First note","content":"Hello"}'
```

### Run with Docker & docker-compose

```bash
docker compose up --build
```

This starts:
- `db`: PostgreSQL
- `api`: FastAPI app on `http://localhost:8000`
- `frontend`: Nginx static site on `http://localhost:8080`

### Simple static UI

This repo includes a tiny static webpage that calls the API using `fetch()`.

- Open `http://localhost:8080`
- The frontend proxies API calls to FastAPI under `/api/*` (example: `/api/notes`)

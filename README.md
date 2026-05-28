# Stockpile — Inventory & Order Management System

A full-stack, containerized inventory and order management system.

- **Backend:** Python · FastAPI · SQLAlchemy 2.0
- **Frontend:** React (Vite) · React Router · Tailwind CSS · Axios
- **Database:** PostgreSQL 16
- **Infra:** Docker · Docker Compose

---

## Features

- **Products** — full CRUD, unique SKU enforcement, non-negative price/stock.
- **Customers** — create/list/delete, unique email enforcement.
- **Orders** — multi-line orders, automatic stock validation, automatic stock
  reduction on creation, automatic restock on cancellation, server-side total
  calculation, price snapshotting per line item.
- **Dashboard** — totals for products/customers/orders and a low-stock list.

### Business rules enforced

| Rule | Where |
|------|-------|
| SKU must be unique | DB unique index + API pre-check |
| Customer email unique | DB unique index + API pre-check |
| Quantity cannot go negative | DB `CHECK` constraint + Pydantic validation |
| Order blocked if stock insufficient | `orders` router (returns `409`) |
| Stock auto-decrements on order | `orders` router, single transaction |
| Total computed by backend | `orders` router (never trusts the client) |
| Concurrent oversell prevented | `SELECT ... FOR UPDATE` row lock |

---

## Project structure

```
inventory-system/
├── backend/          FastAPI app + Dockerfile
├── frontend/         React (Vite) app + Dockerfile + nginx.conf
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## Run locally with Docker Compose (recommended)

1. Copy the environment template and (optionally) edit values:

   ```bash
   cp .env.example .env
   ```

2. Build and start everything:

   ```bash
   docker compose up --build
   ```

3. Open:
   - Frontend → http://localhost:5173
   - API docs (Swagger) → http://localhost:8000/docs
   - Health check → http://localhost:8000/health

To stop and wipe the database volume:

```bash
docker compose down -v
```

---

## Run without Docker (dev mode)

**Backend**

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
# point at a local Postgres instance
export DATABASE_URL="postgresql+psycopg://invuser:changeme@localhost:5432/inventory"
export CORS_ORIGINS="http://localhost:5173"
uvicorn app.main:app --reload
```

**Frontend**

```bash
cd frontend
npm install
echo "VITE_API_BASE_URL=http://localhost:8000" > .env
npm run dev
```

---

## API reference

| Method | Path | Description |
|--------|------|-------------|
| POST | `/products` | Create product |
| GET | `/products` | List products |
| GET | `/products/{id}` | Get product |
| PUT | `/products/{id}` | Update product |
| DELETE | `/products/{id}` | Delete product |
| POST | `/customers` | Create customer |
| GET | `/customers` | List customers |
| GET | `/customers/{id}` | Get customer |
| DELETE | `/customers/{id}` | Delete customer |
| POST | `/orders` | Create order (validates + reduces stock) |
| GET | `/orders` | List orders |
| GET | `/orders/{id}` | Get order with line items |
| DELETE | `/orders/{id}` | Cancel order (restocks) |
| GET | `/dashboard` | Summary statistics |

Interactive docs are auto-generated at `/docs`.

---

## Deployment

### 1. Push the backend image to Docker Hub

```bash
cd backend
docker build -t <your-dockerhub-username>/inventory-backend:latest .
docker login
docker push <your-dockerhub-username>/inventory-backend:latest
```

### 2. Backend + database on Render

1. Create a **PostgreSQL** instance on Render → copy its **Internal Database URL**.
   Render gives a `postgresql://...` URL; change the scheme to
   `postgresql+psycopg://...` so SQLAlchemy uses the psycopg 3 driver.
2. Create a **Web Service** → "Deploy an existing image" →
   `docker.io/<your-username>/inventory-backend:latest`.
3. Set environment variables:
   - `DATABASE_URL` = the adjusted Render Postgres URL
   - `CORS_ORIGINS` = your Vercel frontend URL (e.g. `https://your-app.vercel.app`)
4. Render injects `$PORT`; the Dockerfile already binds to it.
5. After deploy, verify `https://<backend>.onrender.com/health` returns `{"status":"ok"}`.

### 3. Frontend on Vercel

1. Import the GitHub repo into Vercel. Set **Root Directory** to `frontend`.
2. Framework preset: **Vite**. Build command `npm run build`, output `dist`.
3. Add environment variable:
   - `VITE_API_BASE_URL` = `https://<backend>.onrender.com`
4. Deploy. Vercel handles SPA routing automatically.
5. Copy the live Vercel URL back into the backend's `CORS_ORIGINS` and redeploy
   the backend so cross-origin requests are allowed.

---

## Notes & design decisions

- **Schema creation:** tables are created on startup via
  `Base.metadata.create_all`. For a production system with evolving schemas,
  swap this for Alembic migrations.
- **Price snapshot:** each order line stores `unit_price` at the time of order,
  so historical orders remain accurate even if a product's price changes later.
- **Referential integrity:** products/customers referenced by orders cannot be
  deleted (`ON DELETE RESTRICT`); the API returns a clear `409`.
- **Free-tier note:** Render free web services sleep after inactivity, so the
  first request after idle may take ~30–60s to wake.

---

## Submission checklist

- [ ] GitHub repository (this code)
- [ ] Docker Hub image link for the backend
- [ ] Live frontend URL (Vercel)
- [ ] Live backend URL (Render) — check `/docs` and `/health`

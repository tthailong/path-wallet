# 🏛️ PATH Asset Tracker & Wallet (Unified Monorepo)

**PATH** is an elite, technical asset tracking platform designed for managing high-net-worth portfolios, specifically focusing on Gold (SJC/PNJ) and Foreign Currencies (USD/EUR).

The acronym **PATH** defines our core values:
* **P (Persist)**: Kiên trì theo đuổi mục tiêu tài chính dài hạn.
* **A (Ambition)**: Khát vọng đa dạng hóa và tăng trưởng danh mục.
* **T (Try)**: Nỗ lực thử nghiệm chiến lược và giám sát thị trường liên tục.
* **H (Hope)**: Hy vọng về sự tự do tài chính trong tương lai.

---

## 🛠️ System Architecture & Port Topology

All client traffic is routed through a single entrypoint (API Gateway). The internal services communicate on local host boundaries and remain protected behind the edge gateway.

```text
                           PUBLIC INTERNET (HTTPS)
                                     │
                                     ▼
                      ┌──────────────────────────────┐
                      │    API GATEWAY (Port 8080)   │  <--- EXPOSED PUBLICLY
                      │    (Routes & CORS Policies)  │
                      └──────────────┬───────────────┘
                                     │
         ┌───────────────────────────┼───────────────────────────┐
         │ INTERNAL NETWORK ONLY     │ (127.0.0.1 / Localhost)   │
         ▼                           ▼                           ▼
┌──────────────────┐       ┌──────────────────┐       ┌──────────────────┐
│   Auth Service   │       │  Wallet Service  │       │  Scraper Engine  │
│   (Port 8081)    │       │   (Port 8083)    │       │   (Port 8000)    │
└────────┬─────────┘       └────────┬─────────┘       └──────────────────┘
         │                          │
         └──────────────────────────┴─────────────────► [ PostgreSQL (NeonDB) ]
```

### Access Port Reference

| Service Directory | Technology / Language | Port | API Routing Path | Public Access? |
| :--- | :--- | :--- | :--- | :--- |
| **`api-gateway`** | Spring Cloud Gateway | `8080` | `/` | **YES** |
| **`path-frontend`** | React 19 + TypeScript + Vite | `3000` | Static Asset Serving | **YES** |
| **`auth-service`** | Spring Boot + Spring Security | `8081` | `/api/v1/auth/**`, `/api/v1/users/**` | **NO** (Gateway blocked) |
| **`wallet-core-service`** | Spring Boot + Hibernate JPA | `8083` | `/api/v1/wallet/**` | **NO** (Gateway blocked) |
| **`scraper-engine-service`** | Python FastAPI + BeautifulSoup | `8000` | `/api/v1/scrape/**` | **NO** (Gateway blocked) |

---

## 📁 Repository Structure

```text
path-asset-tracker/
├── docker-compose.yml                      # Orchestrates entire stack locally
├── .env-example                            # Template for database & SMTP variables
├── PATH_Master_Blueprint_Specification.md  # System-wide technical specifications
│
├── api-gateway/                            # Port 8080 routing service
│
├── auth-service/                           # Port 8081 user profile, registration, and SMTP verification/reset
│
├── wallet-core-service/                    # Port 8083 dashboard cards, asset logs, transactions, and valuations
│
├── scraper-engine-service/                 # Port 8000 gold prices (SJC/PNJ) and currency crawler
│
└── path-frontend/                          # PNPM Monorepo frontend structure (Port 3000 Nginx serve / dev)
    ├── apps/
    │   └── dashboard/                      # Main React 19 client dashboard (contains components/ and pages/)
    └── packages/
        ├── shared-types/                   # Shared TypeScript models
        ├── shared-ui/                      # Shared CSS styling, glassmorphism, and metal tokens
        └── shared-api/                     # Axios API clients talking to API Gateway
```

---

## ⚡ Quick Start (Local Run)

### Setup Configurations
1. Copy `.env-example` to a new `.env` file at the root:
   ```bash
   cp .env-example .env
   ```
2. Configure credentials in `.env`:
   - `DATABASE_URL`: Target postgres database (defaults to the docker database container automatically).
   - `JWT_SECRET`: Base64 secret key for tokens.
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`: Outbound email credentials for registration codes and password resets.

### Method 1: Spin Up the Entire Monorepo (Docker Compose)
You can run the frontend, API Gateway, all backend microservices, and a PostgreSQL database locally with one command:
```bash
docker-compose up --build
```
Once healthy, access:
* **Frontend Web Application:** `http://localhost:3000`
* **API Gateway Router:** `http://localhost:8080`

### Method 2: Running Frontend Standalone (Development Mode)
If you are developing frontend features and want watch-mode:
1. Ensure the backend stack is running (using Compose or local servers).
2. Navigate to the frontend directory:
   ```bash
   cd path-frontend
   ```
3. Install dependencies:
   ```bash
   pnpm install
   ```
4. Start the dev server:
   ```bash
   pnpm run dev
   ```
5. Access the developer reload dashboard at `http://localhost:3000`.

---

## 🎨 UI Design System (Precious Metals & Glassmorphism)
The design language is crafted for high-density, technical data presentation.
* **Canvas Backdrop**: Neutral obsidian `#101415`.
* **Grids & Cards (`.metal-panel`)**: Linear gradients simulating brushed steel catching light on an inner bevel (`1px` top white border at `20%` opacity).
* **Toolbars & Overlays (`.glass-panel`)**: High-transparency windows with `backdrop-filter: blur(12px)`.
* **Typography**:
  - `Cinzel`: Editorial branding elements.
  - `Inter`: Standard high-legibility UI controls.
  - `JetBrains Mono`: Financial digits for strict alignment.
* **Colors**: Silver `#e3e2e5`, Crimson `#ffb4a8` / `#4A0000`, and Metallic Gold `#D4AF37`.

---

## 💾 Database Schema Highlights
All primary keys leverage time-ordered **UUID v7** identifiers (`generate_uuid_v7()`) to enable efficient sequential writes:
* `users`: Authentication accounts and status flags.
* `dashboard_blocks`: Asset groups constrained to **one** currency type (VND, USD, EUR, GOLD_TAEL).
* `assets`: Individual financial holdings.
* `transactions`: Cost basis, quantities, unit prices, and total calculations.
* `price_histories`: Price timeline logs for rendering sparklines.
# ForestWatch

ForestWatch is a responsive forest-cover alert review workspace. It combines alert management, satellite-comparison evidence, transparent priority scoring, Leaflet mapping, human review decisions, audit history, and report export.

All five seeded records are fictional synthetic demonstrations. They must not be presented as real deforestation incidents or criminal findings.
Alert detail pages use Esri World Imagery tiles for geographic context. The same current mosaic tile is shown in both preview panels, and the colored change outline is illustrative only; the tile provider does not supply historical capture dates here, so neither panel is historical before/after evidence. The map displays Esri imagery attribution in its control.

## Run locally

### Requirements
- Node.js 22+
- MongoDB 8+

### 1. Start MongoDB
```powershell
New-Item -ItemType Directory -Force C:\data\db\forestwatch
& "C:\Program Files\MongoDB\Server\8.2\bin\mongod.exe" --dbpath C:\data\db\forestwatch --bind_ip 127.0.0.1
```

### 2. Start the API
```powershell
cd "D:\Hyper Hackathon\server"
npm install
npm run seed
npm run dev
```

### 3. Start the web app
```powershell
cd "D:\Hyper Hackathon\client"
npm install
npm run dev
```

Open http://localhost:5173.

## Demo account
- Email: `reviewer@forestwatch.demo`
- Password: `ForestWatch!2026`

The password is seed-only development data.

## API
- `POST /api/auth/login`
- `POST /api/auth/register`
- `GET /api/auth/me`
- `GET /api/alerts`
- `GET /api/alerts/:id`
- `GET /api/alerts/statistics`
- `POST /api/reviews`
- `GET /api/reviews/:alertId`
- `GET /api/audit/:alertId`
- `GET /api/reports/summary`
- `GET /api/reports/export`

## Validation
- Frontend: `npm run build`
- API health: `GET http://localhost:5000/api/health`
- Seed: `npm run seed`

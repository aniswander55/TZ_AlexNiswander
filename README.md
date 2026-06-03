# Farm Equipment Auctions

A full-stack farm equipment auction platform with live bidding, bid history, pagination, filters, and real-time updates via Server-Sent Events (SSE).

## Features

- **Live bidding** — place bids on active auction listings
- **Bid history** — view all bids for a listing (newest first), persisted to JSON
- **Pagination & filters** — filter by status, category, and price range; paginate results
- **Real-time countdown** — listing cards show adaptive time remaining (days → seconds)
- **Real-time updates** — bid amounts, leaders, and auction closures sync across clients via SSE
- **Automatic expiry** — server closes auctions when `endsAt` passes and broadcasts updates

## Tech Stack

| Layer | Stack |
|-------|-------|
| Frontend | React 19, TypeScript, Vite |
| Backend | Express (TypeScript) |
| Real-time | Server-Sent Events (SSE) |
| Storage | In-memory listings + JSON file for bid history |

## Prerequisites

- [Node.js](https://nodejs.org/) 18+

## Setup

### 1. Install dependencies

```bash
# Frontend
npm install

# Backend
cd server/typescript
npm install
```

### 2. Run both apps (two terminals)

**Terminal 1 — Backend** (port 3001):

```bash
cd server/typescript
npm run dev
```

**Terminal 2 — Frontend** (port 5173):

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The Vite dev server proxies `/api` to the backend.

## API Reference

### Listings

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/listings` | Paginated listings with optional filters |
| POST | `/api/listings` | Create a listing |
| GET | `/api/listings/:id` | Get a single listing |
| POST | `/api/listings/:id/bids` | Place a bid |
| GET | `/api/listings/:id/bids` | Bid history (newest first) |
| GET | `/api/events` | SSE stream for real-time updates |

### Query parameters for `GET /api/listings`

| Param | Type | Description |
|-------|------|-------------|
| `page` | number | Page number (default: 1) |
| `pageSize` | number | Items per page (default: 20, max: 100) |
| `status` | string | Filter by `active`, `closed`, or `pending` |
| `category` | string | Filter by `tractor`, `combine`, `implement`, `attachment` |
| `minPrice` | number | Minimum current bid |
| `maxPrice` | number | Maximum current bid |
| `sort` | string | `price-asc`, `price-desc`, or `ends-soon` |

Response shape:

```json
{
  "data": [ /* Listing[] */ ],
  "totalResults": 8,
  "currentPage": 1,
  "pageSize": 12,
  "totalPages": 1,
  "hasMorePages": false
}
```

## Bug Fix: Bidding Validation

The original bid endpoint used an inverted comparison (`>=` instead of `<=`), rejecting valid higher bids. The fix ensures bids must be **strictly greater** than the current bid.

## Tests

```bash
cd server/typescript
npm test
```

## Project Structure

```
├── src/                    # React frontend
│   ├── api/                # API client + SSE subscription
│   ├── components/         # UI components
│   └── hooks/              # useCountdown hook
├── server/typescript/      # Express backend
│   ├── data/               # Seed data + bid persistence
│   ├── server.ts           # App logic & routes
│   └── index.ts            # Entry point
└── LICENSE                 # MIT
```

## License

MIT — see [LICENSE](LICENSE).

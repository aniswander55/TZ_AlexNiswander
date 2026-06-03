import { randomUUID } from "crypto";
import { readFileSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import express, { type Request, type Response } from "express";

export const PORT = 3001;
const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, "data");
const BIDS_FILE = join(DATA_DIR, "bids.json");

type Category = "tractor" | "combine" | "implement" | "attachment";
type Status = "active" | "closed" | "pending";

interface Listing {
	id: string;
	title: string;
	description: string;
	category: Category;
	startingPrice: number;
	currentBid: number;
	currentBidder: string | null;
	status: Status;
	endsAt: string;
	imageUrl: string;
}

interface Bid {
	id: string;
	listingId: string;
	bidder: string;
	amount: number;
	timestamp: string;
}

interface BidRequest {
	bidder: string;
	amount: number;
}

interface CreateListingRequest {
	title: string;
}

interface PaginatedListingsResponse {
	data: Listing[];
	totalResults: number;
	currentPage: number;
	pageSize: number;
	totalPages: number;
	hasMorePages: boolean;
}

type SseClient = Response;

const listings: Listing[] = JSON.parse(
	readFileSync(join(DATA_DIR, "listings.json"), "utf-8"),
);

function loadBids(): Bid[] {
	try {
		return JSON.parse(readFileSync(BIDS_FILE, "utf-8"));
	} catch {
		return [];
	}
}

function saveBids(nextBids: Bid[]): void {
	writeFileSync(BIDS_FILE, JSON.stringify(nextBids, null, "\t"));
}

let bids: Bid[] = loadBids();
const sseClients = new Set<SseClient>();

function broadcast(event: string, data: unknown): void {
	const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
	for (const client of sseClients) {
		client.write(payload);
	}
}

function broadcastListingUpdate(listing: Listing): void {
	broadcast("listing-updated", listing);
}

export function expireDueAuctions(): void {
	const now = Date.now();
	for (const listing of listings) {
		if (listing.status !== "active") continue;
		if (new Date(listing.endsAt).getTime() <= now) {
			listing.status = "closed";
			broadcastListingUpdate(listing);
		}
	}
}

export function startExpiryChecker(): ReturnType<typeof setInterval> {
	return setInterval(expireDueAuctions, 1000);
}

function parsePositiveInt(value: unknown, fallback: number): number {
	const n = Number.parseInt(String(value ?? ""), 10);
	return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function filterListings(query: Request["query"]): Listing[] {
	let result = [...listings];

	const status = query.status;
	if (typeof status === "string" && status.length > 0) {
		result = result.filter((l) => l.status === status);
	}

	const category = query.category;
	if (typeof category === "string" && category.length > 0) {
		result = result.filter((l) => l.category === category);
	}

	const minPrice = query.minPrice;
	if (minPrice !== undefined && minPrice !== "") {
		const min = Number(minPrice);
		if (!Number.isNaN(min)) {
			result = result.filter((l) => l.currentBid >= min);
		}
	}

	const maxPrice = query.maxPrice;
	if (maxPrice !== undefined && maxPrice !== "") {
		const max = Number(maxPrice);
		if (!Number.isNaN(max)) {
			result = result.filter((l) => l.currentBid <= max);
		}
	}

	const sort = query.sort;
	if (sort === "price-asc") {
		result.sort((a, b) => a.currentBid - b.currentBid);
	} else if (sort === "price-desc") {
		result.sort((a, b) => b.currentBid - a.currentBid);
	} else if (sort === "ends-soon") {
		result.sort(
			(a, b) => new Date(a.endsAt).getTime() - new Date(b.endsAt).getTime(),
		);
	}

	return result;
}

export function paginateListings(
	filtered: Listing[],
	page: number,
	pageSize: number,
): PaginatedListingsResponse {
	const totalResults = filtered.length;
	const totalPages = Math.max(1, Math.ceil(totalResults / pageSize));
	const safePage = Math.min(page, totalPages);
	const start = (safePage - 1) * pageSize;
	const data = filtered.slice(start, start + pageSize);

	return {
		data,
		totalResults,
		currentPage: safePage,
		pageSize,
		totalPages,
		hasMorePages: safePage < totalPages,
	};
}

export function recordBid(
	listingId: string,
	bidder: string,
	amount: number,
): Bid {
	const bid: Bid = {
		id: randomUUID(),
		listingId,
		bidder,
		amount,
		timestamp: new Date().toISOString(),
	};
	bids.push(bid);
	saveBids(bids);
	return bid;
}

export function getBidHistory(listingId: string): Bid[] {
	return bids
		.filter((b) => b.listingId === listingId)
		.sort(
			(a, b) =>
				new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
		);
}

export const app = express();

app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

app.get("/api/events", (req: Request, res: Response) => {
	res.setHeader("Content-Type", "text/event-stream");
	res.setHeader("Cache-Control", "no-cache");
	res.setHeader("Connection", "keep-alive");
	res.flushHeaders();

	sseClients.add(res);
	res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

	req.on("close", () => {
		sseClients.delete(res);
	});
});

app.get("/api/listings", (req: Request, res: Response) => {
	const page = parsePositiveInt(req.query.page, 1);
	const pageSize = Math.min(parsePositiveInt(req.query.pageSize, 20), 100);
	const filtered = filterListings(req.query);
	res.json(paginateListings(filtered, page, pageSize));
});

app.post("/api/listings", (req: Request, res: Response) => {
	const { title } = req.body as CreateListingRequest;

	if (!title || typeof title !== "string" || title.trim() === "") {
		return res.status(400).json({ error: "Title is required" });
	}

	const listing: Listing = {
		id: randomUUID(),
		title: title.trim(),
		description: "",
		category: "implement",
		startingPrice: 0,
		currentBid: 0,
		currentBidder: null,
		status: "active",
		endsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
		imageUrl: "",
	};

	listings.push(listing);
	broadcastListingUpdate(listing);
	return res.status(201).json(listing);
});

app.get("/api/listings/:id", (req: Request, res: Response) => {
	const listing = listings.find((l) => l.id === req.params.id);
	if (!listing) {
		return res.status(404).json({ error: "Listing not found" });
	}
	return res.json(listing);
});

app.get("/api/listings/:id/bids", (req: Request, res: Response) => {
	const listing = listings.find((l) => l.id === req.params.id);
	if (!listing) {
		return res.status(404).json({ error: "Listing not found" });
	}
	return res.json(getBidHistory(req.params.id));
});

app.post("/api/listings/:id/bids", (req: Request, res: Response) => {
	const listing = listings.find((l) => l.id === req.params.id);
	if (!listing) {
		return res.status(404).json({ error: "Listing not found" });
	}

	if (listing.status !== "active") {
		return res
			.status(400)
			.json({ error: "This listing is not currently active" });
	}

	if (new Date(listing.endsAt).getTime() <= Date.now()) {
		listing.status = "closed";
		broadcastListingUpdate(listing);
		return res.status(400).json({ error: "This auction has ended" });
	}

	const bid = req.body as BidRequest;

	if (
		!bid.bidder ||
		typeof bid.bidder !== "string" ||
		bid.bidder.trim() === ""
	) {
		return res.status(400).json({ error: "Bidder name is required" });
	}

	if (
		typeof bid.amount !== "number" ||
		Number.isNaN(bid.amount) ||
		bid.amount <= 0
	) {
		return res
			.status(400)
			.json({ error: "Bid amount must be a positive number" });
	}

	if (bid.amount <= listing.currentBid) {
		return res.status(400).json({
			error: `Bid must be greater than the current bid of $${listing.currentBid.toLocaleString()}`,
		});
	}

	listing.currentBid = bid.amount;
	listing.currentBidder = bid.bidder.trim();
	recordBid(listing.id, listing.currentBidder, bid.amount);
	broadcastListingUpdate(listing);

	return res.status(201).json(listing);
});

export { listings, bids };

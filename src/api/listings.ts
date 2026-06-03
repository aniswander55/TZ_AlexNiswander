import type { Bid, Listing, ListingFilters, PaginatedListingsResponse } from "../types";

function buildQueryString(filters: ListingFilters): string {
	const params = new URLSearchParams();
	if (filters.page) params.set("page", String(filters.page));
	if (filters.pageSize) params.set("pageSize", String(filters.pageSize));
	if (filters.status) params.set("status", filters.status);
	if (filters.category) params.set("category", filters.category);
	if (filters.minPrice !== undefined) params.set("minPrice", String(filters.minPrice));
	if (filters.maxPrice !== undefined) params.set("maxPrice", String(filters.maxPrice));
	if (filters.sort) params.set("sort", filters.sort);
	const qs = params.toString();
	return qs ? `?${qs}` : "";
}

export async function getListings(
	filters: ListingFilters = {},
): Promise<PaginatedListingsResponse> {
	const res = await fetch(`/api/listings${buildQueryString(filters)}`);
	if (!res.ok) throw new Error("Failed to fetch listings");
	return res.json();
}

export async function getListing(id: string): Promise<Listing> {
	const res = await fetch(`/api/listings/${id}`);
	if (!res.ok) throw new Error("Failed to fetch listing");
	return res.json();
}

export async function getBidHistory(listingId: string): Promise<Bid[]> {
	const res = await fetch(`/api/listings/${listingId}/bids`);
	if (!res.ok) throw new Error("Failed to fetch bid history");
	return res.json();
}

export async function createListing(data: { title: string }): Promise<Listing> {
	const res = await fetch("/api/listings", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(data),
	});
	if (!res.ok) {
		const body = await res.json().catch(() => ({}));
		throw new Error(body.error || body.detail || "Failed to create listing");
	}
	return res.json();
}

export async function placeBid(
	listingId: string,
	bidder: string,
	amount: number,
): Promise<Listing> {
	const res = await fetch(`/api/listings/${listingId}/bids`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ bidder, amount }),
	});
	if (!res.ok) {
		const data = await res.json().catch(() => ({}));
		throw new Error(data.error || data.detail || "Failed to place bid");
	}
	return res.json();
}

export interface AuctionEventHandlers {
	onListingUpdated: (listing: Listing) => void;
	onListingCreated: (listing: Listing) => void;
	onConnectionChange?: (connected: boolean) => void;
}

const MAX_RECONNECT_DELAY_MS = 30_000;

export function subscribeToAuctionEvents(handlers: AuctionEventHandlers): () => void {
	let source: EventSource | null = null;
	let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
	let reconnectAttempt = 0;
	let stopped = false;

	const connect = () => {
		if (stopped) return;

		source = new EventSource("/api/events");

		source.addEventListener("open", () => {
			reconnectAttempt = 0;
			handlers.onConnectionChange?.(true);
		});

		source.addEventListener("listing-updated", (event) => {
			try {
				handlers.onListingUpdated(JSON.parse(event.data) as Listing);
			} catch {
				// ignore malformed events
			}
		});

		source.addEventListener("listing-created", (event) => {
			try {
				handlers.onListingCreated(JSON.parse(event.data) as Listing);
			} catch {
				// ignore malformed events
			}
		});

		source.onerror = () => {
			handlers.onConnectionChange?.(false);
			source?.close();
			source = null;

			if (stopped) return;

			const delay = Math.min(
				1000 * 2 ** reconnectAttempt,
				MAX_RECONNECT_DELAY_MS,
			);
			reconnectAttempt += 1;
			reconnectTimer = setTimeout(connect, delay);
		};
	};

	connect();

	return () => {
		stopped = true;
		if (reconnectTimer) clearTimeout(reconnectTimer);
		source?.close();
		handlers.onConnectionChange?.(false);
	};
}

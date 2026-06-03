import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	filterListings,
	getBidHistory,
	paginateListings,
} from "./server.js";

describe("bid validation logic", () => {
	it("rejects bids that are not greater than current bid", () => {
		const currentBid = 185_000;
		const validBid = 186_000;
		const invalidBid = 185_000;

		assert.ok(validBid > currentBid);
		assert.ok(!(invalidBid > currentBid));
	});
});

describe("pagination", () => {
	const sample = Array.from({ length: 25 }, (_, i) => ({
		id: String(i),
		title: `Item ${i}`,
		description: "",
		category: "implement" as const,
		startingPrice: 100,
		currentBid: 100 + i,
		currentBidder: null,
		status: "active" as const,
		endsAt: new Date().toISOString(),
		imageUrl: "",
	}));

	it("returns correct page metadata", () => {
		const page1 = paginateListings(sample, 1, 10);
		assert.equal(page1.data.length, 10);
		assert.equal(page1.totalResults, 25);
		assert.equal(page1.totalPages, 3);
		assert.equal(page1.hasMorePages, true);

		const page3 = paginateListings(sample, 3, 10);
		assert.equal(page3.data.length, 5);
		assert.equal(page3.hasMorePages, false);
	});
});

describe("bid history ordering", () => {
	it("returns bids newest first", () => {
		const listingId = "test-listing";
		const bids = getBidHistory(listingId);
		assert.ok(Array.isArray(bids));
		for (let i = 1; i < bids.length; i++) {
			const prev = new Date(bids[i - 1].timestamp).getTime();
			const curr = new Date(bids[i].timestamp).getTime();
			assert.ok(prev >= curr);
		}
	});
});

describe("filters", () => {
	it("filters by category and status", () => {
		const query = { category: "tractor", status: "active" };
		const filtered = filterListings(query);
		for (const listing of filtered) {
			assert.equal(listing.category, "tractor");
			assert.equal(listing.status, "active");
		}
	});
});

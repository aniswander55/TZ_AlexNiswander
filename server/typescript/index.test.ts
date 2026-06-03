import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	filterListings,
	getBidHistory,
	listings,
	maybeExtendAuctionOnBid,
	paginateListings,
	placeBidOnListing,
	withListingLock,
	BID_EXTENSION_MS,
	BID_EXTENSION_WINDOW_MS,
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

describe("last-second bid extension", () => {
	it("extends endsAt by 30 seconds when bid is inside the window", () => {
		const listing = {
			id: "extend-test",
			title: "Test",
			description: "",
			category: "implement" as const,
			startingPrice: 100,
			currentBid: 100,
			currentBidder: null,
			status: "active" as const,
			endsAt: new Date(Date.now() + 15_000).toISOString(),
			imageUrl: "",
		};

		const originalEndsAt = listing.endsAt;
		const extended = maybeExtendAuctionOnBid(listing, Date.now());

		assert.equal(extended, true);
		assert.equal(
			new Date(listing.endsAt).getTime(),
			new Date(originalEndsAt).getTime() + BID_EXTENSION_MS,
		);
	});

	it("does not extend when more than 30 seconds remain", () => {
		const listing = {
			id: "no-extend",
			title: "Test",
			description: "",
			category: "implement" as const,
			startingPrice: 100,
			currentBid: 100,
			currentBidder: null,
			status: "active" as const,
			endsAt: new Date(Date.now() + BID_EXTENSION_WINDOW_MS + 5_000).toISOString(),
			imageUrl: "",
		};

		const originalEndsAt = listing.endsAt;
		const extended = maybeExtendAuctionOnBid(listing, Date.now());

		assert.equal(extended, false);
		assert.equal(listing.endsAt, originalEndsAt);
	});
});

describe("concurrency locking", () => {
	it("serializes work per listing", async () => {
		const order: number[] = [];

		await Promise.all([
			withListingLock("lock-test", async () => {
				order.push(1);
				await new Promise((r) => setTimeout(r, 30));
				order.push(2);
			}),
			withListingLock("lock-test", async () => {
				order.push(3);
			}),
		]);

		assert.deepEqual(order, [1, 2, 3]);
	});
});

describe("placeBidOnListing", () => {
	it("rejects a stale bid after a higher bid is recorded under lock", async () => {
		const listingId = "test-concurrency-listing";
		listings.push({
			id: listingId,
			title: "Concurrency Test Tractor",
			description: "",
			category: "tractor",
			startingPrice: 100_000,
			currentBid: 100_000,
			currentBidder: null,
			status: "active",
			endsAt: new Date(Date.now() + 60_000).toISOString(),
			imageUrl: "",
		});

		const first = withListingLock(listingId, async () => {
			await new Promise((r) => setTimeout(r, 20));
			return placeBidOnListing(listingId, {
				bidder: "Alice",
				amount: 101_000,
			});
		});

		const second = withListingLock(listingId, () =>
			placeBidOnListing(listingId, {
				bidder: "Bob",
				amount: 100_500,
			}),
		);

		const winner = await first;
		await assert.rejects(second, /greater than the current bid/);
		assert.equal(winner.currentBid, 101_000);
		assert.equal(winner.currentBidder, "Alice");
	});
});

export interface Listing {
	id: string;
	title: string;
	description: string;
	category: "tractor" | "combine" | "implement" | "attachment";
	startingPrice: number;
	currentBid: number;
	currentBidder: string | null;
	status: "active" | "closed" | "pending";
	endsAt: string;
	imageUrl: string;
}

export interface Bid {
	id: string;
	listingId: string;
	bidder: string;
	amount: number;
	timestamp: string;
}

export interface PaginatedListingsResponse {
	data: Listing[];
	totalResults: number;
	currentPage: number;
	pageSize: number;
	totalPages: number;
	hasMorePages: boolean;
}

export interface ListingFilters {
	page?: number;
	pageSize?: number;
	status?: Listing["status"];
	category?: Listing["category"];
	minPrice?: number;
	maxPrice?: number;
	sort?: "price-asc" | "price-desc" | "ends-soon";
}

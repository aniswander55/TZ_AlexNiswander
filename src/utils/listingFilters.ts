import type { Listing, ListingFilters } from "../types";

export function listingMatchesFilters(
	listing: Listing,
	filters: ListingFilters,
): boolean {
	if (filters.status && listing.status !== filters.status) return false;
	if (filters.category && listing.category !== filters.category) return false;
	if (filters.minPrice !== undefined && listing.currentBid < filters.minPrice) {
		return false;
	}
	if (filters.maxPrice !== undefined && listing.currentBid > filters.maxPrice) {
		return false;
	}
	return true;
}

import { useCallback, useEffect, useRef, useState } from "react";
import { getListings, subscribeToAuctionEvents } from "./api/listings";
import CreateListingForm from "./components/CreateListingForm";
import ListingCard from "./components/ListingCard";
import ListingDetail from "./components/ListingDetail";
import ListingFiltersBar from "./components/ListingFiltersBar";
import type { Listing, ListingFilters } from "./types";
import { listingMatchesFilters } from "./utils/listingFilters";

const DEFAULT_FILTERS: ListingFilters = {
	page: 1,
	pageSize: 12,
};

export default function App() {
	const [listings, setListings] = useState<Listing[]>([]);
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [showCreateForm, setShowCreateForm] = useState(false);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [filters, setFilters] = useState<ListingFilters>(DEFAULT_FILTERS);
	const [totalPages, setTotalPages] = useState(1);
	const [totalResults, setTotalResults] = useState(0);
	const [bidHistoryRefreshKey, setBidHistoryRefreshKey] = useState(0);
	const [liveConnected, setLiveConnected] = useState(true);
	const selectedIdRef = useRef<string | null>(null);
	const filtersRef = useRef(filters);
	selectedIdRef.current = selectedId;
	filtersRef.current = filters;

	const applyListingsResult = useCallback(
		(result: Awaited<ReturnType<typeof getListings>>) => {
			setListings(result.data);
			setTotalPages(result.totalPages);
			setTotalResults(result.totalResults);
		},
		[],
	);

	const loadListings = useCallback(
		async (activeFilters: ListingFilters) => {
			setLoading(true);
			setError(null);
			try {
				const result = await getListings(activeFilters);
				applyListingsResult(result);
			} catch (err) {
				setError(
					err instanceof Error ? err.message : "Failed to load listings",
				);
			} finally {
				setLoading(false);
			}
		},
		[applyListingsResult],
	);

	const loadListingsSilent = useCallback(
		async (activeFilters: ListingFilters) => {
			try {
				const result = await getListings(activeFilters);
				applyListingsResult(result);
			} catch {
				// keep current view on background refresh failure
			}
		},
		[applyListingsResult],
	);

	useEffect(() => {
		loadListings(filters);
	}, [filters, loadListings]);

	useEffect(() => {
		return subscribeToAuctionEvents({
			onConnectionChange: setLiveConnected,
			onListingCreated: () => {
				loadListingsSilent(filtersRef.current);
			},
			onListingUpdated: (updated) => {
				const activeFilters = filtersRef.current;

				setListings((prev) => {
					const exists = prev.some((l) => l.id === updated.id);
					if (exists) {
						if (!listingMatchesFilters(updated, activeFilters)) {
							loadListingsSilent(activeFilters);
							return prev;
						}
						return prev.map((l) => (l.id === updated.id ? updated : l));
					}
					if (listingMatchesFilters(updated, activeFilters)) {
						loadListingsSilent(activeFilters);
					}
					return prev;
				});

				if (selectedIdRef.current === updated.id) {
					setBidHistoryRefreshKey((k) => k + 1);
				}
			},
		});
	}, [loadListingsSilent]);

	const selectedListing = listings.find((l) => l.id === selectedId) ?? null;

	const handleBidSuccess = (updated: Listing) => {
		setListings((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
		setBidHistoryRefreshKey((k) => k + 1);
	};

	const handleListingCreated = (listing: Listing) => {
		loadListings(filters);
		setSelectedId(listing.id);
		setShowCreateForm(false);
	};

	const handlePageChange = (page: number) => {
		setFilters((prev) => ({ ...prev, page }));
	};

	return (
		<div className="app">
			<header className="app-header">
				<h1>Farm Equipment Auctions</h1>
				<p className="app-header__subtitle">
					Live bidding marketplace
					{!liveConnected && (
						<span className="live-status live-status--offline">
							{" "}
							· Reconnecting…
						</span>
					)}
				</p>
			</header>
			<div className="app-body">
				<aside className="panel panel--left">
					<div className="panel__heading-row">
						<h2 className="panel__heading">Listings</h2>
						<button
							type="button"
							className="panel__heading-action"
							onClick={() => {
								setShowCreateForm(true);
								setSelectedId(null);
							}}
						>
							+ New
						</button>
					</div>
					<ListingFiltersBar filters={filters} onChange={setFilters} />
					{loading && <div className="state-message">Loading listings…</div>}
					{error && (
						<div className="state-message state-message--error">{error}</div>
					)}
					{!loading && !error && listings.length === 0 && (
						<div className="state-message">No listings match your filters.</div>
					)}
					{!loading && !error && listings.length > 0 && (
						<>
							<div className="listing-grid">
								{listings.map((listing) => (
									<ListingCard
										key={listing.id}
										listing={listing}
										isSelected={listing.id === selectedId}
										onClick={() => {
											setShowCreateForm(false);
											setSelectedId(listing.id);
										}}
									/>
								))}
							</div>
							<div className="pagination">
								<button
									type="button"
									className="pagination__btn"
									disabled={(filters.page ?? 1) <= 1}
									onClick={() => handlePageChange((filters.page ?? 1) - 1)}
								>
									Previous
								</button>
								<span className="pagination__info">
									Page {filters.page ?? 1} of {totalPages} ({totalResults}{" "}
									results)
								</span>
								<button
									type="button"
									className="pagination__btn"
									disabled={(filters.page ?? 1) >= totalPages}
									onClick={() => handlePageChange((filters.page ?? 1) + 1)}
								>
									Next
								</button>
							</div>
						</>
					)}
				</aside>
				<main className="panel panel--right">
					{showCreateForm ? (
						<CreateListingForm onSuccess={handleListingCreated} />
					) : selectedListing ? (
						<ListingDetail
							listing={selectedListing}
							onBidSuccess={handleBidSuccess}
							bidHistoryRefreshKey={bidHistoryRefreshKey}
						/>
					) : (
						<div className="empty-state">
							<p>Select a listing to view details and place a bid.</p>
						</div>
					)}
				</main>
			</div>
		</div>
	);
}

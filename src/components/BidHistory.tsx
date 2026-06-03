import { useEffect, useState } from "react";
import { getBidHistory } from "../api/listings";
import type { Bid } from "../types";

interface Props {
	listingId: string;
	refreshKey: number;
}

function formatTimestamp(iso: string): string {
	return new Date(iso).toLocaleString(undefined, {
		month: "short",
		day: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
}

export default function BidHistory({ listingId, refreshKey }: Props) {
	const [bids, setBids] = useState<Bid[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		setLoading(true);
		setError(null);
		getBidHistory(listingId)
			.then(setBids)
			.catch((err) =>
				setError(err instanceof Error ? err.message : "Failed to load bids"),
			)
			.finally(() => setLoading(false));
	}, [listingId, refreshKey]);

	return (
		<div className="bid-history">
			<h4 className="bid-history__title">Bid History</h4>
			{loading && <p className="bid-history__empty">Loading bids…</p>}
			{error && <p className="bid-history__error">{error}</p>}
			{!loading && !error && bids.length === 0 && (
				<p className="bid-history__empty">No bids yet.</p>
			)}
			{!loading && !error && bids.length > 0 && (
				<ul className="bid-history__list">
					{bids.map((bid) => (
						<li key={bid.id} className="bid-history__item">
							<span className="bid-history__amount">
								${bid.amount.toLocaleString()}
							</span>
							<span className="bid-history__bidder">{bid.bidder}</span>
							<span className="bid-history__time">
								{formatTimestamp(bid.timestamp)}
							</span>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}

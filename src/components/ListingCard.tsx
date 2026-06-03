import { useCountdown } from "../hooks/useCountdown";
import type { Listing } from "../types";

interface Props {
	listing: Listing;
	isSelected: boolean;
	onClick: () => void;
}

export default function ListingCard({ listing, isSelected, onClick }: Props) {
	const { label, isEnded } = useCountdown(listing.endsAt, listing.status);
	const closed = listing.status === "closed" || isEnded;

	return (
		<div
			className={`listing-card ${isSelected ? "listing-card--selected" : ""} ${closed ? "listing-card--closed" : ""}`}
			onClick={onClick}
			role="button"
			tabIndex={0}
			onKeyDown={(e) => e.key === "Enter" && onClick()}
		>
			<img
				src={listing.imageUrl}
				alt={listing.title}
				className="listing-card__image"
			/>
			<div className="listing-card__body">
				<span className={`badge badge--${listing.category}`}>
					{listing.category}
				</span>
				<h3 className="listing-card__title">{listing.title}</h3>
				<div className="listing-card__bid">
					Current bid: <strong>${listing.currentBid.toLocaleString()}</strong>
				</div>
				{listing.currentBidder && (
					<div className="listing-card__bidder">
						Leader: {listing.currentBidder}
					</div>
				)}
				<div
					className={`listing-card__time ${closed ? "listing-card__time--ended" : ""}`}
				>
					{label}
				</div>
			</div>
		</div>
	);
}

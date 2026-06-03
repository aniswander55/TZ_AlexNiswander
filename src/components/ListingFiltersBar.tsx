import type { ListingFilters } from "../types";

interface Props {
	filters: ListingFilters;
	onChange: (filters: ListingFilters) => void;
}

const CATEGORIES = [
	{ value: "", label: "All categories" },
	{ value: "tractor", label: "Tractor" },
	{ value: "combine", label: "Combine" },
	{ value: "implement", label: "Implement" },
	{ value: "attachment", label: "Attachment" },
] as const;

const STATUSES = [
	{ value: "", label: "All statuses" },
	{ value: "active", label: "Active" },
	{ value: "closed", label: "Closed" },
	{ value: "pending", label: "Pending" },
] as const;

const SORTS = [
	{ value: "", label: "Default order" },
	{ value: "ends-soon", label: "Ending soon" },
	{ value: "price-asc", label: "Price: low to high" },
	{ value: "price-desc", label: "Price: high to low" },
] as const;

export default function ListingFiltersBar({ filters, onChange }: Props) {
	const update = (patch: Partial<ListingFilters>) => {
		onChange({ ...filters, page: 1, ...patch });
	};

	return (
		<div className="filters">
			<select
				className="filters__select"
				value={filters.status ?? ""}
				onChange={(e) =>
					update({
						status: (e.target.value || undefined) as ListingFilters["status"],
					})
				}
			>
				{STATUSES.map((s) => (
					<option key={s.value || "all"} value={s.value}>
						{s.label}
					</option>
				))}
			</select>
			<select
				className="filters__select"
				value={filters.category ?? ""}
				onChange={(e) =>
					update({
						category: (e.target.value ||
							undefined) as ListingFilters["category"],
					})
				}
			>
				{CATEGORIES.map((c) => (
					<option key={c.value || "all"} value={c.value}>
						{c.label}
					</option>
				))}
			</select>
			<input
				className="filters__input"
				type="number"
				placeholder="Min price"
				value={filters.minPrice ?? ""}
				onChange={(e) =>
					update({
						minPrice: e.target.value ? Number(e.target.value) : undefined,
					})
				}
			/>
			<input
				className="filters__input"
				type="number"
				placeholder="Max price"
				value={filters.maxPrice ?? ""}
				onChange={(e) =>
					update({
						maxPrice: e.target.value ? Number(e.target.value) : undefined,
					})
				}
			/>
			<select
				className="filters__select"
				value={filters.sort ?? ""}
				onChange={(e) =>
					update({
						sort: (e.target.value || undefined) as ListingFilters["sort"],
					})
				}
			>
				{SORTS.map((s) => (
					<option key={s.value || "default"} value={s.value}>
						{s.label}
					</option>
				))}
			</select>
		</div>
	);
}

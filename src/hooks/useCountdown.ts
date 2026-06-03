import { useEffect, useState } from "react";

export interface CountdownState {
	label: string;
	isEnded: boolean;
}

function formatCountdown(endsAt: string, status: string): CountdownState {
	if (status === "closed") {
		return { label: "Ended", isEnded: true };
	}

	const diff = new Date(endsAt).getTime() - Date.now();
	if (diff <= 0) {
		return { label: "Ended", isEnded: true };
	}

	const seconds = Math.floor(diff / 1000);
	const minutes = Math.floor(seconds / 60);
	const hours = Math.floor(minutes / 60);
	const days = Math.floor(hours / 24);

	if (days > 0) {
		return {
			label: `${days} day${days === 1 ? "" : "s"} left`,
			isEnded: false,
		};
	}
	if (hours > 0) {
		return {
			label: `${hours} hour${hours === 1 ? "" : "s"} left`,
			isEnded: false,
		};
	}
	if (minutes > 0) {
		return {
			label: `${minutes} minute${minutes === 1 ? "" : "s"} left`,
			isEnded: false,
		};
	}
	return {
		label: `${seconds} second${seconds === 1 ? "" : "s"} left`,
		isEnded: false,
	};
}

function tickIntervalMs(endsAt: string): number {
	const diff = new Date(endsAt).getTime() - Date.now();
	if (diff <= 0) return 1000;
	if (diff <= 60_000) return 1000;
	if (diff <= 3_600_000) return 10_000;
	return 60_000;
}

export function useCountdown(endsAt: string, status: string): CountdownState {
	const [state, setState] = useState(() => formatCountdown(endsAt, status));

	useEffect(() => {
		setState(formatCountdown(endsAt, status));

		const interval = setInterval(() => {
			setState(formatCountdown(endsAt, status));
		}, tickIntervalMs(endsAt));

		return () => clearInterval(interval);
	}, [endsAt, status]);

	return state;
}

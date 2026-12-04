export function formatMoney(value: number): string {
    return `$${Math.floor(Math.max(0, value)).toLocaleString("en-US")}`;
}

export function formatMoneyCompact(value: number): string {
    const amount = Math.max(0, value);
    if (amount < 1_000_000) return formatMoney(amount);

    const units: Array<[number, string]> = [
        [1_000_000_000_000, "T"],
        [1_000_000_000, "B"],
        [1_000_000, "M"],
    ];

    for (const [size, suffix] of units) {
        if (amount >= size) {
            const scaled = amount / size;
            const text = scaled >= 100 ? scaled.toFixed(0) : scaled.toFixed(1);
            return `$${text.replace(/\.0$/, "")}${suffix}`;
        }
    }

    return formatMoney(amount);
}

/** Short label for small on-screen numbers (per-bar payouts, floating +$ text). */
export function formatMoneyShort(value: number): string {
    const amount = Math.max(0, value);
    if (amount < 1_000) return formatMoney(amount);

    const units: Array<[number, string]> = [
        [1_000_000_000, "B"],
        [1_000_000, "M"],
        [1_000, "K"],
    ];

    for (const [size, suffix] of units) {
        if (amount >= size) {
            const scaled = amount / size;
            const text = scaled >= 100 ? scaled.toFixed(0) : scaled.toFixed(1);
            return `$${text.replace(/\.0$/, "")}${suffix}`;
        }
    }

    return formatMoney(amount);
}

export function formatInt(value: number): string {
    return Math.floor(Math.max(0, value)).toLocaleString("en-US");
}

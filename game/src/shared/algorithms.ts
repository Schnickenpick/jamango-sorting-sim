import type { AlgorithmMeta, SortOp } from "./types";

type SortGen = Generator<SortOp, void, unknown>;
type SortFn = (values: number[]) => SortGen;

const cmp = (a: number, b: number): SortOp => ({ kind: "compare", a, b });
const swapOp = (a: number, b: number): SortOp => ({ kind: "swap", a, b });
const setOp = (index: number, value: number): SortOp => ({ kind: "set", index, value });

function* bubbleSort(a: number[]): SortGen {
    for (let end = a.length - 1; end > 0; end--) {
        let swapped = false;
        for (let i = 0; i < end; i++) {
            yield cmp(i, i + 1);
            if (a[i] > a[i + 1]) {
                [a[i], a[i + 1]] = [a[i + 1], a[i]];
                yield swapOp(i, i + 1);
                swapped = true;
            }
        }
        if (!swapped) return;
    }
}

function* insertionSort(a: number[]): SortGen {
    for (let i = 1; i < a.length; i++) {
        let j = i;
        while (j > 0) {
            yield cmp(j - 1, j);
            if (a[j - 1] <= a[j]) break;
            [a[j - 1], a[j]] = [a[j], a[j - 1]];
            yield swapOp(j - 1, j);
            j--;
        }
    }
}

function* selectionSort(a: number[]): SortGen {
    const n = a.length;
    for (let i = 0; i < n - 1; i++) {
        let min = i;
        for (let j = i + 1; j < n; j++) {
            yield cmp(min, j);
            if (a[j] < a[min]) min = j;
        }
        if (min !== i) {
            [a[i], a[min]] = [a[min], a[i]];
            yield swapOp(i, min);
        }
    }
}

function* gnomeSort(a: number[]): SortGen {
    const n = a.length;
    let i = 1;
    while (i < n) {
        if (i === 0) {
            i++;
            continue;
        }
        yield cmp(i - 1, i);
        if (a[i - 1] <= a[i]) {
            i++;
        } else {
            [a[i - 1], a[i]] = [a[i], a[i - 1]];
            yield swapOp(i - 1, i);
            i--;
        }
    }
}

function* cocktailSort(a: number[]): SortGen {
    let start = 0;
    let end = a.length - 1;
    while (start < end) {
        let swapped = false;
        for (let i = start; i < end; i++) {
            yield cmp(i, i + 1);
            if (a[i] > a[i + 1]) {
                [a[i], a[i + 1]] = [a[i + 1], a[i]];
                yield swapOp(i, i + 1);
                swapped = true;
            }
        }
        end--;
        for (let i = end; i > start; i--) {
            yield cmp(i - 1, i);
            if (a[i - 1] > a[i]) {
                [a[i - 1], a[i]] = [a[i], a[i - 1]];
                yield swapOp(i - 1, i);
                swapped = true;
            }
        }
        start++;
        if (!swapped) return;
    }
}

function* shellSort(a: number[]): SortGen {
    const n = a.length;
    for (let gap = Math.floor(n / 2); gap > 0; gap = Math.floor(gap / 2)) {
        for (let i = gap; i < n; i++) {
            let j = i;
            while (j >= gap) {
                yield cmp(j - gap, j);
                if (a[j - gap] <= a[j]) break;
                [a[j - gap], a[j]] = [a[j], a[j - gap]];
                yield swapOp(j - gap, j);
                j -= gap;
            }
        }
    }
}

function* mergeSort(a: number[]): SortGen {
    function* merge(lo: number, hi: number): SortGen {
        if (lo >= hi) return;
        const mid = (lo + hi) >> 1;
        yield* merge(lo, mid);
        yield* merge(mid + 1, hi);

        const merged: number[] = [];
        let left = lo;
        let right = mid + 1;
        while (left <= mid && right <= hi) {
            yield cmp(left, right);
            if (a[left] <= a[right]) merged.push(a[left++]);
            else merged.push(a[right++]);
        }
        while (left <= mid) merged.push(a[left++]);
        while (right <= hi) merged.push(a[right++]);

        for (let k = 0; k < merged.length; k++) {
            a[lo + k] = merged[k];
            yield setOp(lo + k, merged[k]);
        }
    }
    yield* merge(0, a.length - 1);
}

function* quickSort(a: number[]): SortGen {
    function* sort(lo: number, hi: number): SortGen {
        if (lo >= hi) return;
        const pivot = a[hi];
        let i = lo;
        for (let j = lo; j < hi; j++) {
            yield cmp(j, hi);
            if (a[j] < pivot) {
                if (i !== j) {
                    [a[i], a[j]] = [a[j], a[i]];
                    yield swapOp(i, j);
                }
                i++;
            }
        }
        if (i !== hi) {
            [a[i], a[hi]] = [a[hi], a[i]];
            yield swapOp(i, hi);
        }
        yield* sort(lo, i - 1);
        yield* sort(i + 1, hi);
    }
    yield* sort(0, a.length - 1);
}

function* heapSort(a: number[]): SortGen {
    function* siftDown(root: number, end: number): SortGen {
        while (root * 2 + 1 <= end) {
            const left = root * 2 + 1;
            let largest = root;
            yield cmp(left, largest);
            if (a[left] > a[largest]) largest = left;
            const right = left + 1;
            if (right <= end) {
                yield cmp(right, largest);
                if (a[right] > a[largest]) largest = right;
            }
            if (largest === root) return;
            [a[root], a[largest]] = [a[largest], a[root]];
            yield swapOp(root, largest);
            root = largest;
        }
    }

    const n = a.length;
    for (let start = Math.floor(n / 2) - 1; start >= 0; start--) {
        yield* siftDown(start, n - 1);
    }
    for (let end = n - 1; end > 0; end--) {
        [a[0], a[end]] = [a[end], a[0]];
        yield swapOp(0, end);
        yield* siftDown(0, end - 1);
    }
}

function* radixSort(a: number[]): SortGen {
    if (a.length < 2) return;
    let max = 0;
    for (const value of a) max = Math.max(max, value);
    for (let exp = 1; Math.floor(max / exp) > 0; exp *= 10) {
        const buckets: number[][] = Array.from({ length: 10 }, () => []);
        for (const value of a) buckets[Math.floor(value / exp) % 10].push(value);
        let index = 0;
        for (const bucket of buckets) {
            for (const value of bucket) {
                a[index] = value;
                yield setOp(index, value);
                index++;
            }
        }
    }
}

const GENERATORS: Record<string, SortFn> = {
    bubble: bubbleSort,
    insertion: insertionSort,
    selection: selectionSort,
    gnome: gnomeSort,
    cocktail: cocktailSort,
    shell: shellSort,
    merge: mergeSort,
    quick: quickSort,
    heap: heapSort,
    radix: radixSort,
};

export const ALGORITHMS: AlgorithmMeta[] = [
    {
        id: "bubble",
        name: "Bubble Sort",
        tier: "common",
        description: "Repeatedly swaps neighbours until the biggest values float to the top.",
        speed: 1,
        bonus: 1,
    },
    {
        id: "insertion",
        name: "Insertion Sort",
        tier: "common",
        description: "Builds the sorted section one card at a time, sliding each into place.",
        speed: 1.05,
        bonus: 1.08,
    },
    {
        id: "selection",
        name: "Selection Sort",
        tier: "rare",
        description: "Scans for the smallest remaining bar and drops it into the next slot.",
        speed: 1.1,
        bonus: 1.18,
    },
    {
        id: "gnome",
        name: "Gnome Sort",
        tier: "rare",
        description: "Steps forward when happy, steps back to fix trouble. Simple and stubborn.",
        speed: 1.12,
        bonus: 1.2,
    },
    {
        id: "cocktail",
        name: "Cocktail Shaker",
        tier: "epic",
        description: "Bubble sort that sweeps both directions, like shaking a tray of drinks.",
        speed: 1.22,
        bonus: 1.38,
    },
    {
        id: "shell",
        name: "Shell Sort",
        tier: "epic",
        description: "Compares far-apart bars first, then closes the gap with every pass.",
        speed: 1.28,
        bonus: 1.45,
    },
    {
        id: "merge",
        name: "Merge Sort",
        tier: "legendary",
        description: "Splits the field in half, sorts each side, then merges them perfectly.",
        speed: 1.38,
        bonus: 1.7,
    },
    {
        id: "quick",
        name: "Quick Sort",
        tier: "legendary",
        description: "Picks a pivot, partitions everything around it, and dives in recursively.",
        speed: 1.42,
        bonus: 1.78,
    },
    {
        id: "heap",
        name: "Heap Sort",
        tier: "mythic",
        description: "Builds a max heap, then repeatedly pops the largest value to the end.",
        speed: 1.55,
        bonus: 2.05,
    },
    {
        id: "radix",
        name: "Radix Sort",
        tier: "mythic",
        description: "Buckets values digit by digit. No comparisons, all vibes.",
        speed: 1.65,
        bonus: 2.2,
    },
];

export const ALGORITHM_BY_ID: Record<string, AlgorithmMeta> = Object.fromEntries(
    ALGORITHMS.map((algorithm) => [algorithm.id, algorithm]),
);

export const STARTER_ALGORITHM = "bubble";

export function createSort(id: string, values: number[]): SortGen {
    const factory = GENERATORS[id] ?? GENERATORS[STARTER_ALGORITHM];
    // The generators keep their own scratch copy so the caller's array only
    // changes when the yielded compare/swap/set operations are applied.
    return factory([...values]);
}

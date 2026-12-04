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

function* oddEvenSort(a: number[]): SortGen {
    const n = a.length;
    let sorted = false;
    while (!sorted) {
        sorted = true;
        for (let phase = 1; phase >= 0; phase--) {
            for (let i = phase; i + 1 < n; i += 2) {
                yield cmp(i, i + 1);
                if (a[i] > a[i + 1]) {
                    [a[i], a[i + 1]] = [a[i + 1], a[i]];
                    yield swapOp(i, i + 1);
                    sorted = false;
                }
            }
        }
    }
}

/** Small deterministic PRNG (mulberry32) so joke sorts replay identically for the same input. */
function seededRandom(values: number[]): () => number {
    let seed = 0x9e3779b9 ^ values.length;
    for (const value of values) seed = Math.imul(seed ^ Math.floor(value), 0x85ebca6b) >>> 0;
    return () => {
        seed = (seed + 0x6d2b79f5) >>> 0;
        let t = seed;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function isSorted(a: number[]): boolean {
    for (let i = 1; i < a.length; i++) if (a[i - 1] > a[i]) return false;
    return true;
}

/**
 * Bounded "bogo": a burst of blind random swaps (seeded from the input, so it replays
 * identically), hoping for a miracle. Then it gives up and insertion-sorts.
 */
function* bogoLiteSort(a: number[]): SortGen {
    const n = a.length;
    if (n < 2) return;
    const random = seededRandom(a);
    for (let k = 0; k < n && !isSorted(a); k++) {
        const i = Math.floor(random() * n);
        const j = Math.floor(random() * n);
        if (i === j) continue;
        [a[i], a[j]] = [a[j], a[i]];
        yield swapOp(i, j);
    }
    yield* insertionSort(a);
}

function* pancakeSort(a: number[]): SortGen {
    function* flip(end: number): SortGen {
        for (let lo = 0, hi = end; lo < hi; lo++, hi--) {
            [a[lo], a[hi]] = [a[hi], a[lo]];
            yield swapOp(lo, hi);
        }
    }
    for (let size = a.length; size > 1; size--) {
        let max = 0;
        for (let i = 1; i < size; i++) {
            yield cmp(max, i);
            if (a[i] > a[max]) max = i;
        }
        if (max === size - 1) continue;
        if (max > 0) yield* flip(max);
        yield* flip(size - 1);
    }
}

/**
 * Cycle sort with swaps: counts how many bars are smaller to find each bar's final slot,
 * then sends it straight there. Only the counted (smaller) bars are highlighted, which keeps
 * the step count close to bubble sort's.
 */
function* cycleSort(a: number[]): SortGen {
    const n = a.length;
    for (let start = 0; start < n - 1; start++) {
        while (true) {
            let pos = start;
            for (let i = start + 1; i < n; i++) {
                if (a[i] < a[start]) {
                    yield cmp(start, i);
                    pos++;
                }
            }
            if (pos === start) break;
            // Equal values share a block of slots: skip the ones already holding this value.
            while (a[pos] === a[start]) pos++;
            [a[start], a[pos]] = [a[pos], a[start]];
            yield swapOp(start, pos);
        }
    }
}

function* combSort(a: number[]): SortGen {
    const n = a.length;
    let gap = n;
    let swapped = true;
    while (gap > 1 || swapped) {
        gap = Math.max(1, Math.floor((gap * 10) / 13));
        if (gap === 9 || gap === 10) gap = 11;
        swapped = false;
        for (let i = 0; i + gap < n; i++) {
            yield cmp(i, i + gap);
            if (a[i] > a[i + gap]) {
                [a[i], a[i + gap]] = [a[i + gap], a[i]];
                yield swapOp(i, i + gap);
                swapped = true;
            }
        }
    }
}

/** Finds the minimum and maximum in one sweep and parks both ends at once. */
function* doubleSelectionSort(a: number[]): SortGen {
    let lo = 0;
    let hi = a.length - 1;
    while (lo < hi) {
        let min = lo;
        let max = lo;
        for (let i = lo + 1; i <= hi; i++) {
            yield cmp(i, min);
            if (a[i] < a[min]) min = i;
            yield cmp(i, max);
            if (a[i] > a[max]) max = i;
        }
        if (min !== lo) {
            [a[lo], a[min]] = [a[min], a[lo]];
            yield swapOp(lo, min);
            if (max === lo) max = min;
        }
        if (max !== hi) {
            [a[hi], a[max]] = [a[max], a[hi]];
            yield swapOp(hi, max);
        }
        lo++;
        hi--;
    }
}

/** Bitonic sorting network, generalised to any length. */
function* bitonicSort(a: number[]): SortGen {
    function* compareSwap(i: number, j: number, ascending: boolean): SortGen {
        yield cmp(i, j);
        if (a[i] > a[j] === ascending) {
            [a[i], a[j]] = [a[j], a[i]];
            yield swapOp(i, j);
        }
    }
    function* merge(lo: number, count: number, ascending: boolean): SortGen {
        if (count < 2) return;
        let m = 1;
        while (m * 2 < count) m *= 2;
        for (let i = lo; i < lo + count - m; i++) yield* compareSwap(i, i + m, ascending);
        yield* merge(lo, m, ascending);
        yield* merge(lo + m, count - m, ascending);
    }
    function* sort(lo: number, count: number, ascending: boolean): SortGen {
        if (count < 2) return;
        const half = count >> 1;
        yield* sort(lo, half, !ascending);
        yield* sort(lo + half, count - half, ascending);
        yield* merge(lo, count, ascending);
    }
    yield* sort(0, a.length, true);
}

/** Shared insertion pass over a[lo..hi] (inclusive). */
function* insertionRange(a: number[], lo: number, hi: number): SortGen {
    for (let i = lo + 1; i <= hi; i++) {
        let j = i;
        while (j > lo) {
            yield cmp(j - 1, j);
            if (a[j - 1] <= a[j]) break;
            [a[j - 1], a[j]] = [a[j], a[j - 1]];
            yield swapOp(j - 1, j);
            j--;
        }
    }
}

/** Introsort: median-of-three quicksort, heap sort when recursion gets deep, insertion for small runs. */
function* introSort(a: number[]): SortGen {
    const SMALL = 12;

    function* heapRange(lo: number, hi: number): SortGen {
        const count = hi - lo + 1;
        function* sift(root: number, end: number): SortGen {
            while (root * 2 + 1 <= end) {
                const left = root * 2 + 1;
                let largest = root;
                yield cmp(lo + left, lo + largest);
                if (a[lo + left] > a[lo + largest]) largest = left;
                if (left + 1 <= end) {
                    yield cmp(lo + left + 1, lo + largest);
                    if (a[lo + left + 1] > a[lo + largest]) largest = left + 1;
                }
                if (largest === root) return;
                [a[lo + root], a[lo + largest]] = [a[lo + largest], a[lo + root]];
                yield swapOp(lo + root, lo + largest);
                root = largest;
            }
        }
        for (let start = Math.floor(count / 2) - 1; start >= 0; start--) yield* sift(start, count - 1);
        for (let end = count - 1; end > 0; end--) {
            [a[lo], a[lo + end]] = [a[lo + end], a[lo]];
            yield swapOp(lo, lo + end);
            yield* sift(0, end - 1);
        }
    }

    function* order(i: number, j: number): SortGen {
        yield cmp(i, j);
        if (a[i] > a[j]) {
            [a[i], a[j]] = [a[j], a[i]];
            yield swapOp(i, j);
        }
    }

    function* sort(lo: number, hi: number, depth: number): SortGen {
        if (hi - lo + 1 <= SMALL) {
            yield* insertionRange(a, lo, hi);
            return;
        }
        if (depth <= 0) {
            yield* heapRange(lo, hi);
            return;
        }
        const mid = (lo + hi) >> 1;
        yield* order(lo, mid);
        yield* order(mid, hi);
        yield* order(lo, mid);
        // Median now sits at mid; park it at hi - 1 and partition lo+1..hi-2 around it.
        [a[mid], a[hi - 1]] = [a[hi - 1], a[mid]];
        yield swapOp(mid, hi - 1);
        const pivotIndex = hi - 1;
        const pivot = a[pivotIndex];
        let store = lo + 1;
        for (let j = lo + 1; j < pivotIndex; j++) {
            yield cmp(j, pivotIndex);
            if (a[j] < pivot) {
                if (store !== j) {
                    [a[store], a[j]] = [a[j], a[store]];
                    yield swapOp(store, j);
                }
                store++;
            }
        }
        if (store !== pivotIndex) {
            [a[store], a[pivotIndex]] = [a[pivotIndex], a[store]];
            yield swapOp(store, pivotIndex);
        }
        yield* sort(lo, store - 1, depth - 1);
        yield* sort(store + 1, hi, depth - 1);
    }

    if (a.length < 2) return;
    yield* sort(0, a.length - 1, 2 * Math.floor(Math.log2(a.length)));
}

/** Tim-style: find natural runs (reversing descending ones), pad them with insertion sort, then merge. */
function* timSort(a: number[]): SortGen {
    const n = a.length;
    const MIN_RUN = 16;
    const runs: Array<[number, number]> = [];

    let i = 0;
    while (i < n) {
        const start = i;
        let end = i + 1;
        if (end < n) {
            yield cmp(start, end);
            if (a[end] < a[start]) {
                while (end + 1 < n) {
                    yield cmp(end, end + 1);
                    if (!(a[end + 1] < a[end])) break;
                    end++;
                }
                for (let lo = start, hi = end; lo < hi; lo++, hi--) {
                    [a[lo], a[hi]] = [a[hi], a[lo]];
                    yield swapOp(lo, hi);
                }
            } else {
                while (end + 1 < n) {
                    yield cmp(end, end + 1);
                    if (a[end + 1] < a[end]) break;
                    end++;
                }
            }
            end++;
        }
        const forced = Math.min(n, start + MIN_RUN);
        if (end < forced) {
            yield* insertionRange(a, start, forced - 1);
            end = forced;
        }
        runs.push([start, end]);
        i = end;
    }

    while (runs.length > 1) {
        const next: Array<[number, number]> = [];
        for (let r = 0; r < runs.length; r += 2) {
            if (r + 1 >= runs.length) {
                next.push(runs[r]);
                continue;
            }
            const lo = runs[r][0];
            const mid = runs[r][1];
            const hi = runs[r + 1][1];
            const merged: number[] = [];
            let left = lo;
            let right = mid;
            while (left < mid && right < hi) {
                yield cmp(left, right);
                if (a[left] <= a[right]) merged.push(a[left++]);
                else merged.push(a[right++]);
            }
            while (left < mid) merged.push(a[left++]);
            while (right < hi) merged.push(a[right++]);
            for (let k = 0; k < merged.length; k++) {
                if (a[lo + k] === merged[k]) continue;
                a[lo + k] = merged[k];
                yield setOp(lo + k, merged[k]);
            }
            next.push([lo, hi]);
        }
        runs.length = 0;
        runs.push(...next);
    }
}

/** Tallies every value once, then rewrites the field in order. */
function* countingSort(a: number[]): SortGen {
    const counts = new Map<number, number>();
    for (let i = 0; i < a.length; i++) {
        yield cmp(i, i);
        counts.set(a[i], (counts.get(a[i]) ?? 0) + 1);
    }
    const keys = [...counts.keys()].sort((x, y) => x - y);
    let index = 0;
    for (const key of keys) {
        for (let c = counts.get(key) ?? 0; c > 0; c--) {
            if (a[index] !== key) {
                a[index] = key;
                yield setOp(index, key);
            }
            index++;
        }
    }
}

/** Knows the answer up front and walks each element straight home: at most n - 1 swaps. */
function* quantumBogoSort(a: number[]): SortGen {
    const n = a.length;
    // order[k] = original index of the element that ends at slot k (stable).
    const order = Array.from({ length: n }, (_, i) => i).sort((x, y) => a[x] - a[y] || x - y);
    const slotOf = Array.from({ length: n }, (_, i) => i); // original index -> current slot
    const atSlot = Array.from({ length: n }, (_, i) => i); // current slot -> original index
    for (let k = 0; k < n; k++) {
        const from = slotOf[order[k]];
        if (from === k) continue;
        [a[k], a[from]] = [a[from], a[k]];
        const displaced = atSlot[k];
        atSlot[k] = order[k];
        atSlot[from] = displaced;
        slotOf[order[k]] = k;
        slotOf[displaced] = from;
        yield swapOp(k, from);
    }
}

const GENERATORS: Record<string, SortFn> = {
    bubble: bubbleSort,
    insertion: insertionSort,
    oddeven: oddEvenSort,
    bogo: bogoLiteSort,
    selection: selectionSort,
    gnome: gnomeSort,
    pancake: pancakeSort,
    cycle: cycleSort,
    cocktail: cocktailSort,
    shell: shellSort,
    comb: combSort,
    doubleselection: doubleSelectionSort,
    merge: mergeSort,
    quick: quickSort,
    heap: heapSort,
    radix: radixSort,
    bitonic: bitonicSort,
    intro: introSort,
    tim: timSort,
    counting: countingSort,
    quantum: quantumBogoSort,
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
        id: "oddeven",
        name: "Odd-Even Sort",
        tier: "common",
        description: "Odd pairs swap, then even pairs swap, back and forth like a square dance.",
        speed: 1.04,
        bonus: 1.06,
    },
    {
        id: "bogo",
        name: "Bogo Sort Lite",
        tier: "common",
        description: "Swaps random pairs hoping for a miracle. After a short tantrum it gives up and sorts properly.",
        speed: 1.02,
        bonus: 1.12,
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
        bonus: 1.3,
    },
    {
        id: "pancake",
        name: "Pancake Sort",
        tier: "rare",
        description: "Only knows one move: flip the top of the stack with a spatula. Somehow it works.",
        speed: 1.16,
        bonus: 1.36,
    },
    {
        id: "cycle",
        name: "Cycle Sort",
        tier: "rare",
        description: "Counts exactly where each bar belongs and sends it straight home. Never wastes a write.",
        speed: 1.16,
        bonus: 1.28,
    },
    {
        id: "cocktail",
        name: "Cocktail Shaker",
        tier: "epic",
        description: "Bubble sort that sweeps both directions, like shaking a tray of drinks.",
        speed: 1.25,
        bonus: 1.55,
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
        id: "comb",
        name: "Comb Sort",
        tier: "epic",
        description: "Bubble sort with a wide-toothed comb. The gap shrinks by 1.3x until every tangle is gone.",
        speed: 1.3,
        bonus: 1.5,
    },
    {
        id: "doubleselection",
        name: "Double Selection",
        tier: "epic",
        description: "Grabs the smallest and the largest bar in one sweep and parks both ends at once.",
        speed: 1.32,
        bonus: 1.58,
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
    {
        id: "bitonic",
        name: "Bitonic Sort",
        tier: "exotic",
        description: "A sorting network from GPU land. Builds up-down mountains of bars, then folds them flat.",
        speed: 1.9,
        bonus: 2.95,
    },
    {
        id: "intro",
        name: "Intro Sort",
        tier: "exotic",
        description: "Quick sort with a safety net: switches to heap sort when things get deep, insertion when they get small.",
        speed: 1.92,
        bonus: 3,
    },
    {
        id: "tim",
        name: "Tim Sort",
        tier: "divine",
        description: "The sort inside Python and Java. Spots runs that are already in order and merges them.",
        speed: 2.1,
        bonus: 3.4,
    },
    {
        id: "counting",
        name: "Counting Sort",
        tier: "divine",
        description: "Tallies every value in one pass, then writes the answer out. Comparisons are for mortals.",
        speed: 2.15,
        bonus: 3.55,
    },
    {
        id: "quantum",
        name: "Quantum Bogo Sort",
        tier: "secret",
        description: "Shuffles every universe at once and keeps the one where the bars are sorted. Never more than n-1 swaps.",
        speed: 2.5,
        bonus: 4.5,
    },
];

// A Map, not a plain object: ids come from clients and saves, and a plain-object lookup
// would resolve "constructor", "__proto__", "toString", ... to Object.prototype members.
const ALGORITHM_MAP: ReadonlyMap<string, AlgorithmMeta> = new Map(
    ALGORITHMS.map((algorithm) => [algorithm.id, algorithm]),
);

/** Prototype-safe id lookup. Anything that is not a known algorithm id (including non-strings) gives undefined. */
export function getAlgorithm(id: unknown): AlgorithmMeta | undefined {
    return typeof id === "string" ? ALGORITHM_MAP.get(id) : undefined;
}

export const STARTER_ALGORITHM = "bubble";

export function createSort(id: string, values: number[]): SortGen {
    const factory = Object.hasOwn(GENERATORS, id) ? GENERATORS[id] : GENERATORS[STARTER_ALGORITHM];
    // The generators keep their own scratch copy so the caller's array only
    // changes when the yielded compare/swap/set operations are applied.
    return factory([...values]);
}

/** Number of ops the algorithm yields for this input. Deterministic; used by the server to bound round time. */
export function countSortOps(id: string, values: number[]): number {
    const gen = createSort(id, values);
    let count = 0;
    while (!gen.next().done) count++;
    return count;
}

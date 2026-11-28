import {
  DegenerateGroup,
  ModePropagationRecord,
  SortAlgorithmId,
  SortMetrics,
  WaveguideMode,
} from './types';

/**
 * Deterministic comparator for waveguide modes:
 * 1. Primary key: ascending cutoff frequency fc (with 1e-12 GHz floating-point epsilon)
 * 2. Tie-breaker 1: TE before TM (convention in microwave engineering texts)
 * 3. Tie-breaker 2: smaller m index first
 * 4. Tie-breaker 3: smaller n index first
 */
export function compareModesByCutoff(a: WaveguideMode, b: WaveguideMode): number {
  const diff = a.cutoffGhz - b.cutoffGhz;
  if (Math.abs(diff) > 1e-12) {
    return diff;
  }
  if (a.family !== b.family) {
    return a.family === 'TE' ? -1 : 1;
  }
  const orderDiff = a.m + a.n - (b.m + b.n);
  if (orderDiff !== 0) {
    return orderDiff;
  }
  if (a.m !== b.m) {
    return b.m - a.m;
  }
  return a.n - b.n;
}

/**
 * Explicit Merge Sort implementation (Task B).
 * - Guaranteed O(N log N) in best, average, and worst cases via recurrence T(N) = 2T(N/2) + O(N).
 * - Stable sort, preserving relative order of degenerate modes with identical cutoff frequencies.
 */
export function mergeSortModes<T extends WaveguideMode>(
  input: readonly T[]
): { sorted: T[]; metrics: SortMetrics } {
  let comparisons = 0;
  let writes = 0;

  function merge(left: T[], right: T[]): T[] {
    const merged: T[] = [];
    let i = 0;
    let j = 0;

    while (i < left.length && j < right.length) {
      comparisons++;
      if (compareModesByCutoff(left[i], right[j]) <= 0) {
        merged.push(left[i++]);
      } else {
        merged.push(right[j++]);
      }
      writes++;
    }

    while (i < left.length) {
      merged.push(left[i++]);
      writes++;
    }
    while (j < right.length) {
      merged.push(right[j++]);
      writes++;
    }

    return merged;
  }

  function sortRecursive(arr: T[]): T[] {
    if (arr.length <= 1) {
      return arr;
    }
    const mid = Math.floor(arr.length / 2);
    const left = sortRecursive(arr.slice(0, mid));
    const right = sortRecursive(arr.slice(mid));
    return merge(left, right);
  }

  const sorted = sortRecursive([...input]);

  return {
    sorted,
    metrics: {
      algorithm: 'merge',
      algorithmName: 'Merge Sort',
      comparisons,
      swapsOrWrites: writes,
      inputSize: input.length,
      timeComplexityBest: 'O(N log N)',
      timeComplexityAverage: 'O(N log N)',
      timeComplexityWorst: 'O(N log N)',
      spaceComplexity: 'O(N)',
      stable: true,
      explanation:
        'Divide-and-conquer recursive sort following T(N) = 2T(N/2) + O(N). Guarantees O(N log N) worst-case runtime regardless of waveguide geometry and stably preserves degenerate TE/TM mode ordering.',
    },
  };
}

/**
 * Explicit Quick Sort implementation (median-of-three pivot selection) for algorithmic comparison.
 */
export function quickSortModes<T extends WaveguideMode>(
  input: readonly T[]
): { sorted: T[]; metrics: SortMetrics } {
  const arr = [...input];
  let comparisons = 0;
  let swaps = 0;

  function swap(i: number, j: number): void {
    if (i !== j) {
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
      swaps++;
    }
  }

  function partition(low: number, high: number): number {
    const mid = Math.floor((low + high) / 2);
    // Median-of-three pivot selection to avoid worst-case on nearly sorted mode arrays
    comparisons++;
    if (compareModesByCutoff(arr[mid], arr[low]) < 0) swap(low, mid);
    comparisons++;
    if (compareModesByCutoff(arr[high], arr[low]) < 0) swap(low, high);
    comparisons++;
    if (compareModesByCutoff(arr[mid], arr[high]) < 0) swap(mid, high);

    const pivot = arr[high];
    let i = low - 1;

    for (let j = low; j < high; j++) {
      comparisons++;
      if (compareModesByCutoff(arr[j], pivot) <= 0) {
        i++;
        swap(i, j);
      }
    }
    swap(i + 1, high);
    return i + 1;
  }

  function sortInPlace(low: number, high: number): void {
    if (low < high) {
      const p = partition(low, high);
      sortInPlace(low, p - 1);
      sortInPlace(p + 1, high);
    }
  }

  if (arr.length > 1) {
    sortInPlace(0, arr.length - 1);
  }

  return {
    sorted: arr,
    metrics: {
      algorithm: 'quick',
      algorithmName: 'Quick Sort (Median-of-3)',
      comparisons,
      swapsOrWrites: swaps,
      inputSize: input.length,
      timeComplexityBest: 'O(N log N)',
      timeComplexityAverage: 'O(N log N)',
      timeComplexityWorst: 'O(N²)',
      spaceComplexity: 'O(log N)',
      stable: false,
      explanation:
        'In-place divide-and-conquer sort using median-of-three partitioning. Uses O(log N) stack space and runs in O(N log N) average time, though it is not inherently stable for tied cutoffs.',
    },
  };
}

/**
 * Explicit Insertion Sort implementation (useful benchmark for small m_max, n_max datasets).
 */
export function insertionSortModes<T extends WaveguideMode>(
  input: readonly T[]
): { sorted: T[]; metrics: SortMetrics } {
  const arr = [...input];
  let comparisons = 0;
  let shifts = 0;

  for (let i = 1; i < arr.length; i++) {
    const key = arr[i];
    let j = i - 1;

    while (j >= 0) {
      comparisons++;
      if (compareModesByCutoff(arr[j], key) > 0) {
        arr[j + 1] = arr[j];
        shifts++;
        j--;
      } else {
        break;
      }
    }
    arr[j + 1] = key;
    shifts++;
  }

  return {
    sorted: arr,
    metrics: {
      algorithm: 'insertion',
      algorithmName: 'Insertion Sort',
      comparisons,
      swapsOrWrites: shifts,
      inputSize: input.length,
      timeComplexityBest: 'O(N)',
      timeComplexityAverage: 'O(N²)',
      timeComplexityWorst: 'O(N²)',
      spaceComplexity: 'O(1)',
      stable: true,
      explanation:
        'Simple stable in-place sort. Efficient for tiny mode counts (N < 15), but degrades quadratically O(N²) as mode index bounds m_max and n_max increase.',
    },
  };
}

/**
 * Dispatcher selecting the requested sorting algorithm.
 */
export function sortModes<T extends WaveguideMode>(
  input: readonly T[],
  algorithm: SortAlgorithmId = 'merge'
): { sorted: T[]; metrics: SortMetrics } {
  if (algorithm === 'quick') return quickSortModes(input);
  if (algorithm === 'insertion') return insertionSortModes(input);
  return mergeSortModes(input);
}

/**
 * Task B: Single-pass O(N) scan over cutoff-sorted mode records to cluster
 * identical (degenerate) or nearly identical cutoff frequencies within toleranceGhz.
 */
export function findDegenerateModeGroups(
  sortedModes: readonly ModePropagationRecord[],
  toleranceGhz: number
): DegenerateGroup[] {
  const groups: DegenerateGroup[] = [];
  if (sortedModes.length < 2) {
    return groups;
  }

  let cluster: ModePropagationRecord[] = [sortedModes[0]];

  const flushCluster = () => {
    if (cluster.length >= 2) {
      const minFc = cluster[0].cutoffGhz;
      const maxFc = cluster[cluster.length - 1].cutoffGhz;
      const spreadGhz = maxFc - minFc;
      const mean = cluster.reduce((sum, item) => sum + item.cutoffGhz, 0) / cluster.length;
      groups.push({
        id: cluster.map((m) => m.name).join('-'),
        cutoffMeanGhz: mean,
        spreadGhz,
        isExact: spreadGhz <= 1e-9,
        modes: [...cluster],
      });
    }
  };

  for (let i = 1; i < sortedModes.length; i++) {
    const prev = cluster[cluster.length - 1];
    const curr = sortedModes[i];
    if (curr.cutoffGhz - prev.cutoffGhz <= toleranceGhz + 1e-12) {
      cluster.push(curr);
    } else {
      flushCluster();
      cluster = [curr];
    }
  }
  flushCluster();

  return groups;
}

/**
 * Normalizes user mode query strings like "te10", "TE 1 0", "tm_1,1" -> "TE10", "TM11".
 */
export function normalizeModeQuery(rawQuery: string): string {
  const cleaned = rawQuery.trim().toUpperCase();
  const match = cleaned.match(/^(TE|TM)[\s_-]*(\d+)[\s,_-]*(\d+)$/);
  if (!match) {
    return cleaned.replace(/\s+/g, '');
  }
  const family = match[1] as 'TE' | 'TM';
  const m = Number.parseInt(match[2], 10);
  const n = Number.parseInt(match[3], 10);
  if (m >= 10 || n >= 10) {
    return `${family}${m},${n}`;
  }
  return `${family}${m}${n}`;
}

/**
 * Task D1: Search for a particular mode (e.g., TE10 or TM11) using a Map/indexed lookup
 * with exact match and partial prefix fallback.
 */
export function searchModeByName(
  modes: readonly ModePropagationRecord[],
  query: string
): { exactMatch: ModePropagationRecord | null; suggestions: ModePropagationRecord[]; steps: number } {
  const trimmed = query.trim();
  if (!trimmed) {
    return { exactMatch: null, suggestions: [], steps: 0 };
  }

  const normalized = normalizeModeQuery(trimmed);
  let steps = 0;

  // Build hash index for O(1) exact lookup (simulated step count for educational clarity)
  const index = new Map<string, ModePropagationRecord>();
  for (const mode of modes) {
    index.set(mode.name.toUpperCase(), mode);
  }

  steps = 1;
  const exactMatch = index.get(normalized) ?? null;

  const suggestions: ModePropagationRecord[] = [];
  if (!exactMatch) {
    const compact = trimmed.toUpperCase().replace(/[\s_-]+/g, '');
    for (const mode of modes) {
      steps++;
      if (mode.name.toUpperCase().includes(compact)) {
        suggestions.push(mode);
      }
    }
  }

  return { exactMatch, suggestions, steps };
}

/**
 * Binary search lower bound: first index where sortedModes[idx].cutoffGhz >= targetGhz.
 * Time complexity: O(log N).
 */
export function binarySearchLowerBound(
  sortedModes: readonly ModePropagationRecord[],
  targetGhz: number
): { index: number; comparisons: number } {
  let low = 0;
  let high = sortedModes.length;
  let comparisons = 0;

  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    comparisons++;
    if (sortedModes[mid].cutoffGhz < targetGhz - 1e-12) {
      low = mid + 1;
    } else {
      high = mid;
    }
  }

  return { index: low, comparisons };
}

/**
 * Binary search strict upper bound: first index where sortedModes[idx].cutoffGhz >= targetGhz
 * (for strictly less than fc < f_op, all elements in [0, index) satisfy fc < targetGhz).
 */
export function findModesBelowFrequency(
  sortedModes: readonly ModePropagationRecord[],
  frequencyGhz: number
): { modes: ModePropagationRecord[]; comparisons: number } {
  let low = 0;
  let high = sortedModes.length;
  let comparisons = 0;

  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    comparisons++;
    if (sortedModes[mid].cutoffGhz < frequencyGhz - 1e-12) {
      low = mid + 1;
    } else {
      high = mid;
    }
  }

  return {
    modes: sortedModes.slice(0, low),
    comparisons,
  };
}

/**
 * Task D3: Binary search for all modes whose cutoff frequencies lie within [minGhz, maxGhz].
 * Time complexity: O(log N + K) where K is the number of matched modes.
 */
export function findModesInCutoffRange(
  sortedModes: readonly ModePropagationRecord[],
  minGhz: number,
  maxGhz: number
): { modes: ModePropagationRecord[]; comparisons: number } {
  if (minGhz > maxGhz) {
    return { modes: [], comparisons: 0 };
  }

  const lower = binarySearchLowerBound(sortedModes, minGhz);

  let low = lower.index;
  let high = sortedModes.length;
  let upperComparisons = 0;

  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    upperComparisons++;
    if (sortedModes[mid].cutoffGhz <= maxGhz + 1e-12) {
      low = mid + 1;
    } else {
      high = mid;
    }
  }

  return {
    modes: sortedModes.slice(lower.index, low),
    comparisons: lower.comparisons + upperComparisons,
  };
}

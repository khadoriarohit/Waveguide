"""
Task B & Task D: Explicit Sorting and Searching Algorithms for Waveguide Modes.

Sorting Algorithm: Merge Sort
  - Recurrence: T(N) = 2*T(N/2) + O(N)
  - Best / Average / Worst Time Complexity: O(N log N)
  - Space Complexity: O(N)
  - Stability: Stable (preserves TE/TM tie ordering for degenerate cutoffs)

Searching Algorithms:
  - Exact Mode Search: O(1) Hash Map lookup (case/spacing insensitive)
  - Below-Frequency Search: O(log N) Binary Search upper bound
  - Cutoff Range Search [f_min, f_max]: O(log N + K) dual Binary Search
"""

import re
from typing import Dict, List, Optional, Tuple
from .models import DegenerateGroup, PropagationRecord, WaveguideMode


def _compare_modes(a: WaveguideMode, b: WaveguideMode) -> int:
    """Compare two modes by ascending cutoff frequency with standard TE/TM tie-breaking."""
    diff = a.cutoff_ghz - b.cutoff_ghz
    if abs(diff) > 1e-12:
        return -1 if diff < 0 else 1
    if a.family != b.family:
        return -1 if a.family == "TE" else 1
    order_diff = (a.m + a.n) - (b.m + b.n)
    if order_diff != 0:
        return -1 if order_diff < 0 else 1
    if a.m != b.m:
        return -1 if a.m > b.m else 1
    return -1 if a.n < b.n else (1 if a.n > b.n else 0)


def merge_sort_modes(modes: List[WaveguideMode]) -> Tuple[List[WaveguideMode], int]:
    """
    Sort waveguide mode records in ascending order of cutoff frequency using Merge Sort.
    Returns (sorted_modes, comparison_count).
    """
    comparisons = 0

    def _merge(left: List[WaveguideMode], right: List[WaveguideMode]) -> List[WaveguideMode]:
        nonlocal comparisons
        merged: List[WaveguideMode] = []
        i = 0
        j = 0
        while i < len(left) and j < len(right):
            comparisons += 1
            if _compare_modes(left[i], right[j]) <= 0:
                merged.append(left[i])
                i += 1
            else:
                merged.append(right[j])
                j += 1
        merged.extend(left[i:])
        merged.extend(right[j:])
        return merged

    def _sort(arr: List[WaveguideMode]) -> List[WaveguideMode]:
        if len(arr) <= 1:
            return arr
        mid = len(arr) // 2
        return _merge(_sort(arr[:mid]), _sort(arr[mid:]))

    return _sort(list(modes)), comparisons


def find_degenerate_groups(
    sorted_records: List[PropagationRecord], tolerance_ghz: float = 0.05
) -> List[DegenerateGroup]:
    """Single-pass O(N) scan over sorted modes to cluster degenerate / near-degenerate cutoffs."""
    if len(sorted_records) < 2:
        return []

    groups: List[DegenerateGroup] = []
    cluster: List[PropagationRecord] = [sorted_records[0]]

    def _flush() -> None:
        if len(cluster) >= 2:
            spread = cluster[-1].cutoff_ghz - cluster[0].cutoff_ghz
            mean_fc = sum(item.cutoff_ghz for item in cluster) / len(cluster)
            groups.append(
                DegenerateGroup(
                    cutoff_mean_ghz=mean_fc,
                    spread_ghz=spread,
                    is_exact=(spread <= 1e-9),
                    modes=list(cluster),
                )
            )

    for rec in sorted_records[1:]:
        if rec.cutoff_ghz - cluster[-1].cutoff_ghz <= tolerance_ghz + 1e-12:
            cluster.append(rec)
        else:
            _flush()
            cluster = [rec]
    _flush()

    return groups


def normalize_mode_query(query: str) -> str:
    """Normalize queries like 'tm 1 1' or 'te_10' into canonical 'TM11' / 'TE10'."""
    cleaned = query.strip().upper()
    match = re.match(r"^(TE|TM)[\s_-]*(\d+)[\s,_-]*(\d+)$", cleaned)
    if not match:
        return re.sub(r"\s+", "", cleaned)
    family, m_str, n_str = match.group(1), match.group(2), match.group(3)
    m, n = int(m_str), int(n_str)
    return f"{family}{m},{n}" if (m >= 10 or n >= 10) else f"{family}{m}{n}"


def search_mode_by_name(
    records: List[PropagationRecord], query: str
) -> Optional[PropagationRecord]:
    """Task D1: O(1) dictionary lookup for a specific mode (e.g., TE10, TM11)."""
    normalized = normalize_mode_query(query)
    index: Dict[str, PropagationRecord] = {rec.name.upper(): rec for rec in records}
    return index.get(normalized)


def binary_search_below_frequency(
    sorted_records: List[PropagationRecord], frequency_ghz: float
) -> List[PropagationRecord]:
    """Task D2: Binary search for all modes with fc < frequency_ghz in O(log N + K)."""
    low, high = 0, len(sorted_records)
    while low < high:
        mid = (low + high) // 2
        if sorted_records[mid].cutoff_ghz < frequency_ghz - 1e-12:
            low = mid + 1
        else:
            high = mid
    return sorted_records[:low]


def binary_search_cutoff_range(
    sorted_records: List[PropagationRecord], min_ghz: float, max_ghz: float
) -> List[PropagationRecord]:
    """Task D3: Binary search for all modes with min_ghz <= fc <= max_ghz in O(log N + K)."""
    if min_ghz > max_ghz:
        return []

    # Lower bound: first index with cutoff >= min_ghz
    low, high = 0, len(sorted_records)
    while low < high:
        mid = (low + high) // 2
        if sorted_records[mid].cutoff_ghz < min_ghz - 1e-12:
            low = mid + 1
        else:
            high = mid
    start_idx = low

    # Upper bound: first index with cutoff > max_ghz
    low, high = start_idx, len(sorted_records)
    while low < high:
        mid = (low + high) // 2
        if sorted_records[mid].cutoff_ghz <= max_ghz + 1e-12:
            low = mid + 1
        else:
            high = mid
    end_idx = low

    return sorted_records[start_idx:end_idx]

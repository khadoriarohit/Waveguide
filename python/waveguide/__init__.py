"""Rectangular Waveguide Propagation Analysis Package (ECT 307 - Microwave Engineering)."""

from .models import WaveguideConfig, WaveguideMode, PropagationRecord, DegenerateGroup
from .generator import generate_valid_modes, validate_config
from .algorithms import (
    merge_sort_modes,
    find_degenerate_groups,
    search_mode_by_name,
    binary_search_below_frequency,
    binary_search_cutoff_range,
)
from .propagation import analyze_waveguide, build_dataframe

__all__ = [
    "WaveguideConfig",
    "WaveguideMode",
    "PropagationRecord",
    "DegenerateGroup",
    "generate_valid_modes",
    "validate_config",
    "merge_sort_modes",
    "find_degenerate_groups",
    "search_mode_by_name",
    "binary_search_below_frequency",
    "binary_search_cutoff_range",
    "analyze_waveguide",
    "build_dataframe",
]

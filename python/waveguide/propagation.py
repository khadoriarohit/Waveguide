"""Task C: Rectangular waveguide propagation physics engine and Pandas DataFrame builder."""

import math
from typing import Any, Dict, List
import pandas as pd
from .algorithms import (
    binary_search_below_frequency,
    find_degenerate_groups,
    merge_sort_modes,
)
from .generator import generate_valid_modes
from .models import (
    FREE_SPACE_IMPEDANCE,
    SPEED_OF_LIGHT,
    PropagationRecord,
    WaveguideConfig,
    WaveguideMode,
)


def compute_propagation_record(
    mode: WaveguideMode, frequency_ghz: float, epsilon_r: float, rank: int
) -> PropagationRecord:
    """Calculate beta, vp, vg, Z_TE, Z_TM, lambda_g (or alpha if Evanescent)."""
    sqrt_eps = math.sqrt(epsilon_r)
    v0 = SPEED_OF_LIGHT / sqrt_eps
    eta = FREE_SPACE_IMPEDANCE / sqrt_eps
    f_hz = frequency_ghz * 1e9
    fc_hz = mode.cutoff_ghz * 1e9

    if frequency_ghz > mode.cutoff_ghz + 1e-12:
        ratio = mode.cutoff_ghz / frequency_ghz
        radicand = math.sqrt(1.0 - ratio * ratio)
        k = (2.0 * math.pi * f_hz * sqrt_eps) / SPEED_OF_LIGHT

        beta = k * radicand
        vp = v0 / radicand
        vg = v0 * radicand
        lambda_g_mm = ((2.0 * math.pi) / beta) * 1e3
        z_te = eta / radicand if mode.family == "TE" else None
        z_tm = eta * radicand if mode.family == "TM" else None

        return PropagationRecord(
            rank=rank,
            name=mode.name,
            family=mode.family,
            m=mode.m,
            n=mode.n,
            cutoff_ghz=mode.cutoff_ghz,
            kc_rad_per_m=mode.kc_rad_per_m,
            status="Propagating",
            phase_constant_rad_per_m=beta,
            attenuation_constant_np_per_m=None,
            phase_velocity_mps=vp,
            phase_velocity_ratio=vp / SPEED_OF_LIGHT,
            group_velocity_mps=vg,
            group_velocity_ratio=vg / SPEED_OF_LIGHT,
            guide_wavelength_mm=lambda_g_mm,
            te_wave_impedance_ohms=z_te,
            tm_wave_impedance_ohms=z_tm,
        )

    ratio_inv = min(1.0, f_hz / fc_hz)
    alpha = (
        (2.0 * math.pi * fc_hz * sqrt_eps) / SPEED_OF_LIGHT
    ) * math.sqrt(max(0.0, 1.0 - ratio_inv * ratio_inv))

    return PropagationRecord(
        rank=rank,
        name=mode.name,
        family=mode.family,
        m=mode.m,
        n=mode.n,
        cutoff_ghz=mode.cutoff_ghz,
        kc_rad_per_m=mode.kc_rad_per_m,
        status="Evanescent",
        phase_constant_rad_per_m=None,
        attenuation_constant_np_per_m=alpha,
        phase_velocity_mps=None,
        phase_velocity_ratio=None,
        group_velocity_mps=None,
        group_velocity_ratio=None,
        guide_wavelength_mm=None,
        te_wave_impedance_ohms=None,
        tm_wave_impedance_ohms=None,
    )


def analyze_waveguide(config: WaveguideConfig) -> Dict[str, Any]:
    """Run complete Tasks A, B, and C waveguide analysis pipeline."""
    raw_modes = generate_valid_modes(config)
    sorted_modes, merge_comparisons = merge_sort_modes(raw_modes)

    records: List[PropagationRecord] = [
        compute_propagation_record(mode, config.frequency_ghz, config.epsilon_r, idx + 1)
        for idx, mode in enumerate(sorted_modes)
    ]

    min_fc = records[0].cutoff_ghz if records else 0.0
    dominant_modes = [r for r in records if abs(r.cutoff_ghz - min_fc) <= 1e-9]
    first_five = records[:5]
    degenerate_groups = find_degenerate_groups(records, config.degeneracy_tolerance_ghz)
    propagating_modes = binary_search_below_frequency(records, config.frequency_ghz)
    evanescent_modes = records[len(propagating_modes) :]

    highest_vp_modes: List[PropagationRecord] = []
    lowest_vg_modes: List[PropagationRecord] = []
    if propagating_modes:
        max_vp = max(r.phase_velocity_mps for r in propagating_modes if r.phase_velocity_mps)
        min_vg = min(r.group_velocity_mps for r in propagating_modes if r.group_velocity_mps)
        highest_vp_modes = [
            r
            for r in propagating_modes
            if r.phase_velocity_mps and abs(r.phase_velocity_mps - max_vp) / max_vp <= 1e-9
        ]
        lowest_vg_modes = [
            r
            for r in propagating_modes
            if r.group_velocity_mps and abs(r.group_velocity_mps - min_vg) / min_vg <= 1e-9
        ]

    return {
        "config": config,
        "records": records,
        "dominant_modes": dominant_modes,
        "first_five": first_five,
        "degenerate_groups": degenerate_groups,
        "propagating_modes": propagating_modes,
        "evanescent_modes": evanescent_modes,
        "highest_vp_modes": highest_vp_modes,
        "lowest_vg_modes": lowest_vg_modes,
        "merge_comparisons": merge_comparisons,
    }


def build_dataframe(records: List[PropagationRecord]) -> pd.DataFrame:
    """Convert structured PropagationRecord list into a clean Pandas DataFrame."""
    return pd.DataFrame(
        [
            {
                "Rank": r.rank,
                "Mode": r.name,
                "Family": r.family,
                "m": r.m,
                "n": r.n,
                "Cutoff_GHz": round(r.cutoff_ghz, 5),
                "Status": r.status,
                "Beta_rad_m": round(r.phase_constant_rad_per_m, 3)
                if r.phase_constant_rad_per_m is not None
                else None,
                "vp_m_s": r.phase_velocity_mps,
                "vp_over_c": round(r.phase_velocity_ratio, 4)
                if r.phase_velocity_ratio is not None
                else None,
                "vg_m_s": r.group_velocity_mps,
                "vg_over_c": round(r.group_velocity_ratio, 4)
                if r.group_velocity_ratio is not None
                else None,
                "Z_TE_Ohms": round(r.te_wave_impedance_ohms, 2)
                if r.te_wave_impedance_ohms is not None
                else None,
                "Z_TM_Ohms": round(r.tm_wave_impedance_ohms, 2)
                if r.tm_wave_impedance_ohms is not None
                else None,
                "Alpha_Np_m": round(r.attenuation_constant_np_per_m, 3)
                if r.attenuation_constant_np_per_m is not None
                else None,
            }
            for r in records
        ]
    )

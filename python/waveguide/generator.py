"""Task A: Waveguide geometry validation and deduplicated TE/TM mode generation."""

import math
from typing import List, Set, Tuple
from .models import SPEED_OF_LIGHT, WaveguideConfig, WaveguideMode


def validate_config(config: WaveguideConfig) -> None:
    """Validate physical waveguide parameters before mode generation."""
    if config.a_mm <= 0 or config.b_mm <= 0:
        raise ValueError("Waveguide dimensions a and b must be positive (mm).")
    if config.frequency_ghz <= 0:
        raise ValueError("Operating frequency f must be positive (GHz).")
    if config.m_max < 0 or config.n_max < 0 or (config.m_max == 0 and config.n_max == 0):
        raise ValueError("Mode bounds m_max, n_max must be non-negative with at least one >= 1.")
    if config.epsilon_r < 1.0:
        raise ValueError("Relative permittivity epsilon_r must be >= 1.0.")


def format_mode_name(family: str, m: int, n: int) -> str:
    """Format canonical mode identifier (e.g., TE10, TE20, TE01, TM11)."""
    if m >= 10 or n >= 10:
        return f"{family}{m},{n}"
    return f"{family}{m}{n}"


def compute_cutoff(
    a_mm: float, b_mm: float, m: int, n: int, epsilon_r: float = 1.0
) -> Tuple[float, float]:
    """Compute cutoff frequency fc (GHz) and cutoff wavenumber kc (rad/m)."""
    a_m = a_mm * 1e-3
    b_m = b_mm * 1e-3
    radial = math.hypot(m / a_m, n / b_m)
    kc = math.pi * radial
    fc_ghz = ((SPEED_OF_LIGHT / (2.0 * math.sqrt(epsilon_r))) * radial) / 1e9
    return fc_ghz, kc


def generate_valid_modes(config: WaveguideConfig) -> List[WaveguideMode]:
    """
    Generate all valid TE and TM modes within [0..m_max] x [0..n_max].
      - TE_mn: valid for (m, n) != (0, 0)
      - TM_mn: valid for m >= 1 and n >= 1
    Uses a hash set to strictly prevent duplicate mode entries.
    """
    validate_config(config)
    modes: List[WaveguideMode] = []
    seen_keys: Set[Tuple[str, int, int]] = set()

    for m in range(config.m_max + 1):
        for n in range(config.n_max + 1):
            # Valid TE modes
            if not (m == 0 and n == 0):
                key = ("TE", m, n)
                if key not in seen_keys:
                    seen_keys.add(key)
                    fc_ghz, kc = compute_cutoff(
                        config.a_mm, config.b_mm, m, n, config.epsilon_r
                    )
                    modes.append(
                        WaveguideMode(
                            name=format_mode_name("TE", m, n),
                            family="TE",
                            m=m,
                            n=n,
                            cutoff_ghz=fc_ghz,
                            kc_rad_per_m=kc,
                        )
                    )

            # Valid TM modes
            if m >= 1 and n >= 1:
                key = ("TM", m, n)
                if key not in seen_keys:
                    seen_keys.add(key)
                    fc_ghz, kc = compute_cutoff(
                        config.a_mm, config.b_mm, m, n, config.epsilon_r
                    )
                    modes.append(
                        WaveguideMode(
                            name=format_mode_name("TM", m, n),
                            family="TM",
                            m=m,
                            n=n,
                            cutoff_ghz=fc_ghz,
                            kc_rad_per_m=kc,
                        )
                    )

    return modes

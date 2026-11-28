"""Structured data records (dataclasses) for rectangular waveguide analysis."""

from dataclasses import dataclass
from typing import List, Optional

SPEED_OF_LIGHT: float = 2.99792458e8  # m/s
FREE_SPACE_IMPEDANCE: float = 376.730313668  # Ohms


@dataclass(frozen=True)
class WaveguideConfig:
    """Geometry and excitation parameters for a rectangular waveguide."""

    a_mm: float
    b_mm: float
    frequency_ghz: float
    m_max: int
    n_max: int
    epsilon_r: float = 1.0
    degeneracy_tolerance_ghz: float = 0.05


@dataclass(frozen=True)
class WaveguideMode:
    """Immutable record representing a single valid TE or TM waveguide mode."""

    name: str
    family: str  # "TE" or "TM"
    m: int
    n: int
    cutoff_ghz: float
    kc_rad_per_m: float


@dataclass(frozen=True)
class PropagationRecord:
    """Structured record storing mode cutoff and propagation parameters at f_op."""

    rank: int
    name: str
    family: str
    m: int
    n: int
    cutoff_ghz: float
    kc_rad_per_m: float
    status: str  # "Propagating" or "Evanescent"
    phase_constant_rad_per_m: Optional[float]
    attenuation_constant_np_per_m: Optional[float]
    phase_velocity_mps: Optional[float]
    phase_velocity_ratio: Optional[float]
    group_velocity_mps: Optional[float]
    group_velocity_ratio: Optional[float]
    guide_wavelength_mm: Optional[float]
    te_wave_impedance_ohms: Optional[float]
    tm_wave_impedance_ohms: Optional[float]


@dataclass(frozen=True)
class DegenerateGroup:
    """Cluster of modes with identical or nearly identical cutoff frequencies."""

    cutoff_mean_ghz: float
    spread_ghz: float
    is_exact: bool
    modes: List[PropagationRecord]

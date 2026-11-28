"""Data analysis and publication-grade visualization using NumPy, Pandas, Matplotlib, and Seaborn."""

from pathlib import Path
from typing import List
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from .models import FREE_SPACE_IMPEDANCE, SPEED_OF_LIGHT, PropagationRecord, WaveguideConfig


def configure_plot_style() -> None:
    """Apply clean scientific lab aesthetics across all generated figures."""
    sns.set_theme(style="whitegrid", context="notebook")
    plt.rcParams.update(
        {
            "figure.facecolor": "#FFFFFF",
            "axes.facecolor": "#FFFFFF",
            "axes.edgecolor": "#CBD5E1",
            "grid.color": "#E2E8F0",
            "font.family": "sans-serif",
            "axes.titlesize": 12,
            "axes.labelsize": 10,
        }
    )


def generate_analysis_plots(
    config: WaveguideConfig,
    df: pd.DataFrame,
    records: List[PropagationRecord],
    output_dir: Path,
) -> List[Path]:
    """Generate and save 4 diagnostic microwave engineering plots using Seaborn & Matplotlib."""
    configure_plot_style()
    output_dir.mkdir(parents=True, exist_ok=True)
    saved_paths: List[Path] = []

    # 1. Cutoff Frequency Spectrum (Top 15 Modes) with Operating Frequency Line
    top_df = df.head(min(15, len(df)))
    fig, ax = plt.subplots(figsize=(10, 5.5))
    palette = {"Propagating": "#1D4ED8", "Evanescent": "#94A3B8"}
    sns.barplot(
        data=top_df,
        x="Mode",
        y="Cutoff_GHz",
        hue="Status",
        palette=palette,
        dodge=False,
        ax=ax,
    )
    ax.axhline(
        config.frequency_ghz,
        color="#DC2626",
        linestyle="--",
        linewidth=1.8,
        label=f"Operating Frequency f = {config.frequency_ghz:.2f} GHz",
    )
    ax.set_title(
        f"Rectangular Waveguide Cutoff Spectrum ({config.a_mm} × {config.b_mm} mm)"
    )
    ax.set_xlabel("Waveguide Mode (Sorted Ascending by Cutoff Frequency)")
    ax.set_ylabel("Cutoff Frequency fc (GHz)")
    ax.tick_params(axis="x", rotation=35)
    ax.legend(frameon=True)
    fig.tight_layout()
    p1 = output_dir / "01_cutoff_spectrum.png"
    fig.savefig(p1, dpi=180)
    plt.close(fig)
    saved_paths.append(p1)

    # 2. Dispersion Curves: Phase Constant (beta) & Velocities (vp/c, vg/c) vs Frequency
    top_modes = records[: min(6, len(records))]
    f_max_plot = max(config.frequency_ghz * 1.4, top_modes[-1].cutoff_ghz * 1.35)
    f_grid = np.linspace(0.5, f_max_plot, 600)
    sqrt_eps = np.sqrt(config.epsilon_r)

    fig, (ax_beta, ax_vel) = plt.subplots(1, 2, figsize=(13, 5))
    colors = sns.color_palette("tab10", len(top_modes))

    for idx, mode in enumerate(top_modes):
        mask = f_grid > mode.cutoff_ghz
        f_prop = f_grid[mask]
        if len(f_prop) == 0:
            continue
        rad = np.sqrt(1.0 - (mode.cutoff_ghz / f_prop) ** 2)
        beta = (2.0 * np.pi * f_prop * 1e9 * sqrt_eps / SPEED_OF_LIGHT) * rad
        vp_c = (1.0 / sqrt_eps) / rad
        vg_c = (1.0 / sqrt_eps) * rad

        ls = "-" if mode.family == "TE" else "--"
        ax_beta.plot(f_prop, beta, linestyle=ls, color=colors[idx], linewidth=1.8, label=mode.name)
        ax_vel.plot(f_prop, np.clip(vp_c, 0, 5.0), linestyle="-", color=colors[idx], linewidth=1.6, label=f"{mode.name} vp/c")
        ax_vel.plot(f_prop, vg_c, linestyle=":", color=colors[idx], linewidth=1.6)

    ax_beta.axvline(config.frequency_ghz, color="#DC2626", linestyle="--", linewidth=1.2)
    ax_beta.set_title("Phase Constant β(f) Dispersion Curves")
    ax_beta.set_xlabel("Frequency f (GHz)")
    ax_beta.set_ylabel("Phase Constant β (rad/m)")
    ax_beta.legend(fontsize=8)

    ax_vel.axvline(config.frequency_ghz, color="#DC2626", linestyle="--", linewidth=1.2)
    ax_vel.axhline(1.0 / sqrt_eps, color="#334155", linestyle="-.", linewidth=1.0, label="c / √εr")
    ax_vel.set_ylim(0, 4.5)
    ax_vel.set_title("Normalized Phase (solid) & Group (dotted) Velocity")
    ax_vel.set_xlabel("Frequency f (GHz)")
    ax_vel.set_ylabel("Velocity / c")
    ax_vel.legend(fontsize=8)

    fig.tight_layout()
    p2 = output_dir / "02_dispersion_velocities.png"
    fig.savefig(p2, dpi=180)
    plt.close(fig)
    saved_paths.append(p2)

    # 3. TE and TM Wave Impedance Curves vs Frequency
    fig, ax = plt.subplots(figsize=(9.5, 5))
    eta = FREE_SPACE_IMPEDANCE / sqrt_eps
    seen_cutoffs = set()
    for mode in top_modes:
        key = (mode.family, round(mode.cutoff_ghz, 4))
        if key in seen_cutoffs:
            continue
        seen_cutoffs.add(key)
        f_prop = f_grid[f_grid > mode.cutoff_ghz * 1.01]
        if len(f_prop) == 0:
            continue
        rad = np.sqrt(1.0 - (mode.cutoff_ghz / f_prop) ** 2)
        if mode.family == "TE":
            z_vals = np.clip(eta / rad, 0, 1400)
            ax.plot(f_prop, z_vals, linewidth=1.8, label=f"{mode.name} (Z_TE)")
        else:
            z_vals = eta * rad
            ax.plot(f_prop, z_vals, linestyle="--", linewidth=1.8, label=f"{mode.name} (Z_TM)")

    ax.axhline(eta, color="#0F172A", linestyle=":", linewidth=1.2, label=f"Intrinsic η = {eta:.1f} Ω")
    ax.axvline(config.frequency_ghz, color="#DC2626", linestyle="--", linewidth=1.2, label=f"f = {config.frequency_ghz:.2f} GHz")
    ax.set_ylim(0, 1200)
    ax.set_title("TE & TM Wave Impedance vs Frequency")
    ax.set_xlabel("Frequency f (GHz)")
    ax.set_ylabel("Wave Impedance Z (Ω)")
    ax.legend(fontsize=8)
    fig.tight_layout()
    p3 = output_dir / "03_wave_impedance.png"
    fig.savefig(p3, dpi=180)
    plt.close(fig)
    saved_paths.append(p3)

    # 4. 2D Cross-Section Transverse Electric Field Magnitude |E_t(x, y)| for Dominant Mode
    dom = records[0]
    x = np.linspace(0, config.a_mm, 140)
    y = np.linspace(0, config.b_mm, 90)
    X, Y = np.meshgrid(x, y)
    kx = dom.m * np.pi / config.a_mm
    ky = dom.n * np.pi / config.b_mm
    if dom.family == "TE":
        ex = ky * np.cos(kx * X) * np.sin(ky * Y)
        ey = -kx * np.sin(kx * X) * np.cos(ky * Y)
    else:
        ex = kx * np.cos(kx * X) * np.sin(ky * Y)
        ey = ky * np.sin(kx * X) * np.cos(ky * Y)
    e_mag = np.hypot(ex, ey)
    if np.max(e_mag) > 0:
        e_mag = e_mag / np.max(e_mag)

    fig, ax = plt.subplots(figsize=(8, 4.5))
    im = ax.imshow(
        e_mag,
        extent=[0, config.a_mm, 0, config.b_mm],
        origin="lower",
        cmap="viridis",
        aspect="equal",
    )
    cbar = fig.colorbar(im, ax=ax)
    cbar.set_label("Normalized |E_t(x, y)|")
    ax.set_title(
        f"Dominant Mode {dom.name} Cross-Section Electric Field Distribution (fc = {dom.cutoff_ghz:.3f} GHz)"
    )
    ax.set_xlabel("Broad Dimension x (mm)")
    ax.set_ylabel("Narrow Dimension y (mm)")
    fig.tight_layout()
    p4 = output_dir / "04_dominant_mode_field.png"
    fig.savefig(p4, dpi=180)
    plt.close(fig)
    saved_paths.append(p4)

    return saved_paths

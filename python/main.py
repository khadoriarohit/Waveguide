#!/usr/bin/env python3
"""
IIIT Kota — B.Tech. (ECE), Semester V — ECT 307 (Microwave Engineering)
Main Python Driver for Rectangular Waveguide Propagation Analysis.

Usage:
    python main.py --a 22.86 --b 10.16 --f 18.0 --m-max 4 --n-max 4 --search TM11 --range 10 20
    python main.py --interactive
"""

import argparse
from pathlib import Path
import pandas as pd

from waveguide.models import WaveguideConfig
from waveguide.propagation import analyze_waveguide, build_dataframe
from waveguide.algorithms import (
    binary_search_below_frequency,
    binary_search_cutoff_range,
    search_mode_by_name,
)
from waveguide.visualizer import generate_analysis_plots


def parse_arguments() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Rectangular Waveguide TE/TM Mode & Propagation Characteristics Analyzer (ECT 307)"
    )
    parser.add_argument("--a", type=float, default=22.86, help="Broad wall dimension a in mm (default WR-90: 22.86)")
    parser.add_argument("--b", type=float, default=10.16, help="Narrow wall dimension b in mm (default WR-90: 10.16)")
    parser.add_argument("--f", type=float, default=18.0, help="Operating frequency f in GHz (default: 18.0)")
    parser.add_argument("--m-max", type=int, default=4, help="Maximum mode index m_max (default: 4)")
    parser.add_argument("--n-max", type=int, default=4, help="Maximum mode index n_max (default: 4)")
    parser.add_argument("--eps-r", type=float, default=1.0, help="Dielectric relative permittivity (default: 1.0)")
    parser.add_argument("--tol", type=float, default=0.05, help="Degeneracy tolerance in GHz (default: 0.05)")
    parser.add_argument("--search", type=str, default="TM11", help="Specific mode to search (e.g., TE10, TM11)")
    parser.add_argument("--below", type=float, default=None, help="Cutoff threshold frequency in GHz (default: operating f)")
    parser.add_argument("--range", type=float, nargs=2, default=[10.0, 20.0], metavar=("F_MIN", "F_MAX"), help="Cutoff range [f_min, f_max] in GHz")
    parser.add_argument("--interactive", action="store_true", help="Prompt interactively for waveguide parameters")
    parser.add_argument("--output-dir", type=str, default="output", help="Directory for exported CSV and Seaborn/Matplotlib plots")
    parser.add_argument("--no-plots", action="store_true", help="Skip generating PNG plots")
    return parser.parse_args()


def get_config_from_cli(args: argparse.Namespace) -> WaveguideConfig:
    if args.interactive:
        print("=== Rectangular Waveguide Analyzer — Interactive Input ===")
        a = float(input("Broad dimension a (mm) [22.86]: ") or 22.86)
        b = float(input("Narrow dimension b (mm) [10.16]: ") or 10.16)
        f = float(input("Operating frequency f (GHz) [18.0]: ") or 18.0)
        m_max = int(input("Maximum mode index m_max [4]: ") or 4)
        n_max = int(input("Maximum mode index n_max [4]: ") or 4)
        eps_r = float(input("Dielectric relative permittivity eps_r [1.0]: ") or 1.0)
        return WaveguideConfig(
            a_mm=a, b_mm=b, frequency_ghz=f, m_max=m_max, n_max=n_max, epsilon_r=eps_r
        )
    return WaveguideConfig(
        a_mm=args.a,
        b_mm=args.b,
        frequency_ghz=args.f,
        m_max=args.m_max,
        n_max=args.n_max,
        epsilon_r=args.eps_r,
        degeneracy_tolerance_ghz=args.tol,
    )


def main() -> None:
    args = parse_arguments()
    config = get_config_from_cli(args)
    result = analyze_waveguide(config)
    records = result["records"]
    df = build_dataframe(records)

    print("\n" + "=" * 86)
    print("  RECTANGULAR WAVEGUIDE PROPAGATION ANALYSIS — IIIT KOTA (ECT 307)")
    print("=" * 86)
    print(
        f"Geometry: a = {config.a_mm} mm, b = {config.b_mm} mm | "
        f"f_op = {config.frequency_ghz} GHz | eps_r = {config.epsilon_r} | "
        f"Bounds: m <= {config.m_max}, n <= {config.n_max}"
    )

    # Task A Summary
    te_names = [r.name for r in records if r.family == "TE"]
    tm_names = [r.name for r in records if r.family == "TM"]
    print(f"\n[Task A] Generated {len(records)} unique valid modes ({len(te_names)} TE, {len(tm_names)} TM)")
    print(f"  TE modes: {', '.join(te_names)}")
    print(f"  TM modes: {', '.join(tm_names)}")

    # Task B Summary
    dom_names = ", ".join(m.name for m in result["dominant_modes"])
    dom_fc = result["dominant_modes"][0].cutoff_ghz if result["dominant_modes"] else 0.0
    print(f"\n[Task B] Dominant Mode: {dom_names} (fc = {dom_fc:.4f} GHz)")
    print(
        f"  Sorting Algorithm: Merge Sort — Time Complexity O(N log N) worst/avg/best, "
        f"Space O(N), Stable | Comparisons executed: {result['merge_comparisons']}"
    )
    print("  First 5 Modes (Ascending Cutoff Frequency):")
    for m in result["first_five"]:
        print(f"    #{m.rank}: {m.name:<6} fc = {m.cutoff_ghz:8.4f} GHz  [{m.status}]")

    print(f"\n  Degenerate / Nearly Identical Cutoff Groups (tolerance = {config.degeneracy_tolerance_ghz} GHz):")
    if result["degenerate_groups"]:
        for grp in result["degenerate_groups"][:8]:
            names = ", ".join(m.name for m in grp.modes)
            kind = "Exact" if grp.is_exact else f"Near (delta={grp.spread_ghz:.4f} GHz)"
            print(f"    fc ~ {grp.cutoff_mean_ghz:8.4f} GHz | {names} ({kind})")
    else:
        print("    None within specified tolerance.")

    # Task C Summary
    print(
        f"\n[Task C] Propagation Characteristics at f = {config.frequency_ghz:.3f} GHz:"
    )
    print(
        f"  Total Propagating Modes: {len(result['propagating_modes'])} | "
        f"Evanescent Modes: {len(result['evanescent_modes'])}"
    )
    if result["highest_vp_modes"]:
        hp_names = ", ".join(m.name for m in result["highest_vp_modes"])
        hp_val = result["highest_vp_modes"][0].phase_velocity_mps
        lg_names = ", ".join(m.name for m in result["lowest_vg_modes"])
        lg_val = result["lowest_vg_modes"][0].group_velocity_mps
        print(f"  Highest Phase Velocity (vp): {hp_names} ({hp_val:.4e} m/s)")
        print(f"  Lowest Group Velocity  (vg): {lg_names} ({lg_val:.4e} m/s)")
    else:
        print("  No modes propagate at this operating frequency (all modes Evanescent).")

    # Full Table via Pandas
    print("\n[Task E] Sorted Mode Table (Ascending Cutoff Frequency):")
    pd.set_option("display.max_columns", None)
    pd.set_option("display.width", 140)
    print(df.to_string(index=False))

    # Task D Searches
    print("\n[Task D] Search & Filtering Queries:")
    found = search_mode_by_name(records, args.search)
    if found:
        print(
            f"  1. Mode Lookup '{args.search}' -> Found {found.name}: "
            f"fc = {found.cutoff_ghz:.4f} GHz, Status = {found.status}"
        )
    else:
        print(f"  1. Mode Lookup '{args.search}' -> Not found within current index bounds.")

    threshold = args.below if args.below is not None else config.frequency_ghz
    below_modes = binary_search_below_frequency(records, threshold)
    print(
        f"  2. Binary Search (fc < {threshold:.2f} GHz) -> {len(below_modes)} modes: "
        f"{', '.join(m.name for m in below_modes) or 'None'}"
    )

    f_min, f_max = args.range
    in_range = binary_search_cutoff_range(records, f_min, f_max)
    print(
        f"  3. Range Binary Search ({f_min:.2f} <= fc <= {f_max:.2f} GHz) -> {len(in_range)} modes: "
        f"{', '.join(m.name for m in in_range) or 'None'}"
    )

    # Export CSV & Seaborn/Matplotlib Plots
    out_dir = Path(args.output_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    csv_path = out_dir / "waveguide_modes_analysis.csv"
    df.to_csv(csv_path, index=False)
    print(f"\nExported CSV table to: {csv_path}")

    if not args.no_plots:
        plot_paths = generate_analysis_plots(config, df, records, out_dir)
        print("Generated Matplotlib/Seaborn figures:")
        for p in plot_paths:
            print(f"  - {p}")


if __name__ == "__main__":
    main()

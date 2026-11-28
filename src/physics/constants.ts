import { WaveguideConfig, WaveguidePreset } from './types';

/** Speed of light in vacuum (m/s) */
export const SPEED_OF_LIGHT = 2.99792458e8;

/** Free-space intrinsic impedance eta_0 = sqrt(mu_0 / eps_0) in Ohms */
export const FREE_SPACE_IMPEDANCE = 376.730313668;

/** Standard EIA rectangular waveguide presets */
export const WAVEGUIDE_PRESETS: WaveguidePreset[] = [
  {
    id: 'wr90',
    label: 'WR-90',
    band: 'X-Band (8.2–12.4 GHz)',
    description: 'Standard X-band waveguide (a = 22.86 mm, b = 10.16 mm)',
    aMm: 22.86,
    bMm: 10.16,
    recommendedFreqGhz: 10.0,
  },
  {
    id: 'wr90-overmoded',
    label: 'WR-90 Multi-Mode',
    band: 'X-Band Overmoded (18.0 GHz)',
    description: 'WR-90 driven above higher-order cutoffs to inspect multi-mode propagation',
    aMm: 22.86,
    bMm: 10.16,
    recommendedFreqGhz: 18.0,
  },
  {
    id: 'wr62',
    label: 'WR-62',
    band: 'Ku-Band (12.4–18.0 GHz)',
    description: 'Satellite Ku-band waveguide (a = 15.799 mm, b = 7.899 mm)',
    aMm: 15.799,
    bMm: 7.899,
    recommendedFreqGhz: 15.0,
  },
  {
    id: 'wr42',
    label: 'WR-42',
    band: 'K-Band (18.0–26.5 GHz)',
    description: 'K-band radar waveguide (a = 10.668 mm, b = 4.318 mm)',
    aMm: 10.668,
    bMm: 4.318,
    recommendedFreqGhz: 24.0,
  },
  {
    id: 'wr137',
    label: 'WR-137',
    band: 'C-Band (5.85–8.2 GHz)',
    description: 'C-band waveguide (a = 34.849 mm, b = 15.799 mm)',
    aMm: 34.849,
    bMm: 15.799,
    recommendedFreqGhz: 7.0,
  },
  {
    id: 'square20',
    label: 'Square 20×20',
    band: 'Degenerate Case (a = b)',
    description: 'Square cross-section illustrating exact TE10/TE01 and TE20/TE02 degeneracy',
    aMm: 20.0,
    bMm: 20.0,
    recommendedFreqGhz: 14.0,
  },
];

export const DEFAULT_WAVEGUIDE_CONFIG: WaveguideConfig = {
  aMm: 22.86,
  bMm: 10.16,
  frequencyGhz: 18.0,
  mMax: 4,
  nMax: 4,
  epsilonR: 1.0,
  degeneracyToleranceGhz: 0.05,
};

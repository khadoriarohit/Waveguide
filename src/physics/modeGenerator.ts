import { SPEED_OF_LIGHT } from './constants';
import { ValidationResult, WaveguideConfig, WaveguideMode } from './types';

/**
 * Validates rectangular waveguide inputs strictly without silently substituting fallbacks.
 */
export function validateWaveguideConfig(config: WaveguideConfig): ValidationResult {
  const errors: string[] = [];

  if (!Number.isFinite(config.aMm) || config.aMm <= 0) {
    errors.push('Broad dimension a must be a positive number (mm).');
  }
  if (!Number.isFinite(config.bMm) || config.bMm <= 0) {
    errors.push('Narrow dimension b must be a positive number (mm).');
  }
  if (!Number.isFinite(config.frequencyGhz) || config.frequencyGhz <= 0) {
    errors.push('Operating frequency f must be greater than 0 GHz.');
  }
  if (!Number.isInteger(config.mMax) || config.mMax < 0 || config.mMax > 15) {
    errors.push('Maximum index m_max must be an integer between 0 and 15.');
  }
  if (!Number.isInteger(config.nMax) || config.nMax < 0 || config.nMax > 15) {
    errors.push('Maximum index n_max must be an integer between 0 and 15.');
  }
  if (Number.isInteger(config.mMax) && Number.isInteger(config.nMax) && config.mMax === 0 && config.nMax === 0) {
    errors.push('At least one of m_max or n_max must be >= 1 to generate valid modes.');
  }
  if (!Number.isFinite(config.epsilonR) || config.epsilonR < 1.0) {
    errors.push('Relative permittivity εr must be >= 1.0.');
  }
  if (!Number.isFinite(config.degeneracyToleranceGhz) || config.degeneracyToleranceGhz < 0) {
    errors.push('Degeneracy tolerance Δfc must be >= 0 GHz.');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Formats a mode label consistently (e.g., TE10, TE20, TE01, TM11).
 * For double-digit indices (>= 10), uses comma separation (e.g., TE10,1) to remain unambiguous.
 */
export function formatModeName(family: 'TE' | 'TM', m: number, n: number): string {
  if (m >= 10 || n >= 10) {
    return `${family}${m},${n}`;
  }
  return `${family}${m}${n}`;
}

/**
 * Calculates cutoff wavenumber kc (rad/m) and cutoff frequency fc (GHz) for mode (m, n).
 * kc = sqrt((m*pi/a)^2 + (n*pi/b)^2)
 * fc = (c / (2 * sqrt(eps_r))) * sqrt((m/a)^2 + (n/b)^2)
 */
export function computeCutoff(
  aMm: number,
  bMm: number,
  m: number,
  n: number,
  epsilonR: number = 1.0
): { cutoffGhz: number; kcRadPerM: number } {
  const aMeters = aMm * 1e-3;
  const bMeters = bMm * 1e-3;
  const termM = m / aMeters;
  const termN = n / bMeters;
  const radial = Math.sqrt(termM * termM + termN * termN);

  const kcRadPerM = Math.PI * radial;
  const cutoffHz = (SPEED_OF_LIGHT / (2 * Math.sqrt(epsilonR))) * radial;
  const cutoffGhz = cutoffHz / 1e9;

  return { cutoffGhz, kcRadPerM };
}

/**
 * Generates all valid TE and TM modes within [0..mMax] x [0..nMax].
 * - TE_mn: valid for all m >= 0, n >= 0 except (m = 0, n = 0).
 * - TM_mn: valid for all m >= 1, n >= 1 (otherwise Ez vanishes identically).
 * Uses a Set<string> guard to guarantee zero duplicate mode records.
 */
export function generateValidModes(config: WaveguideConfig): WaveguideMode[] {
  const modes: WaveguideMode[] = [];
  const seenKeys = new Set<string>();

  for (let m = 0; m <= config.mMax; m++) {
    for (let n = 0; n <= config.nMax; n++) {
      // TE modes: (m, n) != (0, 0)
      if (!(m === 0 && n === 0)) {
        const teKey = `TE-${m}-${n}`;
        if (!seenKeys.has(teKey)) {
          seenKeys.add(teKey);
          const { cutoffGhz, kcRadPerM } = computeCutoff(
            config.aMm,
            config.bMm,
            m,
            n,
            config.epsilonR
          );
          modes.push({
            name: formatModeName('TE', m, n),
            family: 'TE',
            m,
            n,
            cutoffGhz,
            kcRadPerM,
          });
        }
      }

      // TM modes: m >= 1 and n >= 1
      if (m >= 1 && n >= 1) {
        const tmKey = `TM-${m}-${n}`;
        if (!seenKeys.has(tmKey)) {
          seenKeys.add(tmKey);
          const { cutoffGhz, kcRadPerM } = computeCutoff(
            config.aMm,
            config.bMm,
            m,
            n,
            config.epsilonR
          );
          modes.push({
            name: formatModeName('TM', m, n),
            family: 'TM',
            m,
            n,
            cutoffGhz,
            kcRadPerM,
          });
        }
      }
    }
  }

  return modes;
}

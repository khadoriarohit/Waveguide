import {
  findDegenerateModeGroups,
  findModesBelowFrequency,
  sortModes,
} from './algorithms';
import { FREE_SPACE_IMPEDANCE, SPEED_OF_LIGHT } from './constants';
import { generateValidModes } from './modeGenerator';
import {
  ModePropagationRecord,
  SortAlgorithmId,
  WaveguideAnalysisResult,
  WaveguideConfig,
  WaveguideMode,
} from './types';

/**
 * Calculates propagation characteristics for a single waveguide mode at operating frequency f (GHz).
 *
 * Propagating (f > fc):
 *   R = sqrt(1 - (fc / f)^2)
 *   beta = (2 * pi * f * sqrt(eps_r) / c) * R
 *   vp = v0 / R, where v0 = c / sqrt(eps_r)
 *   vg = v0 * R
 *   Z_TE = eta / R, where eta = eta_0 / sqrt(eps_r)
 *   Z_TM = eta * R
 *   lambda_g = 2 * pi / beta
 *
 * Evanescent (f <= fc):
 *   alpha = (2 * pi * fc * sqrt(eps_r) / c) * sqrt(1 - (f / fc)^2)
 *   beta, vp, vg, Z_TE, Z_TM -> null (displayed as Evanescent / —)
 */
export function calculateModePropagation(
  mode: WaveguideMode,
  frequencyGhz: number,
  epsilonR: number,
  rank: number
): ModePropagationRecord {
  const sqrtEps = Math.sqrt(epsilonR);
  const v0 = SPEED_OF_LIGHT / sqrtEps;
  const eta = FREE_SPACE_IMPEDANCE / sqrtEps;
  const freqHz = frequencyGhz * 1e9;
  const fcHz = mode.cutoffGhz * 1e9;

  // Strictly propagating when f > fc (with tiny floating-point guard)
  if (frequencyGhz > mode.cutoffGhz + 1e-12) {
    const ratio = mode.cutoffGhz / frequencyGhz;
    const radicand = Math.sqrt(1 - ratio * ratio);
    const k = (2 * Math.PI * freqHz * sqrtEps) / SPEED_OF_LIGHT;

    const phaseConstantRadPerM = k * radicand;
    const phaseVelocityMps = v0 / radicand;
    const groupVelocityMps = v0 * radicand;
    const guideWavelengthMm = ((2 * Math.PI) / phaseConstantRadPerM) * 1e3;

    const teWaveImpedanceOhms = mode.family === 'TE' ? eta / radicand : null;
    const tmWaveImpedanceOhms = mode.family === 'TM' ? eta * radicand : null;
    const waveImpedanceOhms = mode.family === 'TE' ? teWaveImpedanceOhms : tmWaveImpedanceOhms;

    return {
      ...mode,
      rank,
      status: 'Propagating',
      phaseConstantRadPerM,
      attenuationConstantNpPerM: null,
      phaseVelocityMps,
      phaseVelocityRatio: phaseVelocityMps / SPEED_OF_LIGHT,
      groupVelocityMps,
      groupVelocityRatio: groupVelocityMps / SPEED_OF_LIGHT,
      guideWavelengthMm,
      teWaveImpedanceOhms,
      tmWaveImpedanceOhms,
      waveImpedanceOhms,
    };
  }

  // Evanescent mode (f <= fc)
  const ratioInv = Math.min(1, freqHz / fcHz);
  const alpha =
    ((2 * Math.PI * fcHz * sqrtEps) / SPEED_OF_LIGHT) *
    Math.sqrt(Math.max(0, 1 - ratioInv * ratioInv));

  return {
    ...mode,
    rank,
    status: 'Evanescent',
    phaseConstantRadPerM: null,
    attenuationConstantNpPerM: alpha,
    phaseVelocityMps: null,
    phaseVelocityRatio: null,
    groupVelocityMps: null,
    groupVelocityRatio: null,
    guideWavelengthMm: null,
    teWaveImpedanceOhms: null,
    tmWaveImpedanceOhms: null,
    waveImpedanceOhms: null,
  };
}

/**
 * End-to-end rectangular waveguide analysis pipeline covering Tasks A, B, C, and D.
 */
export function analyzeWaveguide(
  config: WaveguideConfig,
  sortAlgorithm: SortAlgorithmId = 'merge'
): WaveguideAnalysisResult {
  // Task A: Generate valid deduplicated TE and TM modes
  const rawModes = generateValidModes(config);

  // Task B: Sort modes in ascending order of cutoff frequency using explicit algorithm
  const { sorted: sortedBaseModes, metrics: sortMetrics } = sortModes(rawModes, sortAlgorithm);

  // Task C: Compute structured propagation records
  const allModesSorted: ModePropagationRecord[] = sortedBaseModes.map((mode, idx) =>
    calculateModePropagation(mode, config.frequencyGhz, config.epsilonR, idx + 1)
  );

  // Dominant mode(s): lowest cutoff frequency (handles a = b exact ties)
  const dominantModes: ModePropagationRecord[] = [];
  if (allModesSorted.length > 0) {
    const minCutoff = allModesSorted[0].cutoffGhz;
    for (const m of allModesSorted) {
      if (Math.abs(m.cutoffGhz - minCutoff) <= 1e-9) {
        dominantModes.push(m);
      } else {
        break;
      }
    }
  }

  // First five modes in ascending order of cutoff frequency
  const firstFiveModes = allModesSorted.slice(0, 5);

  // Degenerate / nearly identical cutoff frequency clusters
  const degenerateGroups = findDegenerateModeGroups(
    allModesSorted,
    config.degeneracyToleranceGhz
  );

  // Propagating modes via Binary Search on sorted cutoff array
  const { modes: propagatingModes } = findModesBelowFrequency(
    allModesSorted,
    config.frequencyGhz
  );
  const evanescentModes = allModesSorted.slice(propagatingModes.length);

  // Highest phase velocity & lowest group velocity among propagating modes
  let highestPhaseVelocityModes: ModePropagationRecord[] = [];
  let lowestGroupVelocityModes: ModePropagationRecord[] = [];

  if (propagatingModes.length > 0) {
    let maxVp = -Infinity;
    let minVg = Infinity;

    for (const m of propagatingModes) {
      if (m.phaseVelocityMps !== null && m.phaseVelocityMps > maxVp) {
        maxVp = m.phaseVelocityMps;
      }
      if (m.groupVelocityMps !== null && m.groupVelocityMps < minVg) {
        minVg = m.groupVelocityMps;
      }
    }

    highestPhaseVelocityModes = propagatingModes.filter(
      (m) =>
        m.phaseVelocityMps !== null &&
        Math.abs(m.phaseVelocityMps - maxVp) / maxVp <= 1e-9
    );
    lowestGroupVelocityModes = propagatingModes.filter(
      (m) =>
        m.groupVelocityMps !== null &&
        Math.abs(m.groupVelocityMps - minVg) / minVg <= 1e-9
    );
  }

  return {
    config,
    allModesSorted,
    dominantModes,
    firstFiveModes,
    degenerateGroups,
    propagatingModes,
    evanescentModes,
    propagatingCount: propagatingModes.length,
    evanescentCount: evanescentModes.length,
    totalModesCount: allModesSorted.length,
    highestPhaseVelocityModes,
    lowestGroupVelocityModes,
    sortMetrics,
  };
}

/**
 * Generates CSV content for exporting full sorted propagation records (also usable in Python/Pandas).
 */
export function exportAnalysisToCsv(result: WaveguideAnalysisResult): string {
  const headers = [
    'Rank',
    'Mode',
    'Family',
    'm',
    'n',
    'Cutoff_Frequency_GHz',
    'kc_rad_per_m',
    'Status',
    'Phase_Constant_beta_rad_per_m',
    'Attenuation_alpha_Np_per_m',
    'Phase_Velocity_vp_m_per_s',
    'vp_over_c',
    'Group_Velocity_vg_m_per_s',
    'vg_over_c',
    'Guide_Wavelength_mm',
    'TE_Wave_Impedance_Ohms',
    'TM_Wave_Impedance_Ohms',
  ];

  const rows = result.allModesSorted.map((m) => [
    m.rank,
    m.name,
    m.family,
    m.m,
    m.n,
    m.cutoffGhz.toFixed(6),
    m.kcRadPerM.toFixed(4),
    m.status,
    m.phaseConstantRadPerM !== null ? m.phaseConstantRadPerM.toFixed(4) : '',
    m.attenuationConstantNpPerM !== null ? m.attenuationConstantNpPerM.toFixed(4) : '',
    m.phaseVelocityMps !== null ? m.phaseVelocityMps.toExponential(6) : '',
    m.phaseVelocityRatio !== null ? m.phaseVelocityRatio.toFixed(5) : '',
    m.groupVelocityMps !== null ? m.groupVelocityMps.toExponential(6) : '',
    m.groupVelocityRatio !== null ? m.groupVelocityRatio.toFixed(5) : '',
    m.guideWavelengthMm !== null ? m.guideWavelengthMm.toFixed(4) : '',
    m.teWaveImpedanceOhms !== null ? m.teWaveImpedanceOhms.toFixed(3) : '',
    m.tmWaveImpedanceOhms !== null ? m.tmWaveImpedanceOhms.toFixed(3) : '',
  ]);

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

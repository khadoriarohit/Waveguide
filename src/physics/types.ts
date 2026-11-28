/**
 * Core data structures (records) for rectangular waveguide mode analysis.
 * Satisfies Task A (structured mode records) and Task C (structured propagation records).
 */

export type ModeFamily = 'TE' | 'TM';

export type PropagationStatus = 'Propagating' | 'Evanescent';

export type SortAlgorithmId = 'merge' | 'quick' | 'insertion';

export interface WaveguideConfig {
  /** Broad wall dimension a in millimeters (mm) */
  aMm: number;
  /** Narrow wall dimension b in millimeters (mm) */
  bMm: number;
  /** Operating frequency f in Gigahertz (GHz) */
  frequencyGhz: number;
  /** Maximum mode index along broad wall (m >= 0) */
  mMax: number;
  /** Maximum mode index along narrow wall (n >= 0) */
  nMax: number;
  /** Relative permittivity of dielectric fill (default 1.0 for air/vacuum) */
  epsilonR: number;
  /** Tolerance in GHz for grouping degenerate / nearly identical cutoff modes */
  degeneracyToleranceGhz: number;
}

export interface WaveguidePreset {
  id: string;
  label: string;
  band: string;
  description: string;
  aMm: number;
  bMm: number;
  recommendedFreqGhz: number;
}

export interface WaveguideMode {
  /** Unique canonical key, e.g. "TE10", "TM11" */
  name: string;
  family: ModeFamily;
  m: number;
  n: number;
  /** Cutoff frequency fc in GHz */
  cutoffGhz: number;
  /** Cutoff wavenumber kc in rad/m */
  kcRadPerM: number;
}

export interface ModePropagationRecord extends WaveguideMode {
  /** 1-based rank in ascending cutoff frequency order */
  rank: number;
  status: PropagationStatus;
  /** Phase constant beta in rad/m (null if evanescent) */
  phaseConstantRadPerM: number | null;
  /** Attenuation constant alpha in Np/m (null if propagating) */
  attenuationConstantNpPerM: number | null;
  /** Phase velocity vp in m/s (null if evanescent) */
  phaseVelocityMps: number | null;
  /** Normalized phase velocity vp / c (null if evanescent) */
  phaseVelocityRatio: number | null;
  /** Group velocity vg in m/s (null if evanescent) */
  groupVelocityMps: number | null;
  /** Normalized group velocity vg / c (null if evanescent) */
  groupVelocityRatio: number | null;
  /** Guide wavelength lambda_g in mm (null if evanescent) */
  guideWavelengthMm: number | null;
  /** TE wave impedance Z_TE in Ohms (populated for propagating TE modes) */
  teWaveImpedanceOhms: number | null;
  /** TM wave impedance Z_TM in Ohms (populated for propagating TM modes) */
  tmWaveImpedanceOhms: number | null;
  /** Active mode impedance (Z_TE for TE, Z_TM for TM) in Ohms */
  waveImpedanceOhms: number | null;
}

export interface DegenerateGroup {
  id: string;
  cutoffMeanGhz: number;
  spreadGhz: number;
  isExact: boolean;
  modes: ModePropagationRecord[];
}

export interface SortMetrics {
  algorithm: SortAlgorithmId;
  algorithmName: string;
  comparisons: number;
  swapsOrWrites: number;
  inputSize: number;
  timeComplexityBest: string;
  timeComplexityAverage: string;
  timeComplexityWorst: string;
  spaceComplexity: string;
  stable: boolean;
  explanation: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export interface WaveguideAnalysisResult {
  config: WaveguideConfig;
  allModesSorted: ModePropagationRecord[];
  dominantModes: ModePropagationRecord[];
  firstFiveModes: ModePropagationRecord[];
  degenerateGroups: DegenerateGroup[];
  propagatingModes: ModePropagationRecord[];
  evanescentModes: ModePropagationRecord[];
  propagatingCount: number;
  evanescentCount: number;
  totalModesCount: number;
  highestPhaseVelocityModes: ModePropagationRecord[];
  lowestGroupVelocityModes: ModePropagationRecord[];
  sortMetrics: SortMetrics;
}

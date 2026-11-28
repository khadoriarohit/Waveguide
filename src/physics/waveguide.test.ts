import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findDegenerateModeGroups,
  findModesBelowFrequency,
  findModesInCutoffRange,
  insertionSortModes,
  mergeSortModes,
  normalizeModeQuery,
  quickSortModes,
  searchModeByName,
} from './algorithms';
import { FREE_SPACE_IMPEDANCE, SPEED_OF_LIGHT } from './constants';
import { computeCutoff, generateValidModes, validateWaveguideConfig } from './modeGenerator';
import { analyzeWaveguide } from './propagation';
import { WaveguideConfig } from './types';

const WR90_10GHZ: WaveguideConfig = {
  aMm: 22.86,
  bMm: 10.16,
  frequencyGhz: 10.0,
  mMax: 4,
  nMax: 4,
  epsilonR: 1.0,
  degeneracyToleranceGhz: 0.05,
};

test('Task A: mode generation excludes TE00 and TMm0/TM0n with zero duplicates', () => {
  const modes = generateValidModes(WR90_10GHZ);
  // m in 0..4 (5 vals), n in 0..4 (5 vals):
  // TE count = 5*5 - 1 = 24
  // TM count = 4*4 = 16
  // Total = 40
  assert.equal(modes.length, 40);

  const names = new Set(modes.map((m) => m.name));
  assert.equal(names.size, modes.length, 'No duplicate mode entries allowed');
  assert.equal(names.has('TE00'), false);
  assert.equal(names.has('TM10'), false);
  assert.equal(names.has('TM01'), false);
  assert.equal(names.has('TM00'), false);
  assert.equal(names.has('TE10'), true);
  assert.equal(names.has('TE01'), true);
  assert.equal(names.has('TM11'), true);
});

test('Task A: validation rejects invalid geometry and zero bounds', () => {
  assert.equal(validateWaveguideConfig({ ...WR90_10GHZ, aMm: 0 }).valid, false);
  assert.equal(validateWaveguideConfig({ ...WR90_10GHZ, bMm: -5 }).valid, false);
  assert.equal(validateWaveguideConfig({ ...WR90_10GHZ, frequencyGhz: 0 }).valid, false);
  assert.equal(validateWaveguideConfig({ ...WR90_10GHZ, mMax: 0, nMax: 0 }).valid, false);
  assert.equal(validateWaveguideConfig(WR90_10GHZ).valid, true);
});

test('Task B: WR-90 cutoff frequencies match exact analytical physics values', () => {
  // Standard WR-90 (a=22.86mm, b=10.16mm):
  // TE10 fc = c / (2 * 0.02286) = 6.55714 GHz
  // TE20 fc = 13.11428 GHz
  // TE01 fc = c / (2 * 0.01016) = 14.75357 GHz
  // TE11 & TM11 fc = sqrt(6.55714^2 + 14.75357^2) = 16.14510 GHz
  const te10 = computeCutoff(22.86, 10.16, 1, 0);
  const te01 = computeCutoff(22.86, 10.16, 0, 1);
  const tm11 = computeCutoff(22.86, 10.16, 1, 1);

  assert.ok(Math.abs(te10.cutoffGhz - 6.55714) < 0.001);
  assert.ok(Math.abs(te01.cutoffGhz - 14.75357) < 0.001);
  assert.ok(Math.abs(tm11.cutoffGhz - 16.1451) < 0.001);
});

test('Task B: Merge Sort, Quick Sort, and Insertion Sort produce identical ascending cutoff ordering', () => {
  const raw = generateValidModes(WR90_10GHZ);
  const mergeRes = mergeSortModes(raw);
  const quickRes = quickSortModes(raw);
  const insRes = insertionSortModes(raw);

  assert.equal(mergeRes.sorted.length, 40);
  for (let i = 1; i < mergeRes.sorted.length; i++) {
    assert.ok(mergeRes.sorted[i].cutoffGhz >= mergeRes.sorted[i - 1].cutoffGhz);
  }

  assert.deepEqual(
    mergeRes.sorted.map((m) => m.name),
    quickRes.sorted.map((m) => m.name)
  );
  assert.deepEqual(
    mergeRes.sorted.map((m) => m.name),
    insRes.sorted.map((m) => m.name)
  );

  // First 5 modes for WR-90: TE10, TE20, TE01, TE11, TM11
  assert.deepEqual(
    mergeRes.sorted.slice(0, 5).map((m) => m.name),
    ['TE10', 'TE20', 'TE01', 'TE11', 'TM11']
  );
});

test('Task B: Degenerate mode detection clusters TE11/TM11 and square waveguide TE10/TE01', () => {
  const analysis = analyzeWaveguide(WR90_10GHZ);
  const te11Tm11Group = analysis.degenerateGroups.find(
    (g) => g.modes.some((m) => m.name === 'TE11') && g.modes.some((m) => m.name === 'TM11')
  );
  assert.ok(te11Tm11Group, 'TE11 and TM11 must be identified as degenerate');
  assert.equal(te11Tm11Group.isExact, true);

  const square = analyzeWaveguide({
    ...WR90_10GHZ,
    aMm: 20,
    bMm: 20,
    frequencyGhz: 14,
  });
  assert.deepEqual(
    square.dominantModes.map((m) => m.name),
    ['TE10', 'TE01']
  );
});

test('Task C: Propagation constants, vp*vg = c^2, Z_TE, Z_TM, and evanescent status', () => {
  const analysis10 = analyzeWaveguide(WR90_10GHZ);
  assert.equal(analysis10.propagatingCount, 1);
  assert.equal(analysis10.evanescentCount, 39);

  const te10 = analysis10.allModesSorted[0];
  assert.equal(te10.status, 'Propagating');
  assert.ok(te10.phaseVelocityMps !== null && te10.groupVelocityMps !== null);
  // Fundamental waveguide dispersion relation: vp * vg = c^2 (for air eps_r = 1)
  const product = te10.phaseVelocityMps * te10.groupVelocityMps;
  assert.ok(Math.abs(product - SPEED_OF_LIGHT * SPEED_OF_LIGHT) / (SPEED_OF_LIGHT ** 2) < 1e-12);
  // Z_TE > eta_0 for propagating TE mode
  assert.ok(te10.teWaveImpedanceOhms !== null && te10.teWaveImpedanceOhms > FREE_SPACE_IMPEDANCE);
  assert.equal(te10.tmWaveImpedanceOhms, null);

  // Check multi-mode WR-90 @ 18 GHz -> TE10, TE20, TE01, TE11, TM11 propagate (5 modes)
  const analysis18 = analyzeWaveguide({ ...WR90_10GHZ, frequencyGhz: 18.0 });
  assert.equal(analysis18.propagatingCount, 5);

  const tm11 = analysis18.allModesSorted.find((m) => m.name === 'TM11');
  assert.ok(tm11);
  assert.equal(tm11.status, 'Propagating');
  assert.ok(tm11.tmWaveImpedanceOhms !== null && tm11.tmWaveImpedanceOhms < FREE_SPACE_IMPEDANCE);
  assert.equal(tm11.teWaveImpedanceOhms, null);

  // Highest vp and lowest vg among propagating modes at 18 GHz must be TE11 & TM11 (closest fc to 18 GHz)
  assert.deepEqual(
    analysis18.highestPhaseVelocityModes.map((m) => m.name),
    ['TE11', 'TM11']
  );
  assert.deepEqual(
    analysis18.lowestGroupVelocityModes.map((m) => m.name),
    ['TE11', 'TM11']
  );

  // Modes above 18 GHz must be Evanescent
  const te30 = analysis18.allModesSorted.find((m) => m.name === 'TE30');
  assert.ok(te30);
  assert.equal(te30.status, 'Evanescent');
  assert.equal(te30.phaseConstantRadPerM, null);
  assert.ok(te30.attenuationConstantNpPerM !== null && te30.attenuationConstantNpPerM > 0);
});

test('Task D: Exact lookup, below-frequency binary search, and range binary search', () => {
  const analysis = analyzeWaveguide({ ...WR90_10GHZ, frequencyGhz: 18.0 });

  assert.equal(normalizeModeQuery('  tm 1 1 '), 'TM11');
  const lookup = searchModeByName(analysis.allModesSorted, 'tm 1 1');
  assert.equal(lookup.exactMatch?.name, 'TM11');

  const below15 = findModesBelowFrequency(analysis.allModesSorted, 15.0);
  assert.deepEqual(
    below15.modes.map((m) => m.name),
    ['TE10', 'TE20', 'TE01']
  );

  const range13to17 = findModesInCutoffRange(analysis.allModesSorted, 13.0, 17.0);
  assert.deepEqual(
    range13to17.modes.map((m) => m.name),
    ['TE20', 'TE01', 'TE11', 'TM11']
  );

  const degGroups = findDegenerateModeGroups(analysis.allModesSorted, 0.001);
  assert.ok(degGroups.length >= 1);
});

import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ModePropagationRecord, WaveguideAnalysisResult } from '../physics/types';
import { DispersionCharts } from './DispersionCharts';
import { FieldVisualizer } from './FieldVisualizer';

interface OverviewViewProps {
  analysis: WaveguideAnalysisResult;
  selectedMode: ModePropagationRecord | null;
  onSelectMode: (modeName: string) => void;
  onNavigateTab: (tab: 'table' | 'search' | 'python') => void;
}

export function OverviewView({
  analysis,
  selectedMode,
  onSelectMode,
  onNavigateTab,
}: OverviewViewProps) {
  const [showAllDegenerate, setShowAllDegenerate] = useState(false);
  const {
    config,
    dominantModes,
    firstFiveModes,
    degenerateGroups,
    propagatingCount,
    evanescentCount,
    totalModesCount,
    highestPhaseVelocityModes,
    lowestGroupVelocityModes,
    allModesSorted,
    sortMetrics,
  } = analysis;

  const dominantLabel = dominantModes.map((m) => m.name).join(' / ') || '—';
  const dominantFc = dominantModes[0]?.cutoffGhz;

  const highVpLabel = highestPhaseVelocityModes.map((m) => m.name).join(' / ') || 'None';
  const highVpVal = highestPhaseVelocityModes[0]?.phaseVelocityMps ?? null;
  const highVpRatio = highestPhaseVelocityModes[0]?.phaseVelocityRatio ?? null;

  const lowVgLabel = lowestGroupVelocityModes.map((m) => m.name).join(' / ') || 'None';
  const lowVgVal = lowestGroupVelocityModes[0]?.groupVelocityMps ?? null;
  const lowVgRatio = lowestGroupVelocityModes[0]?.groupVelocityRatio ?? null;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
            <span>IIIT Kota</span>
            <span aria-hidden="true">·</span>
            <span>ECT 307 Microwave Engineering</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {config.aMm.toFixed(2)} × {config.bMm.toFixed(2)} mm
            </span>
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
            Rectangular Waveguide Propagation Analysis
          </h1>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-600">
          <button
            type="button"
            onClick={() => onNavigateTab('table')}
            className="inline-flex items-center gap-1 font-medium text-blue-700 hover:text-blue-900 cursor-pointer whitespace-nowrap"
          >
            Full Mode Table ({totalModesCount})
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('search')}
            className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-slate-900 cursor-pointer whitespace-nowrap"
          >
            Search Modes
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 4-Column KPI Metric Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Dominant Mode</p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-mono font-bold text-slate-900 tabular-nums">
              {dominantLabel}
            </span>
          </div>
          <p className="mt-1 text-xs font-mono tabular-nums text-slate-600">
            {dominantFc !== undefined ? `fc = ${dominantFc.toFixed(4)} GHz` : '—'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Propagating at f = {config.frequencyGhz.toFixed(2)} GHz</p>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-2xl font-mono font-bold text-emerald-700 tabular-nums">
              {propagatingCount}
            </span>
            <span className="text-xs font-mono text-slate-400">/ {totalModesCount} modes</span>
          </div>
          <p className="mt-1 text-xs font-mono tabular-nums text-slate-600">
            {evanescentCount} Evanescent · {degenerateGroups.length} Degenerate groups
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Highest Phase Velocity (vp)</p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-mono font-bold text-slate-900 tabular-nums truncate">
              {highVpLabel}
            </span>
          </div>
          <p className="mt-1 text-xs font-mono tabular-nums text-slate-600">
            {highVpVal !== null && highVpRatio !== null
              ? `${highVpVal.toExponential(3)} m/s (${highVpRatio.toFixed(2)}c)`
              : 'No propagating modes'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Lowest Group Velocity (vg)</p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-mono font-bold text-slate-900 tabular-nums truncate">
              {lowVgLabel}
            </span>
          </div>
          <p className="mt-1 text-xs font-mono tabular-nums text-slate-600">
            {lowVgVal !== null && lowVgRatio !== null
              ? `${lowVgVal.toExponential(3)} m/s (${lowVgRatio.toFixed(2)}c)`
              : 'No propagating modes'}
          </p>
        </div>
      </div>

      {/* Primary 2-Column Analytical Split: Field Visualizer + First 5 Modes & Degenerate Groups */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-7 flex flex-col">
          <FieldVisualizer
            config={config}
            mode={selectedMode}
            availableModes={allModesSorted}
            onSelectMode={onSelectMode}
          />
        </div>

        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
          {/* First Five Modes Ranking (Task B) */}
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-base font-semibold text-slate-900">First Five Modes</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ascending cutoff frequency · Click to inspect field
                </p>
              </div>
              <span className="text-xs font-mono text-slate-500">{sortMetrics.algorithmName}</span>
            </div>

            <div className="divide-y divide-slate-100 mt-1">
              {firstFiveModes.map((mode) => {
                const isSelected = selectedMode?.name === mode.name;
                return (
                  <button
                    key={mode.name}
                    type="button"
                    onClick={() => onSelectMode(mode.name)}
                    className={`w-full py-2.5 px-2 -mx-2 rounded-md flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                      isSelected ? 'bg-blue-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-5 text-xs font-mono tabular-nums text-slate-400">
                        #{mode.rank}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-mono font-semibold text-slate-900">
                            {mode.name}
                          </span>
                          {mode.rank === 1 && (
                            <span className="text-[11px] font-medium text-blue-700">
                              Dominant
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                          m={mode.m}, n={mode.n} · kc={mode.kcRadPerM.toFixed(1)} rad/m
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-sm font-mono font-semibold tabular-nums text-slate-900">
                        {mode.cutoffGhz.toFixed(4)}{' '}
                        <span className="text-[11px] font-normal text-slate-400">GHz</span>
                      </div>
                      <div
                        className={`text-[11px] font-medium ${
                          mode.status === 'Propagating' ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        {mode.status === 'Propagating' ? '● Propagating' : '○ Evanescent'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Degenerate / Nearly Identical Modes (Task B) */}
          <div className="pt-4 mt-4 border-t border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Degenerate &amp; Near-Cutoff Modes
              </h3>
              <span className="text-[11px] font-mono tabular-nums text-slate-500">
                Δfc ≤ {config.degeneracyToleranceGhz.toFixed(2)} GHz
              </span>
            </div>

            {degenerateGroups.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                No degenerate or nearly identical cutoff groups found within Δfc ={' '}
                {config.degeneracyToleranceGhz} GHz.
              </p>
            ) : (
              <div>
                <div className="divide-y divide-slate-100">
                  {(showAllDegenerate ? degenerateGroups : degenerateGroups.slice(0, 4)).map((grp) => (
                    <div
                      key={grp.id}
                      className="flex items-center justify-between gap-2 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-mono font-medium text-slate-900 truncate">
                          {grp.modes.map((m) => m.name).join(', ')}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {grp.isExact
                            ? 'Exact degeneracy'
                            : `Near-degenerate (Δfc = ${grp.spreadGhz.toFixed(4)} GHz)`}
                        </div>
                      </div>
                      <span className="font-mono tabular-nums text-slate-700 shrink-0">
                        {grp.cutoffMeanGhz.toFixed(3)} GHz
                      </span>
                    </div>
                  ))}
                </div>
                {degenerateGroups.length > 4 && (
                  <button
                    type="button"
                    onClick={() => setShowAllDegenerate((prev) => !prev)}
                    className="mt-2 text-xs font-medium text-blue-700 hover:text-blue-900 cursor-pointer"
                  >
                    {showAllDegenerate
                      ? 'Show fewer groups'
                      : `Show all ${degenerateGroups.length} degenerate groups`}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Scientific Dispersion & Cutoff Charts */}
      <DispersionCharts
        config={config}
        modes={allModesSorted}
        selectedModeName={selectedMode?.name ?? ''}
        onSelectMode={onSelectMode}
      />

      {/* Selected Mode Detailed Propagation Record + Algorithm Summary */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7">
            <h2 className="text-base font-semibold text-slate-900">
              Active Mode Record —{' '}
              <span className="font-mono text-blue-700">{selectedMode?.name ?? '—'}</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Complete propagation record evaluated at operating frequency f ={' '}
              <span className="font-mono tabular-nums">{config.frequencyGhz.toFixed(2)} GHz</span>
            </p>

            {selectedMode && (
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 mt-4 pt-4 border-t border-slate-100 text-xs">
                <div>
                  <dt className="text-slate-500">Cutoff Frequency fc</dt>
                  <dd className="font-mono tabular-nums text-sm font-semibold text-slate-900 mt-0.5">
                    {selectedMode.cutoffGhz.toFixed(4)} GHz
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Status</dt>
                  <dd
                    className={`text-sm font-medium mt-0.5 ${
                      selectedMode.status === 'Propagating' ? 'text-emerald-700' : 'text-slate-600'
                    }`}
                  >
                    {selectedMode.status === 'Propagating' ? '● Propagating' : '○ Evanescent'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">
                    {selectedMode.status === 'Propagating'
                      ? 'Phase Constant β'
                      : 'Attenuation Constant α'}
                  </dt>
                  <dd className="font-mono tabular-nums text-sm font-semibold text-slate-900 mt-0.5">
                    {selectedMode.phaseConstantRadPerM !== null
                      ? `${selectedMode.phaseConstantRadPerM.toFixed(3)} rad/m`
                      : selectedMode.attenuationConstantNpPerM !== null
                        ? `${selectedMode.attenuationConstantNpPerM.toFixed(3)} Np/m`
                        : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Phase Velocity vp</dt>
                  <dd className="font-mono tabular-nums text-sm font-semibold text-slate-900 mt-0.5">
                    {selectedMode.phaseVelocityMps !== null
                      ? `${selectedMode.phaseVelocityMps.toExponential(3)} m/s`
                      : 'Evanescent'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Group Velocity vg</dt>
                  <dd className="font-mono tabular-nums text-sm font-semibold text-slate-900 mt-0.5">
                    {selectedMode.groupVelocityMps !== null
                      ? `${selectedMode.groupVelocityMps.toExponential(3)} m/s`
                      : 'Evanescent'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">
                    Wave Impedance ({selectedMode.family === 'TE' ? 'Z_TE' : 'Z_TM'})
                  </dt>
                  <dd className="font-mono tabular-nums text-sm font-semibold text-slate-900 mt-0.5">
                    {selectedMode.waveImpedanceOhms !== null
                      ? `${selectedMode.waveImpedanceOhms.toFixed(2)} Ω`
                      : 'Evanescent'}
                  </dd>
                </div>
              </dl>
            )}
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-slate-100 lg:pl-6">
            <h3 className="text-sm font-semibold text-slate-900">
              Sorting Complexity — {sortMetrics.algorithmName}
            </h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              {sortMetrics.explanation}
            </p>
            <dl className="grid grid-cols-2 gap-3 mt-4 text-xs">
              <div>
                <dt className="text-slate-500">Time (Worst / Avg)</dt>
                <dd className="font-mono font-semibold text-slate-900 mt-0.5">
                  {sortMetrics.timeComplexityWorst}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Auxiliary Space</dt>
                <dd className="font-mono font-semibold text-slate-900 mt-0.5">
                  {sortMetrics.spaceComplexity}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Comparisons (N={sortMetrics.inputSize})</dt>
                <dd className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  {sortMetrics.comparisons}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Sort Stability</dt>
                <dd className="font-mono font-semibold text-slate-900 mt-0.5">
                  {sortMetrics.stable ? 'Stable' : 'Unstable'}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>
    </div>
  );
}

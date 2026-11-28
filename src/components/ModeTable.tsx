import { useMemo, useState } from 'react';
import { Eye } from 'lucide-react';
import {
  ModeFamily,
  PropagationStatus,
  SortAlgorithmId,
  WaveguideAnalysisResult,
} from '../physics/types';

interface ModeTableProps {
  analysis: WaveguideAnalysisResult;
  sortAlgorithm: SortAlgorithmId;
  onChangeSortAlgorithm: (algo: SortAlgorithmId) => void;
  selectedModeName: string;
  onInspectMode: (modeName: string) => void;
}

export function ModeTable({
  analysis,
  sortAlgorithm,
  onChangeSortAlgorithm,
  selectedModeName,
  onInspectMode,
}: ModeTableProps) {
  const [familyFilter, setFamilyFilter] = useState<'ALL' | ModeFamily>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | PropagationStatus>('ALL');

  const filteredModes = useMemo(() => {
    return analysis.allModesSorted.filter((m) => {
      if (familyFilter !== 'ALL' && m.family !== familyFilter) return false;
      if (statusFilter !== 'ALL' && m.status !== statusFilter) return false;
      return true;
    });
  }, [analysis.allModesSorted, familyFilter, statusFilter]);

  const { sortMetrics, config } = analysis;

  return (
    <div className="space-y-5">
      {/* Header & Sorting Algorithm Selector (Task B) */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">
            Tasks A, B &amp; C · Structured Mode Records Sorted Ascending by Cutoff Frequency
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
            Cutoff &amp; Propagation Characteristics Table
          </h1>
        </div>

        <div
          role="group"
          aria-label="Sorting algorithm selector"
          className="inline-flex items-center p-1 bg-slate-100 rounded-md"
        >
          {(
            [
              { id: 'merge', label: 'Merge Sort' },
              { id: 'quick', label: 'Quick Sort' },
              { id: 'insertion', label: 'Insertion Sort' },
            ] as { id: SortAlgorithmId; label: string }[]
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeSortAlgorithm(opt.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                sortAlgorithm === opt.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Algorithm Telemetry & Complexity Explanation Panel */}
      <section className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="text-sm font-semibold text-slate-900">
              {sortMetrics.algorithmName} Complexity Analysis
            </h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              {sortMetrics.explanation}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-mono tabular-nums">
            <div>
              <span className="block text-[11px] font-sans text-slate-500">Best / Avg / Worst</span>
              <span className="font-semibold text-slate-900">
                {sortMetrics.timeComplexityBest} · {sortMetrics.timeComplexityAverage} ·{' '}
                {sortMetrics.timeComplexityWorst}
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-sans text-slate-500">Space</span>
              <span className="font-semibold text-slate-900">{sortMetrics.spaceComplexity}</span>
            </div>
            <div>
              <span className="block text-[11px] font-sans text-slate-500">Comparisons</span>
              <span className="font-semibold text-blue-700">{sortMetrics.comparisons}</span>
            </div>
            <div>
              <span className="block text-[11px] font-sans text-slate-500">Writes / Swaps</span>
              <span className="font-semibold text-slate-900">{sortMetrics.swapsOrWrites}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div role="group" aria-label="Filter by mode family" className="inline-flex items-center p-0.5 bg-slate-100 rounded-md">
              {(['ALL', 'TE', 'TM'] as const).map((fam) => (
                <button
                  key={fam}
                  type="button"
                  onClick={() => setFamilyFilter(fam)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    familyFilter === fam
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {fam === 'ALL' ? 'All Families' : `${fam} Modes`}
                </button>
              ))}
            </div>

            <div role="group" aria-label="Filter by propagation status" className="inline-flex items-center p-0.5 bg-slate-100 rounded-md">
              {(['ALL', 'Propagating', 'Evanescent'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    statusFilter === st
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st === 'ALL' ? 'All Statuses' : st}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs text-slate-500 font-mono tabular-nums">
            Showing {filteredModes.length} of {analysis.totalModesCount} modes · f ={' '}
            {config.frequencyGhz.toFixed(2)} GHz
          </p>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-medium text-slate-600">
                <th className="py-2.5 px-3 font-mono">#</th>
                <th className="py-2.5 px-3">Mode</th>
                <th className="py-2.5 px-3 text-right">fc (GHz)</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">β (rad/m)</th>
                <th className="py-2.5 px-3 text-right">vp (m/s)</th>
                <th className="py-2.5 px-3 text-right">vg (m/s)</th>
                <th className="py-2.5 px-3 text-right">Z_TE (Ω)</th>
                <th className="py-2.5 px-3 text-right">Z_TM (Ω)</th>
                <th className="py-2.5 px-3 text-right">Field</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredModes.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-500">
                    No waveguide modes match the selected family and status filters.
                  </td>
                </tr>
              ) : (
                filteredModes.map((mode) => {
                  const isSelected = mode.name === selectedModeName;
                  const isProp = mode.status === 'Propagating';
                  return (
                    <tr
                      key={mode.name}
                      className={`transition-colors ${
                        isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-400">
                        {mode.rank}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {mode.name}
                        {mode.rank === 1 && (
                          <span className="ml-2 text-[11px] font-sans font-medium text-blue-700">
                            Dominant
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                        {mode.cutoffGhz.toFixed(4)}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={
                            isProp ? 'text-emerald-700 font-medium' : 'text-slate-500 font-medium'
                          }
                        >
                          {isProp ? '● Propagating' : '○ Evanescent'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {mode.phaseConstantRadPerM !== null
                          ? mode.phaseConstantRadPerM.toFixed(2)
                          : mode.attenuationConstantNpPerM !== null
                            ? `α=${mode.attenuationConstantNpPerM.toFixed(1)}`
                            : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {mode.phaseVelocityMps !== null
                          ? mode.phaseVelocityMps.toExponential(3)
                          : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {mode.groupVelocityMps !== null
                          ? mode.groupVelocityMps.toExponential(3)
                          : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {mode.teWaveImpedanceOhms !== null
                          ? mode.teWaveImpedanceOhms.toFixed(2)
                          : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {mode.tmWaveImpedanceOhms !== null
                          ? mode.tmWaveImpedanceOhms.toFixed(2)
                          : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => onInspectMode(mode.name)}
                          aria-label={`Inspect field distribution for ${mode.name}`}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-blue-700 hover:bg-blue-50 rounded cursor-pointer whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

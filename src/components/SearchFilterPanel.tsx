import { useMemo, useState } from 'react';
import { Eye, Search } from 'lucide-react';
import {
  findModesBelowFrequency,
  findModesInCutoffRange,
  searchModeByName,
} from '../physics/algorithms';
import { ModePropagationRecord, WaveguideAnalysisResult } from '../physics/types';

interface SearchFilterPanelProps {
  analysis: WaveguideAnalysisResult;
  onInspectMode: (modeName: string) => void;
}

export function SearchFilterPanel({ analysis, onInspectMode }: SearchFilterPanelProps) {
  const { allModesSorted, config } = analysis;

  // Task D1: Specific Mode Lookup
  const [modeQuery, setModeQuery] = useState('TM11');

  // Task D2: Cutoff below specified frequency
  const [belowFreqInput, setBelowFreqInput] = useState(config.frequencyGhz.toString());

  // Task D3: Cutoff range [f_min, f_max]
  const [rangeMinInput, setRangeMinInput] = useState('10');
  const [rangeMaxInput, setRangeMaxInput] = useState('22');

  const exactLookup = useMemo(
    () => searchModeByName(allModesSorted, modeQuery),
    [allModesSorted, modeQuery]
  );

  const parsedBelowFreq = Number.parseFloat(belowFreqInput);
  const belowSearch = useMemo(() => {
    if (!Number.isFinite(parsedBelowFreq) || parsedBelowFreq < 0) {
      return { valid: false, modes: [] as ModePropagationRecord[], comparisons: 0 };
    }
    const res = findModesBelowFrequency(allModesSorted, parsedBelowFreq);
    return { valid: true, ...res };
  }, [allModesSorted, parsedBelowFreq]);

  const parsedMin = Number.parseFloat(rangeMinInput);
  const parsedMax = Number.parseFloat(rangeMaxInput);
  const rangeSearch = useMemo(() => {
    if (!Number.isFinite(parsedMin) || !Number.isFinite(parsedMax) || parsedMin < 0 || parsedMax < 0) {
      return { valid: false, error: 'Enter valid non-negative GHz bounds.', modes: [] as ModePropagationRecord[], comparisons: 0 };
    }
    if (parsedMin > parsedMax) {
      return { valid: false, error: 'Minimum frequency must be <= maximum frequency.', modes: [] as ModePropagationRecord[], comparisons: 0 };
    }
    const res = findModesInCutoffRange(allModesSorted, parsedMin, parsedMax);
    return { valid: true, error: null, ...res };
  }, [allModesSorted, parsedMin, parsedMax]);

  const quickExamples = ['TE10', 'TE20', 'TE01', 'TE11', 'TM11', 'TM21'];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-slate-500">
          Task D · Indexed O(1) Mode Lookup &amp; O(log N + K) Binary Search on Sorted Cutoff Array
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
          Mode Search &amp; Cutoff Range Filtering
        </h1>
      </div>

      {/* D1: Search for a Particular Mode */}
      <section aria-label="Specific mode lookup" className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-start justify-between gap-2 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">1. Specific Mode Lookup</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Query any valid mode identifier such as TE10, TE20, TE01, or TM11
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500">Hash Index · O(1) lookup</span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <label htmlFor="search-specific-mode" className="sr-only">
              Search specific waveguide mode
            </label>
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="search-specific-mode"
              type="text"
              value={modeQuery}
              onChange={(e) => setModeQuery(e.target.value)}
              placeholder="Enter mode (e.g., TE10, TM11)"
              className="w-full pl-9 pr-3 py-2 text-sm font-mono border border-slate-300 rounded-md bg-white focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-500 mr-1">Quick queries:</span>
            {quickExamples.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setModeQuery(ex)}
                className={`px-2.5 py-1 text-xs font-mono rounded border transition-colors cursor-pointer whitespace-nowrap ${
                  modeQuery.trim().toUpperCase() === ex
                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {ex}
              </button>
            ))}
          </div>
        </div>

        {/* Lookup Result */}
        <div className="mt-4 pt-4 border-t border-slate-100">
          {exactLookup.exactMatch ? (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-x-6 gap-y-3 flex-1 text-xs">
                <div>
                  <span className="block text-slate-500">Mode</span>
                  <span className="font-mono font-bold text-sm text-blue-700">
                    {exactLookup.exactMatch.name}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-500">Rank</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    #{exactLookup.exactMatch.rank} / {allModesSorted.length}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-500">Cutoff fc</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {exactLookup.exactMatch.cutoffGhz.toFixed(4)} GHz
                  </span>
                </div>
                <div>
                  <span className="block text-slate-500">Status</span>
                  <span
                    className={
                      exactLookup.exactMatch.status === 'Propagating'
                        ? 'text-emerald-700 font-medium'
                        : 'text-slate-600 font-medium'
                    }
                  >
                    {exactLookup.exactMatch.status === 'Propagating'
                      ? '● Propagating'
                      : '○ Evanescent'}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-500">Phase Constant β</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {exactLookup.exactMatch.phaseConstantRadPerM !== null
                      ? `${exactLookup.exactMatch.phaseConstantRadPerM.toFixed(2)} rad/m`
                      : 'Evanescent'}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-500">
                    Impedance ({exactLookup.exactMatch.family === 'TE' ? 'Z_TE' : 'Z_TM'})
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {exactLookup.exactMatch.waveImpedanceOhms !== null
                      ? `${exactLookup.exactMatch.waveImpedanceOhms.toFixed(2)} Ω`
                      : 'Evanescent'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onInspectMode(exactLookup.exactMatch!.name)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-700 border border-blue-200 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                Inspect Field
              </button>
            </div>
          ) : (
            <div className="text-xs text-slate-600">
              <p>
                Mode <span className="font-mono font-semibold text-slate-900">{modeQuery || '—'}</span>{' '}
                was not found within current bounds (m ≤ {config.mMax}, n ≤ {config.nMax}). Note that
                TE00 and TMm0 / TM0n cannot exist physically.
              </p>
              {exactLookup.suggestions.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-slate-500">Closest matches:</span>
                  {exactLookup.suggestions.slice(0, 6).map((s) => (
                    <button
                      key={s.name}
                      type="button"
                      onClick={() => setModeQuery(s.name)}
                      className="px-2 py-0.5 font-mono text-blue-700 hover:underline cursor-pointer"
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* D2 & D3 Side-by-Side Binary Search Queries */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        {/* D2: Below Specified Operating Frequency */}
        <section
          aria-label="Find modes below cutoff frequency"
          className="bg-white border border-slate-200 rounded-lg p-5"
        >
          <div className="flex items-start justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                2. Cutoff Below Frequency (fc &lt; f)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Binary search upper-bound on sorted cutoff array
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
              {belowSearch.comparisons} steps · O(log N)
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[160px]">
              <label htmlFor="input-below-freq" className="block text-xs font-medium text-slate-700 mb-1">
                Frequency Threshold (GHz)
              </label>
              <input
                id="input-below-freq"
                type="number"
                step="0.5"
                min="0"
                value={belowFreqInput}
                onChange={(e) => setBelowFreqInput(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>
            <button
              type="button"
              onClick={() => setBelowFreqInput(config.frequencyGhz.toString())}
              className="px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              Use Active f ({config.frequencyGhz.toFixed(1)} GHz)
            </button>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100">
            <p className="text-xs text-slate-600 mb-2">
              Matched{' '}
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {belowSearch.modes.length}
              </span>{' '}
              modes with fc &lt; {Number.isFinite(parsedBelowFreq) ? parsedBelowFreq.toFixed(2) : '—'} GHz
            </p>
            {belowSearch.modes.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">
                No modes have cutoff frequency below this threshold.
              </p>
            ) : (
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {belowSearch.modes.map((m) => (
                  <div
                    key={m.name}
                    className="py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono font-semibold text-slate-900">{m.name}</span>
                      <span className="font-mono tabular-nums text-slate-500">
                        fc = {m.cutoffGhz.toFixed(4)} GHz
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onInspectMode(m.name)}
                      className="text-blue-700 hover:underline font-medium cursor-pointer"
                    >
                      Inspect
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* D3: Cutoff Frequency Range Search */}
        <section
          aria-label="Find modes in cutoff frequency range"
          className="bg-white border border-slate-200 rounded-lg p-5"
        >
          <div className="flex items-start justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                3. Cutoff Range (f_min ≤ fc ≤ f_max)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Dual binary search bounds on sorted cutoff array
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
              {rangeSearch.comparisons} steps · O(log N + K)
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="input-range-min" className="block text-xs font-medium text-slate-700 mb-1">
                Lower Bound f_min (GHz)
              </label>
              <input
                id="input-range-min"
                type="number"
                step="0.5"
                min="0"
                value={rangeMinInput}
                onChange={(e) => setRangeMinInput(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>
            <div>
              <label htmlFor="input-range-max" className="block text-xs font-medium text-slate-700 mb-1">
                Upper Bound f_max (GHz)
              </label>
              <input
                id="input-range-max"
                type="number"
                step="0.5"
                min="0"
                value={rangeMaxInput}
                onChange={(e) => setRangeMaxInput(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100">
            {rangeSearch.error ? (
              <p role="alert" className="text-xs text-rose-700 font-medium py-2">
                {rangeSearch.error}
              </p>
            ) : (
              <>
                <p className="text-xs text-slate-600 mb-2">
                  Matched{' '}
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {rangeSearch.modes.length}
                  </span>{' '}
                  modes in [{parsedMin.toFixed(2)}, {parsedMax.toFixed(2)}] GHz
                </p>
                {rangeSearch.modes.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3">
                    No waveguide modes fall within the specified cutoff frequency interval.
                  </p>
                ) : (
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {rangeSearch.modes.map((m) => (
                      <div
                        key={m.name}
                        className="py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono font-semibold text-slate-900">{m.name}</span>
                          <span className="font-mono tabular-nums text-slate-500">
                            fc = {m.cutoffGhz.toFixed(4)} GHz
                          </span>
                          <span
                            className={
                              m.status === 'Propagating' ? 'text-emerald-700' : 'text-slate-400'
                            }
                          >
                            {m.status === 'Propagating' ? '● Prop.' : '○ Evanescent'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onInspectMode(m.name)}
                          className="text-blue-700 hover:underline font-medium cursor-pointer"
                        >
                          Inspect
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

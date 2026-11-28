import { RotateCcw } from 'lucide-react';
import { DEFAULT_WAVEGUIDE_CONFIG, WAVEGUIDE_PRESETS } from '../physics/constants';
import { ValidationResult, WaveguideConfig } from '../physics/types';

interface ParameterSidebarProps {
  config: WaveguideConfig;
  onChange: (next: WaveguideConfig) => void;
  validation: ValidationResult;
}

export function ParameterSidebar({ config, onChange, validation }: ParameterSidebarProps) {
  const updateField = <K extends keyof WaveguideConfig>(key: K, raw: string, isInt = false) => {
    const parsed = isInt ? Number.parseInt(raw, 10) : Number.parseFloat(raw);
    onChange({
      ...config,
      [key]: Number.isNaN(parsed) ? (0 as WaveguideConfig[K]) : (parsed as WaveguideConfig[K]),
    });
  };

  const applyPreset = (presetId: string) => {
    const preset = WAVEGUIDE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    onChange({
      ...config,
      aMm: preset.aMm,
      bMm: preset.bMm,
      frequencyGhz: preset.recommendedFreqGhz,
    });
  };

  const activePresetId = WAVEGUIDE_PRESETS.find(
    (p) =>
      Math.abs(p.aMm - config.aMm) < 1e-3 &&
      Math.abs(p.bMm - config.bMm) < 1e-3 &&
      Math.abs(p.recommendedFreqGhz - config.frequencyGhz) < 1e-2
  )?.id;

  return (
    <aside
      aria-label="Waveguide configuration controls"
      className="w-full lg:w-[320px] xl:w-[336px] shrink-0 bg-white border border-slate-200 rounded-lg p-5 self-start"
    >
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Waveguide Parameters</h2>
          <p className="text-xs text-slate-500 mt-0.5">Geometry, excitation & mode bounds</p>
        </div>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_WAVEGUIDE_CONFIG)}
          aria-label="Reset waveguide parameters to default"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>

      {/* Presets */}
      <div className="py-4 border-b border-slate-100">
        <p className="text-xs font-medium text-slate-600 mb-2.5">Standard EIA Presets</p>
        <div className="grid grid-cols-2 gap-1.5">
          {WAVEGUIDE_PRESETS.map((preset) => {
            const selected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={`px-2.5 py-2 text-left rounded-md border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap truncate ${
                  selected
                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
                title={preset.description}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Geometry Inputs */}
      <div className="py-4 space-y-4 border-b border-slate-100">
        <p className="text-xs font-medium text-slate-600">Aperture Geometry</p>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="input-a-mm" className="text-xs font-medium text-slate-700">
              Broad Dimension <span className="font-mono italic text-slate-500">a</span>
            </label>
            <span className="text-xs font-mono tabular-nums text-slate-600">
              {config.aMm.toFixed(2)} <span className="text-slate-400">mm</span>
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <input
              id="slider-a-mm"
              type="range"
              min="5"
              max="60"
              step="0.02"
              aria-label="Broad dimension a slider in millimeters"
              value={Math.min(60, Math.max(5, config.aMm))}
              onChange={(e) => updateField('aMm', e.target.value)}
              className="flex-1 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
            />
            <input
              id="input-a-mm"
              type="number"
              step="0.01"
              min="0.1"
              value={config.aMm}
              onChange={(e) => updateField('aMm', e.target.value)}
              className="w-20 px-2 py-1.5 text-xs font-mono tabular-nums text-right border border-slate-300 rounded-md bg-white focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="input-b-mm" className="text-xs font-medium text-slate-700">
              Narrow Dimension <span className="font-mono italic text-slate-500">b</span>
            </label>
            <span className="text-xs font-mono tabular-nums text-slate-600">
              {config.bMm.toFixed(2)} <span className="text-slate-400">mm</span>
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <input
              id="slider-b-mm"
              type="range"
              min="2"
              max="40"
              step="0.02"
              aria-label="Narrow dimension b slider in millimeters"
              value={Math.min(40, Math.max(2, config.bMm))}
              onChange={(e) => updateField('bMm', e.target.value)}
              className="flex-1 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
            />
            <input
              id="input-b-mm"
              type="number"
              step="0.01"
              min="0.1"
              value={config.bMm}
              onChange={(e) => updateField('bMm', e.target.value)}
              className="w-20 px-2 py-1.5 text-xs font-mono tabular-nums text-right border border-slate-300 rounded-md bg-white focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
          <span>Aspect Ratio a / b</span>
          <span className="font-mono tabular-nums text-slate-800">
            {config.bMm > 0 ? (config.aMm / config.bMm).toFixed(3) : '—'}
          </span>
        </div>
      </div>

      {/* Excitation & Mode Bounds */}
      <div className="py-4 space-y-4 border-b border-slate-100">
        <p className="text-xs font-medium text-slate-600">Excitation & Mode Indices</p>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="input-freq-ghz" className="text-xs font-medium text-slate-700">
              Operating Frequency <span className="font-mono italic text-slate-500">f</span>
            </label>
            <span className="text-xs font-mono tabular-nums text-blue-700 font-semibold">
              {config.frequencyGhz.toFixed(2)} <span className="text-slate-400 font-normal">GHz</span>
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <input
              id="slider-freq-ghz"
              type="range"
              min="1"
              max="50"
              step="0.1"
              aria-label="Operating frequency f slider in gigahertz"
              value={Math.min(50, Math.max(1, config.frequencyGhz))}
              onChange={(e) => updateField('frequencyGhz', e.target.value)}
              className="flex-1 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
            />
            <input
              id="input-freq-ghz"
              type="number"
              step="0.1"
              min="0.1"
              value={config.frequencyGhz}
              onChange={(e) => updateField('frequencyGhz', e.target.value)}
              className="w-20 px-2 py-1.5 text-xs font-mono tabular-nums text-right border border-slate-300 rounded-md bg-white focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="input-m-max" className="block text-xs font-medium text-slate-700 mb-1.5">
              Max Index <span className="font-mono italic text-slate-500">m_max</span>
            </label>
            <input
              id="input-m-max"
              type="number"
              min="0"
              max="15"
              step="1"
              value={config.mMax}
              onChange={(e) => updateField('mMax', e.target.value, true)}
              className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md bg-white focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
          </div>
          <div>
            <label htmlFor="input-n-max" className="block text-xs font-medium text-slate-700 mb-1.5">
              Max Index <span className="font-mono italic text-slate-500">n_max</span>
            </label>
            <input
              id="input-n-max"
              type="number"
              min="0"
              max="15"
              step="1"
              value={config.nMax}
              onChange={(e) => updateField('nMax', e.target.value, true)}
              className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md bg-white focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
          </div>
        </div>
      </div>

      {/* Dielectric & Degeneracy Tolerance */}
      <div className="pt-4 space-y-3">
        <p className="text-xs font-medium text-slate-600">Medium & Clustering</p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="input-eps-r" className="block text-xs font-medium text-slate-700 mb-1.5">
              Permittivity <span className="font-mono italic text-slate-500">εr</span>
            </label>
            <input
              id="input-eps-r"
              type="number"
              min="1"
              max="25"
              step="0.1"
              value={config.epsilonR}
              onChange={(e) => updateField('epsilonR', e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md bg-white focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
          </div>
          <div>
            <label htmlFor="input-tol-ghz" className="block text-xs font-medium text-slate-700 mb-1.5">
              Degeneracy <span className="font-mono italic text-slate-500">Δfc</span>
            </label>
            <input
              id="input-tol-ghz"
              type="number"
              min="0"
              max="5"
              step="0.01"
              value={config.degeneracyToleranceGhz}
              onChange={(e) => updateField('degeneracyToleranceGhz', e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md bg-white focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
          </div>
        </div>
      </div>

      {/* Validation Alert */}
      {!validation.valid && (
        <div
          role="alert"
          className="mt-4 p-3 rounded-md border border-rose-200 bg-rose-50 text-xs text-rose-800 space-y-1"
        >
          <p className="font-semibold">Invalid Waveguide Parameters</p>
          <ul className="list-disc pl-4 space-y-0.5">
            {validation.errors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  );
}

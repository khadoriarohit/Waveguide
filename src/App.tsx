import { useMemo, useState } from 'react';
import { ModeTable } from './components/ModeTable';
import { OverviewView } from './components/OverviewView';
import { ParameterSidebar } from './components/ParameterSidebar';
import { PythonSuiteView } from './components/PythonSuiteView';
import { SearchFilterPanel } from './components/SearchFilterPanel';
import { TopNav, WorkspaceTab } from './components/TopNav';
import { DEFAULT_WAVEGUIDE_CONFIG } from './physics/constants';
import { validateWaveguideConfig } from './physics/modeGenerator';
import { analyzeWaveguide, exportAnalysisToCsv } from './physics/propagation';
import { SortAlgorithmId, WaveguideConfig } from './physics/types';

export default function App() {
  const [config, setConfig] = useState<WaveguideConfig>(DEFAULT_WAVEGUIDE_CONFIG);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [sortAlgorithm, setSortAlgorithm] = useState<SortAlgorithmId>('merge');
  const [selectedModeName, setSelectedModeName] = useState<string>('TE10');

  const validation = useMemo(() => validateWaveguideConfig(config), [config]);

  const analysis = useMemo(() => {
    if (!validation.valid) return null;
    return analyzeWaveguide(config, sortAlgorithm);
  }, [config, sortAlgorithm, validation.valid]);

  const selectedMode = useMemo(() => {
    if (!analysis || analysis.allModesSorted.length === 0) return null;
    return (
      analysis.allModesSorted.find((m) => m.name === selectedModeName) ??
      analysis.allModesSorted[0]
    );
  }, [analysis, selectedModeName]);

  const handleSelectTab = (tab: WorkspaceTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleInspectMode = (modeName: string) => {
    setSelectedModeName(modeName);
    setActiveTab('overview');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleExportCsv = () => {
    if (!analysis) return;
    const csv = exportAnalysisToCsv(analysis);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `waveguide_${config.aMm}x${config.bMm}mm_${config.frequencyGhz}GHz.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <TopNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onExportCsv={handleExportCsv}
        canExport={analysis !== null}
      />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6">
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          <ParameterSidebar config={config} onChange={setConfig} validation={validation} />

          <div className="flex-1 min-w-0 w-full">
            {!analysis ? (
              <section
                role="alert"
                className="bg-white border border-rose-200 rounded-lg p-6 text-sm text-rose-900"
              >
                <h1 className="text-lg font-semibold text-rose-950">
                  Correct Waveguide Input Parameters
                </h1>
                <p className="text-xs text-rose-700 mt-1">
                  Resolve the highlighted parameter constraints in the left console to compute TE/TM
                  cutoff frequencies and propagation characteristics.
                </p>
                <ul className="list-disc pl-5 mt-3 space-y-1 text-xs">
                  {validation.errors.map((err) => (
                    <li key={err}>{err}</li>
                  ))}
                </ul>
              </section>
            ) : activeTab === 'overview' ? (
              <OverviewView
                analysis={analysis}
                selectedMode={selectedMode}
                onSelectMode={setSelectedModeName}
                onNavigateTab={handleSelectTab}
              />
            ) : activeTab === 'table' ? (
              <ModeTable
                analysis={analysis}
                sortAlgorithm={sortAlgorithm}
                onChangeSortAlgorithm={setSortAlgorithm}
                selectedModeName={selectedMode?.name ?? ''}
                onInspectMode={handleInspectMode}
              />
            ) : activeTab === 'search' ? (
              <SearchFilterPanel analysis={analysis} onInspectMode={handleInspectMode} />
            ) : (
              <PythonSuiteView config={config} onExportCsv={handleExportCsv} />
            )}
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>IIIT Kota · B.Tech. (ECE) Semester V · ECT 307 Microwave Engineering</span>
          <span className="font-mono tabular-nums">
            c = 2.99792458 × 10⁸ m/s · η₀ = 376.730 Ω
          </span>
        </div>
      </footer>
    </div>
  );
}

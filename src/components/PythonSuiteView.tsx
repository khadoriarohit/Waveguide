import { useState } from 'react';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import { WaveguideConfig } from '../physics/types';

import mainPy from '../../python/main.py?raw';
import requirementsTxt from '../../python/requirements.txt?raw';
import initPy from '../../python/waveguide/__init__.py?raw';
import modelsPy from '../../python/waveguide/models.py?raw';
import generatorPy from '../../python/waveguide/generator.py?raw';
import algorithmsPy from '../../python/waveguide/algorithms.py?raw';
import propagationPy from '../../python/waveguide/propagation.py?raw';
import visualizerPy from '../../python/waveguide/visualizer.py?raw';

interface PythonFileEntry {
  path: string;
  filename: string;
  role: string;
  content: string;
}

const PYTHON_FILES: PythonFileEntry[] = [
  {
    path: 'python/main.py',
    filename: 'main.py',
    role: 'CLI entry point, report printer, CSV export & Seaborn plot driver',
    content: mainPy,
  },
  {
    path: 'python/waveguide/models.py',
    filename: 'models.py',
    role: 'Dataclass records for WaveguideConfig, WaveguideMode, PropagationRecord',
    content: modelsPy,
  },
  {
    path: 'python/waveguide/generator.py',
    filename: 'generator.py',
    role: 'Task A: Geometry validation & deduplicated TE/TM mode generator',
    content: generatorPy,
  },
  {
    path: 'python/waveguide/algorithms.py',
    filename: 'algorithms.py',
    role: 'Task B & D: Merge Sort O(N log N), Degenerate scan & Binary Search',
    content: algorithmsPy,
  },
  {
    path: 'python/waveguide/propagation.py',
    filename: 'propagation.py',
    role: 'Task C: β, vp, vg, Z_TE, Z_TM engine & Pandas DataFrame builder',
    content: propagationPy,
  },
  {
    path: 'python/waveguide/visualizer.py',
    filename: 'visualizer.py',
    role: 'NumPy, Pandas, Matplotlib & Seaborn diagnostic figures generator',
    content: visualizerPy,
  },
  {
    path: 'python/waveguide/__init__.py',
    filename: '__init__.py',
    role: 'Package exports for clean modular imports',
    content: initPy,
  },
  {
    path: 'python/requirements.txt',
    filename: 'requirements.txt',
    role: 'Python library dependencies (numpy, pandas, matplotlib, seaborn)',
    content: requirementsTxt,
  },
];

interface PythonSuiteViewProps {
  config: WaveguideConfig;
  onExportCsv: () => void;
}

export function PythonSuiteView({ config, onExportCsv }: PythonSuiteViewProps) {
  const [selectedPath, setSelectedPath] = useState(PYTHON_FILES[0].path);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const activeFile = PYTHON_FILES.find((f) => f.path === selectedPath) ?? PYTHON_FILES[0];

  const cliCommand = `python main.py --a ${config.aMm} --b ${config.bMm} --f ${config.frequencyGhz} --m-max ${config.mMax} --n-max ${config.nMax} --eps-r ${config.epsilonR}`;

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopiedKey(null);
    }
  };

  const handleDownloadFile = (file: PythonFileEntry) => {
    const blob = new Blob([file.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">
            Task E · Modular Python Analysis Suite (NumPy · Pandas · Matplotlib · Seaborn)
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
            Python Project Architecture &amp; Analysis Scripts
          </h1>
        </div>

        <button
          type="button"
          onClick={onExportCsv}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          Download Mode CSV for Pandas
        </button>
      </div>

      {/* Synchronized CLI command reflecting live sidebar parameters */}
      <section className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h2 className="text-xs font-semibold text-slate-700">
            Run with Current Waveguide Parameters
          </h2>
          <button
            type="button"
            onClick={() => handleCopy('cli', cliCommand)}
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-900 cursor-pointer whitespace-nowrap"
          >
            {copiedKey === 'cli' ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                Copied Command
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                Copy Command
              </>
            )}
          </button>
        </div>
        <pre className="p-3 bg-[#FAF7F0] text-slate-900 border border-[#E7E1D3] rounded-md text-xs font-mono overflow-x-auto">
          <code>{`pip install -r python/requirements.txt\ncd python && ${cliCommand}`}</code>
        </pre>
      </section>

      {/* 2-Column Modular File Browser & Source Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <nav
          aria-label="Python project modules"
          className="xl:col-span-4 bg-white border border-slate-200 rounded-lg p-3 space-y-1"
        >
          <p className="px-2 py-1.5 text-xs font-semibold text-slate-700 border-b border-slate-100 mb-1">
            Project Folder Structure
          </p>
          {PYTHON_FILES.map((file) => {
            const isSelected = file.path === activeFile.path;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedPath(file.path)}
                className={`w-full text-left px-2.5 py-2 rounded-md transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50 text-blue-800'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <FileCode2 className="w-3.5 h-3.5 shrink-0 opacity-70" aria-hidden="true" />
                  <span className="font-mono text-xs font-semibold truncate">{file.path}</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5 pl-5 line-clamp-2">{file.role}</p>
              </button>
            );
          })}
        </nav>

        <section
          aria-label="Python source code viewer"
          className="xl:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-[#E7E1D3] flex flex-wrap items-center justify-between gap-3 bg-[#F4F0E6]">
            <div>
              <h2 className="font-mono text-xs font-semibold text-slate-900">{activeFile.path}</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">{activeFile.role}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(activeFile.path, activeFile.content)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                {copiedKey === activeFile.path ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Copy
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => handleDownloadFile(activeFile)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Download {activeFile.filename}
              </button>
            </div>
          </div>

          <pre className="p-4 bg-[#FCFBF7] text-slate-900 text-xs font-mono leading-relaxed overflow-x-auto max-h-[580px] overflow-y-auto">
            <code>{activeFile.content}</code>
          </pre>
        </section>
      </div>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { FREE_SPACE_IMPEDANCE, SPEED_OF_LIGHT } from '../physics/constants';
import { ModePropagationRecord, WaveguideConfig } from '../physics/types';

interface DispersionChartsProps {
  config: WaveguideConfig;
  modes: ModePropagationRecord[];
  selectedModeName: string;
  onSelectMode: (modeName: string) => void;
}

type CurveType = 'beta' | 'velocity' | 'impedance';

const SERIES_COLORS = ['#1D4ED8', '#0891B2', '#059669', '#D97706', '#7C3AED'];

export function DispersionCharts({
  config,
  modes,
  selectedModeName,
  onSelectMode,
}: DispersionChartsProps) {
  const [curveType, setCurveType] = useState<CurveType>('beta');
  const [hoverSpectrumIdx, setHoverSpectrumIdx] = useState<number | null>(null);
  const [hoverFreqGhz, setHoverFreqGhz] = useState<number | null>(null);

  const spectrumModes = useMemo(() => modes.slice(0, 14), [modes]);
  const curveModes = useMemo(() => modes.slice(0, 5), [modes]);

  const maxSpectrumFc = useMemo(() => {
    const highestModeFc = spectrumModes.length > 0 ? spectrumModes[spectrumModes.length - 1].cutoffGhz : 20;
    return Math.max(highestModeFc * 1.12, config.frequencyGhz * 1.15, 10);
  }, [spectrumModes, config.frequencyGhz]);

  const fMaxCurve = useMemo(() => {
    const highestTop5 = curveModes.length > 0 ? curveModes[curveModes.length - 1].cutoffGhz : 20;
    return Math.max(config.frequencyGhz * 1.35, highestTop5 * 1.4, 15);
  }, [curveModes, config.frequencyGhz]);

  const sqrtEps = Math.sqrt(config.epsilonR);
  const eta = FREE_SPACE_IMPEDANCE / sqrtEps;

  // Build dispersion SVG polylines
  const curveData = useMemo(() => {
    const plotW = 480;
    const plotH = 228;
    const padL = 52;
    const padR = 16;
    const padT = 16;
    const padB = 40;
    const innerW = plotW - padL - padR;
    const innerH = plotH - padT - padB;

    const maxBeta = (2 * Math.PI * fMaxCurve * 1e9 * sqrtEps) / SPEED_OF_LIGHT;
    const yMax = curveType === 'beta' ? maxBeta : curveType === 'velocity' ? 4.0 : 1200;

    const toX = (f: number) => padL + (f / fMaxCurve) * innerW;
    const toY = (val: number) => padT + innerH - (Math.min(yMax, Math.max(0, val)) / yMax) * innerH;

    const series = curveModes.map((mode, idx) => {
      const steps = 90;
      const primaryPts: string[] = [];
      const secondaryPts: string[] = [];

      for (let s = 0; s <= steps; s++) {
        const f = mode.cutoffGhz + ((fMaxCurve - mode.cutoffGhz) * s) / steps;
        if (f <= mode.cutoffGhz * 1.002) continue;
        const rad = Math.sqrt(Math.max(1e-6, 1 - (mode.cutoffGhz / f) ** 2));

        if (curveType === 'beta') {
          const beta = ((2 * Math.PI * f * 1e9 * sqrtEps) / SPEED_OF_LIGHT) * rad;
          primaryPts.push(`${toX(f).toFixed(1)},${toY(beta).toFixed(1)}`);
        } else if (curveType === 'velocity') {
          const vpC = (1 / sqrtEps) / rad;
          const vgC = (1 / sqrtEps) * rad;
          if (vpC <= yMax) {
            primaryPts.push(`${toX(f).toFixed(1)},${toY(vpC).toFixed(1)}`);
          }
          secondaryPts.push(`${toX(f).toFixed(1)},${toY(vgC).toFixed(1)}`);
        } else {
          const zVal = mode.family === 'TE' ? eta / rad : eta * rad;
          if (zVal <= yMax) {
            primaryPts.push(`${toX(f).toFixed(1)},${toY(zVal).toFixed(1)}`);
          }
        }
      }

      return {
        mode,
        color: SERIES_COLORS[idx % SERIES_COLORS.length],
        primaryPoints: primaryPts.join(' '),
        secondaryPoints: secondaryPts.join(' '),
      };
    });

    return { plotW, plotH, padL, padR, padT, padB, innerW, innerH, yMax, toX, toY, series };
  }, [curveModes, curveType, fMaxCurve, sqrtEps, eta]);

  // Spectrum SVG dimensions
  const specW = 480;
  const specH = 220;
  const sPadL = 46;
  const sPadR = 14;
  const sPadT = 18;
  const sPadB = 42;
  const sInnerW = specW - sPadL - sPadR;
  const sInnerH = specH - sPadT - sPadB;
  const opY = sPadT + sInnerH - (Math.min(maxSpectrumFc, config.frequencyGhz) / maxSpectrumFc) * sInnerH;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
      {/* Chart 1: Cutoff Frequency Spectrum */}
      <section
        aria-label="Cutoff frequency spectrum chart"
        className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between"
      >
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Cutoff Frequency Spectrum</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Lowest {spectrumModes.length} modes sorted ascending vs operating frequency f ={' '}
              <span className="font-mono tabular-nums text-slate-700">
                {config.frequencyGhz.toFixed(2)} GHz
              </span>
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-600 shrink-0">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-xs bg-blue-700 inline-block" aria-hidden="true" />
              Propagating
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-xs bg-slate-300 inline-block" aria-hidden="true" />
              Evanescent
            </span>
          </div>
        </div>

        <div className="mt-3 relative">
          <svg
            viewBox={`0 0 ${specW} ${specH}`}
            className="w-full h-auto block"
            role="img"
            aria-label="Bar chart of waveguide mode cutoff frequencies with operating frequency line"
          >
            {/* Horizontal grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const y = sPadT + sInnerH * (1 - frac);
              const val = maxSpectrumFc * frac;
              return (
                <g key={frac}>
                  <line
                    x1={sPadL}
                    x2={specW - sPadR}
                    y1={y}
                    y2={y}
                    stroke="#E2E8F0"
                    strokeWidth="1"
                  />
                  <text
                    x={sPadL - 6}
                    y={y + 3.5}
                    textAnchor="end"
                    className="fill-slate-400 font-mono text-[9px]"
                  >
                    {val.toFixed(0)}
                  </text>
                </g>
              );
            })}

            {/* Bars */}
            {spectrumModes.map((m, idx) => {
              const slotW = sInnerW / Math.max(1, spectrumModes.length);
              const barW = Math.max(8, Math.min(24, slotW * 0.65));
              const x = sPadL + idx * slotW + (slotW - barW) / 2;
              const barH = (m.cutoffGhz / maxSpectrumFc) * sInnerH;
              const y = sPadT + sInnerH - barH;
              const isSelected = m.name === selectedModeName;
              const isHovered = hoverSpectrumIdx === idx;
              const fill =
                m.status === 'Propagating'
                  ? isSelected
                    ? '#1E3A8A'
                    : '#1D4ED8'
                  : isSelected
                    ? '#64748B'
                    : '#CBD5E1';

              return (
                <g
                  key={m.name}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoverSpectrumIdx(idx)}
                  onMouseLeave={() => setHoverSpectrumIdx(null)}
                  onClick={() => onSelectMode(m.name)}
                >
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={Math.max(2, barH)}
                    rx="2"
                    fill={fill}
                    opacity={isHovered ? 0.85 : 1}
                    stroke={isSelected ? '#0F172A' : 'none'}
                    strokeWidth={isSelected ? 1.2 : 0}
                  />
                  <text
                    x={x + barW / 2}
                    y={specH - 12}
                    textAnchor="end"
                    transform={`rotate(-35 ${x + barW / 2} ${specH - 12})`}
                    className={`font-mono text-[9px] ${
                      isSelected ? 'fill-blue-800 font-semibold' : 'fill-slate-600'
                    }`}
                  >
                    {m.name}
                  </text>
                </g>
              );
            })}

            {/* Operating frequency threshold line */}
            <line
              x1={sPadL}
              x2={specW - sPadR}
              y1={opY}
              y2={opY}
              stroke="#DC2626"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            <text
              x={specW - sPadR - 4}
              y={Math.max(sPadT + 10, opY - 5)}
              textAnchor="end"
              className="fill-red-600 font-mono text-[9.5px] font-semibold"
            >
              f = {config.frequencyGhz.toFixed(2)} GHz
            </text>

            {/* Y-axis label */}
            <text
              x={12}
              y={sPadT + sInnerH / 2}
              textAnchor="middle"
              transform={`rotate(-90 12 ${sPadT + sInnerH / 2})`}
              className="fill-slate-500 font-mono text-[9px]"
            >
              fc (GHz)
            </text>
          </svg>
        </div>

        <div className="pt-2.5 mt-2 border-t border-slate-100 flex items-center justify-between text-xs font-mono tabular-nums text-slate-600">
          {hoverSpectrumIdx !== null && spectrumModes[hoverSpectrumIdx] ? (
            <>
              <span>
                {spectrumModes[hoverSpectrumIdx].name} · fc ={' '}
                {spectrumModes[hoverSpectrumIdx].cutoffGhz.toFixed(4)} GHz
              </span>
              <span>{spectrumModes[hoverSpectrumIdx].status}</span>
            </>
          ) : (
            <>
              <span>Click any bar to inspect cross-section field</span>
              <span>Δf = f − fc</span>
            </>
          )}
        </div>
      </section>

      {/* Chart 2: Dispersion & Impedance Curves */}
      <section
        aria-label="Dispersion and impedance curves chart"
        className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Dispersion & Impedance Curves</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              First {curveModes.length} modes across 0–{fMaxCurve.toFixed(1)} GHz
            </p>
          </div>

          <div
            role="group"
            aria-label="Select dispersion curve parameter"
            className="inline-flex items-center p-0.5 bg-slate-100 rounded-md"
          >
            {(
              [
                { id: 'beta', label: 'β(f)' },
                { id: 'velocity', label: 'vp / vg' },
                { id: 'impedance', label: 'Z_TE / Z_TM' },
              ] as { id: CurveType; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCurveType(opt.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  curveType === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 relative">
          <svg
            viewBox={`0 0 ${curveData.plotW} ${curveData.plotH}`}
            className="w-full h-auto block cursor-crosshair"
            role="img"
            aria-label="Dispersion curves for lowest five rectangular waveguide modes"
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const svgX = ((e.clientX - rect.left) / rect.width) * curveData.plotW;
              if (svgX >= curveData.padL && svgX <= curveData.plotW - curveData.padR) {
                const frac = (svgX - curveData.padL) / curveData.innerW;
                setHoverFreqGhz(frac * fMaxCurve);
              } else {
                setHoverFreqGhz(null);
              }
            }}
            onMouseLeave={() => setHoverFreqGhz(null)}
          >
            {/* Horizontal grid */}
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const y = curveData.padT + curveData.innerH * (1 - frac);
              const val = curveData.yMax * frac;
              return (
                <g key={frac}>
                  <line
                    x1={curveData.padL}
                    x2={curveData.plotW - curveData.padR}
                    y1={y}
                    y2={y}
                    stroke="#E2E8F0"
                    strokeWidth="1"
                  />
                  <text
                    x={curveData.padL - 6}
                    y={y + 3.5}
                    textAnchor="end"
                    className="fill-slate-400 font-mono text-[9px]"
                  >
                    {curveType === 'velocity' ? val.toFixed(1) : val.toFixed(0)}
                  </text>
                </g>
              );
            })}

            {/* X-axis ticks */}
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const x = curveData.padL + curveData.innerW * frac;
              const fVal = fMaxCurve * frac;
              return (
                <g key={frac}>
                  <line
                    x1={x}
                    x2={x}
                    y1={curveData.padT + curveData.innerH}
                    y2={curveData.padT + curveData.innerH + 4}
                    stroke="#94A3B8"
                  />
                  <text
                    x={x}
                    y={curveData.plotH - 18}
                    textAnchor="middle"
                    className="fill-slate-500 font-mono text-[9px]"
                  >
                    {fVal.toFixed(0)}
                  </text>
                </g>
              );
            })}

            {/* Reference horizontal asymptote for velocity or impedance */}
            {curveType === 'velocity' && (
              <line
                x1={curveData.padL}
                x2={curveData.plotW - curveData.padR}
                y1={curveData.toY(1 / sqrtEps)}
                y2={curveData.toY(1 / sqrtEps)}
                stroke="#64748B"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
            )}
            {curveType === 'impedance' && (
              <line
                x1={curveData.padL}
                x2={curveData.plotW - curveData.padR}
                y1={curveData.toY(eta)}
                y2={curveData.toY(eta)}
                stroke="#64748B"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
            )}

            {/* Mode curves */}
            {curveData.series.map((s) => (
              <g key={s.mode.name}>
                {s.primaryPoints && (
                  <polyline
                    fill="none"
                    stroke={s.color}
                    strokeWidth={s.mode.name === selectedModeName ? '2.4' : '1.6'}
                    strokeDasharray={s.mode.family === 'TM' ? '5 3' : undefined}
                    points={s.primaryPoints}
                  />
                )}
                {curveType === 'velocity' && s.secondaryPoints && (
                  <polyline
                    fill="none"
                    stroke={s.color}
                    strokeWidth="1.2"
                    strokeDasharray="2 2"
                    opacity="0.7"
                    points={s.secondaryPoints}
                  />
                )}
              </g>
            ))}

            {/* Operating frequency marker */}
            <line
              x1={curveData.toX(config.frequencyGhz)}
              x2={curveData.toX(config.frequencyGhz)}
              y1={curveData.padT}
              y2={curveData.padT + curveData.innerH}
              stroke="#DC2626"
              strokeWidth="1.4"
              strokeDasharray="4 3"
            />

            {/* Interactive hover hairline */}
            {hoverFreqGhz !== null && (
              <line
                x1={curveData.toX(hoverFreqGhz)}
                x2={curveData.toX(hoverFreqGhz)}
                y1={curveData.padT}
                y2={curveData.padT + curveData.innerH}
                stroke="#0F172A"
                strokeWidth="1"
                opacity="0.45"
              />
            )}

            {/* Axis Labels */}
            <text
              x={curveData.padL + curveData.innerW / 2}
              y={curveData.plotH - 5}
              textAnchor="middle"
              className="fill-slate-500 font-mono text-[9.5px]"
            >
              Frequency f (GHz)
            </text>
            <text
              x={12}
              y={curveData.padT + curveData.innerH / 2}
              textAnchor="middle"
              transform={`rotate(-90 12 ${curveData.padT + curveData.innerH / 2})`}
              className="fill-slate-500 font-mono text-[9px]"
            >
              {curveType === 'beta'
                ? 'β (rad/m)'
                : curveType === 'velocity'
                  ? 'v / c'
                  : 'Z (Ω)'}
            </text>
          </svg>
        </div>

        {/* Legend & Hover Readout */}
        <div className="pt-2.5 mt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            {curveData.series.map((s) => (
              <button
                key={s.mode.name}
                type="button"
                onClick={() => onSelectMode(s.mode.name)}
                className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-700 hover:text-blue-700 cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className="w-3 h-0.5 inline-block"
                  style={{ backgroundColor: s.color }}
                />
                {s.mode.name}
              </button>
            ))}
          </div>
          <span className="font-mono tabular-nums text-[11px] text-slate-500">
            {hoverFreqGhz !== null
              ? `Probe f = ${hoverFreqGhz.toFixed(2)} GHz`
              : curveType === 'velocity'
                ? 'Solid: vp/c · Dotted: vg/c'
                : curveType === 'impedance'
                  ? `η = ${eta.toFixed(1)} Ω`
                  : 'Red line: f_op'}
          </span>
        </div>
      </section>
    </div>
  );
}

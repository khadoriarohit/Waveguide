import React, { useEffect, useRef, useState } from 'react';
import { ModePropagationRecord, WaveguideConfig } from '../physics/types';

interface FieldVisualizerProps {
  config: WaveguideConfig;
  mode: ModePropagationRecord | null;
  availableModes: ModePropagationRecord[];
  onSelectMode: (modeName: string) => void;
}

type FieldViewLayer = 'Et' | 'longitudinal';

/**
 * Evaluates normalized transverse electric field (Ex, Ey) and longitudinal component (Hz for TE, Ez for TM)
 * at normalized aperture coordinates u = x/a in [0,1], v = y/b in [0,1].
 */
function evaluateField(
  family: 'TE' | 'TM',
  m: number,
  n: number,
  aMm: number,
  bMm: number,
  u: number,
  v: number
): { ex: number; ey: number; longVal: number } {
  const kx = (m * Math.PI) / aMm;
  const ky = (n * Math.PI) / bMm;
  const mx = m * Math.PI * u;
  const ny = n * Math.PI * v;

  if (family === 'TE') {
    // Hz ~ cos(m*pi*x/a) * cos(n*pi*y/b)
    // Ex ~ (n*pi/b) * cos(m*pi*x/a) * sin(n*pi*y/b)
    // Ey ~ -(m*pi/a) * sin(m*pi*x/a) * cos(n*pi*y/b)
    const ex = ky * Math.cos(mx) * Math.sin(ny);
    const ey = -kx * Math.sin(mx) * Math.cos(ny);
    const longVal = Math.cos(mx) * Math.cos(ny);
    return { ex, ey, longVal };
  }

  // TM:
  // Ez ~ sin(m*pi*x/a) * sin(n*pi*y/b)
  // Ex ~ (m*pi/a) * cos(m*pi*x/a) * sin(n*pi*y/b)
  // Ey ~ (n*pi/b) * sin(m*pi*x/a) * cos(n*pi*y/b)
  const ex = kx * Math.cos(mx) * Math.sin(ny);
  const ey = ky * Math.sin(mx) * Math.cos(ny);
  const longVal = Math.sin(mx) * Math.sin(ny);
  return { ex, ey, longVal };
}

/** Smooth clinical scientific colormap (slate-light -> cerulean -> deep cobalt -> amber peak) */
function sampleMagnitudeColor(t: number): [number, number, number] {
  const clamped = Math.max(0, Math.min(1, t));
  const stops: [number, [number, number, number]][] = [
    [0.0, [241, 245, 249]],
    [0.35, [125, 211, 252]],
    [0.7, [37, 99, 235]],
    [1.0, [30, 58, 138]],
  ];

  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, c0] = stops[i];
    const [t1, c1] = stops[i + 1];
    if (clamped <= t1) {
      const f = (clamped - t0) / (t1 - t0);
      return [
        Math.round(c0[0] + (c1[0] - c0[0]) * f),
        Math.round(c0[1] + (c1[1] - c0[1]) * f),
        Math.round(c0[2] + (c1[2] - c0[2]) * f),
      ];
    }
  }
  return stops[stops.length - 1][1];
}

/** Diverging scientific colormap for signed longitudinal Hz / Ez field (-1 cobalt, 0 white, +1 amber-red) */
function sampleSignedColor(val: number): [number, number, number] {
  const clamped = Math.max(-1, Math.min(1, val));
  if (clamped >= 0) {
    const f = clamped;
    return [
      Math.round(248 + (217 - 248) * f),
      Math.round(250 + (119 - 250) * f),
      Math.round(252 + (6 - 252) * f),
    ];
  }
  const f = -clamped;
  return [
    Math.round(248 + (29 - 248) * f),
    Math.round(250 + (78 - 250) * f),
    Math.round(252 + (216 - 252) * f),
  ];
}

export function FieldVisualizer({
  config,
  mode,
  availableModes,
  onSelectMode,
}: FieldVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [layer, setLayer] = useState<FieldViewLayer>('Et');
  const [showVectors, setShowVectors] = useState(true);
  const [probe, setProbe] = useState<{ xMm: number; yMm: number; value: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !mode) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const imgData = ctx.createImageData(width, height);

    // First compute max transverse field magnitude for normalization
    let maxMag = 0;
    const sampleGrid = 36;
    for (let gy = 0; gy <= sampleGrid; gy++) {
      for (let gx = 0; gx <= sampleGrid; gx++) {
        const { ex, ey } = evaluateField(
          mode.family,
          mode.m,
          mode.n,
          config.aMm,
          config.bMm,
          gx / sampleGrid,
          gy / sampleGrid
        );
        const mag = Math.hypot(ex, ey);
        if (mag > maxMag) maxMag = mag;
      }
    }
    const normFactor = maxMag > 1e-12 ? maxMag : 1;

    // Render pixel heatmap
    for (let py = 0; py < height; py++) {
      // y = 0 at bottom wall, y = b at top wall
      const v = 1 - py / Math.max(1, height - 1);
      for (let px = 0; px < width; px++) {
        const u = px / Math.max(1, width - 1);
        const { ex, ey, longVal } = evaluateField(
          mode.family,
          mode.m,
          mode.n,
          config.aMm,
          config.bMm,
          u,
          v
        );
        const [r, g, b] =
          layer === 'Et'
            ? sampleMagnitudeColor(Math.hypot(ex, ey) / normFactor)
            : sampleSignedColor(longVal);

        const offset = (py * width + px) * 4;
        imgData.data[offset] = r;
        imgData.data[offset + 1] = g;
        imgData.data[offset + 2] = b;
        imgData.data[offset + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);

    // Overlay E-field vector quiver arrows
    if (showVectors) {
      const cols = 13;
      const rows = Math.max(6, Math.round(cols * (height / width)));
      const maxArrowLen = Math.min(width / cols, height / rows) * 0.42;

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.lineWidth = 1.25;

      for (let r = 0; r < rows; r++) {
        const v = (r + 0.5) / rows;
        const cy = (1 - v) * height;
        for (let c = 0; c < cols; c++) {
          const u = (c + 0.5) / cols;
          const cx = u * width;

          const { ex, ey } = evaluateField(
            mode.family,
            mode.m,
            mode.n,
            config.aMm,
            config.bMm,
            u,
            v
          );
          const mag = Math.hypot(ex, ey) / normFactor;
          if (mag < 0.08) continue;

          const len = maxArrowLen * (0.35 + 0.65 * mag);
          const angle = Math.atan2(-ey, ex); // invert y for canvas coordinates
          const x1 = cx - (Math.cos(angle) * len) / 2;
          const y1 = cy - (Math.sin(angle) * len) / 2;
          const x2 = cx + (Math.cos(angle) * len) / 2;
          const y2 = cy + (Math.sin(angle) * len) / 2;

          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          // Arrowhead
          const headLen = 4.2;
          ctx.beginPath();
          ctx.moveTo(x2, y2);
          ctx.lineTo(
            x2 - headLen * Math.cos(angle - Math.PI / 6),
            y2 - headLen * Math.sin(angle - Math.PI / 6)
          );
          ctx.lineTo(
            x2 - headLen * Math.cos(angle + Math.PI / 6),
            y2 - headLen * Math.sin(angle + Math.PI / 6)
          );
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  }, [config.aMm, config.bMm, mode, layer, showVectors]);

  if (!mode) {
    return (
      <section className="bg-white border border-slate-200 rounded-lg p-5 flex items-center justify-center min-h-[340px]">
        <p className="text-sm text-slate-500">Enter valid waveguide geometry to visualize mode fields.</p>
      </section>
    );
  }

  // Clamp visual aspect ratio so very thin waveguides remain cleanly inspectable
  const rawAspect = config.aMm / Math.max(0.1, config.bMm);
  const clampedAspect = Math.max(0.65, Math.min(2.8, rawAspect));
  const canvasW = 460;
  const canvasH = Math.round(canvasW / clampedAspect);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const u = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const v = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / rect.height));
    const { ex, ey, longVal } = evaluateField(
      mode.family,
      mode.m,
      mode.n,
      config.aMm,
      config.bMm,
      u,
      v
    );
    const kx = (mode.m * Math.PI) / config.aMm;
    const ky = (mode.n * Math.PI) / config.bMm;
    const scale = Math.hypot(kx, ky) || 1;
    const value = layer === 'Et' ? Math.min(1, Math.hypot(ex, ey) / scale) : longVal;
    setProbe({
      xMm: u * config.aMm,
      yMm: v * config.bMm,
      value,
    });
  };

  return (
    <section
      aria-label="Cross-section electromagnetic field visualizer"
      className="h-full bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Cross-Section Field Distribution — <span className="font-mono text-blue-700">{mode.name}</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
            <span className="font-mono tabular-nums">fc = {mode.cutoffGhz.toFixed(3)} GHz</span>
            <span aria-hidden="true">·</span>
            <span
              className={
                mode.status === 'Propagating'
                  ? 'text-emerald-700 font-medium'
                  : 'text-slate-600 font-medium'
              }
            >
              {mode.status === 'Propagating' ? '● Propagating' : '○ Evanescent'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {config.aMm.toFixed(2)} × {config.bMm.toFixed(2)} mm
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="select-field-mode" className="sr-only">
            Select mode to visualize
          </label>
          <select
            id="select-field-mode"
            value={mode.name}
            onChange={(e) => onSelectMode(e.target.value)}
            className="px-2.5 py-1.5 text-xs font-mono font-medium text-slate-800 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 cursor-pointer"
          >
            {availableModes.slice(0, 25).map((m) => (
              <option key={m.name} value={m.name}>
                #{m.rank} {m.name} ({m.cutoffGhz.toFixed(2)} GHz)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Controls row */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-3">
        <div
          role="group"
          aria-label="Field component selector"
          className="inline-flex items-center p-0.5 bg-slate-100 rounded-md"
        >
          <button
            type="button"
            onClick={() => setLayer('Et')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              layer === 'Et'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Transverse |Et|
          </button>
          <button
            type="button"
            onClick={() => setLayer('longitudinal')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              layer === 'longitudinal'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Longitudinal {mode.family === 'TE' ? 'Hz' : 'Ez'}
          </button>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showVectors}
            onChange={(e) => setShowVectors(e.target.checked)}
            className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
          />
          <span>E-Field Vectors</span>
        </label>
      </div>

      {/* Canvas aperture viewport */}
      <div className="relative flex flex-col items-center justify-center py-2">
        <div className="w-full max-w-[460px]">
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 mb-1">
            <span>y = {config.bMm.toFixed(2)} mm</span>
            <span>PEC Conducting Wall</span>
          </div>
          <div className="border-2 border-slate-800 rounded-xs overflow-hidden bg-slate-100">
            <canvas
              ref={canvasRef}
              width={canvasW}
              height={canvasH}
              data-testid="field-canvas"
              data-mode={mode.name}
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setProbe(null)}
              className="w-full h-auto block cursor-crosshair"
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 mt-1">
            <span>x = 0.00 mm</span>
            <span>Broad Wall a = {config.aMm.toFixed(2)} mm</span>
          </div>
        </div>
      </div>

      {/* Legend & Probe telemetry footer */}
      <div className="pt-3 mt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-slate-600">
          <span className="font-mono text-[11px]">
            {layer === 'Et' ? '0.0' : '-1.0'}
          </span>
          <div
            aria-hidden="true"
            className="w-24 h-2 rounded-xs border border-slate-200"
            style={{
              background:
                layer === 'Et'
                  ? 'linear-gradient(90deg, #F1F5F9 0%, #7DD3FC 35%, #2563EB 70%, #1E3A8A 100%)'
                  : 'linear-gradient(90deg, #1D4ED8 0%, #F8FAFC 50%, #D97706 100%)',
            }}
          />
          <span className="font-mono text-[11px]">1.0</span>
        </div>

        <div className="font-mono tabular-nums text-[11px] text-slate-600">
          {probe ? (
            <span>
              x={probe.xMm.toFixed(2)} mm · y={probe.yMm.toFixed(2)} mm ·{' '}
              {layer === 'Et' ? '|Et|' : mode.family === 'TE' ? 'Hz' : 'Ez'}={probe.value.toFixed(2)}
            </span>
          ) : (
            <span>Hover aperture to probe coordinates</span>
          )}
        </div>
      </div>
    </section>
  );
}

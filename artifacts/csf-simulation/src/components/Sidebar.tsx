import React from 'react';
import { Presets } from '../lib/presets';

const CHECKBOX_KEYS: { key: string; label: string }[] = [
  { key: 'showCurvatureColors', label: 'Curvature Colors' },
  { key: 'showNormals',         label: 'Normals' },
  { key: 'showTangents',        label: 'Tangents' },
  { key: 'showControlPoints',   label: 'Control Points' },
  { key: 'showGrid',            label: 'Grid' },
  { key: 'showBoundingBox',     label: 'Bounding Box' },
  { key: 'showCurvatureGraph',  label: 'Curvature Graph' },
];

const PRESET_LIST = [
  { id: 'circle',        label: 'Circle' },
  { id: 'ellipse',       label: 'Ellipse' },
  { id: 'square',        label: 'Square' },
  { id: 'roundedSquare', label: 'Rnd Square' },
  { id: 'triangle',      label: 'Triangle' },
  { id: 'pentagon',      label: 'Pentagon' },
  { id: 'hexagon',       label: 'Hexagon' },
  { id: 'star',          label: 'Star' },
  { id: 'heart',         label: 'Heart' },
  { id: 'spiral',        label: 'Spiral' },
  { id: 'blob',          label: 'Noisy Blob' },
];

const DEMO_LIST: { id: keyof typeof Presets; label: string; title: string }[] = [
  { id: 'star',     label: 'Smooth a Star',        title: '5-pointed star with sharp inner corners' },
  { id: 'hexagon',  label: 'Smooth a Polygon',     title: 'Regular hexagon rounding into circle' },
  { id: 'blob',     label: 'Smooth Random Blob',   title: 'Noisy blob converging to circle' },
  { id: 'circle',   label: 'Shrink Circle',        title: 'Circle shrinking at constant rate' },
  { id: 'star',     label: 'High Curvature',       title: 'Star with very sharp points (high κ)' },
];

export function Sidebar({
  controls, setControls, stats,
  onPreset, onPresetPlay, onClear, onPlayPause, onStep, onReset, onFitToScreen,
  isRunning, simState, camera
}: any) {

  const handleChange = (key: string, value: unknown) =>
    setControls((c: any) => ({ ...c, [key]: value }));

  const handleExportCSV = () => {
    const pts = simState.current.points;
    const data = computeCSFForExport(pts);
    let csv = 'x,y,curvature\n';
    pts.forEach((p: any, i: number) => { csv += `${p.x.toFixed(4)},${p.y.toFixed(4)},${data[i] ?? 0}\n`; });
    download(new Blob([csv], { type: 'text/csv' }), 'csf-curve.csv');
  };

  const handleExportPNG = () => {
    const canvas = document.querySelector('canvas') as HTMLCanvasElement | null;
    if (canvas) download(dataURLtoBlob(canvas.toDataURL('image/png')), 'csf-snapshot.png');
  };

  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const lines = text.split('\n');
      const pts = [];
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(',');
        if (parts.length >= 2) {
          const x = parseFloat(parts[0]);
          const y = parseFloat(parts[1]);
          if (!isNaN(x) && !isNaN(y)) pts.push({ x, y });
        }
      }
      if (pts.length > 5) {
        simState.current.points = pts;
        simState.current.time = 0;
        simState.current.iteration = 0;
        simState.current.history = [];
        simState.current.running = false;
        setControls((c: any) => ({ ...c, drawMode: false }));
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetCamera = () => {
    camera.current = { x: 0, y: 0, scale: 1 };
  };

  return (
    <div className="w-[300px] shrink-0 bg-sidebar border-r border-border h-full flex flex-col overflow-y-auto text-foreground">
      {/* Header */}
      <div className="px-4 py-3 border-b border-border bg-card sticky top-0 z-10">
        <h1 className="text-base font-bold text-primary tracking-widest uppercase">CSF Simulation</h1>
        <p className="text-[10px] text-muted-foreground mt-0.5">Interactive Curve Shortening Flow</p>
      </div>

      {/* Playback controls */}
      <div className="px-3 py-3 border-b border-border flex gap-1.5 flex-wrap">
        <button
          onClick={onPlayPause}
          className={`flex-1 min-w-[60px] py-1.5 rounded font-bold text-xs transition-all duration-150 ${
            isRunning
              ? 'bg-destructive/90 text-white hover:bg-destructive'
              : 'bg-primary text-primary-foreground hover:bg-primary/90'
          }`}
        >
          {isRunning ? 'PAUSE' : 'PLAY'}
        </button>
        <button onClick={onStep} className="px-3 py-1.5 rounded bg-secondary text-secondary-foreground hover:bg-secondary/70 font-bold text-xs transition-colors">
          STEP
        </button>
        <button onClick={onReset} className="px-3 py-1.5 rounded bg-muted text-muted-foreground hover:bg-muted/60 font-bold text-xs transition-colors">
          RESET
        </button>
        <button onClick={onClear} className={`px-3 py-1.5 rounded font-bold text-xs transition-all ${controls.drawMode ? 'bg-primary/30 text-primary border border-primary/60' : 'bg-muted text-muted-foreground hover:bg-muted/60'}`}>
          DRAW
        </button>
      </div>

      {/* Live stats */}
      <div className="px-3 py-2.5 border-b border-border bg-[#090c10]">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">Live Statistics</p>
        <div className="font-mono text-[11px] grid grid-cols-2 gap-y-1.5 gap-x-3 text-foreground/80">
          <div>Time: <span className="text-primary">{stats.time.toFixed(4)}</span></div>
          <div>Iter: <span className="text-primary">{stats.iteration}</span></div>
          <div>Length: <span className="text-primary">{stats.length.toFixed(1)}</span></div>
          <div>Area: <span className="text-primary">{stats.area.toFixed(1)}</span></div>
          <div>Max κ: <span className="text-primary">{stats.maxCurvature.toFixed(4)}</span></div>
          <div>Min κ: <span className="text-primary">{stats.minCurvature.toFixed(4)}</span></div>
          <div>Avg κ: <span className="text-primary">{stats.avgCurvature.toFixed(4)}</span></div>
          <div>Spacing: <span className="text-primary">{stats.avgSpacing.toFixed(2)}</span></div>
          <div>Points: <span className="text-primary">{stats.numPoints}</span></div>
          <div>FPS: <span className="text-primary">{stats.fps}</span></div>
        </div>
      </div>

      {/* Parameters */}
      <div className="px-3 py-2.5 border-b border-border">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-2.5">Parameters</p>
        <div className="space-y-3">
          {[
            { key: 'dt',        label: 'Time Step (dt)',          min: 0.001, max: 0.5,  step: 0.001, fmt: (v: number) => v.toFixed(3) },
            { key: 'speed',     label: 'Speed (steps/frame)',     min: 1,     max: 60,   step: 1,     fmt: (v: number) => `${v}×` },
            { key: 'numPoints', label: 'Target Point Count',      min: 50,    max: 600,  step: 10,    fmt: (v: number) => `${v}` },
            { key: 'smoothing', label: 'Draw Smoothing Passes',   min: 0,     max: 10,   step: 1,     fmt: (v: number) => `${v}` },
          ].map(({ key, label, min, max, step, fmt }) => (
            <div key={key} className="flex flex-col gap-0.5">
              <div className="flex justify-between text-[11px]">
                <span className="text-muted-foreground">{label}</span>
                <span className="font-mono text-primary">{fmt(controls[key])}</span>
              </div>
              <input
                type="range" min={min} max={max} step={step}
                value={controls[key]}
                onChange={e => handleChange(key, key === 'numPoints' || key === 'speed' || key === 'smoothing' ? parseInt(e.target.value) : parseFloat(e.target.value))}
                className="accent-primary h-1.5"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Rendering toggles + camera */}
      <div className="px-3 py-2.5 border-b border-border">
        <div className="flex justify-between items-center mb-2">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">Rendering</p>
          <div className="flex gap-2">
            <button onClick={onFitToScreen} className="text-[10px] text-primary hover:underline">Fit</button>
            <button onClick={handleResetCamera} className="text-[10px] text-primary hover:underline">Reset Cam</button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {CHECKBOX_KEYS.map(({ key, label }) => (
            <label key={key} className="flex items-center gap-1.5 text-[11px] cursor-pointer text-foreground/80 hover:text-foreground transition-colors">
              <input
                type="checkbox"
                checked={!!controls[key]}
                onChange={e => handleChange(key, e.target.checked)}
                className="accent-primary w-3 h-3 rounded"
              />
              {label}
            </label>
          ))}
        </div>
      </div>

      {/* Presets */}
      <div className="px-3 py-2.5 border-b border-border">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">Shape Presets</p>
        <div className="grid grid-cols-3 gap-1.5">
          {PRESET_LIST.map(p => (
            <button
              key={p.id}
              onClick={() => onPreset(p.id)}
              className="px-1.5 py-1 text-[10px] bg-secondary text-secondary-foreground hover:bg-primary/20 hover:text-primary rounded border border-transparent hover:border-primary/50 transition-colors truncate"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Demo presets */}
      <div className="px-3 py-2.5 border-b border-border">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">Demonstrations</p>
        <div className="flex flex-col gap-1.5">
          {DEMO_LIST.map(d => (
            <button
              key={d.label}
              onClick={() => onPresetPlay(d.id)}
              title={d.title}
              className="px-2.5 py-1.5 text-[11px] bg-card border border-border text-foreground/80 hover:bg-primary/15 hover:text-primary hover:border-primary/50 rounded transition-all text-left"
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      {/* Export / Import */}
      <div className="px-3 py-2.5 mt-auto">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">Export / Import</p>
        <div className="grid grid-cols-2 gap-1.5">
          <button onClick={handleExportPNG} className="px-2 py-1.5 text-[11px] bg-secondary text-secondary-foreground hover:bg-secondary/70 rounded transition-colors text-center">
            Save PNG
          </button>
          <button onClick={handleExportCSV} className="px-2 py-1.5 text-[11px] bg-secondary text-secondary-foreground hover:bg-secondary/70 rounded transition-colors text-center">
            Export CSV
          </button>
          <label className="col-span-2 px-2 py-1.5 text-[11px] bg-secondary text-secondary-foreground hover:bg-secondary/70 rounded transition-colors text-center cursor-pointer">
            Import CSV
            <input type="file" accept=".csv" className="hidden" onChange={handleImportCSV} />
          </label>
        </div>
      </div>
    </div>
  );
}

// ---------- helpers ----------

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function dataURLtoBlob(dataURL: string): Blob {
  const [header, data] = dataURL.split(',');
  const mime = header.match(/:(.*?);/)![1];
  const bstr = atob(data);
  const arr = new Uint8Array(bstr.length);
  for (let i = 0; i < bstr.length; i++) arr[i] = bstr.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

// Minimal curvature scalar export (avoids importing whole csf module)
function computeCSFForExport(points: { x: number; y: number }[]): number[] {
  const n = points.length;
  const out: number[] = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    const prev = points[(i - 1 + n) % n];
    const curr = points[i];
    const next = points[(i + 1) % n];
    const ax = curr.x - prev.x, ay = curr.y - prev.y;
    const bx = next.x - curr.x, by = next.y - curr.y;
    const cross = ax * by - ay * bx;
    const mA = Math.hypot(ax, ay), mB = Math.hypot(bx, by);
    const denom = mA * mB * (mA + mB);
    out[i] = denom > 1e-12 ? (2 * cross) / denom : 0;
  }
  return out;
}

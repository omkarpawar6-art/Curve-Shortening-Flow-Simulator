import { useEffect, useRef, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { SimCanvas } from './components/SimCanvas';
import { MathPlots } from './components/MathPlots';
import { Education } from './components/Education';
import { stepCSF, resampleCurve, computeCSF, computeStats, Point, smoothPoints } from './lib/csf';
import { Presets } from './lib/presets';

export type SimState = {
  points: Point[];
  running: boolean;
  time: number;
  iteration: number;
  history: { time: number; length: number; area: number; maxK: number; avgK: number }[];
};

export default function App() {
  const [controls, setControls] = useState({
    dt: 0.05,
    speed: 1,
    numPoints: 300,
    smoothing: 2,
    showNormals: false,
    showCurvatureColors: true,
    showControlPoints: false,
    showTangents: false,
    showGrid: false,
    showBoundingBox: false,
    showCurvatureGraph: false,
    drawMode: false,
  });

  const simState = useRef<SimState>({
    points: Presets.star(300),
    running: false,
    time: 0,
    iteration: 0,
    history: []
  });

  // Remember the initial preset points for Reset
  const initialPoints = useRef<Point[]>(Presets.star(300));

  const [stats, setStats] = useState({
    time: 0,
    iteration: 0,
    length: 0,
    area: 0,
    maxCurvature: 0,
    minCurvature: 0,
    avgCurvature: 0,
    avgSpacing: 0,
    numPoints: 0,
    fps: 0,
    valid: true
  });

  const camera = useRef({ x: 0, y: 0, scale: 1 });

  const loadPreset = (name: keyof typeof Presets) => {
    const gen = Presets[name];
    if (!gen) return;
    const pts = gen(controls.numPoints);
    initialPoints.current = [...pts];
    simState.current.points = pts;
    simState.current.time = 0;
    simState.current.iteration = 0;
    simState.current.history = [];
    simState.current.running = false;
    setControls(c => ({ ...c, drawMode: false }));
    updateStats();
  };

  const loadPresetAndPlay = (name: keyof typeof Presets) => {
    const gen = Presets[name];
    if (!gen) return;
    const pts = gen(controls.numPoints);
    initialPoints.current = [...pts];
    simState.current.points = pts;
    simState.current.time = 0;
    simState.current.iteration = 0;
    simState.current.history = [];
    simState.current.running = true;
    setControls(c => ({ ...c, drawMode: false }));
    updateStats();
  };

  const resetSimulation = () => {
    simState.current.points = [...initialPoints.current];
    simState.current.time = 0;
    simState.current.iteration = 0;
    simState.current.history = [];
    simState.current.running = false;
    setControls(c => ({ ...c, drawMode: false }));
    updateStats();
  };

  const clearCanvas = () => {
    simState.current.points = [];
    simState.current.time = 0;
    simState.current.iteration = 0;
    simState.current.history = [];
    simState.current.running = false;
    setControls(c => ({ ...c, drawMode: true }));
    updateStats();
  };

  const fitToScreen = () => {
    const pts = simState.current.points;
    if (pts.length < 2) { camera.current = { x: 0, y: 0, scale: 1 }; return; }
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of pts) {
      if (p.x < minX) minX = p.x; if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x; if (p.y > maxY) maxY = p.y;
    }
    const cxW = (minX + maxX) / 2;
    const cyW = (minY + maxY) / 2;
    const canvas = document.querySelector('canvas') as HTMLCanvasElement | null;
    const W = canvas ? canvas.width : 800;
    const H = canvas ? canvas.height : 600;
    const margin = 80;
    const scaleX = (W - margin * 2) / Math.max(maxX - minX, 1);
    const scaleY = (H - margin * 2) / Math.max(maxY - minY, 1);
    const scale = Math.min(scaleX, scaleY, 5);
    camera.current = { x: -cxW * scale, y: -cyW * scale, scale };
  };

  const playPause = () => {
    simState.current.running = !simState.current.running;
    setControls(c => ({ ...c }));
  };

  const stepOnce = () => {
    simState.current.running = false;
    performSimulationSteps(1);
    setControls(c => ({ ...c }));
  };

  const controlsRef = useRef(controls);
  useEffect(() => { controlsRef.current = controls; }, [controls]);

  const performSimulationSteps = (steps: number) => {
    const { dt, numPoints } = controlsRef.current;
    let { points, time, iteration, history } = simState.current;
    if (points.length < 6) return;

    for (let i = 0; i < steps; i++) {
      const { points: newPoints, actualDt } = stepCSF(points, dt);
      points = newPoints;
      time += actualDt;   // use actual (clamped) dt for correct time tracking
      iteration += 1;

      // Periodic resampling to maintain even spacing
      if (iteration % 8 === 0) {
        points = resampleCurve(points, numPoints);
      }

      // Record history every 5 steps
      if (iteration % 5 === 0) {
        const csfData = computeCSF(points);
        const currentStats = computeStats(points, csfData);
        history.push({
          time,
          length: currentStats.length,
          area: currentStats.area,
          maxK: currentStats.maxCurvature,
          avgK: currentStats.avgCurvature
        });
        if (history.length > 500) history.shift();

        if (!currentStats.valid) {
          simState.current.running = false;
          break;
        }
      }
    }

    simState.current.points = points;
    simState.current.time = time;
    simState.current.iteration = iteration;
    simState.current.history = history;
    updateStats();
  };

  const updateStats = () => {
    const { points, time, iteration } = simState.current;
    if (points.length < 3) {
      setStats(prev => ({ ...prev, length: 0, area: 0, numPoints: 0, valid: false, time, iteration }));
      return;
    }
    const data = computeCSF(points);
    const s = computeStats(points, data);
    setStats(prev => ({ ...s, time, iteration, fps: prev.fps }));
  };

  const onDrawComplete = (newPoints: Point[]) => {
    let p = smoothPoints(newPoints, controlsRef.current.smoothing);
    p = resampleCurve(p, controlsRef.current.numPoints);
    initialPoints.current = [...p];
    simState.current.points = p;
    simState.current.time = 0;
    simState.current.iteration = 0;
    simState.current.history = [];
    simState.current.running = false;
    setControls(c => ({ ...c, drawMode: false }));
    updateStats();
  };

  // Compute stats on first mount so the panel isn't all zeros
  useEffect(() => { updateStats(); }, []);

  const lastFrameTime = useRef(performance.now());
  const frames = useRef(0);

  useEffect(() => {
    let rafId = 0;
    const loop = () => {
      const now = performance.now();
      frames.current++;
      if (now - lastFrameTime.current >= 1000) {
        setStats(s => ({ ...s, fps: frames.current }));
        frames.current = 0;
        lastFrameTime.current = now;
      }
      if (simState.current.running) {
        performSimulationSteps(controlsRef.current.speed);
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground select-none font-sans dark">
      <Sidebar
        controls={controls}
        setControls={setControls}
        stats={stats}
        onPreset={loadPreset}
        onPresetPlay={loadPresetAndPlay}
        onClear={clearCanvas}
        onPlayPause={playPause}
        onStep={stepOnce}
        onReset={resetSimulation}
        onFitToScreen={fitToScreen}
        isRunning={simState.current.running}
        simState={simState}
        camera={camera}
      />
      <div className="flex-1 flex flex-col relative overflow-hidden bg-background">
        <SimCanvas
          simState={simState}
          controls={controls}
          camera={camera}
          onDrawComplete={onDrawComplete}
        />
        <div className="flex-shrink-0 flex flex-col z-10">
          <MathPlots simState={simState} />
          <Education />
        </div>
      </div>
    </div>
  );
}

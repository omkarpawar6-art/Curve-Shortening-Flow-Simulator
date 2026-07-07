import { useEffect, useRef, useState } from 'react';
import { drawChart } from '../lib/charts';

export function MathPlots({ simState }: any) {
  const c1 = useRef<HTMLCanvasElement>(null);
  const c2 = useRef<HTMLCanvasElement>(null);
  const c3 = useRef<HTMLCanvasElement>(null);
  const c4 = useRef<HTMLCanvasElement>(null);
  
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    let raf = 0;
    const loop = () => {
      const hist = simState.current.history;
      if (hist.length > 0) {
        const lengths = hist.map((h: any) => h.length);
        const areas = hist.map((h: any) => h.area);
        const maxKs = hist.map((h: any) => h.maxK);
        const avgKs = hist.map((h: any) => h.avgK);
        
        if (c1.current) drawChart(c1.current.getContext('2d')!, lengths, c1.current.width, c1.current.height, '#3b82f6', 'Curve Length vs Time');
        if (c2.current) drawChart(c2.current.getContext('2d')!, areas, c2.current.width, c2.current.height, '#10b981', 'Area vs Time');
        if (c3.current) drawChart(c3.current.getContext('2d')!, maxKs, c3.current.width, c3.current.height, '#f59e0b', 'Max Curvature vs Time');
        if (c4.current) drawChart(c4.current.getContext('2d')!, avgKs, c4.current.width, c4.current.height, '#ef4444', 'Avg Curvature vs Time');
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [simState, open]);

  return (
    <div className="flex flex-col border-t border-border bg-sidebar">
      <button 
        className="w-full text-left px-4 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:bg-muted/50 border-b border-border transition-colors outline-none focus:ring-1 focus:ring-primary"
        onClick={() => setOpen(!open)}
      >
        {open ? 'Hide' : 'Show'} Mathematical Plots
      </button>
      {open && (
        <div className="flex flex-row overflow-x-auto p-4 gap-4 bg-sidebar min-h-[150px]">
          <canvas ref={c1} width={250} height={150} className="bg-[#090c10] border border-border rounded flex-shrink-0" />
          <canvas ref={c2} width={250} height={150} className="bg-[#090c10] border border-border rounded flex-shrink-0" />
          <canvas ref={c3} width={250} height={150} className="bg-[#090c10] border border-border rounded flex-shrink-0" />
          <canvas ref={c4} width={250} height={150} className="bg-[#090c10] border border-border rounded flex-shrink-0" />
        </div>
      )}
    </div>
  );
}

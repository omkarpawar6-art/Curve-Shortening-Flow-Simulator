import React, { useEffect, useRef } from 'react';
import { Point, computeCSF, vectorLength } from '../lib/csf';

interface HoverInfo {
  screenX: number;
  screenY: number;
  idx: number;
  x: number;
  y: number;
  curvature: number;
  normalX: number;
  normalY: number;
  tangentX: number;
  tangentY: number;
  speed: number;
}

export function SimCanvas({ simState, controls, camera, onDrawComplete }: any) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDraggingCam = useRef(false);
  const lastMouse = useRef({ x: 0, y: 0 });
  const isDrawing = useRef(false);
  const drawPoints = useRef<Point[]>([]);
  const dragPointIdx = useRef<number | null>(null);
  const hoverInfo = useRef<HoverInfo | null>(null);
  const mouseScreen = useRef({ x: -9999, y: -9999 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    // Resize observer
    const ro = new ResizeObserver(() => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (rect) { canvas.width = rect.width; canvas.height = rect.height; }
    });
    ro.observe(canvas.parentElement!);

    let rafId: number;

    const render = () => {
      const { width, height } = canvas;

      ctx.fillStyle = '#0d1117';
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.translate(width / 2 + camera.current.x, height / 2 + camera.current.y);
      ctx.scale(camera.current.scale, camera.current.scale);

      const invScale = 1 / camera.current.scale;

      // Grid
      if (controls.showGrid) {
        ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        ctx.lineWidth = invScale;
        ctx.beginPath();
        for (let x = -3000; x <= 3000; x += 50) { ctx.moveTo(x, -3000); ctx.lineTo(x, 3000); }
        for (let y = -3000; y <= 3000; y += 50) { ctx.moveTo(-3000, y); ctx.lineTo(3000, y); }
        ctx.stroke();
      }

      const pts: Point[] = simState.current.points;

      if (pts.length > 2) {
        const data = computeCSF(pts);

        // Bounding box
        if (controls.showBoundingBox) {
          let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
          pts.forEach(p => {
            if (p.x < minX) minX = p.x; if (p.y < minY) minY = p.y;
            if (p.x > maxX) maxX = p.x; if (p.y > maxY) maxY = p.y;
          });
          ctx.strokeStyle = 'rgba(255,255,255,0.2)';
          ctx.lineWidth = invScale;
          ctx.setLineDash([5 * invScale, 5 * invScale]);
          ctx.strokeRect(minX, minY, maxX - minX, maxY - minY);
          ctx.setLineDash([]);
        }

        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        // Glow pass
        ctx.beginPath();
        pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
        ctx.closePath();
        ctx.strokeStyle = 'rgba(0, 180, 255, 0.08)';
        ctx.lineWidth = 18 * invScale;
        ctx.stroke();

        // Main curve (curvature-colored or plain)
        if (controls.showCurvatureColors) {
          // Compute max curvature for normalization
          let maxAbsK = 0;
          for (let i = 0; i < pts.length; i++) {
            const k = Math.abs(data.curvatureScalars[i]);
            if (k > maxAbsK) maxAbsK = k;
          }
          const kScale = maxAbsK > 1e-12 ? 1 / maxAbsK : 1;

          ctx.lineWidth = 2 * invScale;
          for (let i = 0; i < pts.length; i++) {
            const p1 = pts[i];
            const p2 = pts[(i + 1) % pts.length];
            const kNorm = Math.min(Math.abs(data.curvatureScalars[i]) * kScale, 1);
            // Blue(240°) → green(120°) → yellow(60°) → red(0°)
            const hue = (1 - kNorm) * 240;
            const lightness = 40 + kNorm * 20; // 40%–60%
            ctx.strokeStyle = `hsl(${hue.toFixed(0)}, 100%, ${lightness.toFixed(0)}%)`;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
          }
        } else {
          ctx.beginPath();
          pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
          ctx.closePath();
          ctx.strokeStyle = '#c0d4f0';
          ctx.lineWidth = 2 * invScale;
          ctx.stroke();
        }

        // Normals and tangents
        if (controls.showNormals || controls.showTangents) {
          ctx.lineWidth = invScale;
          const arrowLen = 20 * invScale;
          const step = Math.max(1, Math.floor(pts.length / 80)); // draw every Nth
          for (let i = 0; i < pts.length; i += step) {
            const p = pts[i];
            if (controls.showNormals) {
              const n = data.normals[i];
              drawArrow(ctx, p.x, p.y, p.x + n.x * arrowLen, p.y + n.y * arrowLen, 'rgba(255,80,80,0.7)', arrowLen * 0.3);
            }
            if (controls.showTangents) {
              const t = data.tangents[i];
              drawArrow(ctx, p.x, p.y, p.x + t.x * arrowLen, p.y + t.y * arrowLen, 'rgba(80,255,120,0.7)', arrowLen * 0.3);
            }
          }
        }

        // Control points
        if (controls.showControlPoints) {
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          pts.forEach(p => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, 3 * invScale, 0, Math.PI * 2);
            ctx.fill();
          });
        }

        // Curvature radial graph
        if (controls.showCurvatureGraph) {
          ctx.beginPath();
          ctx.strokeStyle = 'rgba(255,220,0,0.4)';
          ctx.lineWidth = invScale;
          pts.forEach((p, i) => {
            const n = data.normals[i];
            const k = data.curvatureScalars[i];
            const scale = 200; // amplification for visibility
            const px = p.x + n.x * k * scale;
            const py = p.y + n.y * k * scale;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          });
          ctx.closePath();
          ctx.stroke();
        }

        // Hover: find nearest point in world space
        {
          const mx = mouseScreen.current.x;
          const my = mouseScreen.current.y;
          // Convert screen to world
          const wx = (mx - width / 2 - camera.current.x) / camera.current.scale;
          const wy = (my - height / 2 - camera.current.y) / camera.current.scale;
          const threshWorld = 20 * invScale;
          let bestDist = threshWorld;
          let bestIdx = -1;
          for (let i = 0; i < pts.length; i++) {
            const dx = pts[i].x - wx, dy = pts[i].y - wy;
            const d = Math.sqrt(dx * dx + dy * dy);
            if (d < bestDist) { bestDist = d; bestIdx = i; }
          }
          if (bestIdx >= 0) {
            const p = pts[bestIdx];
            const norm = data.normals[bestIdx];
            const tang = data.tangents[bestIdx];
            const kVec = data.vectors[bestIdx];
            hoverInfo.current = {
              screenX: mx,
              screenY: my,
              idx: bestIdx,
              x: p.x,
              y: p.y,
              curvature: data.curvatureScalars[bestIdx],
              normalX: norm.x,
              normalY: norm.y,
              tangentX: tang.x,
              tangentY: tang.y,
              speed: vectorLength(kVec.x, kVec.y),
            };
            // Highlight hovered point
            ctx.beginPath();
            ctx.arc(p.x, p.y, 5 * invScale, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255,255,255,0.9)';
            ctx.fill();
          } else {
            hoverInfo.current = null;
          }
        }
      }

      // Drawing stroke preview
      if (isDrawing.current && drawPoints.current.length > 0) {
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 2 * invScale;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        drawPoints.current.forEach((p, i) => {
          if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();
        // show start point
        if (drawPoints.current.length > 0) {
          const fp = drawPoints.current[0];
          ctx.beginPath();
          ctx.arc(fp.x, fp.y, 4 * invScale, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(0,255,180,0.8)';
          ctx.fill();
        }
      }

      ctx.restore();

      // Draw HTML-style tooltip (in screen space, after restore)
      const hi = hoverInfo.current;
      if (hi && pts.length > 2) {
        const pad = 10;
        const lines = [
          `Point #${hi.idx}`,
          `Coords   (${hi.x.toFixed(1)}, ${hi.y.toFixed(1)})`,
          `Curvature  ${hi.curvature.toFixed(5)}`,
          `Speed |κ|  ${hi.speed.toFixed(5)}`,
          `Normal   (${hi.normalX.toFixed(3)}, ${hi.normalY.toFixed(3)})`,
          `Tangent  (${hi.tangentX.toFixed(3)}, ${hi.tangentY.toFixed(3)})`,
        ];
        ctx.font = '11px "Menlo", monospace';
        const maxW = Math.max(...lines.map(l => ctx.measureText(l).width));
        const boxW = maxW + pad * 2;
        const lineH = 16;
        const boxH = lines.length * lineH + pad * 2;
        let tx = hi.screenX + 14;
        let ty = hi.screenY - boxH / 2;
        if (tx + boxW > width - 4) tx = hi.screenX - boxW - 14;
        if (ty < 4) ty = 4;
        if (ty + boxH > height - 4) ty = height - boxH - 4;

        ctx.fillStyle = 'rgba(10,16,24,0.92)';
        ctx.strokeStyle = 'rgba(0,180,255,0.5)';
        ctx.lineWidth = 1;
        roundRect(ctx, tx, ty, boxW, boxH, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#e6edf3';
        lines.forEach((line, i) => {
          if (i === 0) { ctx.fillStyle = '#47b4ff'; ctx.font = 'bold 11px "Menlo", monospace'; }
          else { ctx.fillStyle = '#a8bcd0'; ctx.font = '11px "Menlo", monospace'; }
          ctx.fillText(line, tx + pad, ty + pad + i * lineH + 11);
        });
      }

      // Draw mode hint
      if (controls.drawMode && drawPoints.current.length === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Click and drag to draw a curve', width / 2, height / 2);
        ctx.textAlign = 'left';
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => { cancelAnimationFrame(rafId); ro.disconnect(); };
  }, [simState, controls, camera]);

  const getWorldPos = (e: React.PointerEvent) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left - canvas.width / 2;
    const sy = e.clientY - rect.top - canvas.height / 2;
    return {
      x: (sx - camera.current.x) / camera.current.scale,
      y: (sy - camera.current.y) / camera.current.scale,
    };
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    const world = getWorldPos(e);

    // Draw mode: always draw
    if (controls.drawMode) {
      isDrawing.current = true;
      drawPoints.current = [world];
      return;
    }

    // Drag control point when paused + showControlPoints
    if (!simState.current.running && controls.showControlPoints) {
      const pts: Point[] = simState.current.points;
      const thresh = 15 / camera.current.scale;
      let best = -1, bestD = Infinity;
      for (let i = 0; i < pts.length; i++) {
        const dx = pts[i].x - world.x, dy = pts[i].y - world.y;
        const d = dx * dx + dy * dy;
        if (d < thresh * thresh && d < bestD) { bestD = d; best = i; }
      }
      if (best !== -1) { dragPointIdx.current = best; return; }
    }

    // Pan camera
    isDraggingCam.current = true;
    lastMouse.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    mouseScreen.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };

    if (isDraggingCam.current) {
      camera.current.x += e.clientX - lastMouse.current.x;
      camera.current.y += e.clientY - lastMouse.current.y;
      lastMouse.current = { x: e.clientX, y: e.clientY };
    } else if (isDrawing.current) {
      drawPoints.current.push(getWorldPos(e));
    } else if (dragPointIdx.current !== null) {
      simState.current.points[dragPointIdx.current] = getWorldPos(e);
    }
  };

  const handlePointerUp = () => {
    isDraggingCam.current = false;
    dragPointIdx.current = null;
    if (isDrawing.current) {
      isDrawing.current = false;
      if (drawPoints.current.length > 5) {
        onDrawComplete(drawPoints.current);
      }
      drawPoints.current = [];
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    const factor = Math.pow(0.999, e.deltaY);
    camera.current.scale = Math.max(0.05, Math.min(20, camera.current.scale * factor));
  };

  const handlePointerLeave = () => {
    mouseScreen.current = { x: -9999, y: -9999 };
    hoverInfo.current = null;
    handlePointerUp();
  };

  return (
    <div
      className="flex-1 w-full h-full relative touch-none bg-[#0d1117] overflow-hidden"
      style={{ cursor: controls.drawMode ? 'crosshair' : 'default' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      onWheel={handleWheel}
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}

// ---------- canvas helpers ----------

function drawArrow(
  ctx: CanvasRenderingContext2D,
  x1: number, y1: number, x2: number, y2: number,
  color: string, headLen: number
) {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

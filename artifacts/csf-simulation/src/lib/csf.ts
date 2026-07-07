export type Point = { x: number; y: number };

export function vectorLength(dx: number, dy: number) {
  return Math.sqrt(dx * dx + dy * dy);
}

export function distance(p1: Point, p2: Point) {
  return vectorLength(p1.x - p2.x, p1.y - p2.y);
}

export function resampleCurve(points: Point[], n: number): Point[] {
  if (points.length < 2) return points;
  const len = points.length;
  const cumDist = new Float64Array(len + 1);
  cumDist[0] = 0;
  for (let i = 0; i < len; i++) {
    const next = points[(i + 1) % len];
    cumDist[i + 1] = cumDist[i] + distance(points[i], next);
  }
  const totalLength = cumDist[len];
  if (totalLength === 0) return points;
  const step = totalLength / n;
  const newPoints: Point[] = [];
  let oldIdx = 0;
  for (let i = 0; i < n; i++) {
    const targetDist = i * step;
    while (oldIdx < len - 1 && cumDist[oldIdx + 1] < targetDist) {
      oldIdx++;
    }
    const segmentStartDist = cumDist[oldIdx];
    const segmentEndDist = cumDist[oldIdx + 1];
    const segmentLength = segmentEndDist - segmentStartDist;
    if (segmentLength < 1e-12) {
      newPoints.push({ ...points[oldIdx % len] });
    } else {
      const t = (targetDist - segmentStartDist) / segmentLength;
      const p1 = points[oldIdx % len];
      const p2 = points[(oldIdx + 1) % len];
      newPoints.push({
        x: p1.x + t * (p2.x - p1.x),
        y: p1.y + t * (p2.y - p1.y)
      });
    }
  }
  return newPoints;
}

export type CSFStats = {
  length: number;
  area: number;
  maxCurvature: number;
  minCurvature: number;
  avgCurvature: number;
  avgSpacing: number;
  numPoints: number;
  valid: boolean;
};

export type CurvatureData = {
  /** Signed scalar curvature at each point (units: 1/pixel) */
  curvatureScalars: Float64Array;
  /** Unit inward normal at each point */
  normals: { x: number; y: number }[];
  /** Unit tangent at each point */
  tangents: { x: number; y: number }[];
  /** Curvature velocity vector (κ·N) at each point — the raw evolution velocity */
  vectors: { x: number; y: number }[];
};

/**
 * Compute curvature data for a closed polygon.
 *
 * Uses the standard discrete CSF discretization:
 *   κN[i] = (û_{i→i+1} − û_{i-1→i}) / (0.5 * (|e_{i-1}| + |e_i|))
 *
 * where û_{a→b} is the unit vector from a to b and |e_i| = |P_{i+1} − P_i|.
 * This ensures curvature has the correct units (1/length), so for a circle of
 * radius R the velocity |κN| ≈ 1/R regardless of point density.
 */
export function computeCSF(points: Point[]): CurvatureData {
  const n = points.length;
  const curvatureScalars = new Float64Array(n);
  const normals: { x: number; y: number }[] = new Array(n);
  const tangents: { x: number; y: number }[] = new Array(n);
  const vectors: { x: number; y: number }[] = new Array(n);

  for (let i = 0; i < n; i++) {
    const prev = points[(i - 1 + n) % n];
    const curr = points[i];
    const next = points[(i + 1) % n];

    // Tangent: centered difference
    let tx = next.x - prev.x;
    let ty = next.y - prev.y;
    const tLen = vectorLength(tx, ty);
    if (tLen > 1e-12) { tx /= tLen; ty /= tLen; } else { tx = 1; ty = 0; }
    tangents[i] = { x: tx, y: ty };

    // Edge vectors and lengths
    const e1x = next.x - curr.x;
    const e1y = next.y - curr.y;
    const l1 = vectorLength(e1x, e1y);

    const e2x = curr.x - prev.x;
    const e2y = curr.y - prev.y;
    const l2 = vectorLength(e2x, e2y);

    // Unit edge tangents
    const u1x = l1 > 1e-12 ? e1x / l1 : 0;
    const u1y = l1 > 1e-12 ? e1y / l1 : 0;
    const u2x = l2 > 1e-12 ? e2x / l2 : 0;
    const u2y = l2 > 1e-12 ? e2y / l2 : 0;

    // Arc-length–scaled curvature vector κN = (û_{fwd} − û_{bwd}) / h_avg
    // This is the correct geometric formula; without division by h, curvature
    // would shrink as we add more points, which is wrong.
    const avgLen = 0.5 * (l1 + l2);
    let kx = 0;
    let ky = 0;
    if (avgLen > 1e-12) {
      kx = (u1x - u2x) / avgLen;
      ky = (u1y - u2y) / avgLen;
    }
    vectors[i] = { x: kx, y: ky };

    // Inward normal: direction of κN (or fallback to perpendicular tangent)
    const kLen = vectorLength(kx, ky);
    if (kLen > 1e-12) {
      normals[i] = { x: kx / kLen, y: ky / kLen };
    } else {
      normals[i] = { x: -ty, y: tx };
    }

    // Signed scalar curvature (Menger formula, units: 1/px)
    const ax = curr.x - prev.x;
    const ay = curr.y - prev.y;
    const bx = next.x - curr.x;
    const by = next.y - curr.y;
    const cross = ax * by - ay * bx;
    const magA = vectorLength(ax, ay);
    const magB = vectorLength(bx, by);
    const denom = magA * magB * (magA + magB);
    curvatureScalars[i] = denom > 1e-12 ? (2 * cross) / denom : 0;
  }

  return { curvatureScalars, normals, tangents, vectors };
}

export function computeStats(points: Point[], data: CurvatureData): CSFStats {
  const n = points.length;
  let length = 0;
  let area = 0;
  let maxK = -Infinity;
  let minK = Infinity;
  let sumK = 0;

  for (let i = 0; i < n; i++) {
    const curr = points[i];
    const next = points[(i + 1) % n];
    length += distance(curr, next);
    area += curr.x * next.y - next.x * curr.y;
    const k = Math.abs(data.curvatureScalars[i]);
    if (k > maxK) maxK = k;
    if (k < minK) minK = k;
    sumK += k;
  }
  area = Math.abs(area) * 0.5;

  return {
    length,
    area,
    maxCurvature: maxK === -Infinity ? 0 : maxK,
    minCurvature: minK === Infinity ? 0 : minK,
    avgCurvature: n > 0 ? sumK / n : 0,
    avgSpacing: n > 0 ? length / n : 0,
    numPoints: n,
    // Only "invalid" when truly collapsed
    valid: length >= 2 && n >= 6 && area >= 4
  };
}

/**
 * Advance the curve one explicit CSF step.
 *
 * Returns the new points, the curvature data computed BEFORE the step,
 * and the actual timestep used after adaptive clamping.
 *
 * Adaptive timestep: we clamp dt so that no point moves more than
 * half the minimum segment length in one step.  This prevents the
 * numerical blow-up that occurs at high-curvature corners.
 */
export function stepCSF(
  points: Point[],
  dt: number
): { points: Point[]; data: CurvatureData; actualDt: number } {
  const data = computeCSF(points);
  const n = points.length;

  let minSegSq = Infinity;
  let maxKMag = 0;

  for (let i = 0; i < n; i++) {
    const v = data.vectors[i];
    const kLen = vectorLength(v.x, v.y);
    if (kLen > maxKMag) maxKMag = kLen;

    const curr = points[i];
    const next = points[(i + 1) % n];
    const dx = next.x - curr.x;
    const dy = next.y - curr.y;
    const dSq = dx * dx + dy * dy;
    if (dSq < minSegSq) minSegSq = dSq;
  }

  // Stability clamp: displacement ≤ 0.5 * h_min
  let actualDt = dt;
  if (maxKMag > 1e-12 && minSegSq < Infinity) {
    const minSegLen = Math.sqrt(minSegSq);
    const safeDt = 0.5 * minSegLen / maxKMag;
    if (safeDt < actualDt) actualDt = safeDt;
  }

  const newPoints = new Array<Point>(n);
  for (let i = 0; i < n; i++) {
    const v = data.vectors[i];
    newPoints[i] = {
      x: points[i].x + actualDt * v.x,
      y: points[i].y + actualDt * v.y
    };
  }

  return { points: newPoints, data, actualDt };
}

export function smoothPoints(points: Point[], passes: number = 2): Point[] {
  let curr = [...points];
  for (let p = 0; p < passes; p++) {
    const next: Point[] = [];
    const n = curr.length;
    for (let i = 0; i < n; i++) {
      const p0 = curr[(i - 1 + n) % n];
      const p1 = curr[i];
      const p2 = curr[(i + 1) % n];
      next.push({
        x: p1.x * 0.5 + p0.x * 0.25 + p2.x * 0.25,
        y: p1.y * 0.5 + p0.y * 0.25 + p2.y * 0.25,
      });
    }
    curr = next;
  }
  return curr;
}

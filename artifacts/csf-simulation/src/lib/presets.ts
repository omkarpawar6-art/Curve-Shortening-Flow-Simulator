import { resampleCurve } from './csf';

export const Presets = {
  circle: (n: number) => {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      pts.push({ x: 200 * Math.cos(a), y: 200 * Math.sin(a) });
    }
    return pts;
  },
  ellipse: (n: number) => {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      pts.push({ x: 250 * Math.cos(a), y: 130 * Math.sin(a) });
    }
    return resampleCurve(pts, n);
  },
  square: (n: number) => {
    const pts = [
      {x: 150, y: 150}, {x: -150, y: 150},
      {x: -150, y: -150}, {x: 150, y: -150}
    ];
    return resampleCurve(pts, n);
  },
  roundedSquare: (n: number) => {
    const pts = [];
    const r = 40;
    const s = 150 - r;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      const x = Math.sign(cos) * s + r * cos;
      const y = Math.sign(sin) * s + r * sin;
      pts.push({ x, y });
    }
    return resampleCurve(pts, n);
  },
  triangle: (n: number) => {
    const pts = [];
    for(let i=0; i<3; i++) {
      const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
      pts.push({ x: 200 * Math.cos(a), y: 200 * Math.sin(a) });
    }
    return resampleCurve(pts, n);
  },
  pentagon: (n: number) => {
    const pts = [];
    for(let i=0; i<5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      pts.push({ x: 200 * Math.cos(a), y: 200 * Math.sin(a) });
    }
    return resampleCurve(pts, n);
  },
  hexagon: (n: number) => {
    const pts = [];
    for(let i=0; i<6; i++) {
      const a = (i / 6) * Math.PI * 2;
      pts.push({ x: 200 * Math.cos(a), y: 200 * Math.sin(a) });
    }
    return resampleCurve(pts, n);
  },
  star: (n: number) => {
    const pts = [];
    const points = 5;
    for(let i=0; i<points*2; i++) {
      const a = (i / (points*2)) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? 200 : 80;
      pts.push({ x: r * Math.cos(a), y: r * Math.sin(a) });
    }
    return resampleCurve(pts, n);
  },
  heart: (n: number) => {
    const pts = [];
    for(let i=0; i<n; i++) {
      const t = (i / n) * Math.PI * 2;
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = -(13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t));
      pts.push({ x: x * 12, y: y * 12 });
    }
    return resampleCurve(pts, n);
  },
  spiral: (n: number) => {
    const pts = [];
    for(let i=0; i<n*0.9; i++) {
      const a = (i / (n*0.9)) * Math.PI * 6;
      const r = 200 * (i / (n*0.9));
      pts.push({ x: r * Math.cos(a), y: r * Math.sin(a) });
    }
    // close the spiral
    return resampleCurve(pts, n);
  },
  blob: (n: number) => {
    const pts = [];
    for(let i=0; i<n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = 150 + 50 * Math.sin(a * 5) + 30 * Math.cos(a * 3) + (Math.random()-0.5)*20;
      pts.push({ x: r * Math.cos(a), y: r * Math.sin(a) });
    }
    return resampleCurve(pts, n);
  }
};

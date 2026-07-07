export function drawChart(
  ctx: CanvasRenderingContext2D,
  data: number[],
  width: number,
  height: number,
  color: string,
  label: string
) {
  ctx.clearRect(0, 0, width, height);
  
  if (data.length < 2) return;
  
  const min = Math.min(...data, 0);
  const max = Math.max(...data, 1e-9);
  
  const padding = 20;
  const graphWidth = width - padding * 2;
  const graphHeight = height - padding * 2;
  
  const stepX = graphWidth / (data.length - 1);
  const scaleY = graphHeight / (max - min);
  
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  
  for (let i = 0; i < data.length; i++) {
    const x = padding + i * stepX;
    const y = height - padding - (data[i] - min) * scaleY;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padding, padding);
  ctx.lineTo(padding, height - padding);
  ctx.lineTo(width - padding, height - padding);
  ctx.stroke();
  
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '10px monospace';
  ctx.fillText(label, padding, 12);
  ctx.fillText(max.toPrecision(3), 2, padding + 5);
  ctx.fillText(min.toPrecision(3), 2, height - padding + 5);
}

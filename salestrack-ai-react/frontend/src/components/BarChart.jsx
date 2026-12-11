import React, { useEffect, useRef } from 'react';
import { formatINR } from '../utils/currency';

function getNiceMax(rawMax) {
  const target = Math.max(600, rawMax);
  const rawStep = target / 3;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const normalized = rawStep / magnitude;
  let niceUnit = 1;
  if (normalized <= 1) niceUnit = 1;
  else if (normalized <= 2) niceUnit = 2;
  else if (normalized <= 5) niceUnit = 5;
  else niceUnit = 10;
  const step = niceUnit * magnitude;
  return step * 3;
}

export default function BarChart({ labels, values, colorTop = '#E66B72', colorBottom = '#F2A36F' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas || !canvas.parentElement) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const w = Math.max(240, Math.floor(rect.width));
      const h = Math.max(150, Math.floor(rect.height));
      canvas.width = w * dpr;
      canvas.height = h * dpr;

      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const maxV = getNiceMax(Math.max(0, ...values));
      ctx.font = '11px sans-serif';
      const tickLabels = [0, 1, 2, 3].map((i) => formatINR(Math.round((maxV * (3 - i)) / 3)));
      const maxTickWidth = Math.max(...tickLabels.map((lbl) => ctx.measureText(lbl).width));
      const padL = Math.max(52, Math.ceil(maxTickWidth) + 12);
      const padB = 24;
      const pw = w - padL - 12;
      const ph = h - 16 - padB;

      ctx.strokeStyle = '#F3E2D8';
      ctx.fillStyle = '#6B535D';
      for (let i = 0; i <= 3; i++) {
        const y = 16 + (ph * i) / 3;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(w - 12, y);
        ctx.stroke();
        ctx.fillText(tickLabels[i], 4, y + 4);
      }

      const step = pw / Math.max(1, labels.length);
      const bw = Math.min(34, step * 0.55);
      values.forEach((v, i) => {
        const bh = (v / maxV) * ph;
        const x = padL + step * i + (step - bw) / 2;
        const y = 16 + ph - bh;
        const grad = ctx.createLinearGradient(0, y, 0, 16 + ph);
        grad.addColorStop(0, colorTop);
        grad.addColorStop(1, colorBottom);
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, bw, bh);

        ctx.fillStyle = '#2B1F24';
        ctx.textAlign = 'center';
        ctx.fillText(labels[i], padL + step * i + step / 2, h - 6);
      });
      ctx.textAlign = 'left';
    };

    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [labels, values, colorTop, colorBottom]);

  return <canvas ref={canvasRef} className="w-full h-full block" />;
}

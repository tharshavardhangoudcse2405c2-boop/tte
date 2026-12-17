import React, { useEffect, useRef } from 'react';
import { STATION_COORDS } from '../engine/operationsSeed';
import type { ActiveTrainRun, TrainDefinition } from '../types/operations';

interface NetworkMapCanvasProps {
  activeRuns: ActiveTrainRun[];
  trains: TrainDefinition[];
  selectedTrainNumber: string | null;
  selectedStationCode: string | null;
  onSelectTrain: (trainNumber: string) => void;
  onSelectStation: (stationCode: string) => void;
}

const CORRIDORS: [string, string][] = [
  ['HWH', 'ASN'],
  ['ASN', 'DHN'],
  ['DHN', 'GAYA'],
  ['GAYA', 'DDU'],
  ['DDU', 'PRYJ'],
  ['PRYJ', 'CNB'],
  ['CNB', 'NDLS'],
  ['NDLS', 'AGC'],
  ['AGC', 'GWL'],
  ['GWL', 'VGLJ'],
  ['VGLJ', 'BPL'],
  ['BPL', 'NGP'],
  ['NGP', 'SC'],
  ['SC', 'BZA'],
  ['BZA', 'MAS'],
  ['MAS', 'SBC'],
  ['SBC', 'CAPE'],
  ['MMCT', 'ST'],
  ['ST', 'BRC'],
  ['BRC', 'ADI'],
  ['BRC', 'RTM'],
  ['RTM', 'KOTA'],
  ['KOTA', 'NDLS'],
  ['CSMT', 'PUNE'],
  ['PUNE', 'SC'],
  ['BZA', 'BBS'],
  ['BBS', 'HWH'],
  ['HWH', 'NJP'],
  ['NJP', 'GHY'],
  ['GHY', 'DBRG'],
  ['CNB', 'LKO'],
  ['LKO', 'GKP'],
  ['GKP', 'DBG'],
  ['NDLS', 'ASR'],
  ['NDLS', 'HW'],
];

export const NetworkMapCanvas: React.FC<NetworkMapCanvasProps> = ({
  activeRuns,
  selectedTrainNumber,
  selectedStationCode,
  onSelectTrain,
  onSelectStation,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    activeRuns,
    selectedTrainNumber,
    selectedStationCode,
  });
  stateRef.current = { activeRuns, selectedTrainNumber, selectedStationCode };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let pulsePhase = 0;

    const draw = () => {
      pulsePhase += 0.04;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(600, Math.round(rect.width * dpr));
      const targetH = Math.max(380, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const w = canvas.width;
      const h = canvas.height;
      const sx = w / 1000;
      const sy = h / 1000;

      ctx.clearRect(0, 0, w, h);

      // Tactical Railway Control Board Canvas
      ctx.fillStyle = '#070E1C';
      ctx.fillRect(0, 0, w, h);

      // Subtle coordinate grid
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.07)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= 1000; gx += 50) {
        ctx.beginPath();
        ctx.moveTo(gx * sx, 0);
        ctx.lineTo(gx * sx, h);
        ctx.stroke();
      }
      for (let gy = 0; gy <= 1000; gy += 50) {
        ctx.beginPath();
        ctx.moveTo(0, gy * sy);
        ctx.lineTo(w, gy * sy);
        ctx.stroke();
      }

      // Stylized Indian Subcontinent Railway Perimeter Silhouette
      ctx.beginPath();
      const outline: [number, number][] = [
        [340, 100], [450, 120], [490, 210], [640, 250], [790, 260],
        [955, 225], [965, 310], [875, 460], [770, 580], [590, 740],
        [555, 860], [440, 955], [385, 850], [235, 620], [185, 450],
        [185, 330], [260, 220],
      ];
      outline.forEach(([ox, oy], idx) => {
        if (idx === 0) ctx.moveTo(ox * sx, oy * sy);
        else ctx.lineTo(ox * sx, oy * sy);
      });
      ctx.closePath();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Trunk Track Corridors
      ctx.lineWidth = 2;
      for (const [a, b] of CORRIDORS) {
        const ca = STATION_COORDS[a];
        const cb = STATION_COORDS[b];
        if (!ca || !cb) continue;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.beginPath();
        ctx.moveTo(ca.x * sx, ca.y * sy);
        ctx.lineTo(cb.x * sx, cb.y * sy);
        ctx.stroke();
      }

      // Stations
      const { activeRuns: runs, selectedTrainNumber: selTrain, selectedStationCode: selStn } =
        stateRef.current;

      for (const [code, pt] of Object.entries(STATION_COORDS)) {
        const isMajor = ['NDLS', 'HWH', 'MMCT', 'CSMT', 'MAS', 'SBC', 'CNB', 'BPL', 'SC', 'PRYJ'].includes(code);
        const isSel = selStn === code;
        ctx.fillStyle = isSel ? '#FACC15' : isMajor ? '#E2E8F0' : '#64748B';
        ctx.beginPath();
        ctx.arc(pt.x * sx, pt.y * sy, (isSel ? 6 : isMajor ? 4 : 2.5) * Math.min(sx, sy) * 1.1, 0, Math.PI * 2);
        ctx.fill();

        if (isMajor || isSel) {
          ctx.fillStyle = isSel ? '#FACC15' : '#CBD5E1';
          ctx.font = `600 ${Math.max(10, Math.round(11 * sx))}px "IBM Plex Mono", monospace`;
          ctx.textAlign = 'left';
          ctx.fillText(code, pt.x * sx + 7, pt.y * sy + 3);
        }
      }

      // Live Moving Trains
      for (const run of runs) {
        if (run.status === 'CANCELLED') continue;
        const tx = run.lngOffset * sx;
        const ty = run.latOffset * sy;
        const isSelected = selTrain === run.trainNumber;
        const color =
          run.status === 'DELAYED'
            ? '#F59E0B'
            : run.priorityNumber === 1
            ? '#22C55E'
            : '#38BDF8';

        if (isSelected) {
          const r = 13 + Math.sin(pulsePhase) * 3;
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(tx, ty, r, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Train Marker
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(tx - 16, ty - 9, 32, 18, 4);
        ctx.fill();
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#090D16';
        ctx.font = `bold ${Math.max(9, Math.round(9.5 * sx))}px "IBM Plex Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(run.trainNumber, tx, ty + 3);
      }

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animId);
  }, []);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 1000;
    const ny = ((e.clientY - rect.top) / rect.height) * 1000;

    // Check train hit first
    for (const run of activeRuns) {
      if (Math.hypot(nx - run.lngOffset, ny - run.latOffset) < 28) {
        onSelectTrain(run.trainNumber);
        return;
      }
    }
    // Check station hit
    for (const [code, pt] of Object.entries(STATION_COORDS)) {
      if (Math.hypot(nx - pt.x, ny - pt.y) < 24) {
        onSelectStation(code);
        return;
      }
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onClick={handleClick}
      className="w-full h-full block cursor-pointer select-none rounded-lg"
    />
  );
};

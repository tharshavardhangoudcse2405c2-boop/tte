import React, { useEffect, useRef } from 'react';
import { MEDIA_ASSETS } from '../assets/media';
import type {
  CoachSpec,
  PassengerRecord,
  WeatherCondition,
} from '../types/railway';

interface CoachGameCanvasProps {
  coach: CoachSpec;
  passengers: PassengerRecord[];
  tteX: number;
  tteY: number;
  tteFacing: 'left' | 'right';
  isMoving: boolean;
  speedKmph: number;
  isHaltedAtStation: boolean;
  stationName: string;
  simTimeMinutes: number;
  weather: WeatherCondition;
  zoom: number;
  graphicsQuality: 'FHD_HIGH' | 'MEDIUM' | 'MOBILE_ECO';
  showCoachLabels: boolean;
  nearestPassengerId: string | null;
  nearestDoorSide: 'left' | 'right' | 'platform' | null;
  onSelectPassenger: (pax: PassengerRecord) => void;
  onClickWorldX: (worldX: number) => void;
  onDoorInteract: (side: 'left' | 'right' | 'platform') => void;
}

export const CoachGameCanvas: React.FC<CoachGameCanvasProps> = ({
  coach,
  passengers,
  tteX,
  tteY,
  tteFacing,
  isMoving,
  speedKmph,
  isHaltedAtStation,
  stationName,
  simTimeMinutes,
  weather,
  zoom,
  graphicsQuality,
  showCoachLabels,
  nearestPassengerId,
  nearestDoorSide,
  onSelectPassenger,
  onClickWorldX,
  onDoorInteract,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<Record<string, HTMLImageElement>>({});
  const stateRef = useRef({
    coach,
    passengers,
    tteX,
    tteY,
    tteFacing,
    isMoving,
    speedKmph,
    isHaltedAtStation,
    stationName,
    simTimeMinutes,
    weather,
    zoom,
    graphicsQuality,
    showCoachLabels,
    nearestPassengerId,
    nearestDoorSide,
  });

  stateRef.current = {
    coach,
    passengers,
    tteX,
    tteY,
    tteFacing,
    isMoving,
    speedKmph,
    isHaltedAtStation,
    stationName,
    simTimeMinutes,
    weather,
    zoom,
    graphicsQuality,
    showCoachLabels,
    nearestPassengerId,
    nearestDoorSide,
  };

  // Preload photorealistic scene images once
  useEffect(() => {
    const entries: [string, string][] = [
      ['SL', MEDIA_ASSETS.sleeperInterior],
      ['AC', MEDIA_ASSETS.acInterior],
      ['CC', MEDIA_ASSETS.chairCarInterior],
      ['PLATFORM', MEDIA_ASSETS.platformAmbience],
    ];
    for (const [key, src] of entries) {
      const img = new Image();
      img.src = src;
      imagesRef.current[key] = img;
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let worldScroll = 0;
    let walkPhase = 0;
    let fanAngle = 0;
    let lastTime = performance.now();

    const raindrops = Array.from({ length: 70 }, (_, i) => ({
      x: (i * 197) % 1920,
      y: (i * 113) % 1080,
      len: 14 + (i % 16),
      speed: 550 + (i % 5) * 90,
    }));

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const s = stateRef.current;
      const dpr =
        s.graphicsQuality === 'FHD_HIGH'
          ? Math.min(window.devicePixelRatio || 1, 2)
          : s.graphicsQuality === 'MEDIUM'
          ? 1.25
          : 1;

      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(640, Math.round(rect.width * dpr));
      const targetH = Math.max(360, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.save();
      ctx.clearRect(0, 0, w, h);

      // Update animation timers
      worldScroll += s.speedKmph * dt * 7.5;
      fanAngle += dt * 11;
      if (s.isMoving) {
        walkPhase += dt * 10;
      }

      // Compute sky/ambient colors based on time of day (0..1440 mins)
      const hour = (s.simTimeMinutes % 1440) / 60;
      const isNight = hour < 5.5 || hour >= 19.5;
      const isGolden = (hour >= 5.5 && hour < 7.5) || (hour >= 17 && hour < 19.5);

      const skyTop = isNight ? '#070B19' : isGolden ? '#1E293B' : '#38BDF8';
      const skyBottom = isNight ? '#1E293B' : isGolden ? '#F59E0B' : '#BAE6FD';

      // Camera transform mapping 1800px-wide coach space onto viewport
      const baseScale = (w / 1280) * s.zoom;
      const camX = Math.max(0, Math.min(1800 - w / baseScale, s.tteX - w / (2 * baseScale)));

      // 1. Exterior Parallax Scenery Band (Visible through Coach Windows)
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.65);
      skyGrad.addColorStop(0, skyTop);
      skyGrad.addColorStop(1, skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // Moving countryside or platform outside
      const horizonY = h * 0.48;
      if (s.isHaltedAtStation) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(0, horizonY, w, h - horizonY);
        // Yellow platform board outside window
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(w * 0.35, h * 0.25, 220 * (w / 1280), 54 * (w / 1280));
        ctx.fillStyle = '#0F172A';
        ctx.font = `bold ${Math.round(16 * (w / 1280))}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(s.stationName.toUpperCase(), w * 0.35 + 110 * (w / 1280), h * 0.25 + 34 * (w / 1280));
      } else {
        // Countryside hills & agricultural fields
        ctx.fillStyle = isNight ? '#0F1F14' : '#365314';
        ctx.fillRect(0, horizonY, w, h - horizonY);

        // Passing OHE catenary masts
        const mastSpacing = 340;
        const offset = worldScroll % mastSpacing;
        ctx.fillStyle = isNight ? '#1E293B' : '#475569';
        for (let mx = -offset; mx < w + mastSpacing; mx += mastSpacing) {
          ctx.fillRect(mx, h * 0.08, 6 * (w / 1280), h * 0.52);
          ctx.fillRect(mx, h * 0.14, 34 * (w / 1280), 3);
        }
      }

      // 2. Layered Photorealistic Coach Interior Backdrop
      const photoKey =
        s.coach.coachClass === 'CC' || s.coach.coachClass === 'EC'
          ? 'CC'
          : s.coach.coachClass === '1A' || s.coach.coachClass === '2A' || s.coach.coachClass === '3A' || s.coach.coachClass === '3E'
          ? 'AC'
          : 'SL';
      const photoImg = imagesRef.current[photoKey];

      ctx.save();
      ctx.translate(-camX * baseScale, 0);
      ctx.scale(baseScale, h / 720);

      // Draw tiled/extended high-res photographic interior across the 1800px coach corridor
      if (photoImg && photoImg.complete && photoImg.naturalWidth > 0) {
        ctx.globalAlpha = isNight ? 0.68 : 0.88;
        ctx.drawImage(photoImg, 0, 0, 1280, 720);
        ctx.save();
        ctx.translate(1800, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(photoImg, 0, 0, 720, 720);
        ctx.restore();
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(0, 0, 1800, 720);
      }

      // Subtle dark floor strip & perspective aisle overlay so characters ground realistically
      const floorGrad = ctx.createLinearGradient(0, 440, 0, 720);
      floorGrad.addColorStop(0, 'rgba(15, 23, 42, 0.15)');
      floorGrad.addColorStop(0.55, 'rgba(15, 23, 42, 0.55)');
      floorGrad.addColorStop(1, 'rgba(8, 12, 24, 0.9)');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, 440, 1800, 280);

      // Architectural Coach Bays, Window Cutouts (showing parallax), Signage & Ceiling Fans
      for (let bay = 0; bay < 9; bay++) {
        const bx = 110 + bay * 185;

        // Subtle exterior window glow frame on upper wall
        ctx.fillStyle = isNight
          ? 'rgba(15, 23, 42, 0.45)'
          : isGolden
          ? 'rgba(251, 191, 36, 0.16)'
          : 'rgba(186, 230, 253, 0.18)';
        ctx.fillRect(bx + 18, 130, 120, 155);
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx + 18, 130, 120, 155);

        // Moving landscape silhouettes visible inside window glass
        if (!s.isHaltedAtStation) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(bx + 18, 130, 120, 155);
          ctx.clip();
          const treeOff = (worldScroll + bay * 95) % 240;
          ctx.fillStyle = isNight ? 'rgba(10,18,12,0.75)' : 'rgba(22, 101, 52, 0.48)';
          ctx.beginPath();
          ctx.arc(bx + 150 - treeOff, 260, 42, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Ceiling fan (Sleeper / General) or AC Diffuser + Warm Reading Lamp
        if (s.coach.coachClass === 'SL' || s.coach.coachClass === 'GS' || s.coach.coachClass === '2S') {
          const fx = bx + 85;
          const fy = 58;
          ctx.save();
          ctx.translate(fx, fy);
          ctx.fillStyle = '#334155';
          ctx.beginPath();
          ctx.arc(0, 0, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.rotate(fanAngle + bay);
          ctx.fillStyle = 'rgba(203, 213, 225, 0.65)';
          ctx.fillRect(-34, -3, 68, 6);
          ctx.fillRect(-3, -34, 6, 68);
          ctx.restore();
        } else if (isNight) {
          // Warm LED reading glow
          const glow = ctx.createRadialGradient(bx + 80, 165, 4, bx + 80, 165, 90);
          glow.addColorStop(0, 'rgba(253, 224, 71, 0.35)');
          glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
          ctx.fillStyle = glow;
          ctx.fillRect(bx - 10, 75, 180, 180);
        }

        // Crisp Indian Railways Bay & Berth Signage
        if (s.showCoachLabels && s.coach.coachClass !== 'PC') {
          const startSeat = bay * 8 + 1;
          const endSeat = Math.min(s.coach.totalBerths, (bay + 1) * 8);
          if (startSeat <= s.coach.totalBerths) {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
            ctx.fillRect(bx + 20, 92, 116, 24);
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.6)';
            ctx.lineWidth = 1;
            ctx.strokeRect(bx + 20, 92, 116, 24);
            ctx.fillStyle = '#FACC15';
            ctx.font = '600 11px "IBM Plex Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`BERTHS ${startSeat}–${endSeat}`, bx + 78, 108);
          }
        }
      }

      // Left & Right Vestibule Doors + Washbasin Area
      const drawVestibuleDoor = (dx: number, label: string, highlighted: boolean) => {
        ctx.fillStyle = highlighted ? '#1E3A8A' : '#1E293B';
        ctx.fillRect(dx, 140, 72, 340);
        ctx.strokeStyle = highlighted ? '#FACC15' : '#64748B';
        ctx.lineWidth = highlighted ? 3 : 2;
        ctx.strokeRect(dx, 140, 72, 340);
        // Glass porthole
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(dx + 16, 175, 40, 95);
        ctx.fillStyle = '#F8FAFC';
        ctx.font = 'bold 11px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(label, dx + 36, 128);
      };

      drawVestibuleDoor(18, 'PREV COACH', s.nearestDoorSide === 'left');
      drawVestibuleDoor(1710, 'NEXT COACH', s.nearestDoorSide === 'right');

      // Platform Door Indicator when halted at station
      if (s.isHaltedAtStation) {
        ctx.fillStyle = s.nearestDoorSide === 'platform' ? 'rgba(21, 128, 61, 0.92)' : 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(830, 110, 150, 32);
        ctx.strokeStyle = '#4ADE80';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(830, 110, 150, 32);
        ctx.fillStyle = '#ECFDF5';
        ctx.font = 'bold 11px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('PLATFORM EXIT [E]', 905, 130);
      }

      // 3. Depth-Sorted Animated 2D Characters (Passengers + TTE Officer)
      const renderables: { y: number; draw: () => void }[] = [];

      const coachPassengers = s.passengers.filter(
        (p) => p.coachId === s.coach.coachId && p.reservationStatus !== 'Cancelled'
      );

      for (const pax of coachPassengers) {
        // Show interactive & sampled passengers cleanly without cluttering aisle
        const charY = pax.yLane === 'top' ? 470 : pax.yLane === 'aisle' ? 535 : 590;
        renderables.push({
          y: charY,
          draw: () =>
            drawHumanCharacter(ctx, {
              x: pax.xPos,
              y: charY,
              isTTE: false,
              facing: pax.xPos < s.tteX ? 'right' : 'left',
              walkCycle: 0,
              isSeated: pax.isSeated,
              skinTone: pax.skinTone,
              garmentColor: pax.garmentColor,
              attireStyle: pax.attireStyle,
              label: `${pax.name.split(' ')[0]} · #${pax.seatNumber}`,
              checked: pax.checked,
              hasIssue: pax.scenario !== 'VALID' && !pax.irregularityResolved,
              isHighlighted: s.nearestPassengerId === pax.id,
            }),
        });
      }

      // TTE Player Character
      renderables.push({
        y: s.tteY,
        draw: () =>
          drawHumanCharacter(ctx, {
            x: s.tteX,
            y: s.tteY,
            isTTE: true,
            facing: s.tteFacing,
            walkCycle: s.isMoving ? walkPhase : 0,
            isSeated: false,
            skinTone: '#C68B59',
            garmentColor: '#0F172A',
            attireStyle: 'formal',
            label: 'TTE ON DUTY',
            checked: true,
            hasIssue: false,
            isHighlighted: false,
          }),
      });

      renderables.sort((a, b) => a.y - b.y);
      for (const item of renderables) {
        item.draw();
      }

      // Coach Banner Plaque inside interior
      if (s.showCoachLabels) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.fillRect(110, 26, 290, 38);
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.strokeRect(110, 26, 290, 38);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 14px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`COACH ${s.coach.coachId} · ${s.coach.label.toUpperCase()}`, 124, 50);
      }

      ctx.restore();

      // 4. Night / Weather Atmospheric Overlay
      if (isNight) {
        ctx.fillStyle = 'rgba(7, 11, 25, 0.28)';
        ctx.fillRect(0, 0, w, h);
      }
      if (s.weather === 'Monsoon' || s.weather === 'Light Rain') {
        const count = s.weather === 'Monsoon' ? raindrops.length : 30;
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.38)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const drop = raindrops[i];
          drop.y = (drop.y + drop.speed * dt) % 1080;
          drop.x = (drop.x - 160 * dt + 1920) % 1920;
          const rx = (drop.x / 1920) * w;
          const ry = (drop.y / 1080) * h;
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 5, ry + drop.len);
        }
        ctx.stroke();
      } else if (s.weather === 'Morning Mist') {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.14)';
        ctx.fillRect(0, 0, w, h);
      }

      ctx.restore();
      animId = requestAnimationFrame(renderFrame);
    };

    animId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(animId);
  }, []);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Convert screen click to 1800x720 world coordinates
    const scaleX = (rect.width / 1280) * zoom;
    const camX = Math.max(0, Math.min(1800 - rect.width / scaleX, tteX - rect.width / (2 * scaleX)));
    const worldX = clickX / scaleX + camX;
    const worldY = (clickY / rect.height) * 720;

    // Check door clicks
    if (worldX < 100 && worldY > 130 && worldY < 500) {
      onDoorInteract('left');
      return;
    }
    if (worldX > 1700 && worldY > 130 && worldY < 500) {
      onDoorInteract('right');
      return;
    }
    if (isHaltedAtStation && worldX > 820 && worldX < 990 && worldY < 160) {
      onDoorInteract('platform');
      return;
    }

    // Check passenger click
    const coachPax = passengers.filter(
      (p) => p.coachId === coach.coachId && p.reservationStatus !== 'Cancelled'
    );
    let clickedPax: PassengerRecord | null = null;
    let bestDist = 52;
    for (const pax of coachPax) {
      const charY = pax.yLane === 'top' ? 470 : pax.yLane === 'aisle' ? 535 : 590;
      const dist = Math.hypot(worldX - pax.xPos, worldY - (charY - 55));
      if (dist < bestDist) {
        bestDist = dist;
        clickedPax = pax;
      }
    }

    if (clickedPax) {
      onSelectPassenger(clickedPax);
    } else {
      onClickWorldX(Math.max(95, Math.min(1705, worldX)));
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onClick={handleCanvasClick}
      className="w-full h-full block cursor-crosshair select-none touch-none"
    />
  );
};

function drawHumanCharacter(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    isTTE: boolean;
    facing: 'left' | 'right';
    walkCycle: number;
    isSeated: boolean;
    skinTone: string;
    garmentColor: string;
    attireStyle: string;
    label: string;
    checked: boolean;
    hasIssue: boolean;
    isHighlighted: boolean;
  }
) {
  ctx.save();
  ctx.translate(opts.x, opts.y);

  // Soft floor contact shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Selection / Interaction Halo
  if (opts.isHighlighted) {
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const bob = opts.walkCycle > 0 ? Math.abs(Math.sin(opts.walkCycle)) * 4 : 0;
  const legSwing = opts.walkCycle > 0 ? Math.sin(opts.walkCycle) * 10 : 0;
  const dir = opts.facing === 'right' ? 1 : -1;

  ctx.save();
  ctx.translate(0, -bob);
  ctx.scale(dir, 1);

  const standOffset = opts.isSeated ? 20 : 0;

  // Legs / Trousers / Saree lower drape
  if (!opts.isSeated) {
    ctx.strokeStyle = opts.isTTE ? '#0F172A' : '#1E293B';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -48);
    ctx.lineTo(-6 + legSwing, -4);
    ctx.moveTo(6, -48);
    ctx.lineTo(6 - legSwing, -4);
    ctx.stroke();
    // Shoes
    ctx.fillStyle = '#090D16';
    ctx.fillRect(-10 + legSwing, -6, 12, 6);
    ctx.fillRect(2 - legSwing, -6, 12, 6);
  } else {
    // Seated knees
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-12, -32, 24, 24);
  }

  // Torso (TTE Black Blazer Coat vs Passenger Indian/Casual Attire)
  const torsoTop = -98 + standOffset;
  ctx.fillStyle = opts.isTTE ? '#111827' : opts.garmentColor;
  ctx.beginPath();
  ctx.roundRect(-16, torsoTop, 32, 52, 7);
  ctx.fill();

  if (opts.isTTE) {
    // Crisp White Shirt V-collar & Black Tie
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(-6, torsoTop);
    ctx.lineTo(6, torsoTop);
    ctx.lineTo(0, torsoTop + 20);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#991B1B'; // TTE Tie accent
    ctx.fillRect(-1.5, torsoTop + 6, 3, 18);

    // Brass Railway Badge & Red/Black TTE Armband
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(8, torsoTop + 14, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#DC2626';
    ctx.fillRect(-17, torsoTop + 16, 6, 10);
  } else if (opts.attireStyle === 'saree') {
    // Diagonal saree pallu accent
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.7)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-14, torsoTop + 4);
    ctx.lineTo(14, torsoTop + 46);
    ctx.stroke();
  }

  // Arms & HHT Tablet for TTE
  ctx.strokeStyle = opts.isTTE ? '#111827' : opts.garmentColor;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, torsoTop + 8);
  ctx.lineTo(-18 - legSwing * 0.4, torsoTop + 34);
  ctx.moveTo(14, torsoTop + 8);
  ctx.lineTo(18 + legSwing * 0.4, torsoTop + 30);
  ctx.stroke();

  if (opts.isTTE) {
    // Glowing HHT Hand-Held Terminal in right hand
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(14, torsoTop + 22, 10, 14);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(14, torsoTop + 22, 10, 14);
  }

  // Head & Hair
  const headY = torsoTop - 16;
  ctx.fillStyle = opts.skinTone;
  ctx.beginPath();
  ctx.arc(0, headY, 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = opts.attireStyle === 'elderly' ? '#CBD5E1' : '#1E1B18';
  ctx.beginPath();
  ctx.arc(0, headY - 4, 13.5, Math.PI, Math.PI * 2);
  ctx.fill();

  // Eye
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(5, headY - 1, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Overhead Tag / Status Marker
  const tagY = opts.isSeated ? -115 : -135;
  if (opts.isTTE) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(-44, tagY - 18, 88, 18);
    ctx.fillStyle = '#FACC15';
    ctx.font = 'bold 10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(opts.label, 0, tagY - 5);
  } else {
    const tagBg = opts.isHighlighted
      ? 'rgba(250, 204, 21, 0.96)'
      : !opts.checked
      ? 'rgba(185, 28, 28, 0.92)'
      : opts.hasIssue
      ? 'rgba(217, 119, 6, 0.92)'
      : 'rgba(15, 23, 42, 0.78)';
    const tagText = opts.isHighlighted ? '#0F172A' : '#FFFFFF';
    ctx.fillStyle = tagBg;
    ctx.fillRect(-52, tagY - 20, 104, 20);
    ctx.fillStyle = tagText;
    ctx.font = '600 10px "Public Sans", sans-serif';
    ctx.textAlign = 'center';
    const prefix = !opts.checked ? '! ' : opts.hasIssue ? '? ' : '✓ ';
    ctx.fillText(`${prefix}${opts.label}`, 0, tagY - 6);
  }

  ctx.restore();
}

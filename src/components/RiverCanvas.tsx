import React, { useEffect, useRef } from 'react';
import { soundEngine } from '../game/audio';
import {
  BALANCE,
  computeCastDistanceRatio,
  getMagnetRadiusPx,
  getRiverById,
  getRopeMaxDepthM,
  pickRiverItemAtDepth,
  stepTensionAndReel,
} from '../game/rules';
import type { CollectibleItem, GamePhase, TutorialStep, UpgradeTrackId } from '../game/types';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'drop' | 'bubble' | 'spark';
}

interface Props {
  phase: GamePhase;
  riverId: string;
  upgradeLevels: Record<UpgradeTrackId, number>;
  tutorialDone: boolean;
  tutorialStep: TutorialStep;
  retrySignal: number;
  onTutorialStepChange: (step: TutorialStep) => void;
  onPhaseChange: (phase: GamePhase) => void;
  onCatchLanded: (item: CollectibleItem, depthM: number) => void;
  onLineSnapped: (item: CollectibleItem, depthM: number) => void;
  tensionFillRef: React.RefObject<HTMLDivElement | null>;
  tensionLabelRef: React.RefObject<HTMLSpanElement | null>;
  depthLabelRef: React.RefObject<HTMLSpanElement | null>;
  tensionTrackRef: React.RefObject<HTMLDivElement | null>;
}

const PARTICLE_POOL_SIZE = 64;

export const RiverCanvas: React.FC<Props> = ({
  phase,
  riverId,
  upgradeLevels,
  tutorialDone,
  tutorialStep,
  retrySignal,
  onTutorialStepChange,
  onPhaseChange,
  onCatchLanded,
  onLineSnapped,
  tensionFillRef,
  tensionLabelRef,
  depthLabelRef,
  tensionTrackRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({
    phase,
    riverId,
    upgradeLevels,
    tutorialDone,
    tutorialStep,
    onTutorialStepChange,
    onPhaseChange,
    onCatchLanded,
    onLineSnapped,
  });
  propsRef.current = {
    phase,
    riverId,
    upgradeLevels,
    tutorialDone,
    tutorialStep,
    onTutorialStepChange,
    onPhaseChange,
    onCatchLanded,
    onLineSnapped,
  };

  const simRef = useRef({
    time: 0,
    castProgress: 0,
    castStartX: 0,
    castStartY: 0,
    castTargetX: 0,
    castTargetY: 0,
    magnetX: 0,
    magnetY: 0,
    depthM: 0,
    targetDepthM: 4,
    tension: 0,
    isHolding: false,
    isDraggingCast: false,
    dragStartX: 0,
    dragStartY: 0,
    dragCurrentX: 0,
    dragCurrentY: 0,
    dragStartTime: 0,
    hookedItem: null as CollectibleItem | null,
    hookedDepthM: 0,
    struggleTimer: 2.0,
    struggleRemaining: 0,
    trauma: 0,
    splashX: 0,
    splashAge: 99,
    glints: Array.from({ length: 7 }, (_, i) => ({
      nx: 0.16 + ((i * 0.13) % 0.72),
      ny: 0.52 + ((i * 0.17) % 0.4),
      phase: i * 1.1,
    })),
    particles: Array.from({ length: PARTICLE_POOL_SIZE }, (): Particle => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 3,
      life: 0,
      maxLife: 0.5,
      color: '#ffffff',
      kind: 'drop',
    })),
    particleCursor: 0,
  });

  // Handle retry from snapped line rewarded ad
  useEffect(() => {
    if (retrySignal > 0 && simRef.current.hookedItem) {
      const sim = simRef.current;
      sim.tension = 0.28;
      sim.struggleRemaining = 0;
      sim.struggleTimer = 2.2;
      sim.isHolding = false;
      propsRef.current.onPhaseChange('REELING');
    }
  }, [retrySignal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = canvas.clientWidth || 390;
    let height = canvas.clientHeight || 844;

    const resize = () => {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      width = Math.max(300, rect.width);
      height = Math.max(420, rect.height);
      const rawDpr = window.devicePixelRatio || 1;
      const dpr = width > 600 ? 1 : Math.min(rawDpr, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const spawnBurst = (
      x: number,
      y: number,
      count: number,
      kind: Particle['kind'],
      color: string
    ) => {
      const sim = simRef.current;
      for (let i = 0; i < count; i++) {
        const p = sim.particles[sim.particleCursor];
        sim.particleCursor = (sim.particleCursor + 1) % PARTICLE_POOL_SIZE;
        p.active = true;
        p.x = x + (Math.random() - 0.5) * 14;
        p.y = y + (Math.random() - 0.5) * 8;
        const angle =
          kind === 'drop'
            ? -Math.PI * (0.15 + Math.random() * 0.7)
            : Math.random() * Math.PI * 2;
        const speed = kind === 'bubble' ? 28 + Math.random() * 35 : 55 + Math.random() * 115;
        p.vx = Math.cos(angle) * speed;
        p.vy = kind === 'bubble' ? -(35 + Math.random() * 45) : Math.sin(angle) * speed;
        p.radius = kind === 'spark' ? 2.5 + Math.random() * 2 : 2.5 + Math.random() * 3.5;
        p.maxLife = kind === 'bubble' ? 0.9 : 0.48 + Math.random() * 0.25;
        p.life = p.maxLife;
        p.color = color;
        p.kind = kind;
      }
    };

    const launchCast = (ratio: number, aimOffsetNorm: number) => {
      const sim = simRef.current;
      const { upgradeLevels: levels, tutorialDone: tutDone, onPhaseChange: setPhase } = propsRef.current;
      const maxRope = getRopeMaxDepthM(levels.rope);
      const river = getRiverById(propsRef.current.riverId);
      const effectiveMax = Math.min(river.maxDepthMeters, maxRope);
      const dockTipX = width * 0.5 - 24;
      const dockTipY = height * 0.28 - 44;

      sim.castStartX = dockTipX;
      sim.castStartY = dockTipY;
      const clampedOffset = Math.max(-0.28, Math.min(0.28, aimOffsetNorm));
      sim.castTargetX = width * (0.5 + clampedOffset);
      sim.castTargetY = height * 0.295;
      sim.castProgress = 0;
      sim.depthM = 0;
      sim.targetDepthM = Number((effectiveMax * (0.42 + ratio * 0.54)).toFixed(1));
      sim.tension = 0;
      sim.hookedItem = null;
      sim.struggleRemaining = 0;
      sim.struggleTimer = 1.9;
      sim.isHolding = false;

      soundEngine.unlock();
      soundEngine.playCast();
      if (!tutDone) {
        propsRef.current.onTutorialStepChange('HOLD');
      }
      setPhase('CASTING');
    };

    const onPointerDown = (e: PointerEvent) => {
      soundEngine.unlock();
      const sim = simRef.current;
      const curPhase = propsRef.current.phase;
      if (curPhase === 'CAST_READY') {
        sim.isDraggingCast = true;
        sim.dragStartX = e.clientX;
        sim.dragStartY = e.clientY;
        sim.dragCurrentX = e.clientX;
        sim.dragCurrentY = e.clientY;
        sim.dragStartTime = performance.now();
        canvas.setPointerCapture?.(e.pointerId);
      } else if (curPhase === 'REELING') {
        sim.isHolding = true;
        canvas.setPointerCapture?.(e.pointerId);
      } else if (curPhase === 'SINKING') {
        // Allowing early hold to accelerate sink slightly or prepare reel
        sim.isHolding = true;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const sim = simRef.current;
      if (!sim.isDraggingCast) return;
      sim.dragCurrentX = e.clientX;
      sim.dragCurrentY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const sim = simRef.current;
      if (sim.isDraggingCast && propsRef.current.phase === 'CAST_READY') {
        sim.isDraggingCast = false;
        const dy = sim.dragStartY - e.clientY; // positive when swiped up
        const dx = e.clientX - sim.dragStartX;
        const elapsedSec = Math.max(0.05, (performance.now() - sim.dragStartTime) / 1000);
        if (dy >= 22) {
          const velocity = dy / elapsedSec;
          const ratio = computeCastDistanceRatio(dy, velocity);
          launchCast(ratio, dx / Math.max(240, width));
        }
      }
      sim.isHolding = false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        const curPhase = propsRef.current.phase;
        if (curPhase === 'CAST_READY') {
          e.preventDefault();
          launchCast(0.74, (Math.random() - 0.5) * 0.14);
        } else if (curPhase === 'REELING') {
          e.preventDefault();
          simRef.current.isHolding = true;
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        simRef.current.isHolding = false;
      }
    };

    const clearInputs = () => {
      simRef.current.isHolding = false;
      simRef.current.isDraggingCast = false;
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', clearInputs);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);

    let cachedGradKey = '';
    let cachedSkyGrad: CanvasGradient | null = null;
    let cachedWaterGrad: CanvasGradient | null = null;

    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      const sim = simRef.current;
      sim.time += dt;
      sim.splashAge += dt;
      sim.trauma = Math.max(0, sim.trauma - dt * 2.4);

      const {
        phase: curPhase,
        riverId: curRiverId,
        upgradeLevels: levels,
        tutorialDone: tutDone,
        tutorialStep: tutStep,
        onTutorialStepChange: setTutStep,
        onPhaseChange: setPhase,
        onCatchLanded: handleCatch,
        onLineSnapped: handleSnap,
      } = propsRef.current;

      const river = getRiverById(curRiverId);
      const waterlineY = curPhase === 'TITLE' ? height * 0.345 : height * 0.28;
      const riverbedY = height - 26;
      const dockTipX = width * 0.5 - 24;
      const dockTipY = waterlineY - 44;

      const gradKey = `${width}x${height}:${curRiverId}:${Math.round(waterlineY)}`;
      if (gradKey !== cachedGradKey) {
        cachedGradKey = gradKey;
        const sg = ctx.createLinearGradient(0, 0, 0, waterlineY);
        sg.addColorStop(0, '#BAE6FD');
        sg.addColorStop(0.65, '#E0F2FE');
        sg.addColorStop(1, '#FEF3C7');
        cachedSkyGrad = sg;

        const wg = ctx.createLinearGradient(0, waterlineY, 0, height);
        wg.addColorStop(0, river.waterTopColor);
        wg.addColorStop(0.28, river.waterMidColor);
        wg.addColorStop(1, river.waterDeepColor);
        cachedWaterGrad = wg;
      }

      // Update simulation by phase
      if (curPhase === 'TITLE' || curPhase === 'CAST_READY') {
        sim.magnetX = dockTipX;
        sim.magnetY = dockTipY + 26 + Math.sin(sim.time * 2.4) * 4;
        sim.tension = 0;
        sim.depthM = 0;
      } else if (curPhase === 'CASTING') {
        sim.castProgress += dt * 2.15;
        const t = Math.min(1, sim.castProgress);
        const arcHeight = Math.sin(t * Math.PI) * 90;
        sim.magnetX = sim.castStartX + (sim.castTargetX - sim.castStartX) * t;
        sim.magnetY = sim.castStartY + (sim.castTargetY - sim.castStartY) * t - arcHeight;
        if (t >= 1) {
          soundEngine.playSplash();
          spawnBurst(sim.magnetX, waterlineY, 14, 'drop', '#E0F2FE');
          sim.splashX = sim.magnetX;
          sim.splashAge = 0;
          sim.trauma = 0.22;
          setPhase('SINKING');
        }
      } else if (curPhase === 'SINKING') {
        const sinkRate = sim.isHolding ? 5.6 : 4.1;
        sim.depthM = Math.min(sim.targetDepthM, sim.depthM + sinkRate * dt);
        const maxRiverDepth = Math.max(river.maxDepthMeters, getRopeMaxDepthM(levels.rope));
        const depthNorm = Math.min(1, sim.depthM / maxRiverDepth);
        sim.magnetY = waterlineY + 14 + depthNorm * (riverbedY - waterlineY - 34);
        sim.magnetX += Math.sin(sim.time * 2.1) * 14 * dt;

        if (Math.random() < dt * 7) {
          spawnBurst(sim.magnetX, sim.magnetY - 8, 1, 'bubble', '#BAE6FD');
        }

        if (sim.depthM >= sim.targetDepthM * 0.94) {
          const picked = pickRiverItemAtDepth(
            curRiverId,
            sim.depthM,
            levels.magnet,
            Math.random,
            !tutDone
          );
          sim.hookedItem = picked;
          sim.hookedDepthM = Number(sim.depthM.toFixed(1));
          sim.tension = 0.22;
          sim.struggleTimer = tutDone ? 1.8 + Math.random() * 1.4 : 1.1;
          sim.struggleRemaining = 0;
          sim.trauma = 0.32;
          soundEngine.playClink();
          spawnBurst(sim.magnetX, sim.magnetY, 12, 'spark', '#FDE047');
          setPhase('REELING');
        }
      } else if (curPhase === 'REELING' && sim.hookedItem) {
        if (sim.struggleRemaining > 0) {
          sim.struggleRemaining = Math.max(0, sim.struggleRemaining - dt);
        } else {
          sim.struggleTimer -= dt;
          if (sim.struggleTimer <= 0) {
            sim.struggleRemaining = BALANCE.tension.struggleDurationSec;
            sim.struggleTimer =
              BALANCE.tension.struggleIntervalMinSec +
              Math.random() *
                (BALANCE.tension.struggleIntervalMaxSec - BALANCE.tension.struggleIntervalMinSec);
          }
        }

        const step = stepTensionAndReel({
          tension: sim.tension,
          depthM: sim.depthM,
          maxDepthM: getRopeMaxDepthM(levels.rope),
          isHolding: sim.isHolding,
          isStruggling: sim.struggleRemaining > 0,
          itemPullResistance: sim.hookedItem.pullResistance,
          ropeLevel: levels.rope,
          reelLevel: levels.reel,
          dt,
        });

        sim.tension = step.tension;
        sim.depthM = step.depthM;

        if (sim.isHolding) {
          soundEngine.playReelTick(sim.tension);
          if (Math.random() < dt * 9) {
            spawnBurst(sim.magnetX, sim.magnetY, 1, 'bubble', '#E0F2FE');
          }
        }

        // Tutorial progression during reeling
        if (!tutDone) {
          if (tutStep === 'HOLD' && sim.isHolding && sim.tension >= 0.56) {
            setTutStep('EASE');
          } else if (tutStep === 'EASE' && !sim.isHolding && sim.tension <= 0.42) {
            setTutStep('DONE');
          }
        }

        const maxRiverDepth = Math.max(river.maxDepthMeters, getRopeMaxDepthM(levels.rope));
        const depthNorm = Math.min(1, sim.depthM / maxRiverDepth);
        sim.magnetY = waterlineY + 12 + depthNorm * (riverbedY - waterlineY - 34);
        const tensionShake = step.zone === 'DANGER' ? (Math.random() - 0.5) * 4 : 0;
        sim.magnetX =
          sim.castTargetX +
          Math.sin(sim.time * (sim.struggleRemaining > 0 ? 18 : 3)) *
            (sim.struggleRemaining > 0 ? 5 : 2) +
          tensionShake;

        if (step.snapped) {
          soundEngine.playSnap();
          sim.trauma = 0.55;
          sim.isHolding = false;
          spawnBurst(sim.magnetX, waterlineY, 16, 'drop', '#FDA4AF');
          handleSnap(sim.hookedItem, sim.hookedDepthM);
        } else if (step.surfaced) {
          soundEngine.playCatch(
            sim.hookedItem.rarity === 'Rare' ||
              sim.hookedItem.rarity === 'Epic' ||
              sim.hookedItem.isMysteryCrate
          );
          sim.trauma = 0.26;
          sim.isHolding = false;
          spawnBurst(sim.magnetX, waterlineY, 18, 'drop', '#FEF08A');
          handleCatch(sim.hookedItem, sim.hookedDepthM);
        }
      }

      // Update ref-driven Tension Gauge DOM directly at 60Hz (zero React re-renders)
      if (tensionTrackRef.current) {
        tensionTrackRef.current.style.opacity = curPhase === 'REELING' ? '1' : '0';
      }
      if (tensionFillRef.current) {
        const pct = Math.round(sim.tension * 100);
        tensionFillRef.current.style.height = `${pct}%`;
        if (sim.tension > 0.75) {
          tensionFillRef.current.style.backgroundColor = '#E11D48';
        } else if (sim.tension >= 0.2) {
          tensionFillRef.current.style.backgroundColor = '#10B981';
        } else {
          tensionFillRef.current.style.backgroundColor = '#38BDF8';
        }
      }
      if (tensionLabelRef.current) {
        if (sim.tension > 0.75) {
          tensionLabelRef.current.textContent = 'EASE!';
          tensionLabelRef.current.style.color = '#FFE4E6';
        } else if (sim.isHolding) {
          tensionLabelRef.current.textContent = 'SAFE';
          tensionLabelRef.current.style.color = '#D1FAE5';
        } else {
          tensionLabelRef.current.textContent = 'HOLD';
          tensionLabelRef.current.style.color = '#E0F2FE';
        }
      }
      if (depthLabelRef.current) {
        depthLabelRef.current.textContent = `${sim.depthM.toFixed(1)}m`;
      }

      // Update pooled particles
      for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
        const p = sim.particles[i];
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === 'drop') {
          p.vy += 260 * dt;
        }
      }

      // ================= RENDER =================
      ctx.save();
      if (sim.trauma > 0) {
        const shake = sim.trauma * sim.trauma * 9;
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      }

      // 1. Sunlit sky
      if (cachedSkyGrad) {
        ctx.fillStyle = cachedSkyGrad;
        ctx.fillRect(0, 0, width, waterlineY + 6);
      }

      // Sun disc
      ctx.fillStyle = 'rgba(253, 224, 71, 0.55)';
      ctx.beginPath();
      ctx.arc(width * 0.82, height * 0.09, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(width * 0.82, height * 0.09, 24, 0, Math.PI * 2);
      ctx.fill();

      // Gentle clouds
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      const cloudShift = (sim.time * 8) % (width + 180);
      for (let c = 0; c < 2; c++) {
        const cx = ((cloudShift + c * (width * 0.55)) % (width + 160)) - 80;
        const cy = height * (0.08 + c * 0.05);
        ctx.beginPath();
        ctx.arc(cx, cy, 20, 0, Math.PI * 2);
        ctx.arc(cx + 18, cy - 6, 24, 0, Math.PI * 2);
        ctx.arc(cx + 38, cy, 18, 0, Math.PI * 2);
        ctx.fill();
      }

      // Distant riverbank hills
      ctx.fillStyle = '#65A30D';
      ctx.beginPath();
      ctx.moveTo(0, waterlineY);
      ctx.quadraticCurveTo(width * 0.25, waterlineY - 42, width * 0.55, waterlineY - 14);
      ctx.quadraticCurveTo(width * 0.8, waterlineY - 46, width, waterlineY - 12);
      ctx.lineTo(width, waterlineY + 6);
      ctx.lineTo(0, waterlineY + 6);
      ctx.closePath();
      ctx.fill();

      // Wooden Dock on left-center
      const dockW = Math.min(185, width * 0.48);
      const dockStartX = dockTipX - dockW + 18;
      const dockY = waterlineY - 38;
      ctx.fillStyle = '#78350F';
      ctx.fillRect(dockStartX + 24, dockY + 12, 10, 44);
      ctx.fillRect(dockTipX - 18, dockY + 12, 10, 44);
      ctx.fillStyle = '#B45309';
      ctx.fillRect(dockStartX, dockY, dockW, 16);
      ctx.fillStyle = '#D97706';
      for (let p = 0; p < 5; p++) {
        ctx.fillRect(dockStartX + p * (dockW / 5), dockY, dockW / 5 - 3, 7);
      }

      // Stylized cheerful fisher character on dock
      const charX = dockTipX - 28;
      const charY = dockY;
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(charX, charY - 22, 10, 0, Math.PI * 2); // straw hat brim
      ctx.fill();
      ctx.fillStyle = '#0284C7';
      ctx.fillRect(charX - 7, charY - 16, 14, 16); // shirt
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.arc(charX, charY - 24, 6.5, 0, Math.PI * 2); // head
      ctx.fill();
      ctx.fillStyle = '#D97706';
      ctx.beginPath();
      ctx.ellipse(charX, charY - 29, 12, 3.5, 0, 0, Math.PI * 2); // hat rim
      ctx.fill();

      // 2. River Water Gradient
      if (cachedWaterGrad) {
        ctx.fillStyle = cachedWaterGrad;
        ctx.fillRect(0, waterlineY, width, height - waterlineY);
      }

      // Sun shafts underwater
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      for (let s = 0; s < 3; s++) {
        const sx = width * (0.2 + s * 0.28) + Math.sin(sim.time * 0.6 + s) * 14;
        ctx.beginPath();
        ctx.moveTo(sx, waterlineY);
        ctx.lineTo(sx + 48, waterlineY);
        ctx.lineTo(sx + 105, height);
        ctx.lineTo(sx + 18, height);
        ctx.closePath();
        ctx.fill();
      }

      // Water surface wave ribbon
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 18) {
        const y = waterlineY + Math.sin(x * 0.045 + sim.time * 3.2) * 3;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Expanding splash ring on cast entry
      if (sim.splashAge < 0.75) {
        const ringAlpha = Math.max(0, 1 - sim.splashAge / 0.75) * 0.65;
        const ringRx = 10 + sim.splashAge * 58;
        const ringRy = 4 + sim.splashAge * 14;
        ctx.strokeStyle = `rgba(224, 242, 254, ${ringAlpha})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(sim.splashX, waterlineY + 4, ringRx, ringRy, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Riverbed pebbles & sunken metallic silhouettes
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, riverbedY, width, height - riverbedY);
      ctx.fillStyle = '#475569';
      for (let rx = 18; rx < width; rx += 42) {
        ctx.beginPath();
        ctx.ellipse(rx, riverbedY + 8, 18, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle sunken treasure silhouettes along bottom
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.fillRect(width * 0.22, riverbedY - 9, 20, 11);
      ctx.beginPath();
      ctx.arc(width * 0.68, riverbedY - 6, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(width * 0.81, riverbedY - 12, 16, 13);

      // Glints in water
      for (const g of sim.glints) {
        const pulse = Math.max(0, Math.sin(sim.time * 2.3 + g.phase));
        if (pulse < 0.3) continue;
        const gx = g.nx * width;
        const gy = waterlineY + g.ny * (riverbedY - waterlineY);
        ctx.fillStyle = `rgba(254, 240, 138, ${pulse * 0.55})`;
        ctx.beginPath();
        ctx.arc(gx, gy, 2.5 + pulse * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Swaying reeds on banks
      ctx.strokeStyle = '#15803D';
      ctx.lineWidth = 3;
      for (let r = 0; r < 3; r++) {
        const sway = Math.sin(sim.time * 2 + r) * 5;
        ctx.beginPath();
        ctx.moveTo(14 + r * 11, waterlineY + 18);
        ctx.quadraticCurveTo(16 + r * 11, waterlineY - 12, 18 + r * 11 + sway, waterlineY - 34);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(width - 14 - r * 11, waterlineY + 18);
        ctx.quadraticCurveTo(width - 16 - r * 11, waterlineY - 12, width - 18 - r * 11 + sway, waterlineY - 32);
        ctx.stroke();
      }

      // 3. Cast Aim Trajectory Preview while dragging
      if (sim.isDraggingCast && curPhase === 'CAST_READY') {
        const dy = Math.max(0, sim.dragStartY - sim.dragCurrentY);
        if (dy > 14) {
          const previewRatio = computeCastDistanceRatio(dy, dy / 0.25);
          const dx = sim.dragCurrentX - sim.dragStartX;
          const aimOff = Math.max(-0.28, Math.min(0.28, dx / Math.max(240, width)));
          const tx = width * (0.5 + aimOff);
          const ty = height * 0.285;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          for (let step = 0; step <= 10; step++) {
            const t = step / 10;
            const px = dockTipX + (tx - dockTipX) * t;
            const py = dockTipY + (ty - dockTipY) * t - Math.sin(t * Math.PI) * (60 + previewRatio * 40);
            if (step === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // 4. Rope Line & Magnet
      const lineColor =
        curPhase === 'REELING' && sim.tension > 0.75
          ? '#FB7185'
          : curPhase === 'REELING' && sim.tension >= 0.2
          ? '#FEF08A'
          : '#F8FAFC';
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = curPhase === 'REELING' && sim.tension > 0.75 ? 3 : 2.2;
      ctx.beginPath();
      ctx.moveTo(dockTipX, dockTipY);
      const midX = (dockTipX + sim.magnetX) * 0.5 + (curPhase === 'REELING' && !sim.isHolding ? 8 : 0);
      const midY = (dockTipY + sim.magnetY) * 0.5 + (sim.isHolding ? 0 : 12);
      ctx.quadraticCurveTo(midX, midY, sim.magnetX, sim.magnetY - 12);
      ctx.stroke();

      // Magnetic field aura ring when sinking
      if (curPhase === 'SINKING') {
        const magRadius = getMagnetRadiusPx(levels.magnet);
        const pulse = 0.65 + Math.sin(sim.time * 6) * 0.25;
        ctx.strokeStyle = `rgba(186, 230, 253, ${0.35 * pulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sim.magnetX, sim.magnetY, magRadius * 0.7, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Hooked item silhouette/glint beneath magnet during REELING
      if (curPhase === 'REELING' && sim.hookedItem) {
        ctx.save();
        ctx.translate(sim.magnetX, sim.magnetY + 20);
        if (sim.hookedItem.isMysteryCrate) {
          ctx.fillStyle = '#B45309';
          ctx.strokeStyle = '#451A03';
          ctx.lineWidth = 2;
          ctx.fillRect(-13, -10, 26, 20);
          ctx.strokeRect(-13, -10, 26, 20);
          ctx.fillStyle = '#FDE047';
          ctx.fillRect(-3, -10, 6, 20);
        } else {
          ctx.fillStyle = sim.hookedItem.rarity === 'Epic' || sim.hookedItem.rarity === 'Rare' ? '#FBBF24' : '#CBD5E1';
          ctx.strokeStyle = '#1E293B';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // Classic Red Horseshoe Magnet
      ctx.save();
      ctx.translate(sim.magnetX, sim.magnetY);
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#DC2626';
      ctx.beginPath();
      ctx.arc(0, 0, 11, Math.PI, 0, false);
      ctx.stroke();
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(-14, 0, 6, 7);
      ctx.fillRect(8, 0, 6, 7);
      ctx.restore();

      // 5. Pooled Particles
      for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
        const p = sim.particles[i];
        if (!p.active) continue;
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', clearInputs);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
    };
  }, [depthLabelRef, tensionFillRef, tensionLabelRef, tensionTrackRef]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="river-canvas"
      className="block w-full h-full touch-none cursor-pointer"
    />
  );
};

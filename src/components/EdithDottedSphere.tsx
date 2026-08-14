import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Mic, AlertTriangle } from 'lucide-react';
import { SphereState } from '../types';

interface EdithDottedSphereProps {
  sphereState: SphereState;
  onToggleListen: () => void;
  orbIntensity?: number;
  particleDensity?: 'Low' | 'Medium' | 'High';
  isMicActive?: boolean;
  onToggleMic?: () => void;
  showConstellations?: boolean;
  spikeMultiplier?: number;
  isSimulatingVoice?: boolean;
  onTelemetryUpdate?: (pitch: number, amp: number) => void;
}

interface Point3D {
  baseX: number;
  baseY: number;
  baseZ: number;
  freqBin: number;
  phase: number;
  size: number;
  colorOffset: number;
  currentDisplacement: number;
  targetDisplacement: number;
  theta: number;
  phiAngle: number;
}

export const EdithDottedSphere: React.FC<EdithDottedSphereProps> = ({
  sphereState,
  onToggleListen,
  orbIntensity = 85,
  particleDensity = 'High',
  isMicActive: externalMicActive = true,
  showConstellations = true,
  spikeMultiplier = 1.2,
  isSimulatingVoice = false,
  onTelemetryUpdate,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pitchHz, setPitchHz] = useState<number>(0);
  const [voiceVolume, setVoiceVolume] = useState<number>(0);

  // Audio Context & Analyser refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // 3D Sphere Rotation angles
  const rotX = useRef<number>(0.18);
  const rotY = useRef<number>(0);
  const isDragging = useRef<boolean>(false);
  const lastMousePos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const pointsRef = useRef<Point3D[]>([]);
  const pointCount = particleDensity === 'High' ? 720 : particleDensity === 'Medium' ? 480 : 320;

  // Initialize Fibonacci sphere points
  useEffect(() => {
    const points: Point3D[] = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < pointCount; i++) {
      const y = 1 - (i / (pointCount - 1)) * 2;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));

      const theta = goldenAngle * i;
      const phiAngle = Math.acos(Math.max(-1, Math.min(1, y)));

      const x = Math.cos(theta) * radiusAtY;
      const z = Math.sin(theta) * radiusAtY;

      const freqBin = Math.floor(Math.abs(y) * 42 + (Math.sin(theta * 2) + 1) * 10) % 64;

      points.push({
        baseX: x,
        baseY: y,
        baseZ: z,
        freqBin,
        phase: Math.random() * Math.PI * 2,
        size: 1.5 + Math.random() * 1.4,
        colorOffset: (i % 5) / 5,
        currentDisplacement: 1.0,
        targetDisplacement: 1.0,
        theta,
        phiAngle,
      });
    }

    pointsRef.current = points;
  }, [pointCount]);

  const lastTelemetryTime = useRef<number>(0);

  // Microphone Audio Setup
  const initAudio = useCallback(async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return false;

      if (!audioContextRef.current) {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        audioContextRef.current = new AudioCtx();
      }

      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }

      if (!micStreamRef.current) {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
        });

        micStreamRef.current = stream;
        const source = audioContextRef.current.createMediaStreamSource(stream);
        const analyser = audioContextRef.current.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.25;

        source.connect(analyser);
        analyserRef.current = analyser;
        dataArrayRef.current = new Uint8Array(analyser.frequencyBinCount);
      }
      return true;
    } catch {
      return false;
    }
  }, []);

  const stopAudio = useCallback(() => {
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach(track => track.stop());
      micStreamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    analyserRef.current = null;
    dataArrayRef.current = null;
  }, []);

  useEffect(() => {
    if (sphereState === 'LISTENING' || externalMicActive) {
      initAudio();
    }
  }, [sphereState, externalMicActive, initAudio]);

  useEffect(() => {
    return () => {
      stopAudio();
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [stopAudio]);

  // Render Animation Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    const render = () => {
      time += 0.018;

      const dpr = window.devicePixelRatio || 1;
      const displayWidth = canvas.clientWidth;
      const displayHeight = canvas.clientHeight;
      const targetWidth = Math.floor(displayWidth * dpr);
      const targetHeight = Math.floor(displayHeight * dpr);

      if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
        canvas.width = targetWidth;
        canvas.height = targetHeight;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, displayWidth, displayHeight);

      const centerX = displayWidth / 2;
      const centerY = displayHeight / 2;
      const baseRadius = Math.min(displayWidth, displayHeight) * 0.35;

      // Extract Audio Frequency Data based on state
      let freqData = new Uint8Array(64);
      let dominantPitch = 0;
      let maxEnergy = 0;
      let totalVol = 0;

      const isListeningState = sphereState === 'LISTENING';
      const isSpeakingState = sphereState === 'SPEAKING';
      const isProcessingState = sphereState === 'PROCESSING';
      const isErrorState = sphereState === 'ERROR';

      if (analyserRef.current && dataArrayRef.current && (isListeningState || externalMicActive)) {
        analyserRef.current.getByteFrequencyData(dataArrayRef.current);
        freqData = dataArrayRef.current;

        for (let i = 0; i < Math.min(64, freqData.length); i++) {
          const val = freqData[i];
          totalVol += val;
          if (val > maxEnergy) {
            maxEnergy = val;
            dominantPitch = i;
          }
        }
      } else if (isSpeakingState || isSimulatingVoice) {
        // Speech Output Synthesized Frequency Harmonics
        const speechVol = 150 + Math.sin(time * 6.0) * 70;
        for (let i = 0; i < 64; i++) {
          const h1 = Math.sin(time * 4.0 + i * 0.25) * 0.5 + 0.5;
          const h2 = Math.cos(time * 3.0 + i * 0.15) * 0.5 + 0.5;
          freqData[i] = Math.max(0, Math.min(255, Math.floor(speechVol * (h1 * 0.6 + h2 * 0.4))));
        }
        dominantPitch = Math.floor(20 + Math.sin(time * 2.2) * 12);
        totalVol = speechVol * 50;
      } else if (isProcessingState) {
        for (let i = 0; i < 64; i++) {
          freqData[i] = Math.floor(35 + Math.sin(time * 5.0 + i * 0.4) * 25);
        }
        dominantPitch = 25;
        totalVol = 35 * 64;
      }

      const binCount = Math.max(1, Math.min(64, freqData.length));
      const avgVolumeNorm = Math.min(1, totalVol / (binCount * 255));
      const calculatedHz = Math.floor(dominantPitch * 38.5 + 85);

      // Noise gate threshold to ensure pure round sphere during IDLE
      const NOISE_GATE_THRESHOLD = 0.08;
      const isVoiceActive = (isListeningState || isSpeakingState || isSimulatingVoice || isProcessingState) && avgVolumeNorm >= NOISE_GATE_THRESHOLD;

      const currentAmpPct = isVoiceActive ? Math.round(avgVolumeNorm * 100) : 0;
      const currentPitchHz = isVoiceActive ? calculatedHz : 0;

      const now = performance.now();
      if (now - lastTelemetryTime.current > 150) {
        lastTelemetryTime.current = now;
        if (onTelemetryUpdate) onTelemetryUpdate(currentPitchHz, currentAmpPct);
      }

      // Rotation Speed (Slow and stable during IDLE)
      if (!isDragging.current) {
        rotY.current += 0.0018 + (isVoiceActive ? avgVolumeNorm * 0.003 : 0);
        rotX.current += 0.0004;
      }

      const sinX = Math.sin(rotX.current);
      const cosX = Math.cos(rotX.current);
      const sinY = Math.sin(rotY.current);
      const cosY = Math.cos(rotY.current);

      const rootStyle = getComputedStyle(document.documentElement);
      let themePrimary = rootStyle.getPropertyValue('--theme-primary').trim() || '#00f0ff';
      let themePrimaryRgb = rootStyle.getPropertyValue('--theme-primary-rgb').trim() || '0, 240, 255';
      let themeGlow = rootStyle.getPropertyValue('--theme-glow').trim() || 'rgba(0,240,255,0.45)';

      if (isErrorState) {
        themePrimary = '#ff2a5f';
        themePrimaryRgb = '255, 42, 95';
        themeGlow = 'rgba(255,42,95,0.5)';
      }

      // Background Target Rings & Glow
      ctx.save();
      ctx.translate(centerX, centerY);

      ctx.beginPath();
      ctx.arc(0, 0, baseRadius * 1.45, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${themePrimaryRgb}, 0.08)`;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 12]);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, baseRadius * 1.30, 0, Math.PI * 2);
      ctx.strokeStyle = themeGlow;
      ctx.lineWidth = 1;
      ctx.setLineDash([16, 32]);
      ctx.stroke();
      ctx.setLineDash([]);

      const corePulse = (1 + Math.sin(time * 2.0) * 0.04) * (1 + (isVoiceActive ? avgVolumeNorm * 0.2 : 0));
      const radialGradient = ctx.createRadialGradient(0, 0, 5, 0, 0, baseRadius * 1.15 * corePulse);
      radialGradient.addColorStop(0, themeGlow);
      radialGradient.addColorStop(0.5, `rgba(${themePrimaryRgb}, 0.12)`);
      radialGradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = radialGradient;
      ctx.beginPath();
      ctx.arc(0, 0, baseRadius * 1.15 * corePulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Project Points
      interface ProjectedPoint {
        x2d: number; y2d: number; z3d: number; spikeLength: number;
        origX2d: number; origY2d: number; dotSize: number; alpha: number;
        freqVal: number;
      }

      const projected: ProjectedPoint[] = [];

      for (let i = 0; i < pointsRef.current.length; i++) {
        const pt = pointsRef.current[i];

        const binIdx = pt.freqBin;
        const bPrev = freqData[Math.max(0, binIdx - 1)] || 0;
        const bCurr = freqData[binIdx] || 0;
        const bNext = freqData[Math.min(63, binIdx + 1)] || 0;
        const smoothedRaw = isVoiceActive ? (bPrev * 0.22 + bCurr * 0.56 + bNext * 0.22) / 255 : 0;

        // Controlled subtle fluid movement (no random shaking or bouncing)
        const organicFlow = Math.sin(pt.theta * 3 - time * 2.0 + pt.phiAngle * 2.0) * 0.025;
        const normalizedSpike = isVoiceActive ? Math.tanh(smoothedRaw * 1.8) * 0.40 * spikeMultiplier : 0;

        const targetDisplacement = 1.0 + organicFlow + normalizedSpike;
        const lerpRate = targetDisplacement > pt.currentDisplacement ? 0.65 : 0.25;
        pt.currentDisplacement += (targetDisplacement - pt.currentDisplacement) * lerpRate;

        const x1 = pt.baseX * cosY + pt.baseZ * sinY;
        const y1 = pt.baseY;
        const z1 = -pt.baseX * sinY + pt.baseZ * cosY;

        const x2 = x1;
        const y2 = y1 * cosX - z1 * sinX;
        const z2 = y1 * sinX + z1 * cosX;

        const unspikedX = centerX + x2 * baseRadius;
        const unspikedY = centerY + y2 * baseRadius;

        const currentRadius = baseRadius * pt.currentDisplacement;
        const x2d = centerX + x2 * currentRadius;
        const y2d = centerY + y2 * currentRadius;

        const perspective = 300 / (300 + z2 * baseRadius);
        const zNorm = (z2 + 1) / 2;
        const alpha = Math.max(0.18, Math.min(1.0, 0.25 + zNorm * 0.75 + smoothedRaw * 0.3));
        const dotSize = Math.max(0.9, pt.size * perspective * (0.85 + zNorm * 0.5 + normalizedSpike * 0.8));

        projected.push({
          x2d, y2d, z3d: z2, spikeLength: normalizedSpike,
          origX2d: unspikedX, origY2d: unspikedY, dotSize, alpha, freqVal: smoothedRaw
        });
      }

      projected.sort((a, b) => a.z3d - b.z3d);

      // Constellation Lines
      if (showConstellations) {
        ctx.lineWidth = 0.55;
        const maxDist = baseRadius * 0.34;
        for (let i = 0; i < projected.length; i += 2) {
          const p1 = projected[i];
          if (p1.z3d < -0.35) continue;
          for (let j = i + 1; j < Math.min(i + 7, projected.length); j++) {
            const p2 = projected[j];
            const dx = p1.x2d - p2.x2d;
            const dy = p1.y2d - p2.y2d;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < maxDist) {
              const lineAlpha = (1 - dist / maxDist) * 0.16 * p1.alpha * p2.alpha;
              ctx.strokeStyle = `rgba(${themePrimaryRgb}, ${lineAlpha})`;
              ctx.beginPath();
              ctx.moveTo(p1.x2d, p1.y2d);
              ctx.lineTo(p2.x2d, p2.y2d);
              ctx.stroke();
            }
          }
        }
      }

      // Render Spikes & Vertices
      for (let i = 0; i < projected.length; i++) {
        const p = projected[i];
        if (p.spikeLength > 0.04) {
          ctx.beginPath();
          ctx.moveTo(p.origX2d, p.origY2d);
          ctx.lineTo(p.x2d, p.y2d);
          ctx.strokeStyle = `rgba(${themePrimaryRgb}, ${p.alpha * 0.65})`;
          ctx.lineWidth = Math.max(0.9, p.dotSize * 0.5);
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(p.x2d, p.y2d, p.dotSize, 0, Math.PI * 2);
        if (p.spikeLength > 0.12 && p.z3d > 0) {
          ctx.fillStyle = `#ffffff`;
          ctx.shadowColor = themePrimary;
          ctx.shadowBlur = 10;
        } else {
          ctx.fillStyle = `rgba(${themePrimaryRgb}, ${p.alpha})`;
          ctx.shadowBlur = 0;
        }
        ctx.fill();
      }

      ctx.shadowBlur = 0;
      ctx.restore();

      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [pointCount, spikeMultiplier, showConstellations, isSimulatingVoice, sphereState, externalMicActive, onTelemetryUpdate]);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    isDragging.current = true;
    lastMousePos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging.current) return;
    const deltaX = e.clientX - lastMousePos.current.x;
    const deltaY = e.clientY - lastMousePos.current.y;
    rotY.current += deltaX * 0.004;
    rotX.current += deltaY * 0.004;
    lastMousePos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = () => { isDragging.current = false; };

  const isListening = sphereState === 'LISTENING';
  const isProcessing = sphereState === 'PROCESSING';
  const isSpeaking = sphereState === 'SPEAKING';
  const isError = sphereState === 'ERROR';

  return (
    <div className="w-full max-w-[640px] flex flex-col items-center select-none my-auto relative">
      <div className="relative w-full max-w-[540px] md:max-w-[600px] aspect-square flex items-center justify-center">
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          className="w-full h-full cursor-grab active:cursor-grabbing z-10"
          title="E.D.I.T.H. Holographic Core — Drag to rotate in 3D"
        />

        <div className="absolute z-20 flex flex-col items-center pointer-events-auto">
          <button
            id="edith-voice-trigger-btn"
            onClick={onToggleListen}
            disabled={isProcessing}
            className={`relative w-16 h-16 md:w-20 md:h-20 rounded-full flex flex-col items-center justify-center transition-all duration-300 backdrop-blur-lg ${
              isListening
                ? 'bg-[var(--theme-primary)] text-[#050b16] scale-110 shadow-[0_0_35px_var(--theme-primary)]'
                : isSpeaking
                ? 'bg-[var(--theme-primary)]/40 text-white border border-[var(--theme-primary)] shadow-[0_0_30px_var(--theme-glow)] animate-pulse'
                : isError
                ? 'bg-red-500 text-white shadow-[0_0_35px_rgba(239,68,68,0.8)]'
                : 'bg-[#061120]/80 text-[var(--theme-primary)] hover:bg-[var(--theme-primary)]/20 hover:scale-105 border border-[var(--theme-primary)]/60 shadow-[0_0_25px_var(--theme-glow)]'
            }`}
          >
            {isListening && (
              <>
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--theme-primary)] opacity-40"></span>
                <span className="animate-pulse absolute inline-flex h-24 w-24 rounded-full border border-[var(--theme-primary)] opacity-50"></span>
              </>
            )}

            {isError ? <AlertTriangle className="w-7 h-7" /> : <Mic className={`w-7 h-7 ${isListening ? 'animate-bounce' : ''}`} />}
          </button>

          <span className="text-[10px] font-mono font-bold tracking-widest text-[var(--theme-primary)] uppercase mt-2.5 bg-black/70 px-3.5 py-1 rounded-full border border-[var(--theme-primary)]/40 backdrop-blur-md shadow-[0_0_12px_var(--theme-glow)]">
            {isListening ? 'VOICE FREQUENCY ENGAGED' : isProcessing ? 'PROCESSING SPEECH...' : isSpeaking ? 'VOCAL SYNTHESIS ACTIVE' : isError ? 'SYSTEM ERROR' : 'TAP TO SPEAK'}
          </span>
        </div>
      </div>
    </div>
  );
};

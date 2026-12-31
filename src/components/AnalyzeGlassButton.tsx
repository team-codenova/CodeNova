"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

interface AnalyzeGlassButtonProps {
  onClick: () => void;
  disabled?: boolean;
  isLoading?: boolean;
  className?: string;
}

interface BurstSpark {
  angle: number;
  maxDist: number;
  size: number;
  duration: number;
  hue: string;
  alpha: number;
  drift: number;
}

interface BurstComet {
  angle: number;
  maxDist: number;
  tailLen: number;
  width: number;
  duration: number;
  color: string;
}

interface ActiveBurst {
  ox: number;
  oy: number;
  startTime: number;
  sparks: BurstSpark[];
  comets: BurstComet[];
}

const SPARK_COLORS = ["#E0F2FE", "#BAE6FD", "#64CEFB", "#38BDF8", "#0EA5E9"];
const BURST_TOTAL_MS = 2000;
const SHOCKWAVE_MS = 1000;
const SPARK_DEFAULT_MS = 1800;
const COMET_DEFAULT_MS = 1200;

function buildBurst(ox: number, oy: number, now: number): ActiveBurst {
  const sparkCount = 210;
  const sparks: BurstSpark[] = [];
  for (let i = 0; i < sparkCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radiusBoost = Math.random() < 0.25 ? 1.35 : 1;
    const maxDist = (90 + Math.random() * 260) * radiusBoost;
    sparks.push({
      angle,
      maxDist,
      size: 1.1 + Math.random() * 2.8,
      duration: SPARK_DEFAULT_MS * (0.72 + Math.random() * 0.34),
      hue: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
      alpha: 0.65 + Math.random() * 0.35,
      drift: (Math.random() - 0.5) * 0.14,
    });
  }

  const cometCount = 28;
  const comets: BurstComet[] = [];
  for (let i = 0; i < cometCount; i++) {
    const angle = (i / cometCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
    comets.push({
      angle,
      maxDist: 170 + Math.random() * 210,
      tailLen: 26 + Math.random() * 44,
      width: 1.1 + Math.random() * 1.4,
      duration: COMET_DEFAULT_MS * (0.8 + Math.random() * 0.25),
      color: i % 3 === 0 ? "#E0F2FE" : i % 2 === 0 ? "#64CEFB" : "#38BDF8",
    });
  }

  return { ox, oy, startTime: now, sparks, comets };
}

export function AnalyzeGlassButton({
  onClick,
  disabled = false,
  isLoading = false,
  className = "",
}: AnalyzeGlassButtonProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const logoWrapRef = useRef<HTMLSpanElement | null>(null);
  const burstCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const burstsRef = useRef<ActiveBurst[]>([]);
  const reducedMotionRef = useRef(false);

  const [burstMounted, setBurstMounted] = useState(false);

  // Track prefers-reduced-motion cleanly
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      reducedMotionRef.current = mq.matches;
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Free-space particle burst render loop (runs ONLY while a burst is mounted)
  useEffect(() => {
    if (!burstMounted) return;
    const canvas = burstCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;

    const tick = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;
      if (
        canvas.width !== Math.floor(width * dpr) ||
        canvas.height !== Math.floor(height * dpr)
      ) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const now = performance.now();
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";

      const surviving: ActiveBurst[] = [];

      for (let b = 0; b < burstsRef.current.length; b++) {
        const burst = burstsRef.current[b];
        const elapsedMs = now - burst.startTime;
        if (elapsedMs >= BURST_TOTAL_MS) continue;
        surviving.push(burst);

        const { ox, oy } = burst;

        // 1. Expanding Shockwave Ring (0 -> 1.0s)
        if (elapsedMs < SHOCKWAVE_MS) {
          const p = elapsedMs / SHOCKWAVE_MS;
          const ease = 1 - Math.pow(1 - p, 3.2);
          const radius = 14 + ease * 215;
          const fade = Math.pow(1 - p, 1.8);

          ctx.beginPath();
          ctx.arc(ox, oy, radius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(100,206,251,${(fade * 0.85).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.7, (1 - p) * 4.5);
          ctx.stroke();

          // Crisp outer rim halo
          ctx.beginPath();
          ctx.arc(ox, oy, radius + 6, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(56,189,248,${(fade * 0.35).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.5, (1 - p) * 1.8);
          ctx.stroke();

          // Brief flash core at logo star origin
          if (elapsedMs < 240) {
            const flash = 1 - elapsedMs / 240;
            const fg = ctx.createRadialGradient(
              ox,
              oy,
              0,
              ox,
              oy,
              58 * (1 + (1 - flash) * 0.6)
            );
            fg.addColorStop(0, `rgba(255,255,255,${(flash * 0.9).toFixed(3)})`);
            fg.addColorStop(
              0.35,
              `rgba(100,206,251,${(flash * 0.55).toFixed(3)})`
            );
            fg.addColorStop(1, "rgba(56,189,248,0)");
            ctx.beginPath();
            ctx.arc(ox, oy, 58 * (1 + (1 - flash) * 0.6), 0, Math.PI * 2);
            ctx.fillStyle = fg;
            ctx.fill();
          }
        }

        // 2. Comet Streaks (0 -> ~1.2s)
        for (let i = 0; i < burst.comets.length; i++) {
          const c = burst.comets[i];
          if (elapsedMs >= c.duration) continue;
          const ageSec = elapsedMs / 1000;
          const progress = elapsedMs / c.duration;
          const dist = c.maxDist * (1 - Math.exp(-ageSec * 3.0));
          const tailDist = Math.max(0, dist - c.tailLen * (1 - progress * 0.45));

          const hx = ox + Math.cos(c.angle) * dist;
          const hy = oy + Math.sin(c.angle) * dist;
          const tx = ox + Math.cos(c.angle) * tailDist;
          const ty = oy + Math.sin(c.angle) * tailDist;
          const fade = Math.pow(1 - progress, 1.5);

          const grad = ctx.createLinearGradient(tx, ty, hx, hy);
          grad.addColorStop(0, "rgba(56,189,248,0)");
          grad.addColorStop(
            0.65,
            c.color === "#E0F2FE"
              ? `rgba(224,242,254,${(fade * 0.5).toFixed(3)})`
              : `rgba(100,206,251,${(fade * 0.55).toFixed(3)})`
          );
          grad.addColorStop(1, `rgba(255,255,255,${(fade * 0.92).toFixed(3)})`);

          ctx.strokeStyle = grad;
          ctx.lineWidth = c.width * (1 - progress * 0.35);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(hx, hy);
          ctx.stroke();
        }

        // 3. Radial Spark Burst (~210 sparks, exponential ease-out 1 - exp(-age * 3.0), 1.8s)
        for (let i = 0; i < burst.sparks.length; i++) {
          const s = burst.sparks[i];
          if (elapsedMs >= s.duration) continue;
          const ageSec = elapsedMs / 1000;
          const progress = elapsedMs / s.duration;
          const dist = s.maxDist * (1 - Math.exp(-ageSec * 3.0));
          const ang = s.angle + s.drift * progress;
          const sx = ox + Math.cos(ang) * dist;
          const sy = oy + Math.sin(ang) * dist + progress * progress * 14;
          const fade = Math.pow(1 - progress, 1.65) * s.alpha;
          const radius = s.size * (1 - progress * 0.35);

          // Soft outer glow
          ctx.globalAlpha = fade * 0.42;
          ctx.fillStyle = s.hue;
          ctx.beginPath();
          ctx.arc(sx, sy, radius * 2.1, 0, Math.PI * 2);
          ctx.fill();

          // Crisp bright spark core
          ctx.globalAlpha = fade;
          ctx.fillStyle = progress < 0.35 ? "#FFFFFF" : s.hue;
          ctx.beginPath();
          ctx.arc(sx, sy, radius * 0.78, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      burstsRef.current = surviving;

      if (surviving.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
        setBurstMounted(false);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [burstMounted]);

  const triggerBurst = useCallback(() => {
    if (reducedMotionRef.current) return;
    const logoEl = logoWrapRef.current;
    if (!logoEl) return;
    const rect = logoEl.getBoundingClientRect();
    const ox = rect.left + rect.width / 2;
    const oy = rect.top + rect.height / 2;
    burstsRef.current.push(buildBurst(ox, oy, performance.now()));
    setBurstMounted(true);
  }, []);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      const el = buttonRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      el.style.setProperty("--my", `${e.clientY - rect.top}px`);
    },
    []
  );

  const handleClick = useCallback(() => {
    if (disabled) return;
    triggerBurst();
    onClick();
  }, [disabled, onClick, triggerBurst]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={handleClick}
        disabled={disabled}
        aria-busy={isLoading}
        onPointerMove={handlePointerMove}
        className={`group relative inline-flex h-14 w-full select-none items-center overflow-hidden rounded-full border border-white/25 bg-white/[0.08] px-3.5 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),inset_0_-1px_2px_rgba(56,189,248,0.20),0_8px_30px_rgba(0,0,0,0.45)] backdrop-blur-2xl transition-[transform,border-color,box-shadow,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#64CEFB]/65 hover:bg-white/[0.11] hover:shadow-[inset_0_1px_1px_rgba(255,255,255,0.6),inset_0_-1px_3px_rgba(56,189,248,0.45),0_0_26px_rgba(56,189,248,0.32),0_10px_32px_rgba(0,0,0,0.5)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#64CEFB]/80 active:translate-y-[1px] active:scale-[0.965] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:translate-y-0 disabled:active:scale-100 ${className}`}
        style={
          {
            "--mx": "50%",
            "--my": "50%",
          } as React.CSSProperties
        }
      >
        {/* Curved top-edge optical specular sheen */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-3 top-0 h-[44%] rounded-full bg-gradient-to-b from-white/25 via-white/[0.06] to-transparent"
        />

        {/* Cursor-reactive sky-blue glass sheen */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background:
              "radial-gradient(150px circle at var(--mx) var(--my), rgba(100,206,251,0.28), rgba(255,255,255,0.08) 40%, transparent 72%)",
          }}
        />

        {/* Subtle bottom Fresnel rim highlight */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 bottom-0 h-px bg-gradient-to-r from-transparent via-[#64CEFB]/65 to-transparent opacity-60 transition-opacity duration-300 group-hover:opacity-100"
        />

        {/* Left: Crisp CodeNova SVG Logo (click-burst anchor) */}
        <span
          ref={logoWrapRef}
          aria-hidden="true"
          className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center"
        >
          <svg
            viewBox="0 0 120 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-7 w-8 shrink-0 transition-transform duration-300 group-hover:scale-105"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="codenovaStarGrad"
                x1="35"
                y1="20"
                x2="85"
                y2="80"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#00E5FF" />
                <stop offset="50%" stopColor="#2563EB" />
                <stop offset="100%" stopColor="#6D28D9" />
              </linearGradient>
            </defs>
            {/* Left geometric bracket < */}
            <path
              d="M42 14L10 44V56L42 86V71L20 50L42 29V14Z"
              fill="#F8FAFC"
            />
            {/* Right geometric bracket > */}
            <path
              d="M78 14L110 44V56L78 86V71L100 50L78 29V14Z"
              fill="#F8FAFC"
            />
            {/* Center 4-point gradient star */}
            <path
              d="M60 22C63 39 67 45 84 50C67 55 63 61 60 78C57 61 53 55 36 50C53 45 57 39 60 22Z"
              fill="url(#codenovaStarGrad)"
              className={`drop-shadow-[0_0_8px_rgba(56,189,248,0.65)] transition-all duration-300 group-hover:drop-shadow-[0_0_12px_rgba(56,189,248,0.9)] ${
                isLoading
                  ? "animate-pulse drop-shadow-[0_0_14px_rgba(56,189,248,0.95)] motion-reduce:animate-none"
                  : ""
              }`}
            />
          </svg>
        </span>

        {/* Center: Crisp Label */}
        <span className="relative z-10 flex-1 px-3 text-center text-sm font-semibold tracking-wide text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]">
          {isLoading ? "Analyzing..." : "Analyze Brief"}
        </span>

        {/* Hairline Vertical Divider */}
        <span
          aria-hidden="true"
          className="relative z-10 h-5 w-px shrink-0 bg-white/25"
        />

        {/* Right: Minimal White SVG Brain / Circuit Trace */}
        <span
          aria-hidden="true"
          className="relative z-10 flex h-9 w-11 shrink-0 items-center justify-center pl-2"
        >
          <svg
            width="30"
            height="22"
            viewBox="0 0 36 26"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="overflow-visible"
          >
            {/* Base minimal white brain/circuit outline */}
            <path
              d="M18 4.5C15.8 2.6 12.2 3 10.6 5.4C8.1 5.6 6.2 7.7 6.5 10.2C4.6 11.4 4.3 14.2 5.9 15.9C5.6 18.6 7.8 21 10.5 21C11.9 22.8 14.9 23.2 18 21.5M18 4.5C20.2 2.6 23.8 3 25.4 5.4C27.9 5.6 29.8 7.7 29.5 10.2C31.4 11.4 31.7 14.2 30.1 15.9C30.4 18.6 28.2 21 25.5 21C24.1 22.8 21.1 23.2 18 21.5M18 4.5V21.5M11.5 11.2H14.5L16.2 9.4M24.5 14.8H21.5L19.8 16.6M11.2 16.2H14.2"
              stroke="rgba(255,255,255,0.58)"
              strokeWidth="1.35"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="11.5" cy="11.2" r="1.2" fill="rgba(255,255,255,0.8)" />
            <circle cx="24.5" cy="14.8" r="1.2" fill="rgba(255,255,255,0.8)" />
            <circle cx="11.2" cy="16.2" r="1.1" fill="rgba(255,255,255,0.75)" />

            {/* Animated sky-blue light-trace */}
            <path
              d="M18 4.5C15.8 2.6 12.2 3 10.6 5.4C8.1 5.6 6.2 7.7 6.5 10.2C4.6 11.4 4.3 14.2 5.9 15.9C5.6 18.6 7.8 21 10.5 21C11.9 22.8 14.9 23.2 18 21.5"
              stroke="#64CEFB"
              strokeWidth="1.65"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`drop-shadow-[0_0_5px_#38BDF8] ${
                isLoading ? "brain-trace-path-fast" : "brain-trace-path"
              }`}
            />
            <path
              d="M18 21.5C21.1 23.2 24.1 22.8 25.5 21C28.2 21 30.4 18.6 30.1 15.9C31.7 14.2 31.4 11.4 29.5 10.2C29.8 7.7 27.9 5.6 25.4 5.4C23.8 3 20.2 2.6 18 4.5"
              stroke="#38BDF8"
              strokeWidth="1.65"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`drop-shadow-[0_0_5px_#64CEFB] ${
                isLoading ? "brain-trace-path-fast" : "brain-trace-path"
              }`}
            />
          </svg>
        </span>
      </button>

      {/* Free-space particle burst canvas (portaled to body, mounted only during burst) */}
      {burstMounted &&
        typeof document !== "undefined" &&
        createPortal(
          <canvas
            ref={burstCanvasRef}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-50 h-screen w-screen"
          />,
          document.body
        )}
    </>
  );
}

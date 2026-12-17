"use client";

import { useEffect, useRef } from "react";

type StarKind = "distant" | "orb" | "sparkle";

interface Star {
  kind: StarKind;
  x: number;
  y: number;
  scale: number;
  baseAlpha: number;
  twinkleSpeed: number;
  phase: number;
}

interface SpriteEntry {
  canvas: HTMLCanvasElement;
  logicalSize: number;
}

/** Roughly one star per this many square pixels, enforcing clean spacing. */
const STAR_DENSITY = 7500;
const MAX_STARS = 180;
const MIN_STAR_SPACING = 34;
const EDGE_PADDING = 16;
const PLACEMENT_ATTEMPTS = 12;

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function createStarAt(x: number, y: number): Star {
  const roll = Math.random();

  if (roll < 0.15) {
    return {
      kind: "sparkle",
      x,
      y,
      scale: randomBetween(1.2, 1.8) / 1.5,
      baseAlpha: randomBetween(0.8, 1),
      twinkleSpeed: randomBetween(1.0, 1.9),
      phase: Math.random() * Math.PI * 2,
    };
  }

  if (roll < 0.4) {
    return {
      kind: "orb",
      x,
      y,
      scale: randomBetween(1.3, 1.8) / 1.55,
      baseAlpha: randomBetween(0.65, 0.9),
      twinkleSpeed: randomBetween(0.8, 1.6),
      phase: Math.random() * Math.PI * 2,
    };
  }

  return {
    kind: "distant",
    x,
    y,
    scale: randomBetween(0.9, 1.4) / 1.15,
    baseAlpha: randomBetween(0.45, 0.75),
    twinkleSpeed: randomBetween(0.6, 1.3),
    phase: Math.random() * Math.PI * 2,
  };
}

function createStars(width: number, height: number): Star[] {
  if (width <= EDGE_PADDING * 2 || height <= EDGE_PADDING * 2) {
    return [];
  }

  const targetCount = Math.min(
    MAX_STARS,
    Math.floor((width * height) / STAR_DENSITY)
  );
  const minSpacingSq = MIN_STAR_SPACING * MIN_STAR_SPACING;
  const stars: Star[] = [];

  for (let i = 0; i < targetCount; i++) {
    for (let attempt = 0; attempt < PLACEMENT_ATTEMPTS; attempt++) {
      const candidateX = randomBetween(EDGE_PADDING, width - EDGE_PADDING);
      const candidateY = randomBetween(EDGE_PADDING, height - EDGE_PADDING);

      const hasOverlap = stars.some((existing) => {
        const dx = existing.x - candidateX;
        const dy = existing.y - candidateY;
        return dx * dx + dy * dy < minSpacingSq;
      });

      if (!hasOverlap) {
        stars.push(createStarAt(candidateX, candidateY));
        break;
      }
    }
  }

  return stars;
}

function buildSparkleSprite(dpr: number): SpriteEntry {
  const radius = 1.5;
  const arm = radius * 2.6;
  const waist = radius * 0.35;
  const haloRadius = arm * 1.15;
  const logicalSize = Math.ceil(haloRadius * 2 + 2);
  const center = logicalSize / 2;

  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(logicalSize * dpr);
  canvas.height = Math.ceil(logicalSize * dpr);

  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.translate(center, center);

    const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, haloRadius);
    halo.addColorStop(0, "rgba(186, 230, 253, 0.65)");
    halo.addColorStop(0.45, "rgba(56, 189, 248, 0.22)");
    halo.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, haloRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(255, 255, 255, 1)";
    ctx.beginPath();
    ctx.moveTo(0, -arm);
    ctx.quadraticCurveTo(waist * 0.5, -waist * 0.5, arm, 0);
    ctx.quadraticCurveTo(waist * 0.5, waist * 0.5, 0, arm);
    ctx.quadraticCurveTo(-waist * 0.5, waist * 0.5, -arm, 0);
    ctx.quadraticCurveTo(-waist * 0.5, -waist * 0.5, 0, -arm);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.65, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 255, 255, 1)";
    ctx.fill();
  }

  return { canvas, logicalSize };
}

function buildOrbSprite(dpr: number): SpriteEntry {
  const radius = 1.55;
  const glowRadius = radius * 2.8;
  const logicalSize = Math.ceil(glowRadius * 2 + 2);
  const center = logicalSize / 2;

  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(logicalSize * dpr);
  canvas.height = Math.ceil(logicalSize * dpr);

  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const glow = ctx.createRadialGradient(
      center,
      center,
      0,
      center,
      center,
      glowRadius
    );
    glow.addColorStop(0, "rgba(224, 242, 254, 0.75)");
    glow.addColorStop(0.4, "rgba(125, 211, 252, 0.26)");
    glow.addColorStop(1, "rgba(125, 211, 252, 0)");

    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(center, center, glowRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(center, center, radius * 0.72, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 255, 255, 1)";
    ctx.fill();
  }

  return { canvas, logicalSize };
}

function buildDistantSprite(dpr: number): SpriteEntry {
  const radius = 1.15;
  const glowRadius = radius * 2.0;
  const logicalSize = Math.ceil(glowRadius * 2 + 2);
  const center = logicalSize / 2;

  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(logicalSize * dpr);
  canvas.height = Math.ceil(logicalSize * dpr);

  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const glow = ctx.createRadialGradient(
      center,
      center,
      0,
      center,
      center,
      glowRadius
    );
    glow.addColorStop(0, "rgba(224, 242, 254, 0.45)");
    glow.addColorStop(1, "rgba(186, 230, 253, 0)");

    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(center, center, glowRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(center, center, radius * 0.7, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(240, 249, 255, 1)";
    ctx.fill();
  }

  return { canvas, logicalSize };
}

function buildSpriteCache(dpr: number): Record<StarKind, SpriteEntry> {
  return {
    sparkle: buildSparkleSprite(dpr),
    orb: buildOrbSprite(dpr),
    distant: buildDistantSprite(dpr),
  };
}

/**
 * Full-screen twinkling starfield drawn on a <canvas>.
 * - Pre-renders each star kind onto offscreen sprite canvases at the device DPR
 *   so per-frame animation only blits cached sprites with `globalAlpha`.
 * - Pauses when hidden and renders a static frame for reduced-motion users.
 */
export function Starfield({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let stars: Star[] = [];
    let sprites = buildSpriteCache(1);
    let width = 0;
    let height = 0;
    let frameId = 0;

    function resize() {
      if (!canvas || !context) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      sprites = buildSpriteCache(dpr);
      stars = createStars(width, height);
    }

    function draw(time: number) {
      if (!context) return;
      const seconds = time / 1000;

      context.clearRect(0, 0, width, height);

      for (const star of stars) {
        const twinkle = prefersReducedMotion
          ? 1
          : 0.35 +
            0.65 *
              (0.5 + 0.5 * Math.sin(seconds * star.twinkleSpeed + star.phase));
        const sprite = sprites[star.kind];
        const drawSize = sprite.logicalSize * star.scale;
        const half = drawSize / 2;

        context.globalAlpha = star.baseAlpha * twinkle;
        context.drawImage(
          sprite.canvas,
          star.x - half,
          star.y - half,
          drawSize,
          drawSize
        );
      }

      context.globalAlpha = 1;
    }

    function loop(time: number) {
      draw(time);
      frameId = requestAnimationFrame(loop);
    }

    function start() {
      cancelAnimationFrame(frameId);
      if (prefersReducedMotion) {
        draw(0);
      } else {
        frameId = requestAnimationFrame(loop);
      }
    }

    function handleVisibilityChange() {
      if (document.hidden) {
        cancelAnimationFrame(frameId);
      } else {
        start();
      }
    }

    function handleResize() {
      resize();
      if (prefersReducedMotion) draw(0);
    }

    resize();
    start();
    window.addEventListener("resize", handleResize);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none h-full w-full ${className}`}
    />
  );
}

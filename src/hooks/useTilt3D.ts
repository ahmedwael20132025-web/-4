import { useEffect, useRef, type RefObject } from 'react';

interface Tilt3DOptions {
  /** Maximum rotateY in degrees (0.5 of the card width from the center). */
  max?: number;
  /** Maximum rotateX in degrees. */
  maxX?: number;
  /** Flip the tilt direction (used for the back panel to add parallax). */
  invert?: boolean;
  /** Extra multiplier for the rotation (e.g. 0.55 for a quieter panel). */
  scale?: number;
  /** Set false to keep the surface flat (e.g. the app's reduced-motion setting). */
  enabled?: boolean;
}

const SETTLED = 0.0004;

/**
 * Follows the pointer inside an element and exposes:
 * `--rx` / `--ry` (perspective rotation) and `--mx` / `--my` / `--glow`
 * (spotlight position and opacity) as CSS variables on that element.
 *
 * Pointer devices only: touch devices and `prefers-reduced-motion` keep the
 * layout flat, and the tilt relaxes while a form field has focus so typing
 * never happens on a moving surface.
 */
export function useTilt3D<T extends HTMLElement = HTMLElement>(
  options: Tilt3DOptions = {},
): RefObject<T | null> {
  const { max = 13, maxX = 9, invert = false, scale = 1, enabled = true } = options;
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    if (!enabled) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarseQuery = window.matchMedia('(hover: none), (pointer: coarse)');
    if (motionQuery.matches || coarseQuery.matches) return;

    const sign = invert ? -1 : 1;
    let frame = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let pointerX = 50;
    let pointerY = 38;
    let pointerXTarget = 50;
    let pointerYTarget = 38;
    let glow = 0;
    let glowTarget = 0;
    let typing = false;

    const paint = () => {
      element.style.setProperty('--ry', `${(-currentX * max * scale * sign).toFixed(3)}deg`);
      element.style.setProperty('--rx', `${(currentY * maxX * scale * sign).toFixed(3)}deg`);
      element.style.setProperty('--mx', `${pointerX.toFixed(2)}%`);
      element.style.setProperty('--my', `${pointerY.toFixed(2)}%`);
      element.style.setProperty('--glow', glow.toFixed(3));
    };

    const tick = () => {
      currentX += (targetX - currentX) * 0.14;
      currentY += (targetY - currentY) * 0.14;
      pointerX += (pointerXTarget - pointerX) * 0.16;
      pointerY += (pointerYTarget - pointerY) * 0.16;
      glow += (glowTarget - glow) * 0.12;
      paint();

      const settled =
        Math.abs(targetX - currentX) < SETTLED &&
        Math.abs(targetY - currentY) < SETTLED &&
        Math.abs(pointerXTarget - pointerX) < 0.05 &&
        Math.abs(pointerYTarget - pointerY) < 0.05 &&
        Math.abs(glowTarget - glow) < 0.002;

      if (settled) {
        frame = 0;
        return;
      }
      frame = requestAnimationFrame(tick);
    };

    const start = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      const py = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
      pointerXTarget = px * 100;
      pointerYTarget = py * 100;
      glowTarget = 1;
      if (!typing) {
        targetX = px - 0.5;
        targetY = py - 0.5;
      }
      start();
    };

    const handlePointerEnter = () => {
      glowTarget = 1;
      start();
    };

    const handlePointerLeave = () => {
      glowTarget = 0;
      targetX = 0;
      targetY = 0;
      start();
    };

    const handleFocusIn = (event: FocusEvent) => {
      const node = event.target as HTMLElement | null;
      if (!node || !/^(INPUT|TEXTAREA|SELECT)$/.test(node.tagName)) return;
      typing = true;
      targetX = 0;
      targetY = 0;
      start();
    };

    const handleFocusOut = () => {
      typing = false;
    };

    // Publish the resting state so the CSS transform is explicit before the
    // first pointer event (and stays flat in background tabs).
    paint();

    element.addEventListener('pointermove', handlePointerMove);
    element.addEventListener('pointerenter', handlePointerEnter);
    element.addEventListener('pointerleave', handlePointerLeave);
    element.addEventListener('focusin', handleFocusIn);
    element.addEventListener('focusout', handleFocusOut);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      element.removeEventListener('pointermove', handlePointerMove);
      element.removeEventListener('pointerenter', handlePointerEnter);
      element.removeEventListener('pointerleave', handlePointerLeave);
      element.removeEventListener('focusin', handleFocusIn);
      element.removeEventListener('focusout', handleFocusOut);
      element.style.removeProperty('--rx');
      element.style.removeProperty('--ry');
      element.style.removeProperty('--mx');
      element.style.removeProperty('--my');
      element.style.removeProperty('--glow');
    };
  }, [max, maxX, invert, scale, enabled]);

  return ref;
}

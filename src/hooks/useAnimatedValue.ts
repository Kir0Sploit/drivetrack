/**
 * Smoothly eases a displayed number toward a target using requestAnimationFrame
 * (exponential approach). Used by the speedometer needle so it moves like a
 * physical instrument. Respects prefers-reduced-motion (snaps instantly).
 */

import { useEffect, useRef, useState } from 'react';

export function useAnimatedValue(target: number, speed = 0.15): number {
  const [value, setValue] = useState(target);
  const valueRef = useRef(target);
  const targetRef = useRef(target);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    targetRef.current = target;

    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      valueRef.current = target;
      setValue(target);
      return;
    }

    const tick = (): void => {
      const current = valueRef.current;
      const next = current + (targetRef.current - current) * speed;
      const settled = Math.abs(targetRef.current - next) < 0.05;
      valueRef.current = settled ? targetRef.current : next;
      setValue(valueRef.current);
      frameRef.current = settled ? null : requestAnimationFrame(tick);
    };

    if (frameRef.current === null) {
      frameRef.current = requestAnimationFrame(tick);
    }

    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
    };
  }, [target, speed]);

  return value;
}

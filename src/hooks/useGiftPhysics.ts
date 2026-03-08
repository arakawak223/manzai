"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { ActiveGift, GiftItem } from "@/lib/manzai-types";

const GRAVITY = 0.4;
const FLOOR_Y = 80; // percentage
const BOUNCE_DAMPING = 0.5;
const LIFETIME_MS = 4000;

export function useGiftPhysics() {
  const [activeGifts, setActiveGifts] = useState<ActiveGift[]>([]);
  const animFrameRef = useRef<number>(0);
  const giftsRef = useRef<ActiveGift[]>([]);

  const throwGift = useCallback((item: GiftItem) => {
    const gift: ActiveGift = {
      id: `${item.id}-${Date.now()}-${Math.random()}`,
      item,
      x: 30 + Math.random() * 40, // 30-70% horizontal
      y: 100, // start from bottom
      vx: (Math.random() - 0.5) * 3,
      vy: -(8 + Math.random() * 4), // throw upward
      rotation: 0,
      createdAt: Date.now(),
    };
    giftsRef.current = [...giftsRef.current, gift];
    setActiveGifts([...giftsRef.current]);
  }, []);

  useEffect(() => {
    let lastTime = performance.now();

    const animate = (now: number) => {
      const dt = Math.min((now - lastTime) / 16, 3); // normalize to ~60fps
      lastTime = now;

      const currentTime = Date.now();
      let updated = false;

      giftsRef.current = giftsRef.current
        .filter((g) => currentTime - g.createdAt < LIFETIME_MS)
        .map((g) => {
          updated = true;
          const newVy = g.vy + GRAVITY * dt;
          let newY = g.y + newVy * dt;
          let finalVy = newVy;

          // Bounce off floor
          if (newY > FLOOR_Y) {
            newY = FLOOR_Y;
            finalVy = -Math.abs(finalVy) * BOUNCE_DAMPING;
            if (Math.abs(finalVy) < 0.5) finalVy = 0;
          }

          return {
            ...g,
            x: g.x + g.vx * dt,
            y: newY,
            vx: g.vx * 0.99,
            vy: finalVy,
            rotation: g.rotation + g.vx * 5,
          };
        });

      if (updated || giftsRef.current.length > 0) {
        setActiveGifts([...giftsRef.current]);
      }

      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, []);

  return { activeGifts, throwGift };
}

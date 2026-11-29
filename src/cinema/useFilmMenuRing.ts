'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { dragRingTurn, nearestRingTurn, ringIndex } from './filmMenuRing';

export function useFilmMenuRing(active: number, count: number, disabled: boolean) {
  const stage = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 600, height: 0 });
  const { width, height } = size;
  const [position, setPosition] = useState({ active, turn: Math.max(0, active) });
  const [dragging, setDragging] = useState(false);
  const pointer = useRef<{ id: number; x: number; start: number; latest: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  useEffect(() => {
    if (!disabled || !pointer.current) return;
    const current = pointer.current;
    pointer.current = null;
    suppressClick.current = current.moved;
    setPosition(value => ({ ...value, turn: Math.round(current.latest) }));
    setDragging(false);
    if (stage.current?.hasPointerCapture(current.id)) stage.current.releasePointerCapture(current.id);
  }, [disabled]);
  if (position.active !== active) {
    const browsing = ringIndex(position.turn, count) !== position.active;
    setPosition({ active, turn: active < 0 || browsing ? position.turn : nearestRingTurn(position.turn, active, count) });
  }
  const turn = position.turn;
  const setTurn = (value: number) => setPosition(current => ({ ...current, turn: value }));
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0) setSize(previous => previous.width === width && previous.height === height ? previous : { width, height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const align = (index: number) => { if (!disabled) setTurn(nearestRingTurn(turn, index, count)); };
  const finish = (event: PointerEvent<HTMLDivElement>) => {
    const current = pointer.current;
    if (!current || current.id !== event.pointerId) return;
    suppressClick.current = current.moved;
    if (current.moved) setTurn(Math.round(current.latest));
    pointer.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };
  return { stage, turn, width, height, dragging, front: ringIndex(turn, count), align,
    pointerActive: () => pointer.current !== null,
    blockClick: () => suppressClick.current,
    events: {
      onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
        if (disabled || !event.isPrimary || event.button !== 0 || pointer.current) return;
        suppressClick.current = false;
        pointer.current = { id: event.pointerId, x: event.clientX, start: turn, latest: turn, moved: false };
      },
      onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
        if (disabled) return;
        const current = pointer.current;
        if (!current || current.id !== event.pointerId) return;
        const delta = event.clientX - current.x;
        if (!current.moved) {
          if (Math.abs(delta) < 7) return;
          current.moved = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          setDragging(true);
        }
        current.latest = dragRingTurn(current.start, delta, width, count);
        setTurn(current.latest);
      },
      onPointerUp: finish,
      onPointerCancel: finish,
      onLostPointerCapture: (event: PointerEvent<HTMLDivElement>) => {
        if (event.target === event.currentTarget) finish(event);
      },
    },
  };
}

import { useRef, useState } from 'react';
import { runtimeRefs } from '../store/runtimeRefs';

const MAX_RADIUS = 38;

export function MobileJoystick() {
  const baseRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const updateFromClientPos = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    setKnob({ x: dx, y: dy });
    // Invert Y so dragging up moves forward (+1)
    runtimeRefs.joystickInput.x = dx / MAX_RADIUS;
    runtimeRefs.joystickInput.y = -dy / MAX_RADIUS;
  };

  const reset = () => {
    pointerIdRef.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    runtimeRefs.joystickInput.x = 0;
    runtimeRefs.joystickInput.y = 0;
  };

  return (
    <div
      ref={baseRef}
      onPointerDown={(e) => {
        e.stopPropagation();
        pointerIdRef.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        setActive(true);
        updateFromClientPos(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        updateFromClientPos(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        reset();
      }}
      onPointerCancel={reset}
      className={`fixed bottom-24 left-5 z-30 flex h-28 w-28 items-center justify-center rounded-full border backdrop-blur-md transition-opacity ${
        active
          ? 'border-amber-300/60 bg-[#1f1612]/70 opacity-100'
          : 'border-amber-200/25 bg-[#1f1612]/45 opacity-80'
      }`}
    >
      <div className="h-12 w-12 rounded-full border border-dashed border-amber-200/20" />
      <div
        style={{
          transform: `translate(${knob.x}px, ${knob.y}px)`,
        }}
        className="pointer-events-none absolute h-11 w-11 rounded-full bg-gradient-to-br from-amber-300 to-orange-500 shadow-lg ring-2 ring-amber-100/60"
      />
    </div>
  );
}

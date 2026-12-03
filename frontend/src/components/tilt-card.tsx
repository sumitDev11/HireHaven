"use client";
import React, { useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Wrapper that tilts its content in 3D toward the mouse, with a soft glare.
 * Pure CSS transforms driven by CSS variables (no re-renders on mouse move).
 */
const TiltCard = ({
  children,
  className,
  max = 10, // max tilt in degrees
  glare = true,
  as: Tag = "div",
  ...rest
}: React.HTMLAttributes<HTMLElement> & {
  max?: number;
  glare?: boolean;
  as?: React.ElementType;
}) => {
  const ref = useRef<HTMLElement>(null);

  const onMove = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || e.pointerType === "touch") return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width; // 0..1
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty("--ry", `${(px - 0.5) * 2 * max}deg`);
    el.style.setProperty("--rx", `${(0.5 - py) * 2 * max}deg`);
    el.style.setProperty("--gx", `${px * 100}%`);
    el.style.setProperty("--gy", `${py * 100}%`);
  };

  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };

  return (
    <Tag
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={cn("hh-tilt relative group/tilt", className)}
      {...rest}
    >
      {children}
      {glare && (
        <span
          aria-hidden
          className="hh-tilt-glare pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover/tilt:opacity-100"
        />
      )}
    </Tag>
  );
};

export default TiltCard;

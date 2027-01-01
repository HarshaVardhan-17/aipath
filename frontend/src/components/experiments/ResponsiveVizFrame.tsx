/**
 * Responsive Visualization Container with ResizeObserver
 * Prevents horizontal overflow and scales SVGs/canvases cleanly across desktop, tablet, and mobile.
 */
import React, { useEffect, useRef, useState } from 'react';

export interface ContainerSize {
  width: number;
  height: number;
}

export function useResizeObserver<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [size, setSize] = useState<ContainerSize>({ width: 0, height: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      setSize(prev => (prev.width === w && prev.height === h ? prev : { width: w, height: h }));
    };

    update();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => {
        update();
      });
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  return { ref, size };
}

interface ResponsiveVizFrameProps {
  aspectRatio?: number;
  minHeight?: number;
  maxHeight?: number;
  background?: string;
  padding?: string;
  children: (ctx: { width: number; vizHeight: number }) => React.ReactNode;
}

export function ResponsiveVizFrame({
  aspectRatio = 0.62,
  minHeight = 180,
  maxHeight = 360,
  background = '#132121',
  padding = 'var(--space-3)',
  children,
}: ResponsiveVizFrameProps) {
  const { ref, size } = useResizeObserver<HTMLDivElement>();
  const computedHeight = size.width > 0
    ? Math.max(minHeight, Math.min(maxHeight, Math.round(size.width * aspectRatio)))
    : minHeight;

  return (
    <div
      ref={ref}
      className="min-w-0"
      style={{
        width: '100%',
        maxWidth: '100%',
        background,
        borderRadius: 'var(--radius-lg)',
        padding,
        overflow: 'hidden',
      }}
    >
      {children({ width: size.width, vizHeight: computedHeight })}
    </div>
  );
}

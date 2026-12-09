import { useEffect, useRef } from 'react';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  LinearScale,
  Tooltip,
} from 'chart.js';
import type { ChartConfiguration } from 'chart.js';

// Register only the controllers, elements and plugins the starter uses.
Chart.register(
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  DoughnutController,
  LinearScale,
  Tooltip,
);

type SupportedChart = 'bar' | 'doughnut';

/** Owns one Chart.js instance. Cleanup is required for StrictMode, theme and route changes. */
export function ChartCanvas<T extends SupportedChart>({
  configuration,
  label,
  testId,
  reducedMotion,
}: {
  configuration: ChartConfiguration<T, number[], string>;
  label: string;
  testId: string;
  reducedMotion: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const chart = new Chart<T, number[], string>(canvas, configuration);
    return () => chart.destroy();
  }, [configuration]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={label}
      data-testid={testId}
      data-motion={reducedMotion ? 'reduced' : 'full'}
    />
  );
}

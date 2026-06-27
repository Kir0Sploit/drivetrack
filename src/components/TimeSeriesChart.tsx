import { type ReactElement, useEffect, useRef } from 'react';
import uPlot from 'uplot';
import 'uplot/dist/uPlot.min.css';
import { cssVar } from '@styles/tokens';

export interface ChartSeries {
  label: string;
  stroke: string;
  values: (number | null)[];
}

interface TimeSeriesChartProps {
  title: string;
  x: number[];
  series: ChartSeries[];
  height?: number;
}

export function TimeSeriesChart({
  title,
  x,
  series,
  height = 160,
}: TimeSeriesChartProps): ReactElement {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || x.length === 0) return;

    const axisStroke = cssVar('--text-muted') || '#a1a1aa';
    const gridStroke = cssVar('--border') || 'rgba(255,255,255,0.08)';

    const opts: uPlot.Options = {
      title,
      width: el.clientWidth || 320,
      height,
      cursor: { drag: { x: true, y: false } },
      scales: { x: { time: false } },
      legend: { show: true },
      series: [
        { label: 't (s)' },
        ...series.map((s) => ({ label: s.label, stroke: s.stroke, width: 2 })),
      ],
      axes: [
        { stroke: axisStroke, grid: { stroke: gridStroke }, ticks: { stroke: gridStroke } },
        { stroke: axisStroke, grid: { stroke: gridStroke }, ticks: { stroke: gridStroke } },
      ],
    };

    const data: uPlot.AlignedData = [x, ...series.map((s) => s.values)];
    const plot = new uPlot(opts, data, el);

    const onResize = (): void => {
      plot.setSize({ width: el.clientWidth || 320, height });
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      plot.destroy();
    };
  }, [title, x, series, height]);

  return <div ref={ref} aria-label={title} role="img" />;
}

import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { requiredRent } from './calculation';
import { formatEuro, roundToThousand } from './format';

const MARGIN = { top: 26, right: 16, bottom: 44, left: 58 };
const SEGMENTS = 40;
const TICK_STEPS = [250, 500, 1000, 2000, 2500, 5000, 10000];

const BreakEvenChart = ({ values }) => {
  const containerRef = useRef(null);
  const [{ width, height }, setSize] = useState({ width: 600, height: 300 });

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setSize({ width, height });
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const minPrice = roundToThousand(values.price * 0.5);
  const maxPrice = roundToThousand(values.price * 1.5);
  const points = Array.from({ length: SEGMENTS + 1 }, (_, i) => {
    const price = minPrice + ((maxPrice - minPrice) * i) / SEGMENTS;
    return { price, rent: Math.max(0, requiredRent(values, price)) };
  });

  const maxRent = Math.max(values.rent, ...points.map((point) => point.rent)) * 1.15;
  const tickStep = TICK_STEPS.find((step) => maxRent / step <= 6) || 20000;
  const rentTicks = Array.from({ length: Math.floor(maxRent / tickStep) + 1 }, (_, i) => i * tickStep);
  const priceTicks = Array.from({ length: 5 }, (_, i) => minPrice + ((maxPrice - minPrice) * i) / 4);

  const right = width - MARGIN.right;
  const bottom = height - MARGIN.bottom;
  const x = (price) => MARGIN.left + ((price - minPrice) / (maxPrice - minPrice)) * (right - MARGIN.left);
  const y = (rent) => bottom - (rent / maxRent) * (bottom - MARGIN.top);
  const line = points.map((point) => `${x(point.price)} ${y(point.rent)}`).join('L');

  const description =
    `Grenzlinie von ${formatEuro(points[0].rent)} Miete bei ${formatEuro(minPrice)} ` +
    `bis ${formatEuro(points[SEGMENTS].rent)} bei ${formatEuro(maxPrice)} Kaufpreis. ` +
    `Dein Haus liegt bei ${formatEuro(values.price)} und ${formatEuro(values.rent)} Miete.`;

  return (
    <div ref={containerRef} className="calculator-chart">
      <svg role="img" aria-label={description}>
        <text x={8} y={14}>Kaltmiete in €</text>
        <text x={right} y={height - 4} textAnchor="end">Kaufpreis in Tsd. €</text>
        <path className="calculator-chart-area" d={`M${line}L${right} ${MARGIN.top}L${MARGIN.left} ${MARGIN.top}Z`} />
        {rentTicks.map((rent) => (
          <g key={rent}>
            <path className="calculator-chart-grid" d={`M${MARGIN.left} ${y(rent)}H${right}`} />
            <text x={MARGIN.left - 8} y={y(rent) + 4} textAnchor="end">{rent.toLocaleString('de-DE')}</text>
          </g>
        ))}
        {priceTicks.map((price, i) => (
          <text key={price} x={x(price)} y={bottom + 20} textAnchor={i === 4 ? 'end' : 'middle'}>
            {Math.round(price / 1000).toLocaleString('de-DE')}
          </text>
        ))}
        <path className="calculator-chart-line" d={`M${line}`} />
        <text x={MARGIN.left + 12} y={MARGIN.top + 22}>Lohnt sich</text>
        <text x={right - 8} y={bottom - 12} textAnchor="end">Lohnt sich nicht</text>
        <circle className="calculator-chart-dot" cx={x(values.price)} cy={y(values.rent)} r={8} />
        <text className="calculator-chart-marker" x={x(values.price)} y={y(values.rent) - 16} textAnchor="middle">
          Dein Haus
        </text>
      </svg>
    </div>
  );
};

BreakEvenChart.propTypes = {
  values: PropTypes.objectOf(PropTypes.number).isRequired,
};

export default BreakEvenChart;

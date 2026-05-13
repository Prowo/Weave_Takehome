'use client';

import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import type { DimensionName, DimensionScore } from '@/types/scoring';

interface DimensionRadarProps {
  dimensions: Record<DimensionName, DimensionScore>;
  overlayDimensions?: Record<DimensionName, DimensionScore>;
  overlayName?: string;
  name?: string;
}

const dimensionLabels: Record<DimensionName, string> = {
  delivery: 'Delivery',
  review: 'Review',
  ownership: 'Ownership',
  collaboration: 'Collaboration',
  complexity: 'Complexity',
};

export default function DimensionRadar({ dimensions, overlayDimensions, overlayName, name = 'Engineer' }: DimensionRadarProps) {
  const dimensionKeys: DimensionName[] = ['delivery', 'review', 'ownership', 'collaboration', 'complexity'];

  const data = dimensionKeys.map((key) => ({
    dimension: dimensionLabels[key],
    score: dimensions[key].finalScore,
    ...(overlayDimensions ? { overlay: overlayDimensions[key].finalScore } : {}),
  }));

  return (
    <ResponsiveContainer width="100%" height={320}>
      <RadarChart data={data} cx="50%" cy="50%" outerRadius="70%">
        <PolarGrid stroke="#1e293b" />
        <PolarAngleAxis
          dataKey="dimension"
          tick={{ fill: '#94a3b8', fontSize: 12 }}
        />
        <PolarRadiusAxis
          angle={90}
          domain={[0, 100]}
          tick={{ fill: '#64748b', fontSize: 10 }}
          axisLine={false}
        />
        <Radar
          name={name}
          dataKey="score"
          stroke="#3b82f6"
          fill="#3b82f6"
          fillOpacity={0.2}
          strokeWidth={2}
        />
        {overlayDimensions && (
          <Radar
            name={overlayName ?? 'Comparison'}
            dataKey="overlay"
            stroke="#f97316"
            fill="#f97316"
            fillOpacity={0.15}
            strokeWidth={2}
          />
        )}
        <Legend
          wrapperStyle={{ fontSize: 12, color: '#94a3b8' }}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface TrendPoint {
  label: string;
  value: number;
}

const axisStyle = { fontSize: 11, fill: 'var(--muted)' };

const tooltipStyle = {
  background: 'var(--card)',
  border: '1px solid var(--border)',
  borderRadius: 10,
  fontSize: 12,
  color: 'var(--fg)',
  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
};

export function LineTrend({
  data,
  height = 200,
  color = 'var(--accent)',
  suffix = '',
}: {
  data: TrendPoint[];
  height?: number;
  color?: string;
  suffix?: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="label" tick={axisStyle} tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis tick={axisStyle} tickLine={false} axisLine={false} width={40} />
        <Tooltip
          contentStyle={tooltipStyle}
          labelStyle={{ color: 'var(--muted)' }}
          formatter={(v) => [`${Number(v ?? 0)}${suffix}`, '']}
        />
        <Line
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={2.5}
          dot={false}
          activeDot={{ r: 4 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function BarTrend({
  data,
  height = 200,
  color = 'var(--accent)',
  goal,
  suffix = 'm',
}: {
  data: TrendPoint[];
  height?: number;
  color?: string;
  goal?: number | null;
  suffix?: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="label" tick={axisStyle} tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis tick={axisStyle} tickLine={false} axisLine={false} width={40} />
        <Tooltip
          contentStyle={tooltipStyle}
          labelStyle={{ color: 'var(--muted)' }}
          formatter={(v) => [`${Number(v ?? 0)}${suffix}`, '']}
        />
        <Bar dataKey="value" fill={color} radius={[6, 6, 0, 0]} maxBarSize={28} />
        {goal ? <ReferenceLine y={goal} stroke="var(--terra)" strokeDasharray="4 4" /> : null}
      </BarChart>
    </ResponsiveContainer>
  );
}

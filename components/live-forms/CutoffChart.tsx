'use client';

import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface Props {
  /** One row per year, with a value for each line's name. */
  data: Array<Record<string, unknown>>;
  lines: Array<{ name: string; stroke: string }>;
}

/** Cut-off marks over the years. Fills its parent. */
export function CutoffChart({ data, lines }: Props) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart
        data={data}
        margin={{ top: 10, right: 20, left: -10, bottom: 0 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis
          dataKey="year"
          stroke="#64748b"
          fontSize={12}
          tickLine={false}
          axisLine={{ stroke: '#cbd5e1' }}
        />
        <YAxis
          stroke="#64748b"
          fontSize={11}
          tickLine={false}
          axisLine={{ stroke: '#cbd5e1' }}
          domain={['auto', 'auto']}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
            fontSize: '12px',
          }}
          formatter={(value: any, name: any) => [
            <span key="val" className="font-mono font-bold text-slate-900">{value}</span>,
            <span key="name" className="font-bold text-slate-700">{name}</span>,
          ]}
        />
        <Legend
          wrapperStyle={{ paddingTop: 12, fontSize: '11px', fontWeight: 700 }}
        />
        {lines.map(({ name, stroke }) => (
          <Line
            key={name}
            type="monotone"
            dataKey={name}
            name={name}
            stroke={stroke}
            strokeWidth={2.5}
            dot={{ r: 4, fill: stroke, strokeWidth: 2, stroke: '#ffffff' }}
            activeDot={{ r: 6, fill: stroke }}
            connectNulls
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

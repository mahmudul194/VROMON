'use client';

import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { CostBreakdown } from '@vromon/shared';

const COLORS = ['#2f6b2f', '#5d9253', '#ffcb3d', '#557945', '#c1c9bb'];

export function CostChart({
  breakdown,
  showLegend = true,
}: {
  breakdown: CostBreakdown;
  showLegend?: boolean;
}) {
  const data = [
    { name: 'Round-Trip Transit', value: breakdown.round_trip_transport, color: COLORS[0] },
    { name: 'Accommodation', value: breakdown.hotel_stay, color: COLORS[1] },
    { name: 'Food & Dining', value: breakdown.food_total, color: COLORS[2] },
    { name: 'Local Fees & Transit', value: breakdown.local_fees, color: COLORS[3] },
    { name: '10% Safety Buffer', value: breakdown.safety_buffer, color: COLORS[4] },
  ].filter((d) => d.value > 0);

  return (
    <div
      className={
        showLegend
          ? 'flex flex-col items-center gap-6 sm:flex-row'
          : 'flex items-center justify-center'
      }
    >
      <div className="h-52 w-52 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={52}
              outerRadius={80}
              paddingAngle={3}
              dataKey="value"
            >
              {data.map((entry, idx) => (
                <Cell key={idx} fill={entry.color} stroke="none" />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: any) => [`৳${Number(value).toLocaleString()}`, 'Amount']}
              contentStyle={{
                backgroundColor: '#1f2a1f',
                borderRadius: '14px',
                border: 'none',
                color: '#ffffff',
                fontSize: '12px',
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {showLegend && (
        <div className="w-full min-w-0 flex-1 space-y-2.5">
          {data.map((item) => (
            <div key={item.name} className="flex items-center justify-between gap-3 text-sm">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="truncate font-medium text-vromon-muted">{item.name}</span>
              </div>
              <span className="shrink-0 font-bold text-vromon-dark">
                ৳{item.value.toLocaleString()}
              </span>
            </div>
          ))}
          <div className="flex items-center justify-between gap-3 border-t border-vromon-pill pt-2 text-sm font-extrabold text-vromon-deep">
            <span>Total Estimated Cost</span>
            <span className="shrink-0">৳{breakdown.total_cost.toLocaleString()}</span>
          </div>
        </div>
      )}
    </div>
  );
}

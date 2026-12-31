'use client';

import React, { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

export interface BranchChartItem {
  id: string;
  name: string;
  totalSpend: number;
}

interface BranchComparisonChartsProps {
  data: BranchChartItem[];
  monthCount: number;
}

const BRANCH_COLORS = [
  '#4f46e5', // Indigo-600
  '#10b981', // Emerald-500
  '#f59e0b', // Amber-500
  '#ec4899', // Pink-500
  '#8b5cf6', // Violet-500
  '#06b6d4', // Cyan-500
  '#f97316', // Orange-500
  '#14b8a6', // Teal-500
];

const formatRupees = (value: number) =>
  `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export function BranchComparisonCharts({
  data,
  monthCount,
}: BranchComparisonChartsProps) {
  const [chartsMinimized, setChartsMinimized] = useState(false);

  if (data.length === 0) return null;

  const activeData = data.filter((item) => item.totalSpend > 0);
  const grandTotal = activeData.reduce((sum, item) => sum + item.totalSpend, 0);

  return (
    <div className="bg-white dark:bg-neutral-900 border border-gray-200/80 dark:border-neutral-800 rounded-xl shadow-sm overflow-hidden">
      {/* Header matching Branch Spend Overview */}
      <div className="px-4 py-2.5 bg-gray-50 dark:bg-neutral-800/60 border-b border-gray-100 dark:border-neutral-800 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300">
            Spend Visualizations ({monthCount} {monthCount === 1 ? 'Month' : 'Months'})
          </span>
          <span className="hidden sm:inline text-xs text-gray-500 dark:text-gray-400">
            Combined Total:{' '}
            <strong className="text-emerald-600 dark:text-emerald-400">
              {formatRupees(grandTotal)}
            </strong>
          </span>
        </div>
        <button
          type="button"
          onClick={() => setChartsMinimized(!chartsMinimized)}
          className="text-xs px-2.5 py-1 rounded-md border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-neutral-700 font-medium transition cursor-pointer"
        >
          {chartsMinimized ? '+ Expand Charts' : '− Minimize Charts'}
        </button>
      </div>

      {!chartsMinimized && (
        <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Bar Chart */}
          <div className="h-72 w-full">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">
              Total Spend Comparison
            </h3>
            <ResponsiveContainer width="100%" height="90%">
              <BarChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#9ca3af" opacity={0.2} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(val) =>
                    val >= 1000 ? `₹${(val / 1000).toFixed(0)}k` : `₹${val}`
                  }
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                formatter={(value) => [formatRupees(Number(value ?? 0)), 'Total Spend']}
                contentStyle={{
                    borderRadius: '0.5rem',
                    border: '1px solid #e5e7eb',
                    fontSize: '12px',
                }}
                />
                <Bar dataKey="totalSpend" radius={[6, 6, 0, 0]} maxBarSize={48}>
                  {data.map((entry, index) => (
                    <Cell
                      key={entry.id}
                      fill={BRANCH_COLORS[index % BRANCH_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Pie Chart */}
          <div className="h-72 w-full">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">
              Spend Share (%)
            </h3>
            {activeData.length === 0 ? (
              <div className="h-[90%] flex items-center justify-center text-xs text-gray-400">
                No spend recorded for the selected months
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="90%">
                <PieChart>
                  <Pie
                    data={activeData}
                    dataKey="totalSpend"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={3}
                    label={({ name, percent }) =>
                      `${name} (${((percent ?? 0) * 100).toFixed(0)}%)`
                    }
                  >
                    {activeData.map((entry, index) => (
                      <Cell
                        key={entry.id}
                        fill={BRANCH_COLORS[index % BRANCH_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [formatRupees(Number(value ?? 0)), 'Spend']}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

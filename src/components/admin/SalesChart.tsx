import { useState } from 'react';
import type { SalesPoint } from '../../types/restoku';
import { formatRupiah } from '../../utils/format';

interface SalesChartProps {
  dailySales: SalesPoint[];
  monthlySales: SalesPoint[];
}

export function SalesChart({ dailySales, monthlySales }: SalesChartProps) {
  const [period, setPeriod] = useState<'daily' | 'monthly'>('daily');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const data = period === 'daily' ? dailySales : monthlySales;
  const maxRevenue = Math.max(...data.map((d) => d.revenue), 100000);

  return (
    <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-bold text-neutral-950">
            Grafik Penjualan
          </h3>
          <p className="text-xs text-neutral-500 mt-0.5">
            {period === 'daily'
              ? 'Pendapatan harian 7 hari terakhir'
              : 'Pendapatan bulanan 6 bulan terakhir'}
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-neutral-100 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => {
              setPeriod('daily');
              setHoveredIdx(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              period === 'daily'
                ? 'bg-white text-neutral-950 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-950'
            }`}
          >
            Harian
          </button>
          <button
            type="button"
            onClick={() => {
              setPeriod('monthly');
              setHoveredIdx(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              period === 'monthly'
                ? 'bg-white text-neutral-950 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-950'
            }`}
          >
            Bulanan
          </button>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="h-56 flex items-center justify-center text-sm text-neutral-500 bg-neutral-50 rounded-xl border border-neutral-200">
          Belum ada data penjualan pada rentang waktu ini.
        </div>
      ) : (
        <div className="relative pt-8">
          {/* Active Tooltip */}
          {hoveredIdx !== null && data[hoveredIdx] && (
            <div className="absolute top-0 right-0 px-3 py-1.5 rounded-lg bg-neutral-950 text-white text-xs flex items-center gap-3 shadow-sm">
              <span className="font-semibold">{data[hoveredIdx].label}</span>
              <span className="font-mono text-orange-400 tabular-nums">
                {formatRupiah(data[hoveredIdx].revenue)}
              </span>
              <span className="text-neutral-300 tabular-nums">
                ({data[hoveredIdx].orderCount} pesanan)
              </span>
            </div>
          )}

          <div className="h-56 flex items-end gap-3 sm:gap-5 border-b border-neutral-200 pb-2 px-2">
            {data.map((point, idx) => {
              const heightPct = Math.max(6, Math.round((point.revenue / maxRevenue) * 100));
              const isHovered = hoveredIdx === idx;
              return (
                <div
                  key={point.label}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="flex-1 h-full flex flex-col justify-end items-center group cursor-pointer"
                >
                  <div className="w-full flex items-end justify-center h-full">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full max-w-[44px] rounded-t-lg transition-colors duration-150 ${
                        isHovered ? 'bg-orange-500' : 'bg-neutral-900 group-hover:bg-orange-500'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-3 sm:gap-5 pt-2.5 px-2">
            {data.map((point) => (
              <div
                key={point.label}
                className="flex-1 text-center text-[11px] font-medium text-neutral-600 truncate"
              >
                {point.label}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

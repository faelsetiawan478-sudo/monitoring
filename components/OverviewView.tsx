import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Banknote,
  BarChart2,
  MousePointerClick,
  Repeat,
  Target,
  TrendingUp,
  UserCheck,
  Wallet,
  CheckCircle2,
  PauseCircle,
} from 'lucide-react';
import { CurrencyCode, MetaAdObject } from '../types/metaAds';
import { calcMetrics, formatCompactNumber, formatMoney } from '../utils/formatters';

interface OverviewViewProps {
  campaigns: MetaAdObject[];
  currency: CurrencyCode;
  onNavigateCampaigns: () => void;
  onOpenConnect: () => void;
}

const CHART_COLORS = ['#2563eb', '#10b981', '#4f46e5', '#d97706', '#db2777'];

export const OverviewView: React.FC<OverviewViewProps> = ({
  campaigns,
  currency,
  onNavigateCampaigns,
  onOpenConnect,
}) => {
  const [trendMetric, setTrendMetric] = useState<'spend_rev' | 'roas'>('spend_rev');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const hasData = campaigns.length > 0;

  const totals = useMemo(() => {
    return campaigns.reduce(
      (acc, c) => {
        acc.spend += c.spend;
        acc.revenue += c.revenue;
        acc.impressions += c.impressions;
        acc.reach += c.reach;
        acc.clicks += c.clicks;
        acc.conversions += c.conversions;
        acc.freqSum += c.frequency;
        return acc;
      },
      { spend: 0, revenue: 0, impressions: 0, reach: 0, clicks: 0, conversions: 0, freqSum: 0 }
    );
  }, [campaigns]);

  const roas = totals.spend > 0 ? totals.revenue / totals.spend : 0;
  const ctr = totals.impressions > 0 ? (totals.clicks / totals.impressions) * 100 : 0;
  const cpc = totals.clicks > 0 ? totals.spend / totals.clicks : 0;
  const cpm = totals.impressions > 0 ? (totals.spend / totals.impressions) * 1000 : 0;
  const cpa = totals.conversions > 0 ? totals.spend / totals.conversions : 0;
  const avgFreq = campaigns.length > 0 ? totals.freqSum / campaigns.length : 0;

  const kpis = [
    {
      label: 'Total Ad Spend',
      value: hasData ? formatMoney(totals.spend, currency, true) : '—',
      sub: hasData ? `${campaigns.length} kampanye aktif/jeda` : 'Menunggu koneksi API',
      Icon: Wallet,
      iconClass: 'text-blue-600 bg-blue-50',
    },
    {
      label: 'Nilai Konversi',
      value: hasData ? formatMoney(totals.revenue, currency, true) : '—',
      sub: 'Purchase / Conversion Value',
      Icon: Banknote,
      iconClass: 'text-emerald-600 bg-emerald-50',
    },
    {
      label: 'ROAS Gabungan',
      value: hasData ? `${roas.toFixed(2)}x` : '—',
      sub: 'Return on Ad Spend',
      Icon: TrendingUp,
      iconClass: 'text-indigo-600 bg-indigo-50',
    },
    {
      label: 'Total Konversi',
      value: hasData ? totals.conversions.toLocaleString('id-ID') : '—',
      sub: hasData ? `${formatCompactNumber(totals.clicks)} klik tautan` : 'Leads / Purchase',
      Icon: Target,
      iconClass: 'text-violet-600 bg-violet-50',
    },
    {
      label: 'CPA Rata-rata',
      value: hasData && totals.conversions ? formatMoney(cpa, currency) : '—',
      sub: 'Cost per Acquisition',
      Icon: UserCheck,
      iconClass: 'text-teal-600 bg-teal-50',
    },
    {
      label: 'CTR (All)',
      value: hasData ? `${ctr.toFixed(2)}%` : '—',
      sub: 'Click-Through Rate',
      Icon: MousePointerClick,
      iconClass: 'text-sky-600 bg-sky-50',
    },
    {
      label: 'CPC / CPM',
      value: hasData ? formatMoney(cpc, currency) : '—',
      sub: hasData ? `CPM ${formatMoney(cpm, currency)}` : 'Efisiensi biaya klik',
      Icon: BarChart2,
      iconClass: 'text-amber-600 bg-amber-50',
    },
    {
      label: 'Rata-rata Frequency',
      value: hasData ? `${avgFreq.toFixed(2)}x` : '—',
      sub: avgFreq > 3 ? 'Waspada kejenuhan audiens' : 'Jangkauan audiens sehat',
      Icon: Repeat,
      iconClass: 'text-slate-700 bg-slate-100',
    },
  ];

  const topCampaigns = useMemo(
    () => [...campaigns].sort((a, b) => b.spend - a.spend).slice(0, 6),
    [campaigns]
  );

  const maxChartValue = useMemo(() => {
    if (!topCampaigns.length) return 100;
    if (trendMetric === 'roas') {
      return Math.max(1, ...topCampaigns.map((c) => calcMetrics(c).roas)) * 1.15;
    }
    return Math.max(1, ...topCampaigns.flatMap((c) => [c.spend, c.revenue])) * 1.15;
  }, [topCampaigns, trendMetric]);

  const objectiveBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    campaigns.forEach((c) => {
      map[c.objective] = (map[c.objective] || 0) + c.spend;
    });
    const entries = Object.entries(map).sort((a, b) => b[1] - a[1]);
    const totalSpend = entries.reduce((sum, [, val]) => sum + val, 0);
    return { entries, totalSpend };
  }, [campaigns]);

  // SVG Donut arcs
  const donutSegments = useMemo(() => {
    const { entries, totalSpend } = objectiveBreakdown;
    if (!entries.length || totalSpend <= 0) return [];
    const radius = 64;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;
    return entries.map(([obj, spend], idx) => {
      const fraction = spend / totalSpend;
      const strokeLength = fraction * circumference;
      const seg = {
        obj,
        spend,
        fraction,
        color: CHART_COLORS[idx % CHART_COLORS.length],
        dasharray: `${strokeLength} ${circumference - strokeLength}`,
        dashoffset: -offset,
      };
      offset += strokeLength;
      return seg;
    });
  }, [objectiveBreakdown]);

  return (
    <div className="space-y-6">
      {/* 8 Core KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {kpis.map((k) => {
          const IconComp = k.Icon;
          return (
            <div
              key={k.label}
              className="bg-white border border-slate-200 rounded-2xl p-4 transition-colors"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-medium text-slate-500 truncate">{k.label}</span>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${k.iconClass}`}>
                  <IconComp className="w-4 h-4" />
                </div>
              </div>
              <div className="text-lg sm:text-2xl font-extrabold text-slate-900 font-mono tabular-nums tracking-tight truncate">
                {k.value}
              </div>
              <div className="mt-1.5 text-[11px] text-slate-500 truncate">{k.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-6">
        {/* Bar Chart */}
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Perbandingan Spend vs Revenue per Kampanye
              </h2>
              <p className="text-xs text-slate-500">
                Data langsung dari Meta Marketing API Insights
              </p>
            </div>
            <div className="flex gap-1 bg-slate-100 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setTrendMetric('spend_rev')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  trendMetric === 'spend_rev'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Spend &amp; Revenue
              </button>
              <button
                type="button"
                onClick={() => setTrendMetric('roas')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  trendMetric === 'roas'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ROAS
              </button>
            </div>
          </div>

          {topCampaigns.length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center gap-4 text-xs text-slate-600">
                {trendMetric === 'spend_rev' ? (
                  <>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 inline-block" />
                      <span>Ad Spend</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
                      <span>Revenue</span>
                    </span>
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-indigo-600 inline-block" />
                    <span>ROAS (x)</span>
                  </span>
                )}
              </div>

              <div className="relative h-64 w-full flex items-end gap-2 sm:gap-4 pt-6 pb-2 border-b border-slate-200">
                {topCampaigns.map((c, idx) => {
                  const m = calcMetrics(c);
                  const spendH = Math.max(4, (c.spend / maxChartValue) * 100);
                  const revH = Math.max(4, (c.revenue / maxChartValue) * 100);
                  const roasH = Math.max(4, (m.roas / maxChartValue) * 100);
                  const isHovered = hoveredIdx === idx;

                  return (
                    <div
                      key={c.id}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      onClick={() => setHoveredIdx(isHovered ? null : idx)}
                      className="flex-1 h-full flex flex-col justify-end items-center relative group cursor-pointer"
                    >
                      {isHovered && (
                        <div className="absolute -top-2 z-20 bg-slate-900 text-white text-[11px] rounded-lg px-2.5 py-1.5 shadow-lg whitespace-nowrap pointer-events-none">
                          <div className="font-semibold max-w-[160px] truncate">{c.name}</div>
                          {trendMetric === 'spend_rev' ? (
                            <div className="font-mono tabular-nums text-slate-300 mt-0.5">
                              Spend: {formatMoney(c.spend, currency, true)} · Rev:{' '}
                              {formatMoney(c.revenue, currency, true)}
                            </div>
                          ) : (
                            <div className="font-mono tabular-nums text-emerald-300 mt-0.5">
                              ROAS: {m.roas.toFixed(2)}x
                            </div>
                          )}
                        </div>
                      )}

                      <div className="w-full h-full flex items-end justify-center gap-1 sm:gap-1.5 px-1">
                        {trendMetric === 'spend_rev' ? (
                          <>
                            <div
                              style={{ height: `${spendH}%` }}
                              className="w-1/2 max-w-[26px] bg-blue-600 group-hover:bg-blue-500 rounded-t transition-all"
                            />
                            <div
                              style={{ height: `${revH}%` }}
                              className="w-1/2 max-w-[26px] bg-emerald-500 group-hover:bg-emerald-400 rounded-t transition-all"
                            />
                          </>
                        ) : (
                          <div
                            style={{ height: `${roasH}%` }}
                            className="w-3/5 max-w-[34px] bg-indigo-600 group-hover:bg-indigo-500 rounded-t transition-all"
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-start gap-2 sm:gap-4">
                {topCampaigns.map((c) => (
                  <div
                    key={c.id}
                    className="flex-1 text-center text-[10px] sm:text-[11px] text-slate-500 truncate px-0.5"
                    title={c.name}
                  >
                    {c.name}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-64 flex flex-col items-center justify-center text-center px-4 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              <p className="text-sm font-semibold text-slate-700">Grafik menunggu data kampanye</p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm">
                Sambungkan akun Meta Ads Anda atau unggah file CSV untuk memvisualisasikan perbandingan Spend dan Revenue.
              </p>
              <button
                type="button"
                onClick={onOpenConnect}
                className="mt-4 px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors min-h-[40px]"
              >
                Hubungkan Akun Meta
              </button>
            </div>
          )}
        </div>

        {/* Objective Breakdown Donut */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Distribusi Spend per Objektif</h2>
            <p className="text-xs text-slate-500 mb-4">Alokasi anggaran berdasarkan tujuan iklan</p>

            <div className="flex items-center justify-center py-2">
              <svg viewBox="0 0 180 180" className="w-44 h-44 -rotate-90">
                <circle
                  cx="90"
                  cy="90"
                  r="64"
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="22"
                />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.obj}
                    cx="90"
                    cy="90"
                    r="64"
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="22"
                    strokeDasharray={seg.dasharray}
                    strokeDashoffset={seg.dashoffset}
                  />
                ))}
              </svg>
            </div>
          </div>

          <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs">
            {donutSegments.length > 0 ? (
              donutSegments.map((seg) => (
                <div key={seg.obj} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span className="text-slate-700 truncate">{seg.obj}</span>
                  </span>
                  <span className="font-mono font-bold tabular-nums text-slate-900 shrink-0">
                    {formatMoney(seg.spend, currency, true)}
                  </span>
                </div>
              ))
            ) : (
              <div className="text-slate-400 text-center py-2">Menunggu sinkronisasi Meta Ads</div>
            )}
          </div>
        </div>
      </div>

      {/* Top Campaigns Summary */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Ringkasan Kampanye Teratas</h2>
            <p className="text-xs text-slate-500">Diurutkan berdasarkan nilai Spend tertinggi</p>
          </div>
          <button
            type="button"
            onClick={onNavigateCampaigns}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 min-h-[40px] px-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Buka Manajer Kampanye</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Desktop Table */}
        <div className="hidden sm:block overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 text-[11px] font-semibold">
                <th className="py-2.5 pr-3">Nama Kampanye</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Spend</th>
                <th className="py-2.5 px-3 text-right">CTR</th>
                <th className="py-2.5 px-3 text-right">Konversi</th>
                <th className="py-2.5 px-3 text-right">CPA</th>
                <th className="py-2.5 pl-3 text-right">ROAS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {topCampaigns.length > 0 ? (
                topCampaigns.map((c) => {
                  const m = calcMetrics(c);
                  const isActive = c.status === 'ACTIVE';
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 pr-3 font-semibold text-slate-900 max-w-[260px] truncate">
                        {c.name}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${
                            isActive ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {isActive ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <PauseCircle className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{c.status}</span>
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                        {formatMoney(c.spend, currency, true)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                        {m.ctr.toFixed(2)}%
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-slate-900">
                        {c.conversions}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                        {c.conversions ? formatMoney(m.cpa, currency) : '—'}
                      </td>
                      <td className="py-3 pl-3 text-right font-mono tabular-nums font-bold text-emerald-700">
                        {m.roas.toFixed(2)}x
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 text-xs">
                    Belum ada data kampanye. Hubungkan Meta API atau Import CSV untuk menampilkan laporan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Card List */}
        <div className="sm:hidden space-y-2.5">
          {topCampaigns.length > 0 ? (
            topCampaigns.map((c) => {
              const m = calcMetrics(c);
              const isActive = c.status === 'ACTIVE';
              return (
                <div
                  key={c.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold text-xs text-slate-900 leading-snug line-clamp-2">
                      {c.name}
                    </div>
                    <span
                      className={`text-[11px] font-semibold shrink-0 ${
                        isActive ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[11px] pt-1 border-t border-slate-200/70">
                    <div>
                      <div className="text-slate-400">Spend</div>
                      <div className="font-mono font-bold tabular-nums text-slate-900">
                        {formatMoney(c.spend, currency, true)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Konversi</div>
                      <div className="font-mono font-bold tabular-nums text-slate-900">
                        {c.conversions}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-slate-400">ROAS</div>
                      <div className="font-mono font-bold tabular-nums text-emerald-700">
                        {m.roas.toFixed(2)}x
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-6 text-center text-xs text-slate-400">
              Belum ada data kampanye terhubung.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

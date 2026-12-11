import React from 'react';
import { MetaAdObject } from '../types/metaAds';
import { formatCompactNumber } from '../utils/formatters';

interface FunnelViewProps {
  campaigns: MetaAdObject[];
}

export const FunnelView: React.FC<FunnelViewProps> = ({ campaigns }) => {
  const imp = campaigns.reduce((s, c) => s + c.impressions, 0);
  const reach = campaigns.reduce((s, c) => s + c.reach, 0);
  const clicks = campaigns.reduce((s, c) => s + c.clicks, 0);
  const conv = campaigns.reduce((s, c) => s + c.conversions, 0);
  const clickToConv = clicks > 0 ? ((conv / clicks) * 100).toFixed(2) : '0.00';

  const stages = [
    { name: 'Impresi', val: imp, pct: imp > 0 ? '100%' : '0%', barWidth: imp > 0 ? 100 : 0 },
    {
      name: 'Jangkauan (Reach)',
      val: reach,
      pct: imp > 0 ? `${((reach / imp) * 100).toFixed(1)}%` : '0%',
      barWidth: imp > 0 ? Math.min(100, (reach / imp) * 100) : 0,
    },
    {
      name: 'Klik Tautan',
      val: clicks,
      pct: imp > 0 ? `${((clicks / imp) * 100).toFixed(2)}%` : '0%',
      barWidth: imp > 0 ? Math.max(4, Math.min(100, (clicks / imp) * 100)) : 0,
    },
    {
      name: 'Konversi Teratribusi',
      val: conv,
      pct: clicks > 0 ? `${((conv / clicks) * 100).toFixed(2)}%` : '0%',
      barWidth: clicks > 0 ? Math.max(4, Math.min(100, (conv / clicks) * 100)) : 0,
    },
  ];

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Corong Konversi Meta Ads</h2>
          <p className="text-xs text-slate-500">
            Dihitung dari Impresi → Jangkauan → Klik → Konversi Teratribusi
          </p>
        </div>
        <div className="text-xs font-mono font-bold text-blue-700 tabular-nums">
          Click-to-Conv: {clickToConv}%
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {stages.map((st, idx) => (
          <div
            key={st.name}
            className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-slate-500">Tahap 0{idx + 1}</span>
              <span className="font-mono font-bold text-slate-700 tabular-nums">{st.pct}</span>
            </div>
            <div className="text-2xl font-extrabold text-slate-900 font-mono tabular-nums">
              {formatCompactNumber(st.val)}
            </div>
            <div className="text-xs font-semibold text-slate-600">{st.name}</div>
            <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 rounded-full transition-all"
                style={{ width: `${st.barWidth}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

import React from 'react';
import { AlertTriangle, CheckCircle2, Flame } from 'lucide-react';
import { MetaAdObject } from '../types/metaAds';
import { calcMetrics } from '../utils/formatters';

interface CreativesViewProps {
  ads: MetaAdObject[];
  campaigns: MetaAdObject[];
}

export const CreativesView: React.FC<CreativesViewProps> = ({ ads, campaigns }) => {
  const list = ads.length > 0 ? ads : campaigns;

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
        <h2 className="text-sm font-bold text-slate-900">Analisis Kreatif &amp; Deteksi Ad Fatigue</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Menilai kejenuhan audiens (Frequency &gt; 3.2x) serta efisiensi CTR setiap materi iklan dari Meta API.
        </p>
      </div>

      {list.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {list.map((ad) => {
            const m = calcMetrics(ad);
            const isFatigued = ad.frequency >= 3.2;
            const isWarning = !isFatigued && ad.frequency >= 2.4;

            return (
              <div
                key={ad.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-xs font-bold text-slate-900 leading-snug line-clamp-2">
                    {ad.name}
                  </h3>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-bold shrink-0 ${
                      isFatigued
                        ? 'text-rose-700'
                        : isWarning
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {isFatigued ? (
                      <Flame className="w-3.5 h-3.5" />
                    ) : isWarning ? (
                      <AlertTriangle className="w-3.5 h-3.5" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    <span>{isFatigued ? 'Jenuh' : isWarning ? 'Waspada' : 'Sehat'}</span>
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs pt-2 border-t border-slate-100">
                  <div className="p-2 bg-slate-50 rounded-lg">
                    <div className="text-[10px] text-slate-400">CTR</div>
                    <div className="font-mono font-bold tabular-nums text-slate-900">
                      {m.ctr.toFixed(2)}%
                    </div>
                  </div>
                  <div className="p-2 bg-slate-50 rounded-lg">
                    <div className="text-[10px] text-slate-400">Frequency</div>
                    <div
                      className={`font-mono font-bold tabular-nums ${
                        isFatigued ? 'text-rose-700' : 'text-slate-900'
                      }`}
                    >
                      {ad.frequency.toFixed(2)}x
                    </div>
                  </div>
                  <div className="p-2 bg-slate-50 rounded-lg">
                    <div className="text-[10px] text-slate-400">ROAS</div>
                    <div className="font-mono font-bold tabular-nums text-emerald-700">
                      {m.roas.toFixed(2)}x
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-400">
          Belum ada data materi iklan. Hubungkan akun Meta Ads Anda untuk menganalisis Ad Fatigue.
        </div>
      )}
    </div>
  );
};

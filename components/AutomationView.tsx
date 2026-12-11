import React, { useState } from 'react';
import { AutomationRule, CurrencyCode, MetaAdObject } from '../types/metaAds';
import { calcMetrics, formatMoney } from '../utils/formatters';

interface AutomationViewProps {
  campaigns: MetaAdObject[];
  currency: CurrencyCode;
}

const INITIAL_RULES: AutomationRule[] = [
  {
    id: 'r1',
    name: 'Stop Loss CPA Tinggi',
    condition: 'CPA > Rp 100.000',
    action: 'Rekomendasi Pause',
    active: true,
  },
  {
    id: 'r2',
    name: 'Deteksi Ad Fatigue',
    condition: 'Frequency > 3.2x',
    action: 'Alert Refresh Kreatif',
    active: true,
  },
  {
    id: 'r3',
    name: 'Peluang Scale Winning Ad',
    condition: 'ROAS >= 4.0x & Freq < 2.5',
    action: 'Rekomendasi Scale +20%',
    active: true,
  },
];

export const AutomationView: React.FC<AutomationViewProps> = ({ campaigns, currency }) => {
  const [rules, setRules] = useState<AutomationRule[]>(INITIAL_RULES);
  const [evalResult, setEvalResult] = useState<{
    total: number;
    fatigued: number;
    highCpa: number;
    winners: number;
  } | null>(null);

  const [budget, setBudget] = useState(1000000);
  const [cpc, setCpc] = useState(1500);
  const [cvr, setCvr] = useState(3.5);
  const [aov, setAov] = useState(350000);
  const [margin, setMargin] = useState(40);

  const toggleRule = (id: string) => {
    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, active: !r.active } : r)));
  };

  const evaluateRules = () => {
    if (!campaigns.length) {
      setEvalResult({ total: 0, fatigued: 0, highCpa: 0, winners: 0 });
      return;
    }
    const fatigued = campaigns.filter((c) => c.frequency > 3.2).length;
    const highCpa = campaigns.filter((c) => {
      const m = calcMetrics(c);
      return c.conversions > 0 && m.cpa > 100000;
    }).length;
    const winners = campaigns.filter(
      (c) => calcMetrics(c).roas >= 4.0 && c.frequency < 2.5
    ).length;

    setEvalResult({ total: campaigns.length, fatigued, highCpa, winners });
  };

  const mSpend = budget * 30;
  const mOrders = Math.round((mSpend / cpc) * (cvr / 100));
  const mRev = mOrders * aov;
  const netProfit = mRev * (margin / 100) - mSpend;
  const roas = mSpend > 0 ? mRev / mSpend : 0;
  const beRoas = 100 / margin;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      {/* Automated Rules */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Aturan Proteksi Budget (Automated Rules)
            </h2>
            <p className="text-xs text-slate-500">
              Pantau ambang batas CPA &amp; Frequency pada data akun Anda
            </p>
          </div>
          <button
            type="button"
            onClick={evaluateRules}
            className="px-3.5 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
          >
            Evaluasi Sekarang
          </button>
        </div>

        <div className="space-y-2.5">
          {rules.map((r) => (
            <div
              key={r.id}
              className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3 text-xs"
            >
              <div className="min-w-0">
                <div className="font-bold text-slate-900">{r.name}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Jika {r.condition} → <strong className="text-blue-700">{r.action}</strong>
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggleRule(r.id)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors shrink-0 min-h-[36px] cursor-pointer ${
                  r.active
                    ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                    : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                }`}
              >
                {r.active ? 'Aktif' : 'Nonaktif'}
              </button>
            </div>
          ))}
        </div>

        {evalResult && (
          <div className="p-3.5 bg-slate-900 text-slate-100 rounded-xl text-xs font-mono space-y-1.5">
            {evalResult.total === 0 ? (
              <div className="text-amber-300">
                Belum ada data kampanye terhubung untuk dievaluasi.
              </div>
            ) : (
              <>
                <div className="text-emerald-300 font-semibold">
                  Evaluasi selesai pada {evalResult.total} kampanye:
                </div>
                <div>• {evalResult.highCpa} kampanye CPA melebihi Rp 100.000</div>
                <div>• {evalResult.fatigued} kampanye terdeteksi Ad Fatigue (Freq &gt; 3.2x)</div>
                <div>• {evalResult.winners} kampanye layak Scale-Up (ROAS &gt;= 4.0x)</div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Scaling & Break-Even ROAS Simulator */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Kalkulator Scaling Budget &amp; Break-Even ROAS
          </h2>
          <p className="text-xs text-slate-500">
            Hitung proyeksi profit bulanan sebelum menaikkan budget di Meta Ads
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <span>Budget Harian</span>
              <span className="text-blue-600 font-mono tabular-nums">
                {formatMoney(budget, currency)}
              </span>
            </div>
            <input
              type="range"
              min={100000}
              max={15000000}
              step={100000}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <span>Target CPC</span>
              <span className="text-blue-600 font-mono tabular-nums">
                {formatMoney(cpc, currency)}
              </span>
            </div>
            <input
              type="range"
              min={300}
              max={10000}
              step={100}
              value={cpc}
              onChange={(e) => setCpc(Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <span>Conversion Rate (CVR)</span>
              <span className="text-blue-600 font-mono tabular-nums">{cvr.toFixed(1)}%</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={15}
              step={0.1}
              value={cvr}
              onChange={(e) => setCvr(Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <span>Nilai Order (AOV)</span>
              <span className="text-blue-600 font-mono tabular-nums">
                {formatMoney(aov, currency)}
              </span>
            </div>
            <input
              type="range"
              min={50000}
              max={3000000}
              step={25000}
              value={aov}
              onChange={(e) => setAov(Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer"
            />
          </div>

          <div className="sm:col-span-2">
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <span>Margin Profit (%)</span>
              <span className="text-emerald-700 font-mono tabular-nums">{margin}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={85}
              step={1}
              value={margin}
              onChange={(e) => setMargin(Number(e.target.value))}
              className="w-full accent-emerald-600 cursor-pointer"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[10px] text-slate-500">Spend / Bln</div>
            <div className="text-xs font-extrabold font-mono tabular-nums text-slate-900 mt-0.5">
              {formatMoney(mSpend, currency, true)}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[10px] text-slate-500">Omzet / Bln</div>
            <div className="text-xs font-extrabold font-mono tabular-nums text-blue-600 mt-0.5">
              {formatMoney(mRev, currency, true)}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[10px] text-slate-500">ROAS (BE {beRoas.toFixed(2)}x)</div>
            <div
              className={`text-xs font-extrabold font-mono tabular-nums mt-0.5 ${
                roas >= beRoas ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {roas.toFixed(2)}x
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[10px] text-slate-500">Est. Profit</div>
            <div
              className={`text-xs font-extrabold font-mono tabular-nums mt-0.5 ${
                netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {formatMoney(netProfit, currency, true)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

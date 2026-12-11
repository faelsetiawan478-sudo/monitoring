import React, { useMemo, useState } from 'react';
import { ArrowUpDown, CheckCircle2, PauseCircle, Search } from 'lucide-react';
import { CurrencyCode, HierarchyLevel, MetaAdObject } from '../types/metaAds';
import { calcMetrics, formatCompactNumber, formatMoney } from '../utils/formatters';

interface CampaignsViewProps {
  campaigns: MetaAdObject[];
  adsets: MetaAdObject[];
  ads: MetaAdObject[];
  currency: CurrencyCode;
  onToggleStatus: (obj: MetaAdObject) => void;
  updatingId: string | null;
}

type SortKey =
  | 'name'
  | 'dailyBudget'
  | 'spend'
  | 'impressions'
  | 'frequency'
  | 'ctr'
  | 'cpc'
  | 'cpm'
  | 'conversions'
  | 'cpa'
  | 'roas';

export const CampaignsView: React.FC<CampaignsViewProps> = ({
  campaigns,
  adsets,
  ads,
  currency,
  onToggleStatus,
  updatingId,
}) => {
  const [level, setLevel] = useState<HierarchyLevel>('campaigns');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'ACTIVE' | 'PAUSED'>('all');
  const [sortCol, setSortCol] = useState<SortKey>('spend');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const sourceList = useMemo(() => {
    if (level === 'adsets') return adsets;
    if (level === 'ads') return ads;
    return campaigns;
  }, [level, campaigns, adsets, ads]);

  const rows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = sourceList
      .filter((r) => {
        if (q && !r.name.toLowerCase().includes(q)) return false;
        if (statusFilter !== 'all' && r.status !== statusFilter) return false;
        return true;
      })
      .map((r) => ({ ...r, ...calcMetrics(r) }));

    filtered.sort((a, b) => {
      const vA = a[sortCol];
      const vB = b[sortCol];
      if (typeof vA === 'string' && typeof vB === 'string') {
        return sortDir === 'asc' ? vA.localeCompare(vB) : vB.localeCompare(vA);
      }
      return sortDir === 'asc' ? Number(vA) - Number(vB) : Number(vB) - Number(vA);
    });

    return filtered;
  }, [sourceList, searchQuery, statusFilter, sortCol, sortDir]);

  const handleSort = (col: SortKey) => {
    if (sortCol === col) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortCol(col);
      setSortDir('desc');
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl overflow-x-auto">
          {(
            [
              { id: 'campaigns', label: 'Kampanye' },
              { id: 'adsets', label: 'Set Iklan' },
              { id: 'ads', label: 'Materi Iklan' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setLevel(tab.id)}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                level === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:flex-initial min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[40px]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'ACTIVE' | 'PAUSED')}
            aria-label="Filter status kampanye"
            className="text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-700 min-h-[40px]"
          >
            <option value="all">Semua Status</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="PAUSED">PAUSED</option>
          </select>
        </div>
      </div>

      {/* Desktop Data Table */}
      <div className="hidden md:block overflow-x-auto custom-scrollbar border border-slate-200 rounded-xl">
        <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-[11px] font-semibold">
            <tr>
              <th className="p-3">On/Off</th>
              <th className="p-3">
                <button
                  type="button"
                  onClick={() => handleSort('name')}
                  className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                >
                  <span>Nama</span>
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="p-3">Status</th>
              {(
                [
                  { key: 'dailyBudget', label: 'Budget/Hari' },
                  { key: 'spend', label: 'Spend' },
                  { key: 'impressions', label: 'Impresi' },
                  { key: 'frequency', label: 'Freq' },
                  { key: 'ctr', label: 'CTR' },
                  { key: 'cpc', label: 'CPC' },
                  { key: 'cpm', label: 'CPM' },
                  { key: 'conversions', label: 'Konversi' },
                  { key: 'cpa', label: 'CPA' },
                  { key: 'roas', label: 'ROAS' },
                ] as const
              ).map((col) => (
                <th key={col.key} className="p-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort(col.key)}
                    className="inline-flex items-center justify-end gap-1 hover:text-slate-900 cursor-pointer ml-auto"
                  >
                    <span>{col.label}</span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {rows.length > 0 ? (
              rows.map((r) => {
                const isPaused = r.status === 'PAUSED';
                const isUpdating = updatingId === r.id;
                return (
                  <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3">
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => onToggleStatus(r)}
                        aria-label={`Ubah status ${r.name}`}
                        className={`w-10 h-6 rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
                          isPaused ? 'bg-slate-300' : 'bg-blue-600'
                        }`}
                      >
                        <span
                          className={`block w-4 h-4 rounded-full bg-white shadow transform transition-transform ${
                            isPaused ? 'translate-x-1' : 'translate-x-5'
                          }`}
                        />
                      </button>
                    </td>
                    <td className="p-3 font-semibold text-slate-900 max-w-[240px] truncate">
                      {r.name}
                    </td>
                    <td className="p-3">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold text-[11px] ${
                          isPaused ? 'text-slate-500' : 'text-emerald-700'
                        }`}
                      >
                        {isPaused ? (
                          <PauseCircle className="w-3.5 h-3.5" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        <span>{r.status}</span>
                      </span>
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums">
                      {r.dailyBudget ? formatMoney(r.dailyBudget, currency) : '—'}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums font-medium">
                      {formatMoney(r.spend, currency, true)}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums">
                      {formatCompactNumber(r.impressions)}
                    </td>
                    <td
                      className={`p-3 text-right font-mono tabular-nums ${
                        r.frequency > 3 ? 'text-rose-700 font-bold' : ''
                      }`}
                    >
                      {r.frequency.toFixed(2)}x
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums">{r.ctr.toFixed(2)}%</td>
                    <td className="p-3 text-right font-mono tabular-nums">
                      {formatMoney(r.cpc, currency)}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums">
                      {formatMoney(r.cpm, currency)}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums font-bold">
                      {r.conversions}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums">
                      {r.conversions ? formatMoney(r.cpa, currency) : '—'}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums font-bold text-emerald-700">
                      {r.roas.toFixed(2)}x
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={13} className="p-8 text-center text-slate-400">
                  Tidak ada data pada level ini. Hubungkan akun Meta Ads atau import CSV terlebih dahulu.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Touch-Optimized Card List */}
      <div className="md:hidden space-y-3">
        {rows.length > 0 ? (
          rows.map((r) => {
            const isPaused = r.status === 'PAUSED';
            const isUpdating = updatingId === r.id;
            return (
              <div
                key={r.id}
                className="p-4 rounded-xl border border-slate-200 bg-white space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-xs font-bold text-slate-900 leading-snug break-words">
                      {r.name}
                    </h3>
                    <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                      <span className={isPaused ? 'text-slate-500' : 'text-emerald-700 font-semibold'}>
                        {r.status}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{r.objective}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() => onToggleStatus(r)}
                    aria-label={`Ubah status ${r.name}`}
                    className="min-w-[48px] min-h-[44px] flex items-center justify-end cursor-pointer shrink-0"
                  >
                    <span
                      className={`w-11 h-6 rounded-full transition-colors flex items-center ${
                        isPaused ? 'bg-slate-300' : 'bg-blue-600'
                      }`}
                    >
                      <span
                        className={`block w-4 h-4 rounded-full bg-white shadow transform transition-transform ${
                          isPaused ? 'translate-x-1' : 'translate-x-6'
                        }`}
                      />
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs">
                  <div>
                    <div className="text-[10px] text-slate-400">Spend</div>
                    <div className="font-mono font-bold tabular-nums text-slate-900">
                      {formatMoney(r.spend, currency, true)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Konversi / CPA</div>
                    <div className="font-mono font-bold tabular-nums text-slate-900">
                      {r.conversions} · {r.conversions ? formatMoney(r.cpa, currency, true) : '—'}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-slate-400">ROAS · Freq</div>
                    <div className="font-mono font-bold tabular-nums text-emerald-700">
                      {r.roas.toFixed(2)}x ·{' '}
                      <span className={r.frequency > 3 ? 'text-rose-600' : 'text-slate-700'}>
                        {r.frequency.toFixed(1)}x
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
            Tidak ada data pada level ini. Hubungkan Meta API atau import CSV terlebih dahulu.
          </div>
        )}
      </div>
    </div>
  );
};

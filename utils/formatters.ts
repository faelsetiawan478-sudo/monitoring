import { CurrencyCode, ComputedMetrics, MetaAdObject } from '../types/metaAds';

export const DEFAULT_USD_RATE = 15800;

export function formatMoney(
  idr: number,
  currency: CurrencyCode,
  compact = false,
  usdRate = DEFAULT_USD_RATE
): string {
  if (!Number.isFinite(idr)) return '—';
  if (currency === 'USD') {
    const usd = idr / usdRate;
    if (compact && usd >= 1000) return '$' + (usd / 1000).toFixed(1) + 'k';
    return '$' + usd.toLocaleString('en-US', { maximumFractionDigits: 0 });
  }
  if (compact) {
    if (idr >= 1e9) return 'Rp ' + (idr / 1e9).toFixed(2).replace('.', ',') + ' M';
    if (idr >= 1e6) return 'Rp ' + (idr / 1e6).toFixed(1).replace('.', ',') + ' jt';
    if (idr >= 1e3) return 'Rp ' + Math.round(idr / 1e3) + ' rb';
  }
  return 'Rp ' + Math.round(idr).toLocaleString('id-ID');
}

export function formatCompactNumber(n: number): string {
  if (!Number.isFinite(n)) return '0';
  if (n >= 1e6) return (n / 1e6).toFixed(2).replace('.', ',') + ' jt';
  if (n >= 1e3) return (n / 1e3).toFixed(1).replace('.', ',') + ' rb';
  return Math.round(n).toLocaleString('id-ID');
}

export function calcMetrics(item: MetaAdObject): ComputedMetrics {
  const ctr = item.impressions > 0 ? (item.clicks / item.impressions) * 100 : 0;
  const cpc = item.clicks > 0 ? item.spend / item.clicks : 0;
  const cpm = item.impressions > 0 ? (item.spend / item.impressions) * 1000 : 0;
  const cpa = item.conversions > 0 ? item.spend / item.conversions : 0;
  const roas = item.spend > 0 ? item.revenue / item.spend : 0;
  return { ctr, cpc, cpm, cpa, roas };
}

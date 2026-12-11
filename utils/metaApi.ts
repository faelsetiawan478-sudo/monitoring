import { DatePreset, MetaAdObject, UserRole } from '../types/metaAds';
import { calcMetrics } from './formatters';

interface RawMetaAction {
  action_type?: string;
  value?: string | number;
}

interface RawMetaObject {
  id: string;
  name?: string;
  status?: string;
  effective_status?: string;
  objective?: string;
  daily_budget?: string | number;
  insights?: {
    data?: Array<{
      spend?: string | number;
      impressions?: string | number;
      reach?: string | number;
      frequency?: string | number;
      clicks?: string | number;
      actions?: RawMetaAction[];
      action_values?: RawMetaAction[];
    }>;
  };
}

function extractConversions(actions: RawMetaAction[] = []): number {
  const priorityTypes = [
    'purchase',
    'omni_purchase',
    'lead',
    'onsite_conversion.messaging_conversation_started_7d',
    'complete_registration',
  ];
  for (const t of priorityTypes) {
    const found = actions.find((a) => a.action_type === t);
    if (found) return Number(found.value) || 0;
  }
  return 0;
}

function extractRevenue(actionValues: RawMetaAction[] = []): number {
  const found = actionValues.find(
    (a) => a.action_type === 'purchase' || a.action_type === 'omni_purchase'
  );
  return found ? Number(found.value) || 0 : 0;
}

export function normalizeMetaObject(raw: RawMetaObject): MetaAdObject {
  const ins = raw.insights?.data?.[0] || {};
  const spend = Number(ins.spend) || 0;
  const impressions = Number(ins.impressions) || 0;
  const reach = Number(ins.reach) || 0;
  const frequency = Number(ins.frequency) || (reach > 0 ? impressions / reach : 0);
  const clicks = Number(ins.clicks) || 0;
  const conversions = extractConversions(ins.actions);
  const revenue = extractRevenue(ins.action_values);

  return {
    id: raw.id,
    name: raw.name || raw.id,
    status: raw.effective_status || raw.status || 'ACTIVE',
    objective: raw.objective || 'OUTCOME_SALES',
    dailyBudget: Number(raw.daily_budget) || 0,
    spend,
    impressions,
    reach,
    frequency,
    clicks,
    conversions,
    revenue,
  };
}

export async function loginToProxyServer(
  baseUrl: string,
  email: string,
  password: string
): Promise<{ token: string; email: string; role: UserRole; accounts: string[] }> {
  const cleanUrl = baseUrl.trim().replace(/\/$/, '');
  const resp = await fetch(`${cleanUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await resp.json();
  if (!resp.ok) {
    throw new Error(data.error || 'Login ke Server Proxy gagal');
  }
  return {
    token: data.token || '',
    email: data.user?.email || email,
    role: (data.user?.role as UserRole) || 'VIEWER',
    accounts: Array.isArray(data.accounts) ? data.accounts : [],
  };
}

export async function verifyDirectMetaAccount(
  rawAccountId: string,
  token: string
): Promise<{ accountId: string; accountName: string }> {
  let accId = rawAccountId.trim();
  if (accId && !accId.startsWith('act_')) {
    accId = 'act_' + accId;
  }
  const resp = await fetch(
    `https://graph.facebook.com/v21.0/${encodeURIComponent(accId)}?fields=id,name,currency&access_token=${encodeURIComponent(token)}`
  );
  const data = await resp.json();
  if (!resp.ok || data.error) {
    throw new Error(data.error?.message || 'Token atau Ad Account ID tidak valid');
  }
  return {
    accountId: accId,
    accountName: data.name || accId,
  };
}

export async function fetchProxyCampaigns(
  proxyUrl: string,
  jwtToken: string,
  accountId: string,
  datePreset: DatePreset
): Promise<MetaAdObject[]> {
  const headers: Record<string, string> = jwtToken
    ? { Authorization: `Bearer ${jwtToken}` }
    : {};
  const resp = await fetch(
    `${proxyUrl}/api/meta/campaigns?account_id=${encodeURIComponent(accountId)}&date_preset=${datePreset}`,
    { headers }
  );
  const data = await resp.json();
  if (!resp.ok) {
    throw new Error(data.error || 'Gagal mengambil data dari Server Proxy');
  }
  return (data.data || []).map(normalizeMetaObject);
}

export async function fetchDirectMetaHierarchy(
  accountId: string,
  token: string,
  datePreset: DatePreset
): Promise<{ campaigns: MetaAdObject[]; adsets: MetaAdObject[]; ads: MetaAdObject[] }> {
  const fields = [
    'id',
    'name',
    'status',
    'effective_status',
    'objective',
    'daily_budget',
    `insights.date_preset(${datePreset}){spend,impressions,reach,frequency,clicks,actions,action_values}`,
  ].join(',');

  const fetchLevel = async (level: 'campaigns' | 'adsets' | 'ads') => {
    const url = `https://graph.facebook.com/v21.0/${encodeURIComponent(accountId)}/${level}?fields=${encodeURIComponent(fields)}&limit=100&access_token=${encodeURIComponent(token)}`;
    const resp = await fetch(url);
    const data = await resp.json();
    if (!resp.ok || data.error) {
      if (level === 'campaigns') {
        throw new Error(data.error?.message || 'Meta Graph API Error');
      }
      return [];
    }
    return (data.data || []).map(normalizeMetaObject);
  };

  const [campaigns, adsets, ads] = await Promise.all([
    fetchLevel('campaigns'),
    fetchLevel('adsets'),
    fetchLevel('ads'),
  ]);

  return { campaigns, adsets, ads };
}

export async function updateObjectStatusRemote(params: {
  mode: 'PROXY' | 'DIRECT';
  proxyUrl: string;
  jwtToken: string;
  directToken: string;
  objectId: string;
  nextStatus: 'ACTIVE' | 'PAUSED';
}): Promise<void> {
  if (params.mode === 'PROXY') {
    const resp = await fetch(`${params.proxyUrl}/api/meta/status`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(params.jwtToken ? { Authorization: `Bearer ${params.jwtToken}` } : {}),
      },
      body: JSON.stringify({ objectId: params.objectId, status: params.nextStatus }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      throw new Error(data.error || 'Gagal memperbarui status di Server Proxy');
    }
    return;
  }

  const resp = await fetch(
    `https://graph.facebook.com/v21.0/${encodeURIComponent(params.objectId)}?access_token=${encodeURIComponent(params.directToken)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: params.nextStatus }),
    }
  );
  const data = await resp.json();
  if (!resp.ok || data.error) {
    throw new Error(data.error?.message || 'Gagal memperbarui status di Meta API');
  }
}

function splitCsvRow(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseMetaAdsCsv(csvText: string): MetaAdObject[] {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const headers = splitCsvRow(lines[0]).map((h) => h.toLowerCase());
  const parsed: MetaAdObject[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvRow(lines[i]);
    const getCol = (names: string[]) => {
      const idx = headers.findIndex((h) => names.some((n) => h.includes(n)));
      return idx >= 0 ? (cols[idx] ?? '') : '';
    };
    const name = getCol(['campaign name', 'nama kampanye', 'nama']);
    if (!name) continue;

    const spend = Number(getCol(['amount spent', 'spend', 'biaya']).replace(/[^0-9.-]/g, '')) || 0;
    const impressions = Number(getCol(['impressions', 'impresi']).replace(/[^0-9.-]/g, '')) || 0;
    const reach = Number(getCol(['reach', 'jangkauan']).replace(/[^0-9.-]/g, '')) || 0;
    const freqRaw = Number(getCol(['frequency', 'frekuensi']).replace(/[^0-9.-]/g, ''));
    const frequency = freqRaw || (reach > 0 ? impressions / reach : 1.0);
    const clicks = Number(getCol(['clicks', 'klik']).replace(/[^0-9.-]/g, '')) || 0;
    const conversions = Number(getCol(['results', 'purchases', 'konversi', 'leads']).replace(/[^0-9.-]/g, '')) || 0;
    const revenue = Number(getCol(['conversion value', 'revenue', 'nilai']).replace(/[^0-9.-]/g, '')) || 0;
    const dailyBudget = Number(getCol(['budget']).replace(/[^0-9.-]/g, '')) || 0;

    parsed.push({
      id: `csv_${i}`,
      name,
      status: (getCol(['delivery', 'status']) || 'ACTIVE').toUpperCase(),
      objective: getCol(['objective', 'objektif']) || 'Meta Ads CSV',
      dailyBudget,
      spend,
      impressions,
      reach,
      frequency,
      clicks,
      conversions,
      revenue,
    });
  }

  return parsed;
}

export function exportCampaignsToCsv(campaigns: MetaAdObject[]): void {
  const header = 'Nama,Status,Objektif,Spend,Impresi,Klik,Konversi,Revenue,ROAS\n';
  const body = campaigns
    .map((c) => {
      const m = calcMetrics(c);
      const safeName = c.name.replace(/"/g, '""');
      return `"${safeName}","${c.status}","${c.objective}",${c.spend},${c.impressions},${c.clicks},${c.conversions},${c.revenue},${m.roas.toFixed(2)}`;
    })
    .join('\n');

  const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `adpulse-meta-ads-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

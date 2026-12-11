export type AppView =
  | 'overview'
  | 'campaigns'
  | 'creatives'
  | 'audience'
  | 'automation'
  | 'tools'
  | 'security';

export type ConnectionMode = 'DISCONNECTED' | 'PROXY' | 'DIRECT' | 'CSV';
export type UserRole = 'GUEST' | 'ADMIN' | 'VIEWER';
export type DatePreset = 'today' | 'yesterday' | 'last_7d' | 'last_14d' | 'last_30d' | 'this_month';
export type CurrencyCode = 'IDR' | 'USD';
export type HierarchyLevel = 'campaigns' | 'adsets' | 'ads';

export interface MetaAdObject {
  id: string;
  name: string;
  status: string;
  objective: string;
  dailyBudget: number;
  spend: number;
  impressions: number;
  reach: number;
  frequency: number;
  clicks: number;
  conversions: number;
  revenue: number;
}

export interface ComputedMetrics {
  ctr: number;
  cpc: number;
  cpm: number;
  cpa: number;
  roas: number;
}

export interface AutomationRule {
  id: string;
  name: string;
  condition: string;
  action: string;
  active: boolean;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  target: string;
}

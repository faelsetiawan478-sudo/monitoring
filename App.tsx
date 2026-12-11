import React, { useCallback, useRef, useState } from 'react';
import {
  Calculator,
  Download,
  Filter,
  Info,
  Layers,
  LayoutDashboard,
  Link2,
  Lock,
  Menu,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  AppView,
  AuditLogEntry,
  ConnectionMode,
  CurrencyCode,
  DatePreset,
  MetaAdObject,
  UserRole,
} from './types/metaAds';
import {
  exportCampaignsToCsv,
  fetchDirectMetaHierarchy,
  fetchProxyCampaigns,
  parseMetaAdsCsv,
  updateObjectStatusRemote,
} from './utils/metaApi';
import { OverviewView } from './components/OverviewView';
import { CampaignsView } from './components/CampaignsView';
import { CreativesView } from './components/CreativesView';
import { FunnelView } from './components/FunnelView';
import { AutomationView } from './components/AutomationView';
import { ToolsView } from './components/ToolsView';
import { SecurityView } from './components/SecurityView';
import { ConnectModal } from './components/ConnectModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const VIEW_META: Record<AppView, { title: string; sub: string }> = {
  overview: {
    title: 'Ringkasan Eksekutif',
    sub: 'Koneksi langsung Meta Marketing API v21.0 tanpa data demo',
  },
  campaigns: {
    title: 'Manajer Kampanye',
    sub: 'Kontrol Kampanye, Set Iklan, dan Materi Iklan ke akun Meta Ads',
  },
  creatives: {
    title: 'Kreatif & Ad Fatigue',
    sub: 'Deteksi kejenuhan audiens berdasarkan Frequency dan CTR nyata',
  },
  audience: {
    title: 'Funnel Konversi',
    sub: 'Pelacakan corong konversi dari impresi hingga konversi akhir',
  },
  automation: {
    title: 'Simulator ROAS & Aturan',
    sub: 'Proyeksi scaling budget dan evaluasi ambang batas CPA',
  },
  tools: {
    title: 'Generator UTM & CAPI',
    sub: 'Pembuat parameter pelacakan Meta Ads & payload Conversions API',
  },
  security: {
    title: 'Keamanan & Multi-PC',
    sub: 'Arsitektur Server Proxy, RBAC, APK Mobile, dan Log Audit Aktivitas',
  },
};

export default function App() {
  const [view, setView] = useState<AppView>('overview');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [connectModalOpen, setConnectModalOpen] = useState(false);

  const [mode, setMode] = useState<ConnectionMode>('DISCONNECTED');
  const [proxyUrl, setProxyUrl] = useState('');
  const [jwtToken, setJwtToken] = useState('');
  const [directToken, setDirectToken] = useState('');
  const [role, setRole] = useState<UserRole>('GUEST');
  const [userEmail, setUserEmail] = useState('');
  const [accounts, setAccounts] = useState<string[]>([]);
  const [activeAccountId, setActiveAccountId] = useState('');

  const [datePreset, setDatePreset] = useState<DatePreset>('last_30d');
  const [currency, setCurrency] = useState<CurrencyCode>('IDR');
  const [syncTime, setSyncTime] = useState<string>('Menunggu koneksi');
  const [isSyncing, setIsSyncing] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [campaigns, setCampaigns] = useState<MetaAdObject[]>([]);
  const [adsets, setAdsets] = useState<MetaAdObject[]>([]);
  const [ads, setAds] = useState<MetaAdObject[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 3400);
  }, []);

  const addAuditLog = useCallback((action: string, target: string, actor: string) => {
    setAuditLogs((prev) => [
      {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toLocaleTimeString('id-ID'),
        user: actor,
        action,
        target,
      },
      ...prev,
    ]);
  }, []);

  const syncData = useCallback(
    async (params?: {
      nextMode?: ConnectionMode;
      nextProxyUrl?: string;
      nextJwt?: string;
      nextDirectToken?: string;
      nextAccountId?: string;
      nextPreset?: DatePreset;
      actor?: string;
    }) => {
      const m = params?.nextMode ?? mode;
      const acc = params?.nextAccountId ?? activeAccountId;
      const preset = params?.nextPreset ?? datePreset;
      const pUrl = params?.nextProxyUrl ?? proxyUrl;
      const jTok = params?.nextJwt ?? jwtToken;
      const dTok = params?.nextDirectToken ?? directToken;
      const actor = params?.actor ?? (userEmail || m);

      if (m === 'DISCONNECTED' || m === 'CSV' || !acc) return;

      setIsSyncing(true);
      try {
        if (m === 'PROXY') {
          const list = await fetchProxyCampaigns(pUrl, jTok, acc, preset);
          setCampaigns(list);
          setAdsets([]);
          setAds([]);
          addAuditLog('SYNC_PROXY_CAMPAIGNS', acc, actor);
          showToast(`Berhasil memuat ${list.length} kampanye dari Server Proxy.`);
        } else if (m === 'DIRECT') {
          const res = await fetchDirectMetaHierarchy(acc, dTok, preset);
          setCampaigns(res.campaigns);
          setAdsets(res.adsets);
          setAds(res.ads);
          addAuditLog('SYNC_DIRECT_GRAPH_API', acc, actor);
          showToast(`Berhasil memuat ${res.campaigns.length} kampanye dari Meta Ads.`);
        }
        setSyncTime(new Date().toLocaleTimeString('id-ID'));
      } catch (err) {
        showToast('Error: ' + (err instanceof Error ? err.message : 'Gagal sinkronisasi'));
      } finally {
        setIsSyncing(false);
      }
    },
    [mode, activeAccountId, datePreset, proxyUrl, jwtToken, directToken, userEmail, addAuditLog, showToast]
  );

  const handleProxyConnected = async (payload: {
    proxyUrl: string;
    jwtToken: string;
    email: string;
    role: UserRole;
    accounts: string[];
  }) => {
    const firstAcc = payload.accounts[0] || '';
    setMode('PROXY');
    setProxyUrl(payload.proxyUrl);
    setJwtToken(payload.jwtToken);
    setDirectToken('');
    setUserEmail(payload.email);
    setRole(payload.role);
    setAccounts(payload.accounts);
    setActiveAccountId(firstAcc);
    addAuditLog('LOGIN_PROXY_SUCCESS', payload.proxyUrl, payload.email);

    await syncData({
      nextMode: 'PROXY',
      nextProxyUrl: payload.proxyUrl,
      nextJwt: payload.jwtToken,
      nextAccountId: firstAcc,
      actor: payload.email,
    });
  };

  const handleDirectConnected = async (payload: {
    accountId: string;
    accountName: string;
    token: string;
  }) => {
    setMode('DIRECT');
    setDirectToken(payload.token);
    setProxyUrl('');
    setJwtToken('');
    setUserEmail(payload.accountName);
    setRole('ADMIN');
    setAccounts([payload.accountId]);
    setActiveAccountId(payload.accountId);
    addAuditLog('CONNECT_DIRECT_META_API', payload.accountId, payload.accountName);

    await syncData({
      nextMode: 'DIRECT',
      nextDirectToken: payload.token,
      nextAccountId: payload.accountId,
      actor: payload.accountName,
    });
  };

  const handleDisconnect = () => {
    addAuditLog('DISCONNECT_SESSION', activeAccountId || '-', userEmail || mode);
    setMode('DISCONNECTED');
    setProxyUrl('');
    setJwtToken('');
    setDirectToken('');
    setRole('GUEST');
    setUserEmail('');
    setAccounts([]);
    setActiveAccountId('');
    setCampaigns([]);
    setAdsets([]);
    setAds([]);
    setSyncTime('Menunggu koneksi');
    showToast('Sesi diputuskan dan token dibersihkan dari memori.');
  };

  const handleToggleStatus = async (obj: MetaAdObject) => {
    if (mode === 'CSV' || mode === 'DISCONNECTED') {
      showToast('Hubungkan ke Meta API atau Server Proxy untuk mengubah status iklan langsung.');
      return;
    }
    if (mode === 'PROXY' && role !== 'ADMIN') {
      showToast('Akses ditolak: Akun VIEWER tidak dapat mengubah status iklan.');
      return;
    }
    const nextStatus: 'ACTIVE' | 'PAUSED' = obj.status === 'PAUSED' ? 'ACTIVE' : 'PAUSED';
    setUpdatingId(obj.id);
    try {
      await updateObjectStatusRemote({
        mode,
        proxyUrl,
        jwtToken,
        directToken,
        objectId: obj.id,
        nextStatus,
      });
      const patch = (list: MetaAdObject[]) =>
        list.map((item) => (item.id === obj.id ? { ...item, status: nextStatus } : item));
      setCampaigns(patch);
      setAdsets(patch);
      setAds(patch);
      addAuditLog(`STATUS_${nextStatus}`, obj.id, userEmail || mode);
      showToast(`Status "${obj.name}" diubah ke ${nextStatus}.`);
    } catch (err) {
      showToast('Gagal: ' + (err instanceof Error ? err.message : 'Error tidak diketahui'));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const parsed = parseMetaAdsCsv(String(ev.target?.result || ''));
      if (parsed.length > 0) {
        setMode('CSV');
        setCampaigns(parsed);
        setAdsets([]);
        setAds([]);
        setAccounts([file.name]);
        setActiveAccountId(file.name);
        setRole('VIEWER');
        setUserEmail('CSV Import');
        setSyncTime(new Date().toLocaleTimeString('id-ID'));
        addAuditLog('IMPORT_META_CSV', file.name, 'CSV Import');
        showToast(`Berhasil memuat ${parsed.length} kampanye dari ${file.name}.`);
      } else {
        showToast('Format CSV tidak dikenali. Pastikan kolom Campaign Name & Spend tersedia.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const navigateTo = (target: AppView) => {
    setView(target);
    setMobileDrawerOpen(false);
  };

  const isConnected = mode !== 'DISCONNECTED';

  const navItems: Array<{ id: AppView; label: string; Icon: React.ElementType; badge?: number }> = [
    { id: 'overview', label: 'Ringkasan Eksekutif', Icon: LayoutDashboard },
    { id: 'campaigns', label: 'Manajer Kampanye', Icon: Layers, badge: campaigns.length },
    { id: 'creatives', label: 'Kreatif & Ad Fatigue', Icon: Sparkles },
    { id: 'audience', label: 'Funnel Konversi', Icon: Filter },
    { id: 'automation', label: 'Simulator ROAS & Aturan', Icon: Calculator },
    { id: 'tools', label: 'Generator UTM & CAPI', Icon: Link2 },
    { id: 'security', label: 'Keamanan & Multi-PC', Icon: Lock },
  ];

  const isToolsGroupActive = view === 'audience' || view === 'automation' || view === 'tools';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden"
          onClick={() => setMobileDrawerOpen(false)}
        />
      )}

      {/* Desktop Sidebar & Mobile Drawer */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-white border-r border-slate-200 flex flex-col justify-between transform transition-transform duration-200 ease-out shrink-0 ${
          mobileDrawerOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="overflow-y-auto custom-scrollbar">
          {/* Brand Header */}
          <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-slate-900 flex items-center justify-center text-white shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <span className="font-display font-bold text-slate-900 text-sm tracking-tight whitespace-nowrap truncate">
                AdPulse Enterprise
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              className="lg:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 min-w-[40px] min-h-[40px] flex items-center justify-center"
              aria-label="Tutup menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Connection Box */}
          <div className="p-4 border-b border-slate-100 space-y-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-500">Status Koneksi</span>
              <span
                className={`font-bold ${
                  isConnected ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {isConnected ? `Terhubung · ${mode}` : 'Belum Terhubung'}
              </span>
            </div>
            <div className="text-xs font-semibold text-slate-800 truncate">
              {isConnected ? activeAccountId || userEmail : 'Tidak ada akun aktif'}
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setMobileDrawerOpen(false);
                  setConnectModalOpen(true);
                }}
                className="flex-1 px-3 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors min-h-[40px] cursor-pointer whitespace-nowrap"
              >
                Hubungkan Meta
              </button>
              {isConnected && (
                <button
                  type="button"
                  onClick={handleDisconnect}
                  className="px-3 py-2 text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg transition-colors min-h-[40px] cursor-pointer"
                >
                  Keluar
                </button>
              )}
            </div>
          </div>

          {/* Navigation */}
          <nav className="py-3 space-y-0.5" aria-label="Navigasi Dashboard">
            {navItems.map((item) => {
              const IconComp = item.Icon;
              const isActive = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`w-full flex items-center gap-3 px-5 py-2.5 text-sm font-medium transition-colors text-left min-h-[44px] cursor-pointer ${
                    isActive
                      ? 'bg-blue-50/70 text-blue-700 font-semibold border-r-2 border-blue-600'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <IconComp className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                  {typeof item.badge === 'number' && (
                    <span className="ml-auto text-xs font-mono font-semibold text-slate-400 tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Sidebar Info & CSV Import */}
        <div className="p-4 border-t border-slate-200 space-y-2.5">
          <div className="bg-slate-900 text-white rounded-xl p-3.5 text-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Hak Akses (RBAC)</span>
              <span className="font-mono font-bold text-slate-200">{role}</span>
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              Sinkronisasi: {syncTime}
            </div>
          </div>

          <button
            type="button"
            onClick={() => csvInputRef.current?.click()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors min-h-[40px] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 shrink-0" />
            <span>Import CSV Meta Ads</span>
          </button>
          <input
            ref={csvInputRef}
            type="file"
            accept=".csv"
            onChange={handleCsvUpload}
            className="hidden"
          />
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Mobile Top App Bar (Compact 48px, stays well under 15% cap with 60px bottom bar) */}
        <header className="lg:hidden sticky top-0 z-30 h-12 px-3 bg-white/95 backdrop-blur-md border-b border-slate-200 flex items-center justify-between gap-2 pt-safe">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Buka menu navigasi"
              className="p-2 -ml-1 rounded-lg text-slate-700 hover:bg-slate-100 min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-sm font-bold text-slate-900 truncate">
              {VIEW_META[view].title}
            </h1>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() =>
                isConnected
                  ? syncData()
                  : setConnectModalOpen(true)
              }
              aria-label={isConnected ? 'Sinkronkan data' : 'Hubungkan Meta Ads'}
              className="p-2 rounded-lg text-slate-700 hover:bg-slate-100 min-w-[40px] min-h-[40px] flex items-center justify-center"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin text-blue-600' : ''}`} />
            </button>
          </div>
        </header>

        {/* Desktop Header & Workspace Controls */}
        <header className="hidden lg:flex sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-6 py-3 items-center justify-between gap-6">
          <div className="min-w-0">
            <h1 className="text-base font-bold text-slate-900 leading-tight truncate">
              {VIEW_META[view].title}
            </h1>
            <p className="text-xs text-slate-500 truncate">{VIEW_META[view].sub}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              aria-label="Pilih Ad Account"
              value={activeAccountId}
              onChange={(e) => {
                setActiveAccountId(e.target.value);
                syncData({ nextAccountId: e.target.value });
              }}
              className="text-xs font-medium bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-slate-700 min-h-[40px]"
            >
              {accounts.length > 0 ? (
                accounts.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))
              ) : (
                <option value="">-- Pilih Ad Account --</option>
              )}
            </select>

            <select
              aria-label="Rentang Waktu Meta API"
              value={datePreset}
              onChange={(e) => {
                const next = e.target.value as DatePreset;
                setDatePreset(next);
                syncData({ nextPreset: next });
              }}
              className="text-xs font-medium bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-slate-700 min-h-[40px]"
            >
              <option value="today">Hari Ini</option>
              <option value="yesterday">Kemarin</option>
              <option value="last_7d">7 Hari Terakhir</option>
              <option value="last_14d">14 Hari Terakhir</option>
              <option value="last_30d">30 Hari Terakhir</option>
              <option value="this_month">Bulan Ini</option>
            </select>

            <button
              type="button"
              onClick={() => setCurrency((c) => (c === 'IDR' ? 'USD' : 'IDR'))}
              className="px-3 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
            >
              {currency === 'IDR' ? 'IDR (Rp)' : 'USD ($)'}
            </button>

            <button
              type="button"
              onClick={() => (isConnected ? syncData() : setConnectModalOpen(true))}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-blue-600' : ''}`} />
              <span>Sinkronkan</span>
            </button>

            <button
              type="button"
              onClick={() =>
                campaigns.length > 0
                  ? exportCampaignsToCsv(campaigns)
                  : showToast('Belum ada data untuk diexport.')
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <PWAInstallButton compact />
          </div>
        </header>

        {/* Mobile Quick Filter Strip (Scrollable inside content flow, NOT sticky) */}
        <div className="lg:hidden px-4 pt-3 flex items-center gap-2 overflow-x-auto custom-scrollbar">
          <select
            aria-label="Rentang Waktu"
            value={datePreset}
            onChange={(e) => {
              const next = e.target.value as DatePreset;
              setDatePreset(next);
              syncData({ nextPreset: next });
            }}
            className="text-xs font-medium bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-slate-700 min-h-[40px] shrink-0"
          >
            <option value="today">Hari Ini</option>
            <option value="yesterday">Kemarin</option>
            <option value="last_7d">7 Hari</option>
            <option value="last_14d">14 Hari</option>
            <option value="last_30d">30 Hari</option>
            <option value="this_month">Bulan Ini</option>
          </select>

          <button
            type="button"
            onClick={() => setCurrency((c) => (c === 'IDR' ? 'USD' : 'IDR'))}
            className="px-3 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-lg shrink-0 min-h-[40px]"
          >
            {currency === 'IDR' ? 'IDR (Rp)' : 'USD ($)'}
          </button>

          <button
            type="button"
            onClick={() => csvInputRef.current?.click()}
            className="px-3 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-lg shrink-0 min-h-[40px] inline-flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import CSV</span>
          </button>
        </div>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 space-y-6 max-w-[1600px] w-full mx-auto">
          {/* Live Connection Banner when disconnected */}
          {!isConnected && (
            <div className="bg-slate-900 text-white rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <div className="inline-flex items-center gap-1.5 text-blue-300 text-xs font-semibold">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>Mode Produksi · Meta Marketing API v21.0</span>
                </div>
                <h2 className="text-lg sm:text-xl font-bold leading-snug">
                  Sambungkan ke Akun Meta Ads Anda
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Untuk keamanan lintas perangkat, hubungkan aplikasi ini ke <strong>Server Proxy HTTPS</strong> (token aman di server), gunakan <strong>Meta Graph API Langsung</strong> di memori sesi, atau unggah laporan CSV Meta Ads.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setConnectModalOpen(true)}
                  className="px-4 py-2.5 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-colors min-h-[44px] cursor-pointer"
                >
                  Hubungkan Sekarang
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('security')}
                  className="px-4 py-2.5 text-xs font-bold bg-white/10 hover:bg-white/20 text-white rounded-xl border border-white/20 transition-colors min-h-[44px] cursor-pointer"
                >
                  Panduan Multi-PC &amp; APK
                </button>
              </div>
            </div>
          )}

          {/* Mobile Sub-Tabs for Tools Group (Funnel / Simulator / UTM) */}
          {isToolsGroupActive && (
            <div className="lg:hidden flex items-center gap-1 bg-slate-200/70 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setView('audience')}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg min-h-[40px] ${
                  view === 'audience' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Funnel
              </button>
              <button
                type="button"
                onClick={() => setView('automation')}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg min-h-[40px] ${
                  view === 'automation' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Simulator
              </button>
              <button
                type="button"
                onClick={() => setView('tools')}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg min-h-[40px] ${
                  view === 'tools' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                UTM &amp; CAPI
              </button>
            </div>
          )}

          {view === 'overview' && (
            <OverviewView
              campaigns={campaigns}
              currency={currency}
              onNavigateCampaigns={() => navigateTo('campaigns')}
              onOpenConnect={() => setConnectModalOpen(true)}
            />
          )}

          {view === 'campaigns' && (
            <CampaignsView
              campaigns={campaigns}
              adsets={adsets}
              ads={ads}
              currency={currency}
              onToggleStatus={handleToggleStatus}
              updatingId={updatingId}
            />
          )}

          {view === 'creatives' && <CreativesView ads={ads} campaigns={campaigns} />}

          {view === 'audience' && <FunnelView campaigns={campaigns} />}

          {view === 'automation' && (
            <AutomationView campaigns={campaigns} currency={currency} />
          )}

          {view === 'tools' && <ToolsView onNotify={showToast} />}

          {view === 'security' && <SecurityView auditLogs={auditLogs} />}
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar (Thumb Zone Anchor) */}
      <nav
        aria-label="Navigasi Mobile"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-[60px]">
          <button
            type="button"
            onClick={() => navigateTo('overview')}
            className={`flex flex-col items-center justify-center h-full min-h-[44px] ${
              view === 'overview' ? 'text-blue-600' : 'text-slate-500'
            }`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span className="text-[10px] font-semibold mt-0.5 tracking-tight">Ringkasan</span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('campaigns')}
            className={`flex flex-col items-center justify-center h-full min-h-[44px] ${
              view === 'campaigns' ? 'text-blue-600' : 'text-slate-500'
            }`}
          >
            <Layers className="w-5 h-5" />
            <span className="text-[10px] font-semibold mt-0.5 tracking-tight">Kampanye</span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('creatives')}
            className={`flex flex-col items-center justify-center h-full min-h-[44px] ${
              view === 'creatives' ? 'text-blue-600' : 'text-slate-500'
            }`}
          >
            <Sparkles className="w-5 h-5" />
            <span className="text-[10px] font-semibold mt-0.5 tracking-tight">Kreatif</span>
          </button>

          <button
            type="button"
            onClick={() =>
              navigateTo(isToolsGroupActive ? view : 'automation')
            }
            className={`flex flex-col items-center justify-center h-full min-h-[44px] ${
              isToolsGroupActive ? 'text-blue-600' : 'text-slate-500'
            }`}
          >
            <Calculator className="w-5 h-5" />
            <span className="text-[10px] font-semibold mt-0.5 tracking-tight">Alat</span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('security')}
            className={`flex flex-col items-center justify-center h-full min-h-[44px] ${
              view === 'security' ? 'text-blue-600' : 'text-slate-500'
            }`}
          >
            <Lock className="w-5 h-5" />
            <span className="text-[10px] font-semibold mt-0.5 tracking-tight">Keamanan</span>
          </button>
        </div>
      </nav>

      {/* Connection Modal */}
      <ConnectModal
        isOpen={connectModalOpen}
        onClose={() => setConnectModalOpen(false)}
        onProxyConnected={handleProxyConnected}
        onDirectConnected={handleDirectConnected}
      />

      {/* Offline Indicator */}
      <OfflineIndicator />

      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-5 right-4 z-50 flex items-center gap-2.5 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg text-xs font-medium border border-slate-700 max-w-sm"
        >
          <Info className="w-4 h-4 text-blue-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}

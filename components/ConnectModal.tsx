import React, { useState } from 'react';
import { X } from 'lucide-react';
import { UserRole } from '../types/metaAds';
import { loginToProxyServer, verifyDirectMetaAccount } from '../utils/metaApi';

interface ConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProxyConnected: (payload: {
    proxyUrl: string;
    jwtToken: string;
    email: string;
    role: UserRole;
    accounts: string[];
  }) => Promise<void>;
  onDirectConnected: (payload: {
    accountId: string;
    accountName: string;
    token: string;
  }) => Promise<void>;
}

export const ConnectModal: React.FC<ConnectModalProps> = ({
  isOpen,
  onClose,
  onProxyConnected,
  onDirectConnected,
}) => {
  const [tab, setTab] = useState<'proxy' | 'direct'>('proxy');
  const [proxyBaseUrl, setProxyBaseUrl] = useState('');
  const [proxyEmail, setProxyEmail] = useState('');
  const [proxyPassword, setProxyPassword] = useState('');

  const [directAccountId, setDirectAccountId] = useState('');
  const [directToken, setDirectToken] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleProxySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const cleanUrl = proxyBaseUrl.trim().replace(/\/$/, '');
      const res = await loginToProxyServer(cleanUrl, proxyEmail.trim(), proxyPassword);
      await onProxyConnected({
        proxyUrl: cleanUrl,
        jwtToken: res.token,
        email: res.email,
        role: res.role,
        accounts: res.accounts,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Login gagal');
    } finally {
      setLoading(false);
    }
  };

  const handleDirectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const verified = await verifyDirectMetaAccount(directAccountId, directToken.trim());
      await onDirectConnected({
        accountId: verified.accountId,
        accountName: verified.accountName,
        token: directToken.trim(),
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Koneksi Meta Graph API gagal');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl w-full sm:max-w-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto mt-3 sm:hidden" />
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-base">Hubungkan ke Akun Meta Ads</h3>
            <p className="text-[11px] text-slate-500">
              Pilih metode koneksi aman sesuai kebutuhan tim Anda
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog koneksi"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 min-w-[40px] min-h-[40px] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 pt-4">
          <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setTab('proxy');
                setErrorMsg('');
              }}
              className={`py-2.5 rounded-lg transition-colors cursor-pointer ${
                tab === 'proxy'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Server Proxy (Multi-PC)
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('direct');
                setErrorMsg('');
              }}
              className={`py-2.5 rounded-lg transition-colors cursor-pointer ${
                tab === 'direct'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Meta Graph API Langsung
            </button>
          </div>
        </div>

        {tab === 'proxy' ? (
          <form onSubmit={handleProxySubmit} className="p-5 space-y-3.5 text-xs">
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-100 text-blue-900 text-[11px] leading-relaxed">
              <strong>Rekomendasi Tim / Multi-Perangkat:</strong> Login ke server proxy HTTPS Anda. Token Meta Ads tetap tersimpan aman di server.
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                URL Server Proxy HTTPS *
              </label>
              <input
                type="url"
                required
                value={proxyBaseUrl}
                onChange={(e) => setProxyBaseUrl(e.target.value)}
                placeholder="https://ads.perusahaananda.com"
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[44px]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Email Akun *</label>
              <input
                type="email"
                required
                value={proxyEmail}
                onChange={(e) => setProxyEmail(e.target.value)}
                placeholder="admin@perusahaananda.com"
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg min-h-[44px]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Password *</label>
              <input
                type="password"
                required
                value={proxyPassword}
                onChange={(e) => setProxyPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg min-h-[44px]"
              />
            </div>
            {errorMsg && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700">
                {errorMsg}
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors disabled:opacity-60 min-h-[44px] cursor-pointer"
            >
              {loading ? 'Menghubungkan...' : 'Login & Sinkronkan Akun'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleDirectSubmit} className="p-5 space-y-3.5 text-xs">
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] leading-relaxed">
              <strong>Catatan Keamanan:</strong> Token hanya disimpan di memori RAM sesi ini dan otomatis hilang saat keluar atau aplikasi ditutup.
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Ad Account ID *</label>
              <input
                type="text"
                required
                value={directAccountId}
                onChange={(e) => setDirectAccountId(e.target.value)}
                placeholder="Contoh: act_123456789012345"
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[44px]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Meta Marketing API Access Token *
              </label>
              <input
                type="password"
                required
                value={directToken}
                onChange={(e) => setDirectToken(e.target.value)}
                placeholder="EAAxxxxxxxx..."
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg min-h-[44px]"
              />
            </div>
            {errorMsg && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700">
                {errorMsg}
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors disabled:opacity-60 min-h-[44px] cursor-pointer"
            >
              {loading ? 'Memverifikasi Token...' : 'Tarik Data Langsung dari Meta API v21.0'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

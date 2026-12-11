import React, { useState } from 'react';
import { Download, Smartphone, X, CheckCircle2 } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handlePrimaryClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handlePrimaryClick}
        className={`inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
          compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-xs'
        }`}
        aria-label="Install Aplikasi"
      >
        {isInstallable ? <Download className="w-4 h-4 shrink-0" /> : <Smartphone className="w-4 h-4 shrink-0" />}
        <span>{compact ? 'Install App' : 'Install APK / App'}</span>
      </button>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="w-full sm:max-w-md bg-white border border-slate-200 rounded-t-3xl sm:rounded-2xl shadow-xl p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto sm:hidden" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {isIOS ? 'Install di iPhone / iPad' : 'Install Sebagai Aplikasi Android / Desktop'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Jalankan AdPulse Enterprise tanpa bar browser layaknya aplikasi native.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 min-w-[40px] min-h-[40px] flex items-center justify-center"
                aria-label="Tutup panduan instalasi"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-4">
                <li className="flex items-start gap-2">
                  <span className="font-bold text-blue-600">1.</span>
                  <span>Ketuk ikon <strong>Bagikan (Share)</strong> di bilah bawah Safari.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold text-blue-600">2.</span>
                  <span>Gulir ke bawah dan pilih <strong>Tambah ke Layar Utama (Add to Home Screen)</strong>.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold text-blue-600">3.</span>
                  <span>Ketuk <strong>Tambah</strong> untuk meluncurkan AdPulse secara layar penuh.</span>
                </li>
              </ol>
            ) : (
              <div className="space-y-3 text-xs text-slate-700">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Android Chrome (WebAPK Otomatis)</span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    Buka menu titik tiga (<strong>⋮</strong>) di kanan atas Chrome Android lalu pilih <strong>Tambahkan ke layar utama</strong> atau <strong>Install aplikasi</strong>. Chrome otomatis mengemasnya menjadi WebAPK di app drawer Anda.
                  </p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
                  <div className="font-bold text-slate-900">Build File .APK Mandiri (Capacitor / PWABuilder)</div>
                  <p className="text-slate-600 leading-relaxed">
                    Untuk distribusi file <code className="font-mono text-slate-900">.apk</code> terpisah, bangun folder <code className="font-mono text-slate-900">dist/</code> dengan <code className="font-mono text-slate-900">npm run build</code> lalu bungkus via Capacitor atau PWABuilder menggunakan URL produksi HTTPS Anda.
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors min-h-[44px]"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
};

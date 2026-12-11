import React from 'react';
import { Shield, Smartphone, CheckCircle2 } from 'lucide-react';
import { AuditLogEntry } from '../types/metaAds';
import { PWAInstallButton } from './PWAInstallButton';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface SecurityViewProps {
  auditLogs: AuditLogEntry[];
}

export const SecurityView: React.FC<SecurityViewProps> = ({ auditLogs }) => {
  const { isInstalled } = usePWAInstall();

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Multi-Computer Architecture */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Arsitektur Keamanan Multi-Komputer
              </h2>
              <p className="text-xs text-slate-500">
                Standar keamanan akses tim lintas PC &amp; mobile tanpa kebocoran token
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-200 text-xs">
            <div className="py-3 first:pt-0">
              <div className="font-bold text-slate-900">
                01. Token Meta Disimpan di Server Proxy (.env)
              </div>
              <p className="text-slate-600 mt-0.5 leading-relaxed">
                Perangkat tim tidak pernah menyimpan <code className="font-mono">META_ACCESS_TOKEN</code> permanen. Permintaan ke <code className="font-mono">graph.facebook.com</code> diproksi aman lewat backend HTTPS Anda.
              </p>
            </div>
            <div className="py-3">
              <div className="font-bold text-slate-900">
                02. Autentikasi JWT + HttpOnly Secure Cookie
              </div>
              <p className="text-slate-600 mt-0.5 leading-relaxed">
                Sesi login dilindungi token terenkripsi dan proteksi rate-limiting pada endpoint autentikasi.
              </p>
            </div>
            <div className="py-3">
              <div className="font-bold text-slate-900">
                03. Role-Based Access Control (ADMIN vs VIEWER)
              </div>
              <p className="text-slate-600 mt-0.5 leading-relaxed">
                Akun <code className="font-mono">VIEWER</code> hanya membaca metrik kampanye. Hanya <code className="font-mono">ADMIN</code> yang dapat mengubah status atau anggaran iklan.
              </p>
            </div>
            <div className="py-3 last:pb-0">
              <div className="font-bold text-slate-900">
                04. Memori Sesi RAM (Mode Koneksi Langsung)
              </div>
              <p className="text-slate-600 mt-0.5 leading-relaxed">
                Jika memilih koneksi langsung Graph API, token hanya disimpan di memori RAM tab aktif dan langsung terhapus saat keluar atau menutup aplikasi.
              </p>
            </div>
          </div>
        </div>

        {/* APK & Mobile App Deployment */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Aplikasi Mobile &amp; Packaging APK
                </h2>
                <p className="text-xs text-slate-500">
                  Instalasi instan Android WebAPK, iOS Home Screen, &amp; build .APK
                </p>
              </div>
            </div>
            <PWAInstallButton compact />
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Mode Berjalan Saat Ini</span>
              <span className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>{isInstalled ? 'Standalone App (Terinstall)' : 'Browser Web (Siap Install)'}</span>
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Offline Shell &amp; Manifest</span>
              <span className="font-mono font-semibold text-emerald-700">Aktif · v21.0</span>
            </div>
          </div>

          <div className="space-y-2 text-xs text-slate-600">
            <div className="font-bold text-slate-900">Cara Mengubah ke File .APK Android:</div>
            <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
              <li>
                <strong>WebAPK Langsung (Tercepat):</strong> Buka URL aplikasi ini di Chrome Android lalu ketuk tombol <strong>Install App</strong> di atas. Aplikasi terpasang penuh tanpa bilah URL.
              </li>
              <li>
                <strong>File .APK / Play Store (TWA):</strong> Masukkan URL HTTPS produksi ke <code className="font-mono text-slate-900">PWABuilder.com</code> atau jalankan <code className="font-mono text-slate-900">npx cap add android</code> pada hasil <code className="font-mono text-slate-900">npm run build</code>.
              </li>
            </ol>
          </div>
        </div>
      </div>

      {/* Audit Log */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Log Audit Keamanan &amp; Aktivitas</h2>
          <p className="text-xs text-slate-500">
            Mencatat koneksi, sinkronisasi, dan perubahan status kampanye pada sesi ini
          </p>
        </div>

        <div className="overflow-x-auto max-h-80 custom-scrollbar border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px] font-semibold">
              <tr>
                <th className="p-3">Waktu</th>
                <th className="p-3">User / Mode</th>
                <th className="p-3">Aksi</th>
                <th className="p-3">Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.length > 0 ? (
                auditLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="p-3 text-slate-500 font-mono tabular-nums">{l.timestamp}</td>
                    <td className="p-3 font-semibold text-slate-900">{l.user}</td>
                    <td className="p-3 font-mono text-[11px] text-blue-700">{l.action}</td>
                    <td className="p-3 text-slate-600">{l.target}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="p-6 text-center text-slate-400">
                    Belum ada aktivitas tercatat pada sesi ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

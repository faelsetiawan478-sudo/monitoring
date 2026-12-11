import React, { useState } from 'react';
import { Copy } from 'lucide-react';

interface ToolsViewProps {
  onNotify: (msg: string) => void;
}

export const ToolsView: React.FC<ToolsViewProps> = ({ onNotify }) => {
  const [utmUrl, setUtmUrl] = useState('https://domainanda.com/promo');
  const [utmSource, setUtmSource] = useState('meta');
  const [utmMedium, setUtmMedium] = useState('paid_social');
  const [utmCampaign, setUtmCampaign] = useState('{{campaign.name}}');
  const [utmContent, setUtmContent] = useState('{{ad.name}}');

  const [capiEvent, setCapiEvent] = useState<'Purchase' | 'Lead' | 'InitiateCheckout'>('Purchase');
  const [capiValue, setCapiValue] = useState('350000');

  const cleanBase = utmUrl.trim() || 'https://domainanda.com';
  const separator = cleanBase.includes('?') ? '&' : '?';
  const generatedUtm = `${cleanBase}${separator}utm_source=${utmSource.trim()}&utm_medium=${utmMedium.trim()}&utm_campaign=${utmCampaign.trim()}&utm_content=${utmContent.trim()}`;

  const capiPayload = JSON.stringify(
    {
      data: [
        {
          event_name: capiEvent,
          event_time: Math.floor(Date.now() / 1000),
          action_source: 'website',
          event_source_url: cleanBase,
          custom_data: {
            currency: 'IDR',
            value: Number(capiValue) || 0,
          },
        },
      ],
    },
    null,
    2
  );

  const copyText = async (text: string, label: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      onNotify(`${label} berhasil disalin.`);
    } catch {
      onNotify('Gagal menyalin ke clipboard.');
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      {/* UTM Generator */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Generator Parameter UTM Dynamic Meta Ads
          </h2>
          <p className="text-xs text-slate-500">
            Tempelkan URL ini di kolom Website URL pada Meta Ads Manager agar atribusi akurat
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">URL Landing Page</label>
            <input
              type="url"
              value={utmUrl}
              onChange={(e) => setUtmUrl(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg min-h-[40px]"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">utm_source</label>
            <input
              type="text"
              value={utmSource}
              onChange={(e) => setUtmSource(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg min-h-[40px]"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">utm_medium</label>
            <input
              type="text"
              value={utmMedium}
              onChange={(e) => setUtmMedium(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg min-h-[40px]"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">utm_campaign</label>
            <input
              type="text"
              value={utmCampaign}
              onChange={(e) => setUtmCampaign(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg min-h-[40px]"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">utm_content</label>
            <input
              type="text"
              value={utmContent}
              onChange={(e) => setUtmContent(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg min-h-[40px]"
            />
          </div>
        </div>

        <div className="bg-slate-900 text-emerald-300 p-3.5 rounded-xl text-xs font-mono break-all">
          {generatedUtm}
        </div>

        <button
          type="button"
          onClick={() => copyText(generatedUtm, 'URL UTM')}
          className="px-4 py-2.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg inline-flex items-center gap-2 min-h-[44px] cursor-pointer"
        >
          <Copy className="w-4 h-4" />
          <span>Salin URL UTM</span>
        </button>
      </div>

      {/* Meta Conversions API (CAPI) Payload Helper */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Template Payload Conversions API (CAPI)
          </h2>
          <p className="text-xs text-slate-500">
            Format JSON server-side Meta Graph API v21.0 untuk mengurangi loss pixel iOS/AdBlocker
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Event Name</label>
            <select
              value={capiEvent}
              onChange={(e) =>
                setCapiEvent(e.target.value as 'Purchase' | 'Lead' | 'InitiateCheckout')
              }
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg min-h-[40px]"
            >
              <option value="Purchase">Purchase</option>
              <option value="Lead">Lead</option>
              <option value="InitiateCheckout">InitiateCheckout</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Nilai Event (IDR)</label>
            <input
              type="number"
              value={capiValue}
              onChange={(e) => setCapiValue(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg min-h-[40px] font-mono"
            />
          </div>
        </div>

        <pre className="bg-slate-900 text-sky-300 p-3.5 rounded-xl text-[11px] font-mono overflow-x-auto custom-scrollbar">
          {capiPayload}
        </pre>

        <button
          type="button"
          onClick={() => copyText(capiPayload, 'Payload CAPI')}
          className="px-4 py-2.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-lg inline-flex items-center gap-2 min-h-[44px] cursor-pointer"
        >
          <Copy className="w-4 h-4" />
          <span>Salin JSON CAPI</span>
        </button>
      </div>
    </div>
  );
};

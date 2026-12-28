import React, { useEffect, useState } from 'react'
import { Globe, Save } from 'lucide-react'
import { updateSiteSettings, type ApiSiteSettings } from '../lib/adminApi'

interface SiteSettingsAdminTabProps {
  settings: ApiSiteSettings | null
  setSettings: React.Dispatch<React.SetStateAction<ApiSiteSettings | null>>
  busyActionId: string | null
  runMutation: (
    actionId: string,
    fn: () => Promise<void>,
    successMsg: string,
  ) => Promise<void>
}

export default function SiteSettingsAdminTab({
  settings,
  setSettings,
  busyActionId,
  runMutation,
}: SiteSettingsAdminTabProps) {
  const [form, setForm] = useState({
    helplinePhone: settings?.helplinePhone ?? '+91 73053 47667',
    whatsappNumber: settings?.whatsappNumber ?? '917305347667',
    contactEmail: settings?.contactEmail ?? 'megamalaimadam@gmail.com',
    supportEmail: settings?.supportEmail ?? 'rsptamilnadu@gmail.com',
    officeAddressTa: settings?.officeAddressTa ?? '',
    officeAddressEn: settings?.officeAddressEn ?? '',
    heroTitleTa: settings?.heroTitleTa ?? '',
    heroTitleEn: settings?.heroTitleEn ?? '',
    heroSubtitleTa: settings?.heroSubtitleTa ?? '',
    heroSubtitleEn: settings?.heroSubtitleEn ?? '',
    aboutTitleTa: settings?.aboutTitleTa ?? '',
    aboutTitleEn: settings?.aboutTitleEn ?? '',
    aboutBodyTa: settings?.aboutBodyTa ?? '',
    aboutBodyEn: settings?.aboutBodyEn ?? '',
    aboutImageUrl: settings?.aboutImageUrl ?? '/images/realistic/temple_heritage.jpg',
  })

  useEffect(() => {
    if (!settings) return
    setForm({
      helplinePhone: settings.helplinePhone,
      whatsappNumber: settings.whatsappNumber,
      contactEmail: settings.contactEmail,
      supportEmail: settings.supportEmail,
      officeAddressTa: settings.officeAddressTa,
      officeAddressEn: settings.officeAddressEn,
      heroTitleTa: settings.heroTitleTa,
      heroTitleEn: settings.heroTitleEn,
      heroSubtitleTa: settings.heroSubtitleTa,
      heroSubtitleEn: settings.heroSubtitleEn,
      aboutTitleTa: settings.aboutTitleTa,
      aboutTitleEn: settings.aboutTitleEn,
      aboutBodyTa: settings.aboutBodyTa,
      aboutBodyEn: settings.aboutBodyEn,
      aboutImageUrl: settings.aboutImageUrl,
    })
  }, [settings])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    void runMutation(
      'save-site-settings',
      async () => {
        const updated = await updateSiteSettings(form)
        setSettings(updated)
      },
      'இணையதள அமைப்புகள் வெற்றிகரமாக சேமிக்கப்பட்டன!',
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-5"
    >
      <div className="border-b border-[#E2E8F0] pb-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-black text-[#14532D] flex items-center gap-2">
            <Globe className="w-5 h-5 text-[#15803D]" />
            <span>இணையதள அமைப்புகள் &amp; உள்ளடக்கம் (Site Settings CMS)</span>
          </h3>
          <p className="text-xs text-[#64748B]">
            உதவி எண், WhatsApp, மின்னஞ்சல், முகப்பு (Hero) மற்றும் எங்களை பற்றி (About Us) விவரங்களை நேரடியாக மாற்றலாம்.
          </p>
        </div>
        <button
          type="submit"
          disabled={busyActionId === 'save-site-settings'}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#14532D] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4 text-[#FACC15]" />
          <span>அனைத்தையும் சேமி</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
            உதவி எண் (Helpline Phone)
          </label>
          <input
            type="text"
            value={form.helplinePhone}
            onChange={(e) => setForm({ ...form, helplinePhone: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
            WhatsApp எண் (digits, e.g. 917305347667)
          </label>
          <input
            type="text"
            value={form.whatsappNumber}
            onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
            முதன்மை மின்னஞ்சல் (Contact Email)
          </label>
          <input
            type="email"
            value={form.contactEmail}
            onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
            ஆதரவு மின்னஞ்சல் (Support Email)
          </label>
          <input
            type="email"
            value={form.supportEmail}
            onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
            அலுவலக முகவரி (தமிழ்)
          </label>
          <input
            type="text"
            value={form.officeAddressTa}
            onChange={(e) => setForm({ ...form, officeAddressTa: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
            Office Address (English)
          </label>
          <input
            type="text"
            value={form.officeAddressEn}
            onChange={(e) => setForm({ ...form, officeAddressEn: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[#E2E8F0]">
        <div>
          <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
            முகப்பு தலைப்பு (Hero Title Tamil)
          </label>
          <input
            type="text"
            value={form.heroTitleTa}
            onChange={(e) => setForm({ ...form, heroTitleTa: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
            Hero Title (English)
          </label>
          <input
            type="text"
            value={form.heroTitleEn}
            onChange={(e) => setForm({ ...form, heroTitleEn: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
            முகப்பு துணைத்தலைப்பு (Hero Subtitle Tamil)
          </label>
          <input
            type="text"
            value={form.heroSubtitleTa}
            onChange={(e) => setForm({ ...form, heroSubtitleTa: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
            Hero Subtitle (English)
          </label>
          <input
            type="text"
            value={form.heroSubtitleEn}
            onChange={(e) => setForm({ ...form, heroSubtitleEn: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[#E2E8F0]">
        <div>
          <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
            எங்களை பற்றி தலைப்பு (About Title Tamil)
          </label>
          <input
            type="text"
            value={form.aboutTitleTa}
            onChange={(e) => setForm({ ...form, aboutTitleTa: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
            About Title (English)
          </label>
          <input
            type="text"
            value={form.aboutTitleEn}
            onChange={(e) => setForm({ ...form, aboutTitleEn: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
            எங்களை பற்றி விவரம் (About Body Tamil)
          </label>
          <textarea
            rows={3}
            value={form.aboutBodyTa}
            onChange={(e) => setForm({ ...form, aboutBodyTa: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
            About Body (English)
          </label>
          <textarea
            rows={3}
            value={form.aboutBodyEn}
            onChange={(e) => setForm({ ...form, aboutBodyEn: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs"
          />
        </div>
      </div>
    </form>
  )
}

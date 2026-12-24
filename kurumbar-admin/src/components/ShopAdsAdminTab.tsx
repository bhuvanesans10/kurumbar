import React, { useState } from 'react'
import {
  Globe,
  Image as ImageIcon,
  MapPin,
  Megaphone,
  PauseCircle,
  PhoneCall,
  PlayCircle,
  PlusCircle,
  Trash2,
  Upload,
  X,
  Pencil,
} from 'lucide-react'
import type { ApiShopAdRecord, ShopAdPayload } from '../lib/adminApi'

interface ShopAdsAdminTabProps {
  adsList: ApiShopAdRecord[]
  busyActionId: string | null
  onCreateAd: (payload: ShopAdPayload) => Promise<void>
  onUpdateAd: (id: string, payload: Partial<ShopAdPayload>) => Promise<void>
  onDeleteAd: (id: string) => Promise<void>
  onShowToast: (message: string, isError?: boolean) => void
}

interface AdFormState {
  shopName: string
  businessType: string
  businessDescription: string
  shopLocation: string
  shopAddress: string
  mobileNumber: string
  websiteUrl: string
  photos: string[]
  status: 'ACTIVE' | 'PAUSED'
}

const EMPTY_FORM: AdFormState = {
  shopName: '',
  businessType: '',
  businessDescription: '',
  shopLocation: '',
  shopAddress: '',
  mobileNumber: '',
  websiteUrl: '',
  photos: [],
  status: 'ACTIVE',
}

async function compressImageToDataUrl(file: File): Promise<string> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
      } else {
        reject(new Error('Failed to read image file'))
      }
    }
    reader.onerror = () => reject(new Error('Failed to read image file'))
    reader.readAsDataURL(file)
  })

  return new Promise<string>((resolve) => {
    const img = new Image()
    img.onload = () => {
      const maxDim = 1280
      let { width, height } = img
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width)
          width = maxDim
        } else {
          width = Math.round((width * maxDim) / height)
          height = maxDim
        }
      }
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        resolve(rawDataUrl)
        return
      }
      ctx.drawImage(img, 0, 0, width, height)
      resolve(canvas.toDataURL('image/jpeg', 0.82))
    }
    img.onerror = () => resolve(rawDataUrl)
    img.src = rawDataUrl
  })
}

export default function ShopAdsAdminTab({
  adsList,
  busyActionId,
  onCreateAd,
  onUpdateAd,
  onDeleteAd,
  onShowToast,
}: ShopAdsAdminTabProps) {
  const [showForm, setShowForm] = useState<boolean>(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<AdFormState>(EMPTY_FORM)
  const [isSaving, setIsSaving] = useState<boolean>(false)
  const [isUploadingPhotos, setIsUploadingPhotos] = useState<boolean>(false)

  const openCreateForm = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setShowForm(true)
  }

  const openEditForm = (ad: ApiShopAdRecord) => {
    setEditingId(ad.id)
    setForm({
      shopName: ad.shopName,
      businessType: ad.businessType,
      businessDescription: ad.businessDescription,
      shopLocation: ad.shopLocation,
      shopAddress: ad.shopAddress,
      mobileNumber: ad.mobileNumber,
      websiteUrl: ad.websiteUrl ?? '',
      photos: ad.photos ?? [],
      status: ad.status === 'PAUSED' ? 'PAUSED' : 'ACTIVE',
    })
    setShowForm(true)
  }

  const handlePhotoFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    const remainingSlots = Math.max(0, 8 - form.photos.length)
    if (remainingSlots === 0) {
      onShowToast('அதிகபட்சம் 8 கடைப் படங்கள் மட்டுமே சேர்க்க முடியும் (Max 8 photos).', true)
      return
    }

    setIsUploadingPhotos(true)
    try {
      const selected = Array.from(files).slice(0, remainingSlots)
      const encoded = await Promise.all(selected.map((file) => compressImageToDataUrl(file)))
      setForm((prev) => ({
        ...prev,
        photos: [...prev.photos, ...encoded],
      }))
    } catch {
      onShowToast('படத்தை பதிவேற்ற முடியவில்லை (Photo upload failed).', true)
    } finally {
      setIsUploadingPhotos(false)
      e.target.value = ''
    }
  }

  const removePhoto = (index: number) => {
    setForm((prev) => ({
      ...prev,
      photos: prev.photos.filter((_, i) => i !== index),
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const mobileClean = form.mobileNumber.replace(/[\s-]/g, '')
    if (!/^(\+?91)?[6-9]\d{9}$/.test(mobileClean)) {
      onShowToast('சரியான 10 இலக்க கைபேசி எண்ணை உள்ளிடவும் (Valid 10-digit Indian mobile required).', true)
      return
    }
    if (form.photos.length === 0) {
      onShowToast('குறைந்தபட்சம் 1 கடைப் புகைப்படம் சேர்க்கவும் (Please upload at least 1 shop photo).', true)
      return
    }

    const payload: ShopAdPayload = {
      shopName: form.shopName.trim(),
      businessType: form.businessType.trim(),
      businessDescription: form.businessDescription.trim(),
      shopLocation: form.shopLocation.trim(),
      shopAddress: form.shopAddress.trim(),
      mobileNumber: mobileClean,
      websiteUrl: form.websiteUrl.trim() || undefined,
      photos: form.photos,
      status: form.status,
    }

    setIsSaving(true)
    try {
      if (editingId) {
        await onUpdateAd(editingId, payload)
      } else {
        await onCreateAd(payload)
      }
      setShowForm(false)
      setEditingId(null)
      setForm(EMPTY_FORM)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
        <div>
          <h3 className="text-lg font-black text-[#14532D] flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-[#15803D]" />
            <span>பிராண்ட் &amp; கடை விளம்பரங்கள் (Brand &amp; Shop Advertisements)</span>
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            இங்கு சேர்க்கப்படும் கடை / வணிக விளம்பரங்கள் இணையதளம் மற்றும் மொபைல் செயலியில் பெரிய விளம்பர அட்டையாக தோன்றும்.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (showForm ? setShowForm(false) : openCreateForm())}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#14532D] text-white text-xs font-extrabold shadow-sm cursor-pointer transition-colors"
        >
          {showForm ? <X className="w-4 h-4" /> : <PlusCircle className="w-4 h-4" />}
          <span>{showForm ? 'படிவத்தை மூடு' : 'புதிய விளம்பரம் சேர் (+ Add Ad)'}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="bg-[#FAFAF5] border border-[#CBD5E1] rounded-2xl p-5 space-y-4"
        >
          <h4 className="text-sm font-black text-[#14532D]">
            {editingId ? 'விளம்பரத்தைத் திருத்து (Edit Shop Ad)' : 'புதிய கடை / பிராண்ட் விளம்பரம் (New Shop Ad)'}
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">
                கடை / பிராண்ட் பெயர் (Shop / Brand Name) *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={160}
                value={form.shopName}
                onChange={(e) => setForm((p) => ({ ...p, shopName: e.target.value }))}
                placeholder="எ.கா: ஸ்ரீ முருகன் சில்க்ஸ் (Sri Murugan Silks)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">
                தொழில் வகை (Business Type) *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={form.businessType}
                onChange={(e) => setForm((p) => ({ ...p, businessType: e.target.value }))}
                placeholder="எ.கா: ஜவுளி கடை, நகை கடை, பால் பண்ணை, ஹார்ட்வேர்"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">
                கடை இடம் / நகரம் (Shop Location) *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={160}
                value={form.shopLocation}
                onChange={(e) => setForm((p) => ({ ...p, shopLocation: e.target.value }))}
                placeholder="எ.கா: காந்திபுரம், கோயம்புத்தூர்"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">
                கைபேசி எண் (Mobile Number) *
              </label>
              <input
                type="tel"
                required
                value={form.mobileNumber}
                onChange={(e) => setForm((p) => ({ ...p, mobileNumber: e.target.value }))}
                placeholder="9876543210"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">
                இணையதளம் (Website URL - விருப்பத்திற்குரியது / Optional)
              </label>
              <input
                type="text"
                maxLength={500}
                value={form.websiteUrl}
                onChange={(e) => setForm((p) => ({ ...p, websiteUrl: e.target.value }))}
                placeholder="https://example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">
                நிலை (Status)
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((p) => ({ ...p, status: e.target.value as 'ACTIVE' | 'PAUSED' }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-sm"
              >
                <option value="ACTIVE">ACTIVE (இணையதளம் &amp; செயலியில் காட்டு)</option>
                <option value="PAUSED">PAUSED (தற்காலிகமாக நிறுத்து)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#334155] mb-1">
              முழு கடை முகவரி (Full Shop Address) *
            </label>
            <textarea
              required
              minLength={5}
              maxLength={500}
              rows={2}
              value={form.shopAddress}
              onChange={(e) => setForm((p) => ({ ...p, shopAddress: e.target.value }))}
              placeholder="கதவு எண், தெரு, பகுதி, மாவட்டம், அஞ்சல் குறியீடு..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#334155] mb-1">
              வணிக விளக்கம் (Business Description) *
            </label>
            <textarea
              required
              minLength={5}
              maxLength={2000}
              rows={3}
              value={form.businessDescription}
              onChange={(e) => setForm((p) => ({ ...p, businessDescription: e.target.value }))}
              placeholder="கடையின் சிறப்புகள், வழங்கும் சேவைகள், சலுகைகள் மற்றும் நேர விவரம்..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-sm"
            />
          </div>

          {/* Shop Photos Upload */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#334155]">
              கடைப் புகைப்படங்கள் (Shop Photos - அதிகபட்சம் 8 படங்கள்) *
            </label>
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-dashed border-[#15803D] bg-[#DCFCE7]/40 hover:bg-[#DCFCE7] text-[#14532D] text-xs font-extrabold cursor-pointer transition-colors">
              <Upload className="w-4 h-4" />
              <span>
                {isUploadingPhotos
                  ? 'படங்கள் தயாராகின்றன...'
                  : 'புகைப்படங்களைத் தேர்ந்தெடுக்கவும் (Upload Shop Photos)'}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                onChange={(e) => void handlePhotoFiles(e)}
                className="hidden"
              />
            </label>

            {form.photos.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 pt-2">
                {form.photos.map((photo, index) => (
                  <div
                    key={`${index}-${photo.slice(0, 24)}`}
                    className="relative group rounded-xl overflow-hidden border border-[#CBD5E1] bg-white aspect-4/3"
                  >
                    <img
                      src={photo}
                      alt={`Shop photo ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                    {index === 0 && (
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#14532D] text-[#FACC15] text-[9px] font-black">
                        MAIN
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => removePhoto(index)}
                      className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center shadow cursor-pointer"
                      title="Remove photo"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowForm(false)
                setEditingId(null)
              }}
              className="px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white text-xs font-bold text-[#475569] cursor-pointer"
            >
              ரத்து (Cancel)
            </button>
            <button
              type="submit"
              disabled={isSaving || isUploadingPhotos}
              className="px-5 py-2.5 rounded-xl bg-[#14532D] hover:bg-[#15803D] text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
            >
              {isSaving
                ? 'சேமிக்கப்படுகிறது...'
                : editingId
                  ? 'மாற்றங்களைச் சேமி (Save Changes)'
                  : 'விளம்பரத்தை வெளியிடு (Publish Ad)'}
            </button>
          </div>
        </form>
      )}

      {adsList.length === 0 ? (
        <div className="text-center py-10 bg-[#FAFAF5] rounded-2xl border border-dashed border-[#CBD5E1]">
          <ImageIcon className="w-10 h-10 text-[#94A3B8] mx-auto mb-2" />
          <p className="text-sm font-bold text-[#475569]">
            இதுவரை கடை விளம்பரங்கள் எதுவும் சேர்க்கப்படவில்லை.
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            மேலே உள்ள &quot;புதிய விளம்பரம் சேர்&quot; பொத்தானை அழுத்தி முதல் விளம்பரத்தை உருவாக்குங்கள்.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {adsList.map((ad) => (
            <div
              key={ad.id}
              className="rounded-2xl border border-[#E2E8F0] bg-[#FAFAF5] overflow-hidden flex flex-col justify-between shadow-xs"
            >
              <div>
                {/* Photo strip */}
                {ad.photos && ad.photos.length > 0 ? (
                  <div className="grid grid-cols-3 gap-1 h-44 bg-[#0F172A]">
                    <div className={ad.photos.length === 1 ? 'col-span-3 h-full' : 'col-span-2 h-full'}>
                      <img
                        src={ad.photos[0]}
                        alt={ad.shopName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    {ad.photos.length > 1 && (
                      <div className="grid grid-rows-2 gap-1 h-full">
                        {ad.photos[1] && (
                          <img
                            src={ad.photos[1]}
                            alt={`${ad.shopName} 2`}
                            className="w-full h-full object-cover"
                          />
                        )}
                        {ad.photos[2] ? (
                          <div className="relative w-full h-full">
                            <img
                              src={ad.photos[2]}
                              alt={`${ad.shopName} 3`}
                              className="w-full h-full object-cover"
                            />
                            {ad.photos.length > 3 && (
                              <span className="absolute inset-0 bg-black/55 text-white font-black text-xs flex items-center justify-center">
                                +{ad.photos.length - 3}
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="bg-[#1E293B] flex items-center justify-center text-[10px] text-white/60 font-bold">
                            {ad.photos.length} Photos
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="h-32 bg-[#DCFCE7] flex items-center justify-center text-[#14532D] text-xs font-bold">
                    No Shop Photos
                  </div>
                )}

                <div className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#14532D] text-[10px] font-black uppercase tracking-wide mb-1">
                        {ad.businessType}
                      </span>
                      <h4 className="text-base font-black text-[#14532D]">{ad.shopName}</h4>
                    </div>
                    <span
                      className={`text-[10px] font-black px-2.5 py-1 rounded-full shrink-0 ${
                        ad.status === 'ACTIVE'
                          ? 'bg-[#DCFCE7] text-[#14532D]'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {ad.status}
                    </span>
                  </div>

                  <p className="text-xs text-[#334155] leading-relaxed">{ad.businessDescription}</p>

                  <div className="text-xs text-[#475569] space-y-1 pt-1">
                    <div className="flex items-center gap-1.5 font-semibold text-[#14532D]">
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-[#15803D]" />
                      <span>{ad.shopLocation}</span>
                    </div>
                    <p className="pl-5 text-[11px] text-[#64748B]">{ad.shopAddress}</p>
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <a
                        href={`tel:${ad.mobileNumber}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#15803D] hover:underline"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span>{ad.mobileNumber}</span>
                      </a>
                      {ad.websiteUrl && (
                        <a
                          href={ad.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline"
                        >
                          <Globe className="w-3.5 h-3.5" />
                          <span>{ad.websiteUrl}</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-4 py-3 bg-white border-t border-[#E2E8F0] flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditForm(ad)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#1E293B] text-xs font-bold cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>திருத்து</span>
                </button>

                <button
                  type="button"
                  disabled={busyActionId === ad.id}
                  onClick={() =>
                    void onUpdateAd(ad.id, {
                      status: ad.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE',
                    })
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {ad.status === 'ACTIVE' ? (
                    <>
                      <PauseCircle className="w-3.5 h-3.5" />
                      <span>நிறுத்து (Pause)</span>
                    </>
                  ) : (
                    <>
                      <PlayCircle className="w-3.5 h-3.5" />
                      <span>செயல்படுத்து (Activate)</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={busyActionId === ad.id}
                  onClick={() => {
                    if (window.confirm(`"${ad.shopName}" விளம்பரத்தை நீக்கவா?`)) {
                      void onDeleteAd(ad.id)
                    }
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold cursor-pointer ml-auto disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>நீக்கு</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

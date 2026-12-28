import React, { useState } from 'react'
import { Image as ImageIcon, Pencil, PlusCircle, Trash2 } from 'lucide-react'
import {
  createGalleryPhoto,
  deleteGalleryPhoto,
  updateGalleryPhoto,
  type ApiGalleryPhoto,
} from '../lib/adminApi'

interface GalleryAdminTabProps {
  photos: ApiGalleryPhoto[]
  setPhotos: React.Dispatch<React.SetStateAction<ApiGalleryPhoto[]>>
  busyActionId: string | null
  runMutation: (
    actionId: string,
    fn: () => Promise<void>,
    successMsg: string,
  ) => Promise<void>
}

export default function GalleryAdminTab({
  photos,
  setPhotos,
  busyActionId,
  runMutation,
}: GalleryAdminTabProps) {
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [titleTa, setTitleTa] = useState('')
  const [titleEn, setTitleEn] = useState('')
  const [category, setCategory] = useState('HERITAGE')
  const [imageUrl, setImageUrl] = useState('')
  const [sortOrder, setSortOrder] = useState('0')

  const resetForm = () => {
    setEditingId(null)
    setTitleTa('')
    setTitleEn('')
    setCategory('HERITAGE')
    setImageUrl('')
    setSortOrder('0')
    setShowForm(false)
  }

  const handleFileUpload = (file: File | undefined) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!titleTa.trim() || !imageUrl.trim()) return

    const orderNum = Number(sortOrder) || 0
    if (editingId) {
      const targetId = editingId
      void runMutation(
        targetId,
        async () => {
          const updated = await updateGalleryPhoto(targetId, {
            titleTa: titleTa.trim(),
            titleEn: titleEn.trim() || undefined,
            category: category.trim() || 'HERITAGE',
            imageUrl: imageUrl.trim(),
            sortOrder: orderNum,
          })
          setPhotos((prev) => prev.map((p) => (p.id === targetId ? updated : p)))
          resetForm()
        },
        'புகைப்படம் புதுப்பிக்கப்பட்டது!',
      )
      return
    }

    void runMutation(
      'create-gallery',
      async () => {
        const created = await createGalleryPhoto({
          titleTa: titleTa.trim(),
          titleEn: titleEn.trim() || undefined,
          category: category.trim() || 'HERITAGE',
          imageUrl: imageUrl.trim(),
          sortOrder: orderNum,
          isPublished: true,
        })
        setPhotos((prev) => [...prev, created])
        resetForm()
      },
      'புதிய புகைப்படம் சேர்க்கப்பட்டது!',
    )
  }

  return (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-5">
      <div className="border-b border-[#E2E8F0] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-black text-[#14532D]">
            புகைப்படத் தொகுப்பு (Gallery CMS)
          </h3>
          <p className="text-xs text-[#64748B]">
            இணையதளத்தின் புகைப்படப் பக்கத்தில் தோன்றும் படங்களைச் சேர்க்கவும் அல்லது திருத்தவும்.
          </p>
        </div>
        <button
          type="button"
          onClick={() => (showForm ? resetForm() : setShowForm(true))}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#14532D] text-white text-xs font-bold cursor-pointer"
        >
          <PlusCircle className="w-4 h-4 text-[#FACC15]" />
          <span>{showForm ? 'படிவத்தை மூடு' : 'புதிய புகைப்படம் சேர்'}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="p-5 rounded-2xl bg-[#FAFAF5] border border-[#15803D]/30 space-y-3"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
                தலைப்பு (தமிழ்) *
              </label>
              <input
                type="text"
                required
                value={titleTa}
                onChange={(e) => setTitleTa(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
                Title (English)
              </label>
              <input
                type="text"
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
                வகை (Category)
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white font-bold"
              >
                <option value="HERITAGE">பாரம்பரியம் (Heritage)</option>
                <option value="FESTIVAL">விழா (Festival)</option>
                <option value="MEETING">மாநாடு / கூட்டம் (Meeting)</option>
                <option value="WELFARE">நலத்திட்டம் (Welfare)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
                வரிசை எண் (Sort Order)
              </label>
              <input
                type="number"
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
                படம் பதிவேற்றம் (Upload Image)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleFileUpload(e.target.files?.[0])}
                className="w-full text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
              படம் URL அல்லது Data URL *
            </label>
            <input
              type="text"
              required
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="/images/realistic/temple_heritage.jpg"
              className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white text-xs font-bold cursor-pointer"
            >
              ரத்து செய்
            </button>
            <button
              type="submit"
              disabled={busyActionId === 'create-gallery' || busyActionId === editingId}
              className="px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#14532D] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {editingId ? 'சேமி (Save)' : 'சேர் (Add Photo)'}
            </button>
          </div>
        </form>
      )}

      {photos.length === 0 ? (
        <div className="text-center py-8 text-xs text-[#64748B]">
          <ImageIcon className="w-8 h-8 mx-auto mb-2 text-[#CBD5E1]" />
          புகைப்படங்கள் எதுவும் இல்லை. புதியதைச் சேர்க்கவும்.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="rounded-xl border border-[#E2E8F0] bg-[#FAFAF5] overflow-hidden flex flex-col"
            >
              <img
                src={photo.imageUrl}
                alt={photo.titleTa}
                className="w-full h-40 object-cover bg-slate-100"
              />
              <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#14532D]">
                    {photo.category} • #{photo.sortOrder}
                  </span>
                  <h4 className="font-bold text-sm text-[#14532D] mt-1">{photo.titleTa}</h4>
                  {photo.titleEn && <p className="text-[11px] text-[#64748B]">{photo.titleEn}</p>}
                </div>
                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    disabled={busyActionId === photo.id}
                    onClick={() => {
                      setEditingId(photo.id)
                      setTitleTa(photo.titleTa)
                      setTitleEn(photo.titleEn ?? '')
                      setCategory(photo.category)
                      setImageUrl(photo.imageUrl)
                      setSortOrder(String(photo.sortOrder))
                      setShowForm(true)
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-xs font-bold text-[#14532D] cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyActionId === photo.id}
                    onClick={() =>
                      void runMutation(
                        photo.id,
                        async () => {
                          const updated = await updateGalleryPhoto(photo.id, {
                            isPublished: !photo.isPublished,
                          })
                          setPhotos((prev) =>
                            prev.map((p) => (p.id === photo.id ? updated : p)),
                          )
                        },
                        photo.isPublished ? 'படம் மறைக்கப்பட்டது.' : 'படம் வெளியிடப்பட்டது!',
                      )
                    }
                    className="px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-xs font-bold cursor-pointer"
                  >
                    {photo.isPublished ? 'Hide' : 'Publish'}
                  </button>
                  <button
                    type="button"
                    disabled={busyActionId === photo.id}
                    onClick={() => {
                      if (!window.confirm(`"${photo.titleTa}" படத்தை நீக்கவா?`)) return
                      void runMutation(
                        photo.id,
                        async () => {
                          await deleteGalleryPhoto(photo.id)
                          setPhotos((prev) => prev.filter((p) => p.id !== photo.id))
                        },
                        'புகைப்படம் நீக்கப்பட்டது.',
                      )
                    }}
                    className="ml-auto p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

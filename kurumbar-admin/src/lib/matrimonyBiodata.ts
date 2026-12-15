export type MatrimonyStatusType = 'PENDING' | 'APPROVED' | 'REJECTED' | 'MARRIED'
export type MatrimonyGenderType = 'MALE' | 'FEMALE' | 'OTHER'

export interface MatrimonyBiodataProfile {
  id: string
  profileId: string
  nameTa: string
  nameEn: string
  gender: MatrimonyGenderType
  age: number
  dob: string | null
  birthTime: string | null
  height: string | null
  education: string
  profession: string
  income: string | null
  kulam: string
  subKulam: string | null
  kuladeivam: string | null
  raasi: string | null
  nakshatram: string | null
  lagnam: string | null
  dosham: string | null
  siblings: string | null
  district: string
  city: string | null
  fatherName: string | null
  motherName: string | null
  contactPhone: string
  maskedPhone: string
  isPhoneVisible: boolean
  hasHoroscope: boolean
  photoUrl: string | null
  horoscopeDate: string | null
  horoscopeUrl: string | null
  horoscopeFileName: string | null
  rasiChart: string[] | null
  navamsamChart: string[] | null
  expectations: string | null
  status: MatrimonyStatusType
  approvedAt: string | null
  createdAt?: string
}

export interface BiodataHeaderConfig {
  centerTitleTa: string
  deityInvocationTa: string
  regionTa: string
  contactNo: string
  feeNoteTa: string
  leftEmblemUrl: string
  rightEmblemUrl: string
  watermarkUrl: string
}

export const DEFAULT_BIODATA_HEADER: BiodataHeaderConfig = {
  centerTitleTa: 'குறும்பர் திருமண தகவல் மையம்',
  deityInvocationTa: 'ஸ்ரீ வீரப்பத்திர சுவாமி துணை',
  regionTa: 'தமிழ்நாடு',
  contactNo: '+91 94432 12345',
  feeNoteTa: 'பதிவு கட்டணம் : இலவசம் (குறும்பர் சமுதாய நல தளம்)',
  leftEmblemUrl: '/kurumba-aadu-concept2-pastoral-shield-transparent.png',
  rightEmblemUrl: '/kurumba-aadu-concept1-royal-emblem-transparent.png',
  watermarkUrl: '/kurumba-aadu-concept1-royal-emblem-transparent.png',
}

export const BIODATA_HEADER_STORAGE_KEY = 'kurumbar_admin_biodata_header_config_v1'

export function loadSavedBiodataHeader(): BiodataHeaderConfig {
  if (typeof window === 'undefined') return DEFAULT_BIODATA_HEADER
  try {
    const raw = window.localStorage.getItem(BIODATA_HEADER_STORAGE_KEY)
    if (!raw) return DEFAULT_BIODATA_HEADER
    const parsed = JSON.parse(raw) as Partial<BiodataHeaderConfig>
    return {
      centerTitleTa: parsed.centerTitleTa?.trim() || DEFAULT_BIODATA_HEADER.centerTitleTa,
      deityInvocationTa:
        parsed.deityInvocationTa?.trim() || DEFAULT_BIODATA_HEADER.deityInvocationTa,
      regionTa: parsed.regionTa?.trim() || DEFAULT_BIODATA_HEADER.regionTa,
      contactNo: parsed.contactNo?.trim() || DEFAULT_BIODATA_HEADER.contactNo,
      feeNoteTa: parsed.feeNoteTa?.trim() || DEFAULT_BIODATA_HEADER.feeNoteTa,
      leftEmblemUrl: parsed.leftEmblemUrl || DEFAULT_BIODATA_HEADER.leftEmblemUrl,
      rightEmblemUrl: parsed.rightEmblemUrl || DEFAULT_BIODATA_HEADER.rightEmblemUrl,
      watermarkUrl: parsed.watermarkUrl || DEFAULT_BIODATA_HEADER.watermarkUrl,
    }
  } catch {
    return DEFAULT_BIODATA_HEADER
  }
}

export function saveBiodataHeader(config: BiodataHeaderConfig): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(BIODATA_HEADER_STORAGE_KEY, JSON.stringify(config))
  } catch {
    // Ignore quota errors
  }
}

export interface SouthIndianHouseMeta {
  index: number
  rasiTa: string
  gridRow: number
  gridCol: number
}

export const SOUTH_INDIAN_HOUSES: SouthIndianHouseMeta[] = [
  { index: 0, rasiTa: 'மீனம்', gridRow: 0, gridCol: 0 },
  { index: 1, rasiTa: 'மேஷம்', gridRow: 0, gridCol: 1 },
  { index: 2, rasiTa: 'ரிஷபம்', gridRow: 0, gridCol: 2 },
  { index: 3, rasiTa: 'மிதுனம்', gridRow: 0, gridCol: 3 },
  { index: 4, rasiTa: 'கடகம்', gridRow: 1, gridCol: 3 },
  { index: 5, rasiTa: 'சிம்மம்', gridRow: 2, gridCol: 3 },
  { index: 6, rasiTa: 'கன்னி', gridRow: 3, gridCol: 3 },
  { index: 7, rasiTa: 'துலாம்', gridRow: 3, gridCol: 2 },
  { index: 8, rasiTa: 'விருச்சிகம்', gridRow: 3, gridCol: 1 },
  { index: 9, rasiTa: 'தனுசு', gridRow: 3, gridCol: 0 },
  { index: 10, rasiTa: 'மகரம்', gridRow: 2, gridCol: 0 },
  { index: 11, rasiTa: 'கும்பம்', gridRow: 1, gridCol: 0 },
]

export function maskPhoneClient(rawPhone: string | null | undefined): string {
  if (!rawPhone || !rawPhone.trim()) return '**********'
  const digits = rawPhone.replace(/\D/g, '')
  const normalized =
    digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits
  if (normalized.length >= 10) {
    return `${normalized.slice(0, 5)}${'*'.repeat(normalized.length - 5)}`
  }
  if (normalized.length >= 6) {
    return `${normalized.slice(0, 4)}${'*'.repeat(normalized.length - 4)}`
  }
  if (normalized.length >= 3) {
    return `${normalized.slice(0, 2)}${'*'.repeat(Math.max(4, normalized.length - 2))}`
  }
  return '**********'
}

export function getDisplayPhone(profile: MatrimonyBiodataProfile): string {
  const canShow =
    profile.isPhoneVisible && profile.status === 'APPROVED' && profile.hasHoroscope
  return canShow
    ? profile.contactPhone
    : profile.maskedPhone || maskPhoneClient(profile.contactPhone)
}

export function formatTamilShortDate(raw: string | null | undefined): string {
  if (!raw || !raw.trim()) {
    const now = new Date()
    const dd = String(now.getDate()).padStart(2, '0')
    const mm = String(now.getMonth() + 1).padStart(2, '0')
    return `${dd}.${mm}.${now.getFullYear()}`
  }
  const trimmed = raw.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [yyyy, mm, dd] = trimmed.split('-')
    return `${dd}.${mm}.${yyyy}`
  }
  return trimmed
}

export function buildBiodataRows(
  profile: MatrimonyBiodataProfile,
): Array<{ label: string; value: string; isPhoneRow?: boolean }> {
  const rasiStar =
    profile.raasi || profile.nakshatram
      ? `${profile.raasi || '-'} / ${profile.nakshatram || '-'}`
      : '-'
  const locationText =
    profile.city && profile.city.trim() !== profile.district.trim()
      ? `${profile.city}, ${profile.district}`
      : profile.district || '-'

  return [
    {
      label: 'பெயர்',
      value:
        profile.nameTa && profile.nameEn && profile.nameTa !== profile.nameEn
          ? `${profile.nameTa} (${profile.nameEn})`
          : profile.nameTa || profile.nameEn || '-',
    },
    { label: 'குலம்', value: profile.kulam || '-' },
    { label: 'பிறந்த தேதி', value: formatTamilShortDate(profile.dob) },
    { label: 'பிறந்த நேரம்', value: profile.birthTime || '-' },
    { label: 'ராசி / நட்சத்திரம்', value: rasiStar },
    { label: 'லக்னம்', value: profile.lagnam || '-' },
    { label: 'உயரம்', value: profile.height || '-' },
    { label: 'குலதெய்வம்', value: profile.kuladeivam || '-' },
    { label: 'கல்வித் தகுதி', value: profile.education || '-' },
    { label: 'தொழில் / பதவி', value: profile.profession || '-' },
    { label: 'உடன் பிறந்தவர்கள்', value: profile.siblings || '-' },
    { label: 'மாத வருமானம்', value: profile.income || '-' },
    { label: 'தந்தை பெயர்', value: profile.fatherName || '-' },
    { label: 'தாயார் பெயர்', value: profile.motherName || '-' },
    { label: 'கைபேசி எண்', value: getDisplayPhone(profile), isPhoneRow: true },
    { label: 'இடம்', value: locationText },
  ]
}

function loadCanvasImage(src: string | null | undefined): Promise<HTMLImageElement | null> {
  if (!src || !src.trim()) return Promise.resolve(null)
  return new Promise((resolve) => {
    const img = new window.Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const clean = text.trim()
  if (!clean) return ['-']
  const words = clean.split(/\s+/)
  const lines: string[] = []
  let current = ''

  for (const word of words) {
    const test = current ? `${current} ${word}` : word
    if (ctx.measureText(test).width <= maxWidth) {
      current = test
    } else {
      if (current) {
        lines.push(current)
        current = word
      } else {
        let chunk = ''
        for (const ch of word) {
          if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
            lines.push(chunk)
            chunk = ch
          } else {
            chunk += ch
          }
        }
        current = chunk
      }
      if (lines.length >= maxLines) break
    }
  }
  if (current && lines.length < maxLines) lines.push(current)
  return lines.length > 0 ? lines.slice(0, maxLines) : ['-']
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight)
  const boxRatio = w / Math.max(1, h)
  let sx = 0
  let sy = 0
  let sw = img.naturalWidth
  let sh = img.naturalHeight
  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio
    sx = (img.naturalWidth - sw) / 2
  } else {
    sh = img.naturalWidth / boxRatio
    sy = (img.naturalHeight - sh) / 2
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h)
}

function drawContainImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  const ratio = Math.min(w / Math.max(1, img.naturalWidth), h / Math.max(1, img.naturalHeight))
  const dw = img.naturalWidth * ratio
  const dh = img.naturalHeight * ratio
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh)
}

function drawSouthIndianChartCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  title: string,
  houses: string[] | null,
  fontFamily: string,
): void {
  const cell = size / 4
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)'
  ctx.fillRect(x, y, size, size)
  ctx.strokeStyle = '#5B6AD0'
  ctx.lineWidth = 4
  ctx.strokeRect(x, y, size, size)

  ctx.strokeStyle = '#6B78D8'
  ctx.lineWidth = 2.5
  for (const house of SOUTH_INDIAN_HOUSES) {
    const cx = x + house.gridCol * cell
    const cy = y + house.gridRow * cell
    ctx.strokeRect(cx, cy, cell, cell)
    const content = (houses?.[house.index] || '').trim()
    if (content) {
      ctx.fillStyle = '#1E293B'
      ctx.font = `700 20px ${fontFamily}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const lines = wrapCanvasLines(ctx, content, cell - 14, 3)
      const lineHeight = 25
      const startY = cy + cell / 2 - ((lines.length - 1) * lineHeight) / 2
      lines.forEach((line, idx) => {
        ctx.fillText(line, cx + cell / 2, startY + idx * lineHeight)
      })
    }
  }

  ctx.strokeStyle = '#5B6AD0'
  ctx.lineWidth = 3
  ctx.strokeRect(x + cell, y + cell, cell * 2, cell * 2)
  ctx.fillStyle = '#14532D'
  ctx.font = `800 30px ${fontFamily}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(title, x + size / 2, y + size / 2)
}

export async function renderBiodataToCanvas(
  profile: MatrimonyBiodataProfile,
  header: BiodataHeaderConfig = DEFAULT_BIODATA_HEADER,
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts) {
    await document.fonts.ready
  }

  const WIDTH = 1588
  const HEIGHT = 2246
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context unavailable')

  const fontFamily = '"Noto Sans Tamil", "Latha", "Inter", system-ui, -apple-system, sans-serif'
  const defaultPhoto =
    profile.gender === 'FEMALE'
      ? '/images/realistic/bride_priyadarshini.jpg'
      : '/images/realistic/groom_karthikeyan.jpg'

  const [leftImg, rightImg, watermarkImg, photoImg] = await Promise.all([
    loadCanvasImage(header.leftEmblemUrl),
    loadCanvasImage(header.rightEmblemUrl),
    loadCanvasImage(header.watermarkUrl),
    loadCanvasImage(profile.photoUrl || defaultPhoto),
  ])

  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
  ctx.strokeStyle = '#E2E8F0'
  ctx.lineWidth = 3
  ctx.strokeRect(24, 24, WIDTH - 48, HEIGHT - 48)

  if (watermarkImg) {
    ctx.save()
    ctx.globalAlpha = 0.09
    ctx.filter = 'grayscale(100%)'
    drawContainImage(ctx, watermarkImg, 250, 340, 1088, 1180)
    ctx.restore()
  }

  if (leftImg) drawContainImage(ctx, leftImg, 54, 48, 220, 250)
  if (rightImg) drawContainImage(ctx, rightImg, WIDTH - 274, 48, 220, 250)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  ctx.font = `900 44px ${fontFamily}`
  ctx.lineWidth = 5
  ctx.strokeStyle = '#4A2C00'
  ctx.strokeText(header.centerTitleTa, WIDTH / 2, 92, 1000)
  ctx.fillStyle = '#EAB308'
  ctx.fillText(header.centerTitleTa, WIDTH / 2, 92, 1000)

  ctx.font = `800 38px ${fontFamily}`
  ctx.lineWidth = 4
  ctx.strokeStyle = '#2E0808'
  ctx.strokeText(header.deityInvocationTa, WIDTH / 2, 152, 960)
  ctx.fillStyle = '#B91C1C'
  ctx.fillText(header.deityInvocationTa, WIDTH / 2, 152, 960)

  ctx.font = `800 32px ${fontFamily}`
  ctx.lineWidth = 3
  ctx.strokeStyle = '#4A2C00'
  ctx.strokeText(header.regionTa, WIDTH / 2, 204, 800)
  ctx.fillStyle = '#D97706'
  ctx.fillText(header.regionTa, WIDTH / 2, 204, 800)

  const contactLabel = 'Contact No : '
  ctx.font = `800 32px ${fontFamily}`
  const labelW = ctx.measureText(contactLabel).width
  const numW = ctx.measureText(header.contactNo).width
  const startContactX = WIDTH / 2 - (labelW + numW) / 2
  ctx.textAlign = 'left'
  ctx.fillStyle = '#991B1B'
  ctx.fillText(contactLabel, startContactX, 258)
  ctx.fillStyle = '#111827'
  ctx.fillText(header.contactNo, startContactX + labelW, 258)

  ctx.textAlign = 'center'
  ctx.font = `800 28px ${fontFamily}`
  ctx.lineWidth = 3
  ctx.strokeStyle = '#0F172A'
  ctx.strokeText(header.feeNoteTa, WIDTH / 2, 314, 1020)
  ctx.fillStyle = '#0F766E'
  ctx.fillText(header.feeNoteTa, WIDTH / 2, 314, 1020)

  ctx.strokeStyle = '#CBD5E1'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(64, 352)
  ctx.lineTo(WIDTH - 64, 352)
  ctx.stroke()

  const metaY = 398
  ctx.textAlign = 'left'
  ctx.font = `800 25px ${fontFamily}`
  ctx.fillStyle = '#111827'
  ctx.fillText('பதிவு எண்', 78, metaY)
  ctx.fillText(':', 365, metaY)
  ctx.fillStyle = '#991B1B'
  ctx.fillText(profile.profileId || '-', 396, metaY)

  ctx.fillStyle = '#111827'
  ctx.fillText('தோஷம் :', 690, metaY)
  ctx.fillStyle = '#991B1B'
  ctx.fillText(profile.dosham || 'இல்லை', 815, metaY, 320)

  ctx.fillStyle = '#991B1B'
  ctx.fillText('தேதி :', 1180, metaY)
  ctx.fillStyle = '#111827'
  ctx.fillText(formatTamilShortDate(profile.horoscopeDate), 1280, metaY)

  const rows = buildBiodataRows(profile)
  const labelX = 78
  const colonX = 365
  const valueX = 396
  const photoX = 994
  const photoY = 474
  const photoW = 516
  const photoH = 684

  let currentY = 468
  const rowGap = 61

  for (const row of rows) {
    const inPhotoZone = currentY >= photoY - 24 && currentY <= photoY + photoH + 90
    const maxValWidth = inPhotoZone ? photoX - valueX - 28 : WIDTH - valueX - 78

    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    ctx.font = `800 24px ${fontFamily}`
    ctx.fillStyle = '#111827'
    ctx.fillText(row.label, labelX, currentY)
    ctx.fillText(':', colonX, currentY)

    ctx.font = `700 24px ${fontFamily}`
    const valueLines = wrapCanvasLines(ctx, row.value, maxValWidth, 2)

    if (row.isPhoneRow) {
      const unlocked =
        profile.isPhoneVisible && profile.status === 'APPROVED' && profile.hasHoroscope
      ctx.fillStyle = unlocked ? '#14532D' : '#991B1B'
      ctx.fillText(valueLines[0], valueX, currentY)
      const phoneW = ctx.measureText(valueLines[0]).width
      ctx.font = `700 18px ${fontFamily}`
      ctx.fillStyle = unlocked ? '#15803D' : '#B45309'
      ctx.fillText(
        unlocked ? ' ✓ அங்கீகரிக்கப்பட்டது' : ' (அங்கீகாரத்திற்கு பின் முழு எண்)',
        valueX + phoneW + 8,
        currentY + 4,
      )
      currentY += rowGap
    } else {
      ctx.fillStyle = '#991B1B'
      valueLines.forEach((line, idx) => {
        ctx.fillText(line, valueX, currentY + idx * 34)
      })
      currentY += valueLines.length > 1 ? rowGap + 24 : rowGap
    }
  }

  ctx.save()
  ctx.fillStyle = '#F8FAFC'
  ctx.fillRect(photoX, photoY, photoW, photoH)
  if (photoImg) drawCoverImage(ctx, photoImg, photoX, photoY, photoW, photoH)
  ctx.strokeStyle = '#CBD5E1'
  ctx.lineWidth = 4
  ctx.strokeRect(photoX, photoY, photoW, photoH)
  ctx.restore()

  const stampY = photoY + photoH + 22
  const isApprovedUnlocked =
    profile.status === 'APPROVED' && profile.hasHoroscope && profile.isPhoneVisible
  ctx.fillStyle = isApprovedUnlocked ? '#DCFCE7' : '#FEF9C3'
  ctx.strokeStyle = isApprovedUnlocked ? '#15803D' : '#CA8A04'
  ctx.lineWidth = 2.5
  ctx.fillRect(photoX, stampY, photoW, 56)
  ctx.strokeRect(photoX, stampY, photoW, 56)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `800 20px ${fontFamily}`
  ctx.fillStyle = isApprovedUnlocked ? '#14532D' : '#854D0E'
  ctx.fillText(
    isApprovedUnlocked
      ? '✓ நிர்வாகம் அங்கீகரித்த ஜாதகம் (Verified)'
      : '⏳ சரிபார்ப்பில் • அங்கீகாரத்திற்கு பின் போன் எண்',
    photoX + photoW / 2,
    stampY + 28,
    photoW - 16,
  )

  const chartSize = 440
  const chartY = Math.min(Math.max(currentY + 34, 1656), HEIGHT - chartSize - 110)
  drawSouthIndianChartCanvas(ctx, 110, chartY, chartSize, 'ராசி', profile.rasiChart, fontFamily)
  drawSouthIndianChartCanvas(
    ctx,
    WIDTH - 110 - chartSize,
    chartY,
    chartSize,
    'நவாம்சம்',
    profile.navamsamChart,
    fontFamily,
  )

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `600 18px ${fontFamily}`
  ctx.fillStyle = '#64748B'
  ctx.fillText(
    `${header.centerTitleTa}  •  ${header.contactNo}  •  www.kurumbar.org`,
    WIDTH / 2,
    HEIGHT - 56,
  )

  return canvas
}

export async function downloadBiodataPng(
  profile: MatrimonyBiodataProfile,
  header: BiodataHeaderConfig = DEFAULT_BIODATA_HEADER,
): Promise<void> {
  const canvas = await renderBiodataToCanvas(profile, header)
  const dataUrl = canvas.toDataURL('image/png', 1.0)
  const link = document.createElement('a')
  const safeId = (profile.profileId || 'biodata').replace(/[^a-zA-Z0-9_-]/g, '_')
  link.download = `${safeId}_A4_Biodata.png`
  link.href = dataUrl
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

export async function printBiodataA4(
  profile: MatrimonyBiodataProfile,
  header: BiodataHeaderConfig = DEFAULT_BIODATA_HEADER,
): Promise<void> {
  const canvas = await renderBiodataToCanvas(profile, header)
  const imgDataUrl = canvas.toDataURL('image/png', 1.0)
  const iframe = document.createElement('iframe')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  document.body.appendChild(iframe)

  const doc = iframe.contentWindow?.document
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe)
    window.print()
    return
  }

  doc.open()
  doc.write(`<!doctype html>
<html lang="ta">
  <head>
    <meta charset="utf-8" />
    <title>${profile.profileId} - A4 Biodata</title>
    <style>
      @page { size: A4 portrait; margin: 0; }
      html, body { margin: 0; padding: 0; width: 210mm; height: 297mm; background: #fff; display: flex; align-items: center; justify-content: center; overflow: hidden; }
      img { width: 210mm; height: 297mm; object-fit: contain; display: block; }
    </style>
  </head>
  <body><img src="${imgDataUrl}" alt="${profile.profileId} Biodata" /></body>
</html>`)
  doc.close()

  const cleanup = () => {
    setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe)
    }, 1000)
  }
  iframe.contentWindow.onafterprint = cleanup
  setTimeout(() => {
    iframe.contentWindow?.focus()
    iframe.contentWindow?.print()
    setTimeout(cleanup, 15000)
  }, 300)
}

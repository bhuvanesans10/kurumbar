import type { MatrimonyBiodataProfile } from './matrimonyBiodata'

const TOKEN_STORAGE_KEY = 'kurumbar_admin_jwt'

export function getApiBaseUrl(): string {
  const configured = (import.meta.env.VITE_API_URL as string | undefined)?.trim()
  if (configured) {
    return configured.replace(/\/+$/, '')
  }
  if (typeof window !== 'undefined') {
    const host = window.location.hostname
    if (host !== 'localhost' && host !== '127.0.0.1') {
      return 'https://kurumbar-api.vercel.app/api'
    }
  }
  return 'http://localhost:3005/api'
}

export function getStoredAdminToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setStoredAdminToken(token: string | null): void {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token)
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    // Ignore storage quota / sandbox restrictions
  }
}

export class AdminUnauthorizedError extends Error {
  constructor(message = 'Session expired. Please sign in again.') {
    super(message)
    this.name = 'AdminUnauthorizedError'
  }
}

import {
  decryptEnvelope,
  encryptPayload,
  isEncryptedEnvelope,
} from './secureTransport'

export interface AdminUserInfo {
  id: string
  email: string
  name: string
  role: 'SUPER_ADMIN' | 'MODERATOR'
}

export interface AdminLoginResponse {
  accessToken: string
  expiresInSeconds: number
  admin: AdminUserInfo
}

export interface DashboardStatsResponse {
  members: { total: number; pending: number; approved: number }
  matrimony: { total: number; pending: number; approved: number }
  market: { total: number; active: number }
  jobs: { total: number; active: number }
  news: { total: number; published: number }
  contact: { total: number; open: number }
}

export interface ApiMemberRecord {
  id: string
  membershipId: string
  nameTa: string
  nameEn: string
  gender: 'MALE' | 'FEMALE' | 'OTHER'
  mobile: string
  district: string
  constituency?: string | null
  kulam: string
  kuladeivam?: string | null
  aadhaarMasked?: string | null
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  photoUrl?: string | null
  createdAt: string
}

export interface ApiMarketRecord {
  id: string
  titleTa: string
  titleEn: string
  category: string
  price: number
  unit?: string | null
  sellerName: string
  sellerPhone: string
  sellerDistrict: string
  location?: string | null
  isVerified: boolean
  status: 'ACTIVE' | 'SOLD' | 'ARCHIVED'
  createdAt: string
}

export interface ApiJobRecord {
  id: string
  titleTa: string
  titleEn: string
  company: string
  location: string
  district: string
  jobType: string
  salaryRange?: string | null
  experience?: string | null
  contactPhone?: string | null
  contactEmail?: string | null
  status: 'ACTIVE' | 'CLOSED'
  createdAt: string
}

export interface ApiNewsRecord {
  id: string
  titleTa: string
  titleEn?: string | null
  category: 'FESTIVAL' | 'SCHOLARSHIP' | 'MEETING' | 'WELFARE' | 'GENERAL'
  summaryTa: string
  summaryEn?: string | null
  content?: string | null
  imageUrl?: string | null
  eventDate?: string | null
  eventLocation?: string | null
  isPublished: boolean
  createdAt: string
}

export interface ApiContactEnquiryRecord {
  id: string
  name: string
  mobile: string
  district: string
  subject: string
  message: string
  status: 'NEW' | 'IN_PROGRESS' | 'RESOLVED'
  createdAt: string
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  requireAuth = true,
): Promise<T> {
  const token = getStoredAdminToken()
  const headers = new Headers(options.headers)
  const hasSubtle = typeof crypto !== 'undefined' && Boolean(crypto.subtle)
  let body = options.body

  if (hasSubtle) {
    headers.set('X-Encrypt-Response', '1')
    if (typeof body === 'string' && body.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(body) as unknown
        const envelope = await encryptPayload(parsed)
        body = JSON.stringify(envelope)
        headers.set('X-Encrypt-Payload', '1')
        headers.set('Content-Type', 'application/json')
      } catch {
        // Keep original body if not valid JSON
      }
    }
  }

  if (!headers.has('Content-Type') && body) {
    headers.set('Content-Type', 'application/json')
  }
  if (requireAuth && token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    ...options,
    headers,
    body,
  })

  const parseBody = async (): Promise<unknown> => {
    const raw = (await res.json()) as unknown
    if (isEncryptedEnvelope(raw)) {
      return decryptEnvelope(raw)
    }
    return raw
  }

  if (res.status === 401) {
    if (requireAuth) {
      setStoredAdminToken(null)
    }
    const errBody = (await parseBody().catch(() => ({}))) as { message?: string | string[] }
    const msg = Array.isArray(errBody.message)
      ? errBody.message.join(', ')
      : errBody.message || 'Authentication failed. Please sign in again.'
    throw new AdminUnauthorizedError(msg)
  }

  if (!res.ok) {
    const errBody = (await parseBody().catch(() => ({}))) as { message?: string | string[] }
    const msg = Array.isArray(errBody.message)
      ? errBody.message.join(', ')
      : errBody.message || `Request failed with HTTP ${res.status}`
    throw new Error(msg)
  }

  return (await parseBody()) as T
}

export async function loginAdmin(
  email: string,
  password: string,
): Promise<AdminLoginResponse> {
  const result = await apiRequest<AdminLoginResponse>(
    '/auth/admin/login',
    {
      method: 'POST',
      body: JSON.stringify({ email: email.trim(), password }),
    },
    false,
  )
  setStoredAdminToken(result.accessToken)
  return result
}

export async function fetchCurrentAdmin(): Promise<{ type: string; user: AdminUserInfo }> {
  return apiRequest<{ type: string; user: AdminUserInfo }>('/auth/me')
}

export async function fetchDashboardStats(): Promise<DashboardStatsResponse> {
  const raw = await apiRequest<
    Partial<DashboardStatsResponse> & {
      totalMembers?: number
      pendingMembers?: number
      approvedMembers?: number
      totalMatrimony?: number
      pendingMatrimony?: number
      approvedMatrimony?: number
      activeMarketProducts?: number
      totalMarketProducts?: number
      activeJobs?: number
      totalJobs?: number
      publishedNews?: number
      totalNews?: number
      newEnquiries?: number
      totalEnquiries?: number
    }
  >('/stats')

  return {
    members: {
      total: raw.members?.total ?? raw.totalMembers ?? 0,
      pending: raw.members?.pending ?? raw.pendingMembers ?? 0,
      approved: raw.members?.approved ?? raw.approvedMembers ?? 0,
    },
    matrimony: {
      total: raw.matrimony?.total ?? raw.totalMatrimony ?? 0,
      pending: raw.matrimony?.pending ?? raw.pendingMatrimony ?? 0,
      approved: raw.matrimony?.approved ?? raw.approvedMatrimony ?? 0,
    },
    market: {
      total: raw.market?.total ?? raw.totalMarketProducts ?? raw.activeMarketProducts ?? 0,
      active: raw.market?.active ?? raw.activeMarketProducts ?? 0,
    },
    jobs: {
      total: raw.jobs?.total ?? raw.totalJobs ?? raw.activeJobs ?? 0,
      active: raw.jobs?.active ?? raw.activeJobs ?? 0,
    },
    news: {
      total: raw.news?.total ?? raw.totalNews ?? raw.publishedNews ?? 0,
      published: raw.news?.published ?? raw.publishedNews ?? 0,
    },
    contact: {
      total: raw.contact?.total ?? raw.totalEnquiries ?? raw.newEnquiries ?? 0,
      open: raw.contact?.open ?? raw.newEnquiries ?? 0,
    },
  }
}

export async function fetchMembers(): Promise<PaginatedResponse<ApiMemberRecord>> {
  return apiRequest<PaginatedResponse<ApiMemberRecord>>('/members?limit=100')
}

export async function updateMemberStatus(
  id: string,
  status: 'APPROVED' | 'REJECTED',
): Promise<ApiMemberRecord> {
  return apiRequest<ApiMemberRecord>(`/members/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

export async function deleteMember(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(`/members/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function fetchMatrimonyAll(): Promise<PaginatedResponse<MatrimonyBiodataProfile>> {
  return apiRequest<PaginatedResponse<MatrimonyBiodataProfile>>(
    '/matrimony?includeAll=true&limit=100',
  )
}

export async function fetchMatrimonyDetail(id: string): Promise<MatrimonyBiodataProfile> {
  return apiRequest<MatrimonyBiodataProfile>(`/matrimony/${encodeURIComponent(id)}`)
}

export async function updateMatrimonyStatus(
  id: string,
  status: 'APPROVED' | 'REJECTED',
): Promise<MatrimonyBiodataProfile> {
  return apiRequest<MatrimonyBiodataProfile>(`/matrimony/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

export async function deleteMatrimony(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(`/matrimony/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function fetchMarketAll(): Promise<PaginatedResponse<ApiMarketRecord>> {
  return apiRequest<PaginatedResponse<ApiMarketRecord>>('/market?includeAll=true&limit=100')
}

export async function updateMarketStatus(
  id: string,
  status: 'ACTIVE' | 'SOLD' | 'ARCHIVED',
): Promise<ApiMarketRecord> {
  return apiRequest<ApiMarketRecord>(`/market/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

export async function deleteMarket(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(`/market/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function fetchJobsAll(): Promise<PaginatedResponse<ApiJobRecord>> {
  return apiRequest<PaginatedResponse<ApiJobRecord>>('/jobs?includeAll=true&limit=100')
}

export async function updateJobStatus(
  id: string,
  status: 'ACTIVE' | 'CLOSED',
): Promise<ApiJobRecord> {
  return apiRequest<ApiJobRecord>(`/jobs/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

export async function deleteJob(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(`/jobs/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function fetchNewsAll(): Promise<PaginatedResponse<ApiNewsRecord>> {
  return apiRequest<PaginatedResponse<ApiNewsRecord>>('/news?includeAll=true&limit=100')
}

export async function createNews(payload: {
  titleTa: string
  titleEn?: string
  category: ApiNewsRecord['category']
  summaryTa: string
  summaryEn?: string
  content?: string
  eventDate?: string
  eventLocation?: string
  isPublished?: boolean
}): Promise<ApiNewsRecord> {
  return apiRequest<ApiNewsRecord>('/news', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateNews(
  id: string,
  payload: Partial<{
    titleTa: string
    titleEn: string
    category: ApiNewsRecord['category']
    summaryTa: string
    summaryEn: string
    content: string
    eventDate: string
    eventLocation: string
    isPublished: boolean
  }>,
): Promise<ApiNewsRecord> {
  return apiRequest<ApiNewsRecord>(`/news/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export async function deleteNews(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(`/news/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function fetchContactEnquiries(): Promise<
  PaginatedResponse<ApiContactEnquiryRecord>
> {
  return apiRequest<PaginatedResponse<ApiContactEnquiryRecord>>('/contact?limit=100')
}

export async function updateEnquiryStatus(
  id: string,
  status: 'NEW' | 'IN_PROGRESS' | 'RESOLVED',
): Promise<ApiContactEnquiryRecord> {
  return apiRequest<ApiContactEnquiryRecord>(`/contact/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

export interface ApiShopAdRecord {
  id: string
  shopName: string
  businessType: string
  businessDescription: string
  shopLocation: string
  shopAddress: string
  mobileNumber: string
  websiteUrl?: string | null
  photos: string[]
  status: 'ACTIVE' | 'PAUSED' | 'ARCHIVED'
  createdAt: string
  updatedAt: string
}

export interface ShopAdPayload {
  shopName: string
  businessType: string
  businessDescription: string
  shopLocation: string
  shopAddress: string
  mobileNumber: string
  websiteUrl?: string
  photos?: string[]
  status?: 'ACTIVE' | 'PAUSED' | 'ARCHIVED'
}

export async function fetchAdsAll(): Promise<ApiShopAdRecord[]> {
  return apiRequest<ApiShopAdRecord[]>('/ads/admin/all')
}

export async function createAd(payload: ShopAdPayload): Promise<ApiShopAdRecord> {
  return apiRequest<ApiShopAdRecord>('/ads', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateAd(
  id: string,
  payload: Partial<ShopAdPayload>,
): Promise<ApiShopAdRecord> {
  return apiRequest<ApiShopAdRecord>(`/ads/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export async function deleteAd(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(`/ads/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function setupOrResetAdminPassword(payload: {
  email: string
  name?: string
  newPassword: string
  setupKey?: string
}): Promise<{ success: boolean; message: string; admin: AdminUserInfo }> {
  return apiRequest<{ success: boolean; message: string; admin: AdminUserInfo }>(
    '/auth/admin/setup-password',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    false,
  )
}

export async function changeAdminPassword(payload: {
  email: string
  currentPassword: string
  newPassword: string
}): Promise<{ success: boolean; message: string }> {
  return apiRequest<{ success: boolean; message: string }>(
    '/auth/admin/change-password',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    false,
  )
}

export interface ApiAdminUserSummary {
  id: string
  email: string
  name: string
  role: 'SUPER_ADMIN' | 'MODERATOR'
  isActive: boolean
  lastLoginAt?: string | null
  createdAt: string
}

export async function fetchAdminUsers(): Promise<ApiAdminUserSummary[]> {
  return apiRequest<ApiAdminUserSummary[]>('/auth/admin/users')
}

export async function createAdminUser(payload: {
  email: string
  name: string
  password: string
  role: 'SUPER_ADMIN' | 'MODERATOR'
}): Promise<ApiAdminUserSummary> {
  return apiRequest<ApiAdminUserSummary>('/auth/admin/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateMember(
  id: string,
  payload: Partial<{
    nameTa: string
    nameEn: string
    district: string
    constituency: string
    address: string
    pincode: string
    kulam: string
    kuladeivam: string
    education: string
    jobTitle: string
    bloodGroup: string
    fatherName: string
  }>,
): Promise<ApiMemberRecord> {
  return apiRequest<ApiMemberRecord>(`/members/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export async function updateMatrimony(
  id: string,
  payload: Partial<
    Pick<
      MatrimonyBiodataProfile,
      | 'nameTa'
      | 'nameEn'
      | 'age'
      | 'height'
      | 'education'
      | 'profession'
      | 'income'
      | 'kulam'
      | 'subKulam'
      | 'kuladeivam'
      | 'raasi'
      | 'nakshatram'
      | 'district'
      | 'city'
      | 'expectations'
    >
  >,
): Promise<MatrimonyBiodataProfile> {
  return apiRequest<MatrimonyBiodataProfile>(`/matrimony/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export async function updateMarket(
  id: string,
  payload: Partial<{
    titleTa: string
    titleEn: string
    category: string
    price: number
    unit: string
    sellerName: string
    sellerPhone: string
    sellerDistrict: string
    location: string
    descriptionTa: string
    descriptionEn: string
  }>,
): Promise<ApiMarketRecord> {
  return apiRequest<ApiMarketRecord>(`/market/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export async function updateJob(
  id: string,
  payload: Partial<{
    titleTa: string
    titleEn: string
    company: string
    location: string
    district: string
    jobType: string
    salaryRange: string
    experience: string
    contactPhone: string
    contactEmail: string
    description: string
  }>,
): Promise<ApiJobRecord> {
  return apiRequest<ApiJobRecord>(`/jobs/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export async function deleteContactEnquiry(
  id: string,
): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(`/contact/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export interface ApiSiteSettings {
  id: string
  helplinePhone: string
  whatsappNumber: string
  contactEmail: string
  supportEmail: string
  officeAddressTa: string
  officeAddressEn: string
  heroTitleTa: string
  heroTitleEn: string
  heroSubtitleTa: string
  heroSubtitleEn: string
  aboutTitleTa: string
  aboutTitleEn: string
  aboutBodyTa: string
  aboutBodyEn: string
  aboutImageUrl: string
  updatedAt?: string
}

export async function fetchSiteSettings(): Promise<ApiSiteSettings> {
  return apiRequest<ApiSiteSettings>('/site-settings', {}, false)
}

export async function updateSiteSettings(
  payload: Partial<Omit<ApiSiteSettings, 'id' | 'updatedAt'>>,
): Promise<ApiSiteSettings> {
  return apiRequest<ApiSiteSettings>('/site-settings', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export interface ApiGalleryPhoto {
  id: string
  titleTa: string
  titleEn?: string | null
  category: string
  imageUrl: string
  sortOrder: number
  isPublished: boolean
  createdAt: string
  updatedAt: string
}

export async function fetchGalleryAll(): Promise<ApiGalleryPhoto[]> {
  return apiRequest<ApiGalleryPhoto[]>('/gallery/admin/all')
}

export async function createGalleryPhoto(payload: {
  titleTa: string
  titleEn?: string
  category?: string
  imageUrl: string
  sortOrder?: number
  isPublished?: boolean
}): Promise<ApiGalleryPhoto> {
  return apiRequest<ApiGalleryPhoto>('/gallery', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateGalleryPhoto(
  id: string,
  payload: Partial<{
    titleTa: string
    titleEn: string
    category: string
    imageUrl: string
    sortOrder: number
    isPublished: boolean
  }>,
): Promise<ApiGalleryPhoto> {
  return apiRequest<ApiGalleryPhoto>(`/gallery/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export async function deleteGalleryPhoto(
  id: string,
): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(`/gallery/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

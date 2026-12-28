import React, { useCallback, useEffect, useState } from 'react'
import {
  ShieldCheck,
  Users,
  Heart,
  Store,
  Bell,
  Briefcase,
  MessageSquare,
  LogOut,
  CheckCircle,
  XCircle,
  Search,
  Eye,
  EyeOff,
  Mail,
  UserCheck,
  AlertTriangle,
  Award,
  Lock,
  FileText,
  PhoneCall,
  Calendar,
  X,
  Trash2,
  RefreshCw,
  PlusCircle,
  Check,
  Clock,
  Archive,
  MapPin,
  Megaphone,
  KeyRound,
  Pencil,
  Image as ImageIcon,
  Settings,
} from 'lucide-react'
import ShopAdsAdminTab from './components/ShopAdsAdminTab'
import GalleryAdminTab from './components/GalleryAdminTab'
import SiteSettingsAdminTab from './components/SiteSettingsAdminTab'
import AdminAccountModal from './components/AdminAccountModal'
import {
  formatTamilShortDate,
  getDisplayPhone,
  type MatrimonyBiodataProfile,
} from './lib/matrimonyBiodata'
import MatrimonyBiodataSheet from './components/MatrimonyBiodataSheet'
import {
  AdminUnauthorizedError,
  changeAdminPassword,
  createAd,
  createNews,
  deleteAd,
  deleteContactEnquiry,
  deleteJob,
  deleteMarket,
  deleteMatrimony,
  deleteMember,
  deleteNews,
  fetchAdsAll,
  fetchContactEnquiries,
  fetchCurrentAdmin,
  fetchDashboardStats,
  fetchGalleryAll,
  fetchJobsAll,
  fetchMarketAll,
  fetchMatrimonyAll,
  fetchMatrimonyDetail,
  fetchMembers,
  fetchNewsAll,
  fetchSiteSettings,
  getStoredAdminToken,
  loginAdmin,
  setStoredAdminToken,
  setupOrResetAdminPassword,
  updateAd,
  updateEnquiryStatus,
  updateJobStatus,
  updateMarketStatus,
  updateMatrimonyStatus,
  updateMemberStatus,
  updateNews,
  type AdminUserInfo,
  type ApiContactEnquiryRecord,
  type ApiGalleryPhoto,
  type ApiJobRecord,
  type ApiMarketRecord,
  type ApiMemberRecord,
  type ApiNewsRecord,
  type ApiShopAdRecord,
  type ApiSiteSettings,
  type DashboardStatsResponse,
  type ShopAdPayload,
} from './lib/adminApi'

export const TN_ADMIN_DISTRICTS = [
  'அரியலூர் (Ariyalur)',
  'செங்கல்பட்டு (Chengalpattu)',
  'சென்னை (Chennai)',
  'கோயம்புத்தூர் (Coimbatore)',
  'கடலூர் (Cuddalore)',
  'தருமபுரி (Dharmapuri)',
  'திண்டுக்கல் (Dindigul)',
  'ஈரோடு (Erode)',
  'கள்ளக்குறிச்சி (Kallakurichi)',
  'காஞ்சிபுரம் (Kanchipuram)',
  'கன்னியாகுமரி (Kanyakumari)',
  'கரூர் (Karur)',
  'கிருஷ்ணகிரி (Krishnagiri)',
  'மதுரை (Madurai)',
  'மயிலாடுதுறை (Mayiladuthurai)',
  'நாகப்பட்டினம் (Nagapattinam)',
  'நாமக்கல் (Namakkal)',
  'நீலகிரி (Nilgiris)',
  'பெரம்பலூர் (Perambalur)',
  'புதுக்கோட்டை (Pudukkottai)',
  'இராமநாதபுரம் (Ramanathapuram)',
  'ராணிப்பேட்டை (Ranipet)',
  'சேலம் (Salem)',
  'சிவகங்கை (Sivaganga)',
  'தென்காசி (Tenkasi)',
  'தஞ்சாவூர் (Thanjavur)',
  'தேனி (Theni)',
  'தூத்துக்குடி (Thoothukudi)',
  'திருச்சிராப்பள்ளி (Tiruchirappalli)',
  'திருநெல்வேலி (Tirunelveli)',
  'திருப்பத்தூர் (Tirupathur)',
  'திருப்பூர் (Tiruppur)',
  'திருவள்ளூர் (Tiruvallur)',
  'திருவண்ணாமலை (Tiruvannamalai)',
  'திருவாரூர் (Tiruvarur)',
  'வேலூர் (Vellore)',
  'விழுப்புரம் (Viluppuram)',
  'விருதுநகர் (Virudhunagar)',
  'இதர மாவட்டம் (Other)',
]

const MARKET_CATEGORY_LABELS: Record<string, string> = {
  LIVESTOCK: 'கால்நடை (Livestock)',
  WOOL_RUGS: 'கைத்தறி கம்பளி (Wool Rugs)',
  HONEY: 'மலைத்தேன் (Forest Honey)',
  MILLETS: 'சிறுதானியம் (Millets)',
  HERBAL: 'மூலிகை (Herbal)',
  HANDICRAFT: 'கைவினை (Handicraft)',
  OTHER: 'இதர பொருட்கள் (Other)',
}

const JOB_TYPE_LABELS: Record<string, string> = {
  FULL_TIME: 'முழுநேரம் (Full-Time)',
  PART_TIME: 'பகுதிநேரம் (Part-Time)',
  GOVERNMENT: 'அரசுப் பணி (Government)',
  APPRENTICESHIP: 'பயிற்சி (Apprenticeship)',
  CONTRACT: 'ஒப்பந்தம் (Contract)',
}

const NEWS_CATEGORY_LABELS: Record<ApiNewsRecord['category'], string> = {
  FESTIVAL: 'கோவில் திருவிழா (Festival)',
  SCHOLARSHIP: 'கல்வி உதவித்தொகை (Scholarship)',
  MEETING: 'சமுதாய மாநாடு (Meeting)',
  WELFARE: 'நலத்திட்டம் (Welfare)',
  GENERAL: 'பொது அறிவிப்பு (General)',
}

type AdminTab =
  | 'members'
  | 'matrimony'
  | 'marketplace'
  | 'ads'
  | 'jobs'
  | 'broadcast'
  | 'gallery'
  | 'settings'
  | 'contact'

export default function App() {
  // Authentication State
  const [isCheckingSession, setIsCheckingSession] = useState<boolean>(true)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false)
  const [adminUser, setAdminUser] = useState<AdminUserInfo | null>(null)

  // Login Form State
  const [authMode, setAuthMode] = useState<'signin' | 'change' | 'setup'>('signin')
  const [email, setEmail] = useState<string>('')
  const [password, setPassword] = useState<string>('')
  const [newPassword, setNewPassword] = useState<string>('')
  const [confirmPassword, setConfirmPassword] = useState<string>('')
  const [setupKey, setSetupKey] = useState<string>('')
  const [adminName, setAdminName] = useState<string>('')
  const [showPassword, setShowPassword] = useState<boolean>(false)
  const [loginError, setLoginError] = useState<string>('')
  const [loginSuccess, setLoginSuccess] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [showAccountModal, setShowAccountModal] = useState<boolean>(false)

  // Dashboard Data State
  const [activeTab, setActiveTab] = useState<AdminTab>('members')
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false)
  const [loadError, setLoadError] = useState<string>('')
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null)

  const [members, setMembers] = useState<ApiMemberRecord[]>([])
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [districtFilter, setDistrictFilter] = useState<string>('ALL')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL')
  const [selectedMember, setSelectedMember] = useState<ApiMemberRecord | null>(null)

  const [matrimonyList, setMatrimonyList] = useState<MatrimonyBiodataProfile[]>([])
  const [matrimonyStatusFilter, setMatrimonyStatusFilter] = useState<
    'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'
  >('ALL')
  const [selectedMatrimony, setSelectedMatrimony] = useState<MatrimonyBiodataProfile | null>(null)
  const [loadingMatrimonyDetail, setLoadingMatrimonyDetail] = useState<boolean>(false)
  const [busyActionId, setBusyActionId] = useState<string | null>(null)

  const [marketList, setMarketList] = useState<ApiMarketRecord[]>([])
  const [adsList, setAdsList] = useState<ApiShopAdRecord[]>([])
  const [jobsList, setJobsList] = useState<ApiJobRecord[]>([])
  const [newsList, setNewsList] = useState<ApiNewsRecord[]>([])
  const [enquiriesList, setEnquiriesList] = useState<ApiContactEnquiryRecord[]>([])
  const [galleryPhotos, setGalleryPhotos] = useState<ApiGalleryPhoto[]>([])
  const [siteSettings, setSiteSettings] = useState<ApiSiteSettings | null>(null)

  // Create / Edit News Form State
  const [showNewsForm, setShowNewsForm] = useState<boolean>(false)
  const [editingNewsId, setEditingNewsId] = useState<string | null>(null)
  const [newsForm, setNewsForm] = useState<{
    titleTa: string
    titleEn: string
    category: ApiNewsRecord['category']
    summaryTa: string
    summaryEn: string
    content: string
    eventDate: string
    eventLocation: string
  }>({
    titleTa: '',
    titleEn: '',
    category: 'GENERAL',
    summaryTa: '',
    summaryEn: '',
    content: '',
    eventDate: '',
    eventLocation: '',
  })

  // Toast Notification
  const [toast, setToast] = useState<{ message: string; isError?: boolean } | null>(null)

  const showToast = useCallback((message: string, isError = false) => {
    setToast({ message, isError })
    window.setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current))
    }, 4500)
  }, [])

  const handleSignOut = useCallback(
    (reason?: string) => {
      setStoredAdminToken(null)
      setIsAuthenticated(false)
      setAdminUser(null)
      setStats(null)
      setMembers([])
      setMatrimonyList([])
      setMarketList([])
      setAdsList([])
      setJobsList([])
      setNewsList([])
      setEnquiriesList([])
      setGalleryPhotos([])
      setSiteSettings(null)
      if (reason) {
        showToast(reason, true)
      }
    },
    [showToast],
  )

  const loadAllDashboardData = useCallback(async () => {
    setIsRefreshing(true)
    setLoadError('')
    try {
      const [
        statsRes,
        membersRes,
        matrimonyRes,
        marketRes,
        adsRes,
        jobsRes,
        newsRes,
        contactRes,
        galleryRes,
        settingsRes,
      ] = await Promise.all([
        fetchDashboardStats(),
        fetchMembers(),
        fetchMatrimonyAll(),
        fetchMarketAll(),
        fetchAdsAll(),
        fetchJobsAll(),
        fetchNewsAll(),
        fetchContactEnquiries(),
        fetchGalleryAll(),
        fetchSiteSettings(),
      ])
      setStats(statsRes)
      setMembers(Array.isArray(membersRes?.items) ? membersRes.items : [])
      setMatrimonyList(Array.isArray(matrimonyRes?.items) ? matrimonyRes.items : [])
      setMarketList(Array.isArray(marketRes?.items) ? marketRes.items : [])
      setAdsList(Array.isArray(adsRes) ? adsRes : [])
      setJobsList(Array.isArray(jobsRes?.items) ? jobsRes.items : [])
      setNewsList(Array.isArray(newsRes?.items) ? newsRes.items : [])
      setEnquiriesList(Array.isArray(contactRes?.items) ? contactRes.items : [])
      setGalleryPhotos(Array.isArray(galleryRes) ? galleryRes : [])
      setSiteSettings(settingsRes ?? null)
    } catch (err) {
      if (err instanceof AdminUnauthorizedError) {
        handleSignOut('அமர்வு காலாவதியானது. மீண்டும் உள்நுழையவும் (Session expired).')
      } else {
        setLoadError(
          err instanceof Error
            ? err.message
            : 'தரவுகளைப் பெற முடியவில்லை (Failed to load dashboard data).',
        )
      }
    } finally {
      setIsRefreshing(false)
    }
  }, [handleSignOut])

  // Validate existing sessionStorage JWT on mount
  useEffect(() => {
    const restoreSession = async () => {
      const token = getStoredAdminToken()
      if (!token) {
        setIsCheckingSession(false)
        return
      }
      try {
        const res = await fetchCurrentAdmin()
        if (res.type === 'ADMIN' && res.user) {
          setAdminUser(res.user)
          setIsAuthenticated(true)
        } else {
          setStoredAdminToken(null)
        }
      } catch {
        setStoredAdminToken(null)
      } finally {
        setIsCheckingSession(false)
      }
    }
    void restoreSession()
  }, [])

  // Fetch all dashboard data whenever authenticated
  useEffect(() => {
    if (isAuthenticated) {
      void loadAllDashboardData()
    }
  }, [isAuthenticated, loadAllDashboardData])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError('')

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setLoginError('சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும் (Please enter a valid admin email)')
      return
    }
    if (!password || password.length < 8) {
      setLoginError('கடவுச்சொல் குறைந்தது 8 எழுத்துக்கள் இருக்க வேண்டும் (Password must be at least 8 characters)')
      return
    }

    setIsSubmitting(true)
    try {
      const result = await loginAdmin(trimmedEmail, password)
      setAdminUser(result.admin)
      setIsAuthenticated(true)
      setPassword('')
      showToast('நிர்வாக பலகையில் வெற்றிகரமாக உள்நுழைந்துள்ளீர்கள்!')
    } catch (err) {
      setLoginError(
        err instanceof Error
          ? err.message
          : 'உள்நுழைவு தோல்வியடைந்தது (Authentication failed).',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const runMutation = async (
    actionKey: string,
    fn: () => Promise<void>,
    successMsg: string,
  ) => {
    setBusyActionId(actionKey)
    try {
      await fn()
      showToast(successMsg)
      const latestStats = await fetchDashboardStats().catch(() => null)
      if (latestStats) setStats(latestStats)
    } catch (err) {
      if (err instanceof AdminUnauthorizedError) {
        handleSignOut('அமர்வு காலாவதியானது. மீண்டும் உள்நுழையவும்.')
      } else {
        showToast(
          err instanceof Error ? err.message : 'செயல்பாடு தோல்வியடைந்தது (Action failed).',
          true,
        )
      }
    } finally {
      setBusyActionId(null)
    }
  }

  const handleMemberStatus = (member: ApiMemberRecord, status: 'APPROVED' | 'REJECTED') => {
    void runMutation(
      member.id,
      async () => {
        const updated = await updateMemberStatus(member.id, status)
        setMembers((prev) => prev.map((m) => (m.id === member.id ? updated : m)))
        if (selectedMember?.id === member.id) {
          setSelectedMember(updated)
        }
      },
      status === 'APPROVED'
        ? `உறுப்பினர் ${member.membershipId} அங்கீகரிக்கப்பட்டது!`
        : `உறுப்பினர் ${member.membershipId} நிராகரிக்கப்பட்டது.`,
    )
  }

  const handleMemberDelete = (member: ApiMemberRecord) => {
    if (!window.confirm(`உறுப்பினர் ${member.nameTa} (${member.membershipId}) பதிவை நிரந்தரமாக நீக்கவா?`)) {
      return
    }
    void runMutation(
      member.id,
      async () => {
        await deleteMember(member.id)
        setMembers((prev) => prev.filter((m) => m.id !== member.id))
        if (selectedMember?.id === member.id) {
          setSelectedMember(null)
        }
      },
      `உறுப்பினர் ${member.membershipId} நீக்கப்பட்டது.`,
    )
  }

  const handleOpenMatrimonyDetail = async (profile: MatrimonyBiodataProfile) => {
    setSelectedMatrimony(profile)
    if (profile.hasHoroscope && !profile.horoscopeUrl) {
      setLoadingMatrimonyDetail(true)
      try {
        const full = await fetchMatrimonyDetail(profile.id)
        setSelectedMatrimony(full)
        setMatrimonyList((prev) => prev.map((p) => (p.id === full.id ? full : p)))
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'ஜாதக ஆவணத்தை ஏற்ற முடியவில்லை.',
          true,
        )
      } finally {
        setLoadingMatrimonyDetail(false)
      }
    }
  }

  const handleMatrimonyStatus = (
    profile: MatrimonyBiodataProfile,
    status: 'APPROVED' | 'REJECTED',
  ) => {
    if (status === 'APPROVED' && !profile.hasHoroscope) {
      showToast('ஜாதகம் பதிவேற்றம் செய்யாத வரனை அங்கீகரிக்க முடியாது.', true)
      return
    }
    void runMutation(
      profile.id,
      async () => {
        const updated = await updateMatrimonyStatus(profile.id, status)
        setMatrimonyList((prev) => prev.map((m) => (m.id === profile.id ? updated : m)))
        if (selectedMatrimony?.id === profile.id) {
          setSelectedMatrimony(updated)
        }
      },
      status === 'APPROVED'
        ? `வரன் ${profile.nameTa} (${profile.profileId}) அங்கீகரிக்கப்பட்டது! கைபேசி எண் திறக்கப்பட்டது.`
        : `வரன் ${profile.nameTa} (${profile.profileId}) நிராகரிக்கப்பட்டது.`,
    )
  }

  const handleMatrimonyDelete = (profile: MatrimonyBiodataProfile) => {
    if (!window.confirm(`வரன் ${profile.nameTa} (${profile.profileId}) பதிவை நீக்கவா?`)) {
      return
    }
    void runMutation(
      profile.id,
      async () => {
        await deleteMatrimony(profile.id)
        setMatrimonyList((prev) => prev.filter((m) => m.id !== profile.id))
        if (selectedMatrimony?.id === profile.id) {
          setSelectedMatrimony(null)
        }
      },
      `வரன் ${profile.profileId} நீக்கப்பட்டது.`,
    )
  }

  const resetNewsForm = () => {
    setEditingNewsId(null)
    setNewsForm({
      titleTa: '',
      titleEn: '',
      category: 'GENERAL',
      summaryTa: '',
      summaryEn: '',
      content: '',
      eventDate: '',
      eventLocation: '',
    })
    setShowNewsForm(false)
  }

  const handleStartEditNews = (article: ApiNewsRecord) => {
    setEditingNewsId(article.id)
    setNewsForm({
      titleTa: article.titleTa,
      titleEn: article.titleEn ?? '',
      category: article.category,
      summaryTa: article.summaryTa,
      summaryEn: article.summaryEn ?? '',
      content: article.content ?? '',
      eventDate: article.eventDate ?? '',
      eventLocation: article.eventLocation ?? '',
    })
    setShowNewsForm(true)
  }

  const handleCreateNews = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newsForm.titleTa.trim() || !newsForm.summaryTa.trim()) {
      showToast('தமிழ் தலைப்பு மற்றும் சுருக்கம் கட்டாயம்.', true)
      return
    }
    if (editingNewsId) {
      const targetId = editingNewsId
      void runMutation(
        targetId,
        async () => {
          const updated = await updateNews(targetId, {
            titleTa: newsForm.titleTa.trim(),
            titleEn: newsForm.titleEn.trim() || undefined,
            category: newsForm.category,
            summaryTa: newsForm.summaryTa.trim(),
            summaryEn: newsForm.summaryEn.trim() || undefined,
            content: newsForm.content.trim() || undefined,
            eventDate: newsForm.eventDate.trim() || undefined,
            eventLocation: newsForm.eventLocation.trim() || undefined,
          })
          setNewsList((prev) => prev.map((n) => (n.id === targetId ? updated : n)))
          resetNewsForm()
        },
        'அறிவிப்பு வெற்றிகரமாகத் திருத்தப்பட்டது!',
      )
      return
    }
    void runMutation(
      'create-news',
      async () => {
        const created = await createNews({
          titleTa: newsForm.titleTa.trim(),
          titleEn: newsForm.titleEn.trim() || undefined,
          category: newsForm.category,
          summaryTa: newsForm.summaryTa.trim(),
          summaryEn: newsForm.summaryEn.trim() || undefined,
          content: newsForm.content.trim() || undefined,
          eventDate: newsForm.eventDate.trim() || undefined,
          eventLocation: newsForm.eventLocation.trim() || undefined,
          isPublished: true,
        })
        setNewsList((prev) => [created, ...prev])
        resetNewsForm()
      },
      'புதிய சமுதாய அறிவிப்பு வெற்றிகரமாக வெளியிடப்பட்டது!',
    )
  }

  const filteredMembers = members.filter((app) => {
    const q = searchQuery.trim().toLowerCase()
    const matchesSearch =
      !q ||
      app.nameTa.toLowerCase().includes(q) ||
      app.nameEn.toLowerCase().includes(q) ||
      app.membershipId.toLowerCase().includes(q) ||
      app.mobile.includes(q)
    const matchesDistrict =
      districtFilter === 'ALL' ||
      app.district.toLowerCase().includes(districtFilter.toLowerCase()) ||
      districtFilter.toLowerCase().includes(app.district.toLowerCase()) ||
      districtFilter
        .split(/[\s()]+/)
        .some((part) => part.length > 2 && app.district.toLowerCase().includes(part.toLowerCase()))
    const matchesStatus = statusFilter === 'ALL' || app.status === statusFilter
    return matchesSearch && matchesDistrict && matchesStatus
  })

  const isSuperAdmin = adminUser?.role === 'SUPER_ADMIN'

  // ==========================================
  // RENDER: SESSION LOADING
  // ==========================================
  if (isCheckingSession) {
    return (
      <div className="min-h-screen bg-[#F4F6F0] flex flex-col items-center justify-center gap-3 text-[#14532D]">
        <RefreshCw className="w-7 h-7 animate-spin text-[#15803D]" />
        <p className="text-xs font-bold">நிர்வாக அமர்வு சரிபார்க்கப்படுகிறது...</p>
      </div>
    )
  }

  // ==========================================
  // RENDER: LOGIN PAGE (REAL JWT AUTH ONLY)
  // ==========================================
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#F4F6F0] flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden">
        {toast && (
          <div
            className={`fixed top-5 right-5 z-50 px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 border ${
              toast.isError
                ? 'bg-red-700 text-white border-red-400/50'
                : 'bg-[#14532D] text-white border-[#86EFAC]/40'
            }`}
          >
            {toast.isError ? (
              <AlertTriangle className="w-5 h-5 text-[#FACC15]" />
            ) : (
              <CheckCircle className="w-5 h-5 text-[#FACC15]" />
            )}
            <span className="text-xs font-bold">{toast.message}</span>
          </div>
        )}

        <div className="absolute top-0 right-0 w-96 h-96 bg-[#15803D]/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-[#FACC15]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="w-full max-w-md bg-white rounded-3xl border border-[#E2E8F0] shadow-2xl p-8 relative z-10">
          <div className="text-center mb-6">
            <div className="w-20 h-20 mx-auto mb-3 rounded-full bg-[#14532D] p-3 border-4 border-[#FACC15] shadow-lg flex items-center justify-center">
              <img
                src="/brand/logo.png"
                alt="Kurumbar Logo"
                className="w-full h-full object-contain"
                onError={(e) => {
                  ;(e.target as HTMLElement).style.display = 'none'
                }}
              />
              <Award className="w-10 h-10 text-[#FACC15] hidden" />
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black tracking-wider uppercase bg-[#DCFCE7] text-[#14532D] border border-[#15803D]/20">
              <Lock className="w-3.5 h-3.5 text-[#15803D]" />
              அதிகாரப்பூர்வ நிர்வாக தளம்
            </span>
            <h1 className="text-2xl font-black text-[#14532D] mt-3">
              குறும்பர் சமுதாய நல வாரியம்
            </h1>
            <p className="text-xs text-[#64748B] font-medium mt-1">
              State Administrative Moderation &amp; Governance Console
            </p>
          </div>

          {loginError && (
            <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
              <span>{loginError}</span>
            </div>
          )}

          {loginSuccess && (
            <div className="mb-4 p-3.5 rounded-xl bg-[#DCFCE7] border border-[#15803D]/30 text-[#14532D] text-xs font-bold flex items-start gap-2">
              <CheckCircle className="w-4 h-4 shrink-0 text-[#15803D] mt-0.5" />
              <span>{loginSuccess}</span>
            </div>
          )}

          {/* Auth Mode Switcher */}
          <div className="grid grid-cols-3 gap-1.5 bg-[#F1F5F9] p-1 rounded-xl mb-4">
            {(
              [
                { id: 'signin' as const, label: 'உள்நுழைக' },
                { id: 'change' as const, label: 'பாஸ்வேர்டு மாற்று' },
                { id: 'setup' as const, label: 'Set / Forgot' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setAuthMode(m.id)
                  setLoginError('')
                  setLoginSuccess('')
                }}
                className={`py-2 px-2 rounded-lg text-[11px] font-extrabold transition-colors cursor-pointer ${
                  authMode === m.id
                    ? 'bg-[#14532D] text-white shadow-xs'
                    : 'text-[#475569] hover:text-[#14532D]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {authMode === 'signin' && (
          <form onSubmit={(e) => void handleLogin(e)} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1.5">
                நிர்வாக மின்னஞ்சல் (Admin Email) *
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-3 text-[#94A3B8]">
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@kurumbar.org"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#CBD5E1] focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/20 outline-hidden font-medium text-sm text-[#1E293B]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1.5">
                கடவுச்சொல் (Password) *
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-3 text-[#94A3B8]">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-[#CBD5E1] focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/20 outline-hidden font-medium text-sm text-[#1E293B]"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-[#94A3B8] hover:text-[#1E293B] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-[44px] mt-2 py-3 bg-[#15803D] hover:bg-[#14532D] text-white font-bold text-sm rounded-xl transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-[#FACC15]" />
                  <span>சரிபார்க்கப்படுகிறது... (Authenticating...)</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-5 h-5 text-[#FACC15]" />
                  <span>நிர்வாக பலகையில் நுழைக (Sign In)</span>
                </>
              )}
            </button>
          </form>
          )}

          {authMode === 'change' && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                setLoginError('')
                setLoginSuccess('')
                if (newPassword !== confirmPassword) {
                  setLoginError('புதிய கடவுச்சொல் பொருந்தவில்லை (Passwords do not match).')
                  return
                }
                setIsSubmitting(true)
                void changeAdminPassword({
                  email: email.trim(),
                  currentPassword: password,
                  newPassword,
                })
                  .then(() => {
                    setPassword('')
                    setNewPassword('')
                    setConfirmPassword('')
                    setLoginSuccess('கடவுச்சொல் மாற்றப்பட்டது! இப்போது உள்நுழையலாம்.')
                    setAuthMode('signin')
                  })
                  .catch((err) => {
                    setLoginError(err instanceof Error ? err.message : 'Failed to update password.')
                  })
                  .finally(() => setIsSubmitting(false))
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1">
                  நிர்வாக மின்னஞ்சல் (Email) *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@kurumbar.org"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1">
                  தற்போதைய கடவுச்சொல் (Current Password) *
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1">
                  புதிய கடவுச்சொல் (New Password) *
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1">
                  உறுதிப்படுத்தவும் (Confirm New Password) *
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[44px] py-3 bg-[#15803D] hover:bg-[#14532D] text-white font-bold text-sm rounded-xl cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? 'மாற்றப்படுகிறது...' : 'கடவுச்சொல்லை மாற்று (Change Password)'}
              </button>
            </form>
          )}

          {authMode === 'setup' && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                setLoginError('')
                setLoginSuccess('')
                if (newPassword !== confirmPassword) {
                  setLoginError('புதிய கடவுச்சொல் பொருந்தவில்லை (Passwords do not match).')
                  return
                }
                setIsSubmitting(true)
                void setupOrResetAdminPassword({
                  email: email.trim(),
                  name: adminName.trim() || undefined,
                  newPassword,
                  setupKey: setupKey.trim() || undefined,
                })
                  .then(() => {
                    setPassword('')
                    setNewPassword('')
                    setConfirmPassword('')
                    setSetupKey('')
                    setLoginSuccess('கடவுச்சொல் அமைக்கப்பட்டது! இப்போது உள்நுழையலாம்.')
                    setAuthMode('signin')
                  })
                  .catch((err) => {
                    setLoginError(err instanceof Error ? err.message : 'Failed to set password.')
                  })
                  .finally(() => setIsSubmitting(false))
              }}
              className="space-y-3"
            >
              <p className="text-[11px] text-[#64748B]">
                முதல் முறை அமைப்பிற்கு Setup Key தேவையில்லை. ஏற்கனவே நிர்வாகி இருந்தால், மறந்த கடவுச்சொல்லை மாற்ற Server Setup Key உள்ளிடவும்.
              </p>
              <div>
                <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1">
                  நிர்வாக மின்னஞ்சல் (Email) *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@kurumbar.org"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1">
                  பெயர் (Name - விருப்பம்)
                </label>
                <input
                  type="text"
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  placeholder="Kurumbar Admin"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1">
                  புதிய கடவுச்சொல் (New Password, 8+ chars) *
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1">
                  உறுதிப்படுத்தவும் (Confirm Password) *
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1E293B] uppercase mb-1">
                  Admin Setup Key (if resetting existing)
                </label>
                <input
                  type="password"
                  value={setupKey}
                  onChange={(e) => setSetupKey(e.target.value)}
                  placeholder="ADMIN_SETUP_KEY"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[44px] py-3 bg-[#14532D] hover:bg-[#15803D] text-white font-bold text-sm rounded-xl cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? 'சேமிக்கப்படுகிறது...' : 'கடவுச்சொல்லை அமை (Set / Reset Password)'}
              </button>
            </form>
          )}

          <div className="mt-6 pt-4 border-t border-[#E2E8F0] text-center">
            <a
              href={
                (import.meta.env.VITE_PUBLIC_WEB_URL as string | undefined) ||
                'https://kurumbar-web.vercel.app'
              }
              target="_blank"
              rel="noreferrer"
              className="text-xs font-bold text-[#15803D] hover:underline"
            >
              பொதுமக்கள் தளத்திற்கு செல்க (Back to Public Portal)
            </a>
          </div>
        </div>
      </div>
    )
  }

  // ==========================================
  // RENDER: AUTHENTICATED DASHBOARD
  // ==========================================
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 border ${
            toast.isError
              ? 'bg-red-700 text-white border-red-400/50'
              : 'bg-[#14532D] text-white border-[#86EFAC]/40'
          }`}
        >
          {toast.isError ? (
            <AlertTriangle className="w-5 h-5 text-[#FACC15]" />
          ) : (
            <CheckCircle className="w-5 h-5 text-[#FACC15]" />
          )}
          <span className="text-xs font-bold">{toast.message}</span>
        </div>
      )}

      {/* Top Navbar */}
      <header className="bg-white border-b border-[#E2E8F0] sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#14532D] p-1.5 border-2 border-[#FACC15] shadow-sm flex items-center justify-center">
                <img src="/brand/logo.png" alt="Logo" className="w-full h-full object-contain" />
              </div>
              <div>
                <span className="text-sm font-black text-[#14532D] block">
                  குறும்பர் சமுதாய நல வாரியம்
                </span>
                <span className="text-[10px] font-bold text-[#64748B] block uppercase tracking-wider">
                  State Administration Console • Live Server Sync
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => void loadAllDashboardData()}
                disabled={isRefreshing}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#F1F5F9] text-[#14532D] hover:bg-[#DCFCE7] border border-[#CBD5E1] transition-colors cursor-pointer disabled:opacity-50"
                title="Refresh live data"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">புதுப்பி</span>
              </button>

              <div className="hidden sm:flex items-center gap-2 bg-[#DCFCE7] text-[#14532D] px-3 py-1.5 rounded-full text-xs font-bold border border-[#15803D]/20">
                <ShieldCheck className="w-3.5 h-3.5 text-[#15803D]" />
                <span>{adminUser?.role}</span>
              </div>

              <div className="text-right hidden md:block">
                <span className="text-xs font-bold text-[#1E293B] block">{adminUser?.name}</span>
                <span className="text-[10px] text-[#64748B] block font-mono">{adminUser?.email}</span>
              </div>

              <a
                href="https://wa.me/917305347667?text=%E0%AE%B5%E0%AE%A3%E0%AE%95%E0%AF%8D%E0%AE%95%E0%AE%AE%E0%AF%8D%2C%20%E0%AE%95%E0%AF%81%E0%AE%B1%E0%AF%81%E0%AE%AE%E0%AF%8D%E0%AE%AA%E0%AE%B0%E0%AF%8D%20%E0%AE%A8%E0%AE%BF%E0%AE%B0%E0%AF%8D%E0%AE%B5%E0%AE%BE%E0%AE%95%E0%AE%AA%E0%AF%8D%20%E0%AE%AA%E0%AE%B2%E0%AE%95%E0%AF%88%20%E0%AE%B5%E0%AE%BF%E0%AE%A9%E0%AE%B5%E0%AE%B2%E0%AF%8D"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#16A34A] text-white hover:bg-[#15803D] transition-colors"
                title="WhatsApp Official Support (+91 73053 47667)"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => setShowAccountModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#FEF9C3] text-[#14532D] hover:bg-[#FACC15] border border-[#FACC15] transition-colors cursor-pointer"
                title="Change Password & Manage Admins"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">பாஸ்வேர்டு</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  handleSignOut()
                  showToast('வெற்றிகரமாக வெளியேறியுள்ளீர்கள் (Signed out)')
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 transition-colors cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">வெளியேறு</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 w-full space-y-6">
        {loadError && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{loadError}</span>
            </div>
            <button
              type="button"
              onClick={() => void loadAllDashboardData()}
              className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer"
            >
              மீண்டும் முயற்சி
            </button>
          </div>
        )}

        {/* Live KPI Metric Cards from GET /api/stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#64748B] uppercase">மொத்த உறுப்பினர்கள்</span>
              <div className="w-8 h-8 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-black text-[#14532D] mt-2">
              {(stats?.members?.total ?? members.length).toLocaleString('en-IN')}
            </p>
            <span className="text-[11px] font-bold text-[#854D0E] mt-1 block">
              நிலுவை KYC: {stats?.members?.pending ?? members.filter((m) => m.status === 'PENDING').length} •
              அங்கீகரிக்கப்பட்டவை: {stats?.members?.approved ?? members.filter((m) => m.status === 'APPROVED').length}
            </span>
          </div>

          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#64748B] uppercase">வரன் &amp; ஜாதக பதிவுகள்</span>
              <div className="w-8 h-8 rounded-xl bg-pink-100 text-pink-700 flex items-center justify-center">
                <Heart className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-black text-pink-900 mt-2">
              {(stats?.matrimony?.total ?? matrimonyList.length).toLocaleString('en-IN')}
            </p>
            <span className="text-[11px] font-bold text-pink-700 mt-1 block">
              நிலுவை: {stats?.matrimony?.pending ?? matrimonyList.filter((m) => m.status === 'PENDING').length} •
              அங்கீகாரம்: {stats?.matrimony?.approved ?? matrimonyList.filter((m) => m.status === 'APPROVED').length}
            </span>
          </div>

          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#64748B] uppercase">சந்தை &amp; வேலைவாய்ப்பு</span>
              <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                <Store className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-black text-amber-900 mt-2">
              {(stats?.market?.active ?? marketList.filter((m) => m.status === 'ACTIVE').length)} /{' '}
              {(stats?.jobs?.active ?? jobsList.filter((j) => j.status === 'ACTIVE').length)}
            </p>
            <span className="text-[11px] font-bold text-amber-700 mt-1 block">
              செயலில் உள்ள பொருட்கள் / வேலைவாய்ப்புகள்
            </span>
          </div>

          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#64748B] uppercase">வினவல்கள் &amp; அறிவிப்புகள்</span>
              <div className="w-8 h-8 rounded-xl bg-[#FEF9C3] text-[#854D0E] flex items-center justify-center">
                <MessageSquare className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-black text-[#854D0E] mt-2">
              {stats?.contact?.open ?? enquiriesList.filter((e) => e.status !== 'RESOLVED').length}
            </p>
            <span className="text-[11px] font-bold text-[#15803D] mt-1 block">
              புதிய வினவல்கள் • வெளியிடப்பட்ட செய்திகள்: {stats?.news?.published ?? newsList.filter((n) => n.isPublished).length}
            </span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2 border-b border-[#E2E8F0] no-scrollbar sm:flex-wrap">
          {(
            [
              {
                id: 'members' as const,
                label: 'உறுப்பினர் KYC',
                icon: UserCheck,
                count: members.filter((a) => a.status === 'PENDING').length,
              },
              {
                id: 'matrimony' as const,
                label: 'வரன் & ஜாதகம்',
                icon: Heart,
                count: matrimonyList.filter((m) => m.status === 'PENDING').length,
              },
              {
                id: 'marketplace' as const,
                label: 'சந்தை (Market)',
                icon: Store,
                count: marketList.filter((m) => !m.isVerified).length,
              },
              {
                id: 'ads' as const,
                label: 'விளம்பரங்கள் (Shop Ads)',
                icon: Megaphone,
                count: adsList.filter((a) => a.status === 'ACTIVE').length,
              },
              {
                id: 'jobs' as const,
                label: 'வேலைவாய்ப்பு (Jobs)',
                icon: Briefcase,
                count: jobsList.filter((j) => j.status === 'ACTIVE').length,
              },
              {
                id: 'broadcast' as const,
                label: 'செய்திகள் & அறிவிப்பு',
                icon: Bell,
                count: newsList.length,
              },
              {
                id: 'gallery' as const,
                label: 'புகைப்படங்கள் (Gallery)',
                icon: ImageIcon,
                count: galleryPhotos.length,
              },
              {
                id: 'settings' as const,
                label: 'தள அமைப்புகள் (CMS)',
                icon: Settings,
                count: 0,
              },
              {
                id: 'contact' as const,
                label: 'தொடர்பு வினவல்கள்',
                icon: MessageSquare,
                count: enquiriesList.filter((e) => e.status === 'NEW').length,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[42px] flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#14532D] text-white shadow-sm'
                    : 'bg-white text-[#475569] hover:bg-[#F1F5F9] border border-[#E2E8F0]'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-[#FACC15]' : 'text-[#64748B]'}`} />
                <span className="whitespace-nowrap">{tab.label}</span>
                {tab.count > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                      active ? 'bg-[#FACC15] text-[#14532D]' : 'bg-[#E2E8F0] text-[#1E293B]'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* TAB 1: MEMBERS KYC QUEUE */}
        {activeTab === 'members' && (
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="பெயர், உறுப்பினர் எண், தொலைபேசி கொண்டு தேடுக..."
                  className="w-full pl-9 pr-4 py-2 rounded-xl border border-[#CBD5E1] text-xs font-medium focus:border-[#15803D] outline-hidden"
                />
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <select
                  value={districtFilter}
                  onChange={(e) => setDistrictFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs font-bold text-[#1E293B] bg-white outline-hidden max-w-[220px]"
                >
                  <option value="ALL">அனைத்து மாவட்டங்கள் (All)</option>
                  {TN_ADMIN_DISTRICTS.map((dist) => (
                    <option key={dist} value={dist}>
                      {dist}
                    </option>
                  ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED')
                  }
                  className="px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs font-bold text-[#1E293B] bg-white outline-hidden"
                >
                  <option value="ALL">அனைத்து நிலைகள் (All)</option>
                  <option value="PENDING">நிலுவையில் (Pending)</option>
                  <option value="APPROVED">அங்கீகரிக்கப்பட்டது (Approved)</option>
                  <option value="REJECTED">நிராகரிக்கப்பட்டது (Rejected)</option>
                </select>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[720px]">
                  <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569] font-bold uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-4">உறுப்பினர் (Member)</th>
                      <th className="px-5 py-4">அடையாள எண் (ID / Aadhaar)</th>
                      <th className="px-5 py-4">மாவட்டம் &amp; குலம்</th>
                      <th className="px-5 py-4">தேதி</th>
                      <th className="px-5 py-4">நிலை</th>
                      <th className="px-5 py-4 text-center">நடவடிக்கை</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {filteredMembers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-10 text-center text-[#64748B]">
                          பொருத்தமான விண்ணப்பங்கள் ஏதுமில்லை (No member records found)
                        </td>
                      </tr>
                    ) : (
                      filteredMembers.map((app) => (
                        <tr key={app.id} className="hover:bg-[#F8FAFC] transition-colors">
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full overflow-hidden bg-[#E2E8F0] border-2 border-[#15803D]/40 shrink-0">
                                <img
                                  src={app.photoUrl || '/images/member_avatar.png'}
                                  alt={app.nameEn}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div>
                                <span className="font-extrabold text-[#14532D] text-sm block">
                                  {app.nameTa}
                                </span>
                                <span className="text-[11px] text-[#64748B] block">
                                  {app.nameEn} • {app.mobile}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <span className="font-mono font-bold text-[#14532D] block">
                              {app.membershipId}
                            </span>
                            <span className="font-mono text-[11px] text-[#64748B] block">
                              {app.aadhaarMasked || '—'}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <span className="font-bold text-[#1E293B] block">{app.district}</span>
                            <span className="text-[11px] text-[#64748B] block">{app.kulam}</span>
                          </td>
                          <td className="px-5 py-4 text-[#64748B]">
                            {new Date(app.createdAt).toLocaleDateString('ta-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                                app.status === 'APPROVED'
                                  ? 'bg-[#DCFCE7] text-[#14532D] border border-[#15803D]/20'
                                  : app.status === 'PENDING'
                                    ? 'bg-[#FEF9C3] text-[#854D0E] border border-[#CA8A04]/20'
                                    : 'bg-red-100 text-red-700 border border-red-200'
                              }`}
                            >
                              {app.status === 'APPROVED' && <Check className="w-3 h-3" />}
                              {app.status === 'PENDING' && <Clock className="w-3 h-3" />}
                              {app.status === 'REJECTED' && <X className="w-3 h-3" />}
                              <span>{app.status}</span>
                            </span>
                          </td>
                          <td className="px-5 py-4 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              {app.status !== 'APPROVED' && (
                                <button
                                  type="button"
                                  disabled={busyActionId === app.id}
                                  onClick={() => handleMemberStatus(app, 'APPROVED')}
                                  className="p-2 rounded-lg bg-[#15803D] hover:bg-[#14532D] text-white cursor-pointer disabled:opacity-50"
                                  title="அங்கீகரி (Approve)"
                                >
                                  <CheckCircle className="w-4 h-4" />
                                </button>
                              )}
                              {app.status === 'PENDING' && (
                                <button
                                  type="button"
                                  disabled={busyActionId === app.id}
                                  onClick={() => handleMemberStatus(app, 'REJECTED')}
                                  className="p-2 rounded-lg bg-red-600 hover:bg-red-700 text-white cursor-pointer disabled:opacity-50"
                                  title="நிராகரி (Reject)"
                                >
                                  <XCircle className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setSelectedMember(app)}
                                className="px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-[#1E293B] hover:bg-[#F1F5F9] font-bold text-[11px] cursor-pointer"
                              >
                                காண்க
                              </button>
                              {isSuperAdmin && (
                                <button
                                  type="button"
                                  disabled={busyActionId === app.id}
                                  onClick={() => handleMemberDelete(app)}
                                  className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 cursor-pointer disabled:opacity-50"
                                  title="நீக்கு (Delete)"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: MATRIMONY MODERATION */}
        {activeTab === 'matrimony' && (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-5">
            <div className="border-b border-[#E2E8F0] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-black text-[#14532D]">
                  வரன் &amp; ஜாதக சரிபார்ப்பு பலகை (Matrimony &amp; Horoscope Approval)
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  பதிவேற்றிய ஜாதகத்தை சரிபார்த்து அங்கீகரித்த பிறகே வரனின் முழு கைபேசி எண் வெளியிடப்படும்.
                </p>
              </div>
              <select
                value={matrimonyStatusFilter}
                onChange={(e) =>
                  setMatrimonyStatusFilter(
                    e.target.value as 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED',
                  )
                }
                className="px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs font-bold text-[#1E293B] bg-white outline-hidden"
              >
                <option value="ALL">அனைத்து நிலைகள் (All)</option>
                <option value="PENDING">நிலுவையில் (Pending)</option>
                <option value="APPROVED">அங்கீகரிக்கப்பட்டது (Approved)</option>
                <option value="REJECTED">நிராகரிக்கப்பட்டது (Rejected)</option>
              </select>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {matrimonyList
                .filter(
                  (m) =>
                    matrimonyStatusFilter === 'ALL' || m.status === matrimonyStatusFilter,
                )
                .map((m) => {
                  const unlocked =
                    m.isPhoneVisible && m.status === 'APPROVED' && m.hasHoroscope
                  return (
                    <div
                      key={m.id}
                      className="p-4 rounded-2xl border border-[#E2E8F0] bg-[#FAFAF5] space-y-3"
                    >
                      <div className="flex items-start gap-3">
                        <img
                          src={
                            m.photoUrl ||
                            (m.gender === 'FEMALE'
                              ? '/images/realistic/bride_priyadarshini.jpg'
                              : '/images/realistic/groom_karthikeyan.jpg')
                          }
                          alt={m.nameEn}
                          className="w-14 h-16 rounded-xl object-cover border border-[#15803D]/30 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[10px] font-black px-2 py-0.5 rounded-md bg-white border border-[#CBD5E1] text-[#14532D]">
                              {m.profileId}
                            </span>
                            <span
                              className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                m.status === 'APPROVED'
                                  ? 'bg-[#DCFCE7] text-[#14532D]'
                                  : m.status === 'PENDING'
                                    ? 'bg-[#FEF9C3] text-[#854D0E]'
                                    : 'bg-red-100 text-red-700'
                              }`}
                            >
                              {m.status}
                            </span>
                          </div>
                          <span className="font-extrabold text-[#14532D] text-sm block mt-1 truncate">
                            {m.nameTa} ({m.age} வயது)
                          </span>
                          <span className="text-xs text-[#475569] block truncate">
                            {m.profession}
                          </span>
                          <span className="text-[11px] text-[#1E293B] block mt-0.5 truncate">
                            {m.kulam} • {m.district}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#E2E8F0] font-semibold text-[#1E293B]">
                          <Calendar className="w-3.5 h-3.5 text-[#15803D]" />
                          ஜாதகத் தேதி: {formatTamilShortDate(m.horoscopeDate)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold border ${
                            m.hasHoroscope
                              ? 'bg-[#DCFCE7]/60 border-[#15803D]/25 text-[#14532D]'
                              : 'bg-red-50 border-red-200 text-red-700'
                          }`}
                        >
                          <FileText className="w-3.5 h-3.5" />
                          {m.hasHoroscope ? 'ஜாதகம் உள்ளது' : 'ஜாதகம் இல்லை'}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-mono font-bold border ${
                            unlocked
                              ? 'bg-[#DCFCE7] border-[#15803D]/30 text-[#14532D]'
                              : 'bg-[#FEF9C3] border-[#FACC15] text-[#854D0E]'
                          }`}
                        >
                          {unlocked ? (
                            <PhoneCall className="w-3 h-3 text-[#15803D]" />
                          ) : (
                            <Lock className="w-3 h-3" />
                          )}
                          {getDisplayPhone(m)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0]">
                        <button
                          type="button"
                          onClick={() => void handleOpenMatrimonyDetail(m)}
                          className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-xs font-bold text-[#1E293B] cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5 text-[#15803D]" />
                          <span>A4 ஜாதகம் காண்க</span>
                        </button>
                        {m.status !== 'APPROVED' && (
                          <button
                            type="button"
                            disabled={!m.hasHoroscope || busyActionId === m.id}
                            onClick={() => handleMatrimonyStatus(m, 'APPROVED')}
                            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#14532D] disabled:bg-[#94A3B8] text-white text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
                          >
                            <CheckCircle className="w-3.5 h-3.5 text-[#FACC15]" />
                            <span>அங்கீகரி &amp; போன் திற</span>
                          </button>
                        )}
                        {m.status === 'PENDING' && (
                          <button
                            type="button"
                            disabled={busyActionId === m.id}
                            onClick={() => handleMatrimonyStatus(m, 'REJECTED')}
                            className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>மறுக்க</span>
                          </button>
                        )}
                        {isSuperAdmin && (
                          <button
                            type="button"
                            disabled={busyActionId === m.id}
                            onClick={() => handleMatrimonyDelete(m)}
                            className="min-h-[38px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold cursor-pointer"
                            title="Delete Profile"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
            </div>
          </div>
        )}

        {/* TAB 3: MARKETPLACE MODERATION */}
        {activeTab === 'marketplace' && (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-4">
            <div className="border-b border-[#E2E8F0] pb-4">
              <h3 className="text-lg font-black text-[#14532D]">
                சந்தை &amp; கைவினைப் பொருட்கள் நிர்வாகம் (Marketplace Moderation)
              </h3>
              <p className="text-xs text-[#64748B]">
                புதிய பதிவுகளை சரிபார்த்து அனுமதிக்கவும், விற்பனையானதை குறிக்கவும் அல்லது நீக்கவும்.
              </p>
            </div>
            {marketList.length === 0 ? (
              <p className="text-xs text-[#64748B] py-6 text-center">சந்தை பதிவுகள் ஏதுமில்லை.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {marketList.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl border border-[#E2E8F0] bg-[#FAFAF5] space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-extrabold text-[#14532D] text-sm block">
                          {item.titleTa}
                        </span>
                        <span className="text-xs text-[#64748B] block mt-0.5">
                          விற்பனையாளர்: {item.sellerName} • {item.sellerPhone} ({item.sellerDistrict})
                        </span>
                        <span className="text-xs font-bold text-[#B45309] block mt-1">
                          ₹{item.price.toLocaleString('en-IN')} •{' '}
                          {MARKET_CATEGORY_LABELS[item.category] || item.category}
                        </span>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                            item.status === 'ACTIVE'
                              ? 'bg-[#DCFCE7] text-[#14532D]'
                              : item.status === 'SOLD'
                                ? 'bg-[#FEF9C3] text-[#854D0E]'
                                : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {item.status}
                        </span>
                        {item.isVerified && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#15803D]">
                            <ShieldCheck className="w-3 h-3" /> Verified
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0]">
                      {(!item.isVerified || item.status !== 'ACTIVE') && (
                        <button
                          type="button"
                          disabled={busyActionId === item.id}
                          onClick={() =>
                            void runMutation(
                              item.id,
                              async () => {
                                const updated = await updateMarketStatus(item.id, 'ACTIVE')
                                setMarketList((prev) =>
                                  prev.map((m) => (m.id === item.id ? updated : m)),
                                )
                              },
                              `பொருள் "${item.titleTa}" சரிபார்க்கப்பட்டு செயலில் உள்ளது.`,
                            )
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#15803D] hover:bg-[#14532D] text-white rounded-lg text-xs font-bold cursor-pointer"
                        >
                          <CheckCircle className="w-3.5 h-3.5 text-[#FACC15]" />
                          <span>அனுமதி &amp; Verify</span>
                        </button>
                      )}
                      {item.status !== 'SOLD' && (
                        <button
                          type="button"
                          disabled={busyActionId === item.id}
                          onClick={() =>
                            void runMutation(
                              item.id,
                              async () => {
                                const updated = await updateMarketStatus(item.id, 'SOLD')
                                setMarketList((prev) =>
                                  prev.map((m) => (m.id === item.id ? updated : m)),
                                )
                              },
                              `பொருள் "${item.titleTa}" விற்கப்பட்டது என மாற்றப்பட்டது.`,
                            )
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#FEF9C3] hover:bg-[#FACC15] text-[#14532D] border border-[#CA8A04]/30 rounded-lg text-xs font-bold cursor-pointer"
                        >
                          <span>விற்கப்பட்டது (Sold)</span>
                        </button>
                      )}
                      {item.status !== 'ARCHIVED' && (
                        <button
                          type="button"
                          disabled={busyActionId === item.id}
                          onClick={() =>
                            void runMutation(
                              item.id,
                              async () => {
                                const updated = await updateMarketStatus(item.id, 'ARCHIVED')
                                setMarketList((prev) =>
                                  prev.map((m) => (m.id === item.id ? updated : m)),
                                )
                              },
                              `பொருள் "${item.titleTa}" காப்பகப்படுத்தப்பட்டது.`,
                            )
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-[#F1F5F9] text-[#475569] border border-[#CBD5E1] rounded-lg text-xs font-bold cursor-pointer"
                        >
                          <Archive className="w-3.5 h-3.5" />
                          <span>Archive</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyActionId === item.id}
                        onClick={() => {
                          if (!window.confirm(`"${item.titleTa}" பொருளை நீக்கவா?`)) return
                          void runMutation(
                            item.id,
                            async () => {
                              await deleteMarket(item.id)
                              setMarketList((prev) => prev.filter((m) => m.id !== item.id))
                            },
                            `பொருள் "${item.titleTa}" நீக்கப்பட்டது.`,
                          )
                        }}
                        className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg text-xs font-bold cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: JOBS MODERATION */}
        {activeTab === 'jobs' && (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-4">
            <div className="border-b border-[#E2E8F0] pb-4">
              <h3 className="text-lg font-black text-[#14532D]">
                வேலைவாய்ப்பு பதிவுகள் நிர்வாகம் (Jobs Moderation)
              </h3>
              <p className="text-xs text-[#64748B]">
                சமுதாய வேலைவாய்ப்பு பதிவுகளை திறக்கவும், மூடவும் அல்லது நீக்கவும்.
              </p>
            </div>
            {jobsList.length === 0 ? (
              <p className="text-xs text-[#64748B] py-6 text-center">வேலைவாய்ப்பு பதிவுகள் ஏதுமில்லை.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {jobsList.map((job) => (
                  <div
                    key={job.id}
                    className="p-4 rounded-xl border border-[#E2E8F0] bg-[#FAFAF5] space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-extrabold text-[#14532D] text-sm block">
                          {job.titleTa}
                        </span>
                        <span className="text-xs text-[#475569] block">
                          {job.company} • {job.district}
                        </span>
                        <span className="text-[11px] text-[#64748B] block mt-0.5">
                          {JOB_TYPE_LABELS[job.jobType] || job.jobType} •{' '}
                          {job.salaryRange || 'தகுதிக்கேற்ப'}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full shrink-0 ${
                          job.status === 'ACTIVE'
                            ? 'bg-[#DCFCE7] text-[#14532D]'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {job.status}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-[#E2E8F0]">
                      <button
                        type="button"
                        disabled={busyActionId === job.id}
                        onClick={() => {
                          const nextStatus = job.status === 'ACTIVE' ? 'CLOSED' : 'ACTIVE'
                          void runMutation(
                            job.id,
                            async () => {
                              const updated = await updateJobStatus(job.id, nextStatus)
                              setJobsList((prev) =>
                                prev.map((j) => (j.id === job.id ? updated : j)),
                              )
                            },
                            nextStatus === 'ACTIVE'
                              ? `வேலைவாய்ப்பு "${job.titleTa}" மீண்டும் திறக்கப்பட்டது.`
                              : `வேலைவாய்ப்பு "${job.titleTa}" மூடப்பட்டது.`,
                          )
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                          job.status === 'ACTIVE'
                            ? 'bg-[#FEF9C3] hover:bg-[#FACC15] text-[#14532D]'
                            : 'bg-[#15803D] hover:bg-[#14532D] text-white'
                        }`}
                      >
                        {job.status === 'ACTIVE' ? 'மூடுக (Close Job)' : 'மீண்டும் திற (Reopen)'}
                      </button>

                      <button
                        type="button"
                        disabled={busyActionId === job.id}
                        onClick={() => {
                          if (!window.confirm(`"${job.titleTa}" வேலைவாய்ப்பை நீக்கவா?`)) return
                          void runMutation(
                            job.id,
                            async () => {
                              await deleteJob(job.id)
                              setJobsList((prev) => prev.filter((j) => j.id !== job.id))
                            },
                            `வேலைவாய்ப்பு "${job.titleTa}" நீக்கப்பட்டது.`,
                          )
                        }}
                        className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg text-xs font-bold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: NEWS & BROADCASTS LIVE CRUD */}
        {activeTab === 'broadcast' && (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-5">
            <div className="border-b border-[#E2E8F0] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-black text-[#14532D]">
                  சமுதாய செய்திகள் &amp; அதிகாரப்பூர்வ அறிவிப்புகள் (Live News CRUD)
                </h3>
                <p className="text-xs text-[#64748B]">
                  இங்கே பதிவிடும் அறிவிப்புகள் நேரடியாக இணையதளம் மற்றும் செயலியில் தோன்றும்.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (showNewsForm) {
                    resetNewsForm()
                  } else {
                    setEditingNewsId(null)
                    setShowNewsForm(true)
                  }
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#14532D] text-white text-xs font-bold cursor-pointer"
              >
                <PlusCircle className="w-4 h-4 text-[#FACC15]" />
                <span>{showNewsForm ? 'படிவத்தை மூடு' : 'புதிய அறிவிப்பு இடு'}</span>
              </button>
            </div>

            {showNewsForm && (
              <form
                onSubmit={handleCreateNews}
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
                      value={newsForm.titleTa}
                      onChange={(e) => setNewsForm({ ...newsForm, titleTa: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                      placeholder="எ.கா. 2026 மாணவர் கல்வி உதவித்தொகை அறிவிப்பு"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
                      Title (English)
                    </label>
                    <input
                      type="text"
                      value={newsForm.titleEn}
                      onChange={(e) => setNewsForm({ ...newsForm, titleEn: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                      placeholder="e.g. 2026 Student Scholarship Announcement"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
                      வகை (Category) *
                    </label>
                    <select
                      value={newsForm.category}
                      onChange={(e) =>
                        setNewsForm({
                          ...newsForm,
                          category: e.target.value as ApiNewsRecord['category'],
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white font-bold"
                    >
                      {Object.entries(NEWS_CATEGORY_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
                      நிகழ்வு தேதி (Event Date)
                    </label>
                    <input
                      type="text"
                      value={newsForm.eventDate}
                      onChange={(e) => setNewsForm({ ...newsForm, eventDate: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                      placeholder="15 மே 2026"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
                      இடம் (Location)
                    </label>
                    <input
                      type="text"
                      value={newsForm.eventLocation}
                      onChange={(e) => setNewsForm({ ...newsForm, eventLocation: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                      placeholder="சேலம் தலைமை அலுவலகம்"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
                      சுருக்கம் (Summary Tamil) *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={newsForm.summaryTa}
                      onChange={(e) => setNewsForm({ ...newsForm, summaryTa: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
                      Summary (English)
                    </label>
                    <textarea
                      rows={2}
                      value={newsForm.summaryEn}
                      onChange={(e) => setNewsForm({ ...newsForm, summaryEn: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#1E293B] mb-1">
                    முழு விவரம் (Full Article Content)
                  </label>
                  <textarea
                    rows={3}
                    value={newsForm.content}
                    onChange={(e) => setNewsForm({ ...newsForm, content: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={resetNewsForm}
                    className="px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white text-xs font-bold cursor-pointer"
                  >
                    ரத்து செய்
                  </button>
                  <button
                    type="submit"
                    disabled={busyActionId === 'create-news' || busyActionId === editingNewsId}
                    className="px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#14532D] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {editingNewsId ? 'சேமி (Save Changes)' : 'வெளியிடு (Publish)'}
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-3">
              {newsList.length === 0 ? (
                <p className="text-xs text-[#64748B] py-6 text-center">செய்திகள் ஏதுமில்லை.</p>
              ) : (
                newsList.map((article) => (
                  <div
                    key={article.id}
                    className="p-4 rounded-xl border border-[#E2E8F0] bg-[#FAFAF5] flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#14532D] text-[#FACC15] text-[10px] font-black">
                          <Bell className="w-3 h-3" />
                          {NEWS_CATEGORY_LABELS[article.category]}
                        </span>
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                            article.isPublished
                              ? 'bg-[#DCFCE7] text-[#14532D]'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {article.isPublished ? 'PUBLISHED' : 'DRAFT'}
                        </span>
                        {article.eventDate && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#64748B]">
                            <Calendar className="w-3 h-3" /> {article.eventDate}
                          </span>
                        )}
                        {article.eventLocation && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#64748B]">
                            <MapPin className="w-3 h-3" /> {article.eventLocation}
                          </span>
                        )}
                      </div>
                      <h4 className="font-bold text-sm text-[#14532D]">{article.titleTa}</h4>
                      <p className="text-xs text-[#475569] leading-relaxed">{article.summaryTa}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busyActionId === article.id}
                        onClick={() => handleStartEditNews(article)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-xs font-bold text-[#14532D] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>திருத்து (Edit)</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyActionId === article.id}
                        onClick={() =>
                          void runMutation(
                            article.id,
                            async () => {
                              const updated = await updateNews(article.id, {
                                isPublished: !article.isPublished,
                              })
                              setNewsList((prev) =>
                                prev.map((n) => (n.id === article.id ? updated : n)),
                              )
                            },
                            article.isPublished
                              ? 'அறிவிப்பு வரைவாக (Draft) மாற்றப்பட்டது.'
                              : 'அறிவிப்பு வெளியிடப்பட்டது!',
                          )
                        }
                        className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-xs font-bold cursor-pointer"
                      >
                        {article.isPublished ? 'மறை (Unpublish)' : 'வெளியிடு (Publish)'}
                      </button>
                      <button
                        type="button"
                        disabled={busyActionId === article.id}
                        onClick={() => {
                          if (!window.confirm(`"${article.titleTa}" செய்தியை நீக்கவா?`)) return
                          void runMutation(
                            article.id,
                            async () => {
                              await deleteNews(article.id)
                              setNewsList((prev) => prev.filter((n) => n.id !== article.id))
                            },
                            'அறிவிப்பு நீக்கப்பட்டது.',
                          )
                        }}
                        className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 6: CONTACT ENQUIRIES INBOX */}
        {activeTab === 'contact' && (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xs space-y-4">
            <div className="border-b border-[#E2E8F0] pb-4">
              <h3 className="text-lg font-black text-[#14532D]">
                பொதுமக்கள் தொடர்பு வினவல்கள் (Contact Enquiries Inbox)
              </h3>
              <p className="text-xs text-[#64748B]">
                இணையதள தொடர்பு படிவம் மூலம் பெறப்பட்ட கோரிக்கைகள் மற்றும் உதவி விண்ணப்பங்கள்.
              </p>
            </div>
            {enquiriesList.length === 0 ? (
              <p className="text-xs text-[#64748B] py-6 text-center">
                தொடர்பு வினவல்கள் எதுவும் இல்லை (No contact enquiries yet).
              </p>
            ) : (
              <div className="space-y-3">
                {enquiriesList.map((enq) => (
                  <div
                    key={enq.id}
                    className="p-4 rounded-xl border border-[#E2E8F0] bg-[#FAFAF5] space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-extrabold text-sm text-[#14532D]">
                          {enq.name} • {enq.mobile}
                        </span>
                        <span className="text-[11px] text-[#64748B] block">
                          {enq.district} • {enq.subject} •{' '}
                          {new Date(enq.createdAt).toLocaleString('ta-IN')}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-black px-2.5 py-1 rounded-full ${
                          enq.status === 'RESOLVED'
                            ? 'bg-[#DCFCE7] text-[#14532D]'
                            : enq.status === 'IN_PROGRESS'
                              ? 'bg-[#FEF9C3] text-[#854D0E]'
                              : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {enq.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#1E293B] bg-white p-3 rounded-lg border border-[#E2E8F0] leading-relaxed">
                      {enq.message}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <a
                        href={`tel:${enq.mobile}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#DCFCE7] text-[#14532D] text-xs font-bold"
                      >
                        <PhoneCall className="w-3.5 h-3.5 text-[#15803D]" />
                        <span>அழைக்க</span>
                      </a>
                      <a
                        href={`https://wa.me/917305347667?text=${encodeURIComponent(
                          `குறும்பர் நிர்வாக வினவல்:\nபெயர்: ${enq.name}\nகைபேசி: ${enq.mobile}\nமாவட்டம்: ${enq.district}\nபொருள்: ${enq.subject}\nசெய்தி: ${enq.message}`,
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>WhatsApp (+91 73053 47667)</span>
                      </a>
                      <a
                        href={`https://wa.me/91${enq.mobile.replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(
                          `வணக்கம் ${enq.name}, குறும்பர் சமுதாய நல வாரியம் சார்பாக உங்கள் "${enq.subject}" வினவலுக்கு தொடர்பு கொள்கிறோம்.`,
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>பயனருக்கு WhatsApp</span>
                      </a>
                      {enq.status !== 'IN_PROGRESS' && (
                        <button
                          type="button"
                          disabled={busyActionId === enq.id}
                          onClick={() =>
                            void runMutation(
                              enq.id,
                              async () => {
                                const updated = await updateEnquiryStatus(enq.id, 'IN_PROGRESS')
                                setEnquiriesList((prev) =>
                                  prev.map((x) => (x.id === enq.id ? updated : x)),
                                )
                              },
                              'வினவல் பரிசீலனையில் (In Progress) குறிக்கப்பட்டது.',
                            )
                          }
                          className="px-3 py-1.5 rounded-lg bg-[#FEF9C3] hover:bg-[#FACC15] text-[#14532D] text-xs font-bold cursor-pointer"
                        >
                          பரிசீலனையில் (In Progress)
                        </button>
                      )}
                      {enq.status !== 'RESOLVED' && (
                        <button
                          type="button"
                          disabled={busyActionId === enq.id}
                          onClick={() =>
                            void runMutation(
                              enq.id,
                              async () => {
                                const updated = await updateEnquiryStatus(enq.id, 'RESOLVED')
                                setEnquiriesList((prev) =>
                                  prev.map((x) => (x.id === enq.id ? updated : x)),
                                )
                              },
                              'வினவல் தீர்க்கப்பட்டது (Resolved).',
                            )
                          }
                          className="px-3 py-1.5 rounded-lg bg-[#15803D] hover:bg-[#14532D] text-white text-xs font-bold cursor-pointer"
                        >
                          தீர்க்கப்பட்டது (Resolve)
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyActionId === enq.id}
                        onClick={() => {
                          if (!window.confirm(`"${enq.name}" வினவலை நீக்கவா?`)) return
                          void runMutation(
                            enq.id,
                            async () => {
                              await deleteContactEnquiry(enq.id)
                              setEnquiriesList((prev) => prev.filter((x) => x.id !== enq.id))
                            },
                            'வினவல் நீக்கப்பட்டது.',
                          )
                        }}
                        className="ml-auto p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 cursor-pointer"
                        title="Delete Enquiry"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'gallery' && (
          <GalleryAdminTab
            photos={galleryPhotos}
            setPhotos={setGalleryPhotos}
            busyActionId={busyActionId}
            runMutation={runMutation}
          />
        )}

        {activeTab === 'settings' && (
          <SiteSettingsAdminTab
            settings={siteSettings}
            setSettings={setSiteSettings}
            busyActionId={busyActionId}
            runMutation={runMutation}
          />
        )}

        {/* TAB 7: BRAND & SHOP ADVERTISEMENTS */}
        {activeTab === 'ads' && (
          <ShopAdsAdminTab
            adsList={adsList}
            busyActionId={busyActionId}
            onShowToast={showToast}
            onCreateAd={async (payload: ShopAdPayload) => {
              await runMutation(
                'create-ad',
                async () => {
                  const created = await createAd(payload)
                  setAdsList((prev) => [created, ...prev])
                },
                'புதிய கடை விளம்பரம் வெற்றிகரமாக வெளியிடப்பட்டது.',
              )
            }}
            onUpdateAd={async (id: string, payload: Partial<ShopAdPayload>) => {
              await runMutation(
                id,
                async () => {
                  const updated = await updateAd(id, payload)
                  setAdsList((prev) => prev.map((x) => (x.id === id ? updated : x)))
                },
                'கடை விளம்பரம் புதுப்பிக்கப்பட்டது.',
              )
            }}
            onDeleteAd={async (id: string) => {
              await runMutation(
                id,
                async () => {
                  await deleteAd(id)
                  setAdsList((prev) => prev.filter((x) => x.id !== id))
                },
                'கடை விளம்பரம் நீக்கப்பட்டது.',
              )
            }}
          />
        )}
      </main>

      {/* Account & Password Modal */}
      {showAccountModal && adminUser && (
        <AdminAccountModal
          adminUser={adminUser}
          onClose={() => setShowAccountModal(false)}
          onShowToast={showToast}
        />
      )}

      {/* Member Details Modal */}
      {selectedMember && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 border border-[#E2E8F0] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h3 className="font-black text-base text-[#14532D]">
                விண்ணப்ப விவரம் • {selectedMember.membershipId}
              </h3>
              <button
                type="button"
                aria-label="Close member details"
                onClick={() => setSelectedMember(null)}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-4 bg-[#FAFAF5] p-4 rounded-2xl border border-[#E2E8F0]">
              <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-[#15803D] shrink-0">
                <img
                  src={selectedMember.photoUrl || '/images/member_avatar.png'}
                  alt={selectedMember.nameEn}
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <span className="text-base font-black text-[#14532D] block">
                  {selectedMember.nameTa}
                </span>
                <span className="text-xs text-[#64748B] block">{selectedMember.nameEn}</span>
                <span className="text-xs font-bold text-[#1E293B] block mt-1">
                  {selectedMember.mobile}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <span className="text-[#64748B] block">மாவட்டம்:</span>
                <strong className="text-[#1E293B]">{selectedMember.district}</strong>
              </div>
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <span className="text-[#64748B] block">குலம்:</span>
                <strong className="text-[#1E293B]">{selectedMember.kulam}</strong>
              </div>
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <span className="text-[#64748B] block">ஆதார் குறியீடு:</span>
                <strong className="text-[#1E293B] font-mono">
                  {selectedMember.aadhaarMasked || '—'}
                </strong>
              </div>
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <span className="text-[#64748B] block">தற்போதைய நிலை:</span>
                <strong
                  className={
                    selectedMember.status === 'APPROVED'
                      ? 'text-[#15803D]'
                      : selectedMember.status === 'PENDING'
                        ? 'text-[#CA8A04]'
                        : 'text-red-600'
                  }
                >
                  {selectedMember.status}
                </strong>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              {selectedMember.status !== 'APPROVED' && (
                <button
                  type="button"
                  disabled={busyActionId === selectedMember.id}
                  onClick={() => handleMemberStatus(selectedMember, 'APPROVED')}
                  className="flex-1 py-2.5 bg-[#15803D] hover:bg-[#14532D] text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  அங்கீகரி (Approve)
                </button>
              )}
              {selectedMember.status === 'PENDING' && (
                <button
                  type="button"
                  disabled={busyActionId === selectedMember.id}
                  onClick={() => handleMemberStatus(selectedMember, 'REJECTED')}
                  className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  மறுக்க (Reject)
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                className="px-4 py-2.5 border border-[#CBD5E1] rounded-xl text-xs font-bold cursor-pointer"
              >
                மூடுக
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Matrimony Horoscope Review & A4 Biodata Modal */}
      {selectedMatrimony && (
        <div className="fixed inset-0 bg-black/65 z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[94vh] flex flex-col border border-[#E2E8F0] shadow-2xl overflow-hidden my-auto">
            <div className="flex items-center justify-between px-5 py-4 bg-[#14532D] text-white shrink-0">
              <div className="min-w-0">
                <h3 className="font-black text-sm sm:text-base truncate">
                  வரன் &amp; ஜாதக சரிபார்ப்பு • {selectedMatrimony.profileId} ({selectedMatrimony.nameTa})
                </h3>
                <p className="text-[11px] text-white/80 truncate">
                  {selectedMatrimony.profession} • {selectedMatrimony.district}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMatrimony(null)}
                aria-label="Close matrimony review modal"
                className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
              {loadingMatrimonyDetail && (
                <div className="p-3 rounded-xl bg-[#DCFCE7] text-[#14532D] text-xs font-bold flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>ஜாதக ஆவணம் பதிவிறக்கப்படுகிறது...</span>
                </div>
              )}
              <MatrimonyBiodataSheet profile={selectedMatrimony} />
            </div>

            <div className="px-5 py-4 bg-[#FAFAF5] border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                {selectedMatrimony.status !== 'APPROVED' && (
                  <button
                    type="button"
                    disabled={
                      !selectedMatrimony.hasHoroscope ||
                      busyActionId === selectedMatrimony.id
                    }
                    onClick={() => handleMatrimonyStatus(selectedMatrimony, 'APPROVED')}
                    className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#14532D] disabled:bg-[#94A3B8] text-white text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
                  >
                    <CheckCircle className="w-4 h-4 text-[#FACC15]" />
                    <span>ஜாதகம் அங்கீகரி &amp; போன் எண் திற</span>
                  </button>
                )}
                {selectedMatrimony.status === 'PENDING' && (
                  <button
                    type="button"
                    disabled={busyActionId === selectedMatrimony.id}
                    onClick={() => handleMatrimonyStatus(selectedMatrimony, 'REJECTED')}
                    className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>மறுக்க</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedMatrimony(null)}
                className="min-h-[42px] px-4 py-2 border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] rounded-xl text-xs font-bold text-[#1E293B] cursor-pointer"
              >
                மூடுக
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

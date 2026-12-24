import React, { useEffect, useState } from 'react'
import { KeyRound, ShieldCheck, UserPlus, X } from 'lucide-react'
import {
  changeAdminPassword,
  createAdminUser,
  fetchAdminUsers,
  type AdminUserInfo,
  type ApiAdminUserSummary,
} from '../lib/adminApi'

interface AdminAccountModalProps {
  adminUser: AdminUserInfo
  onClose: () => void
  onShowToast: (message: string, isError?: boolean) => void
}

export default function AdminAccountModal({
  adminUser,
  onClose,
  onShowToast,
}: AdminAccountModalProps) {
  const [currentPassword, setCurrentPassword] = useState<string>('')
  const [newPassword, setNewPassword] = useState<string>('')
  const [confirmPassword, setConfirmPassword] = useState<string>('')
  const [isChangingPassword, setIsChangingPassword] = useState<boolean>(false)

  const [users, setUsers] = useState<ApiAdminUserSummary[]>([])
  const [newAdminEmail, setNewAdminEmail] = useState<string>('')
  const [newAdminName, setNewAdminName] = useState<string>('')
  const [newAdminPassword, setNewAdminPassword] = useState<string>('')
  const [newAdminRole, setNewAdminRole] = useState<'MODERATOR' | 'SUPER_ADMIN'>('MODERATOR')
  const [isCreatingAdmin, setIsCreatingAdmin] = useState<boolean>(false)

  useEffect(() => {
    if (adminUser.role !== 'SUPER_ADMIN') return
    void fetchAdminUsers()
      .then((data) => setUsers(data))
      .catch(() => {
        // Ignore non-critical list error
      })
  }, [adminUser.role])

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (newPassword !== confirmPassword) {
      onShowToast('புதிய கடவுச்சொல் பொருந்தவில்லை (New passwords do not match).', true)
      return
    }
    setIsChangingPassword(true)
    try {
      await changeAdminPassword({
        email: adminUser.email,
        currentPassword,
        newPassword,
      })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      onShowToast('கடவுச்சொல் வெற்றிகரமாக மாற்றப்பட்டது (Password updated).')
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : 'கடவுச்சொல் மாற்ற முடியவில்லை.',
        true,
      )
    } finally {
      setIsChangingPassword(false)
    }
  }

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsCreatingAdmin(true)
    try {
      const created = await createAdminUser({
        email: newAdminEmail.trim(),
        name: newAdminName.trim(),
        password: newAdminPassword,
        role: newAdminRole,
      })
      setUsers((prev) => [created, ...prev])
      setNewAdminEmail('')
      setNewAdminName('')
      setNewAdminPassword('')
      onShowToast(`புதிய நிர்வாகி (${created.email}) உருவாக்கப்பட்டார்.`)
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : 'நிர்வாகி உருவாக்க முடியவில்லை.',
        true,
      )
    } finally {
      setIsCreatingAdmin(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 space-y-6 border border-[#E2E8F0] shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
          <h3 className="font-black text-base text-[#14532D] flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#15803D]" />
            <span>கடவுச்சொல் &amp; நிர்வாகிகள் (Password &amp; Admin Users)</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F1F5F9] flex items-center justify-center text-[#475569] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Change Own Password */}
        <form
          onSubmit={(e) => void handleChangePassword(e)}
          className="bg-[#FAFAF5] border border-[#E2E8F0] rounded-2xl p-4 space-y-3"
        >
          <h4 className="text-sm font-black text-[#14532D]">
            கடவுச்சொல் மாற்று ({adminUser.email})
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="password"
              required
              minLength={8}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current Password *"
              className="px-3 py-2 rounded-xl border border-[#CBD5E1] bg-white text-xs"
            />
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New Password (8+ chars) *"
              className="px-3 py-2 rounded-xl border border-[#CBD5E1] bg-white text-xs"
            />
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm New Password *"
              className="px-3 py-2 rounded-xl border border-[#CBD5E1] bg-white text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={isChangingPassword}
            className="px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#14532D] text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
          >
            {isChangingPassword ? 'மாற்றப்படுகிறது...' : 'கடவுச்சொல்லை மாற்று (Update Password)'}
          </button>
        </form>

        {/* Create New Admin User (SUPER_ADMIN only) */}
        {adminUser.role === 'SUPER_ADMIN' && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => void handleCreateAdmin(e)}
              className="bg-[#FAFAF5] border border-[#E2E8F0] rounded-2xl p-4 space-y-3"
            >
              <h4 className="text-sm font-black text-[#14532D] flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-[#15803D]" />
                <span>புதிய நிர்வாகி சேர்க்க (Add New Admin User)</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="email"
                  required
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="Email *"
                  className="px-3 py-2 rounded-xl border border-[#CBD5E1] bg-white text-xs"
                />
                <input
                  type="text"
                  required
                  minLength={2}
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  placeholder="Full Name *"
                  className="px-3 py-2 rounded-xl border border-[#CBD5E1] bg-white text-xs"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newAdminPassword}
                  onChange={(e) => setNewAdminPassword(e.target.value)}
                  placeholder="Set Password (8+ chars) *"
                  className="px-3 py-2 rounded-xl border border-[#CBD5E1] bg-white text-xs"
                />
                <select
                  value={newAdminRole}
                  onChange={(e) =>
                    setNewAdminRole(e.target.value as 'MODERATOR' | 'SUPER_ADMIN')
                  }
                  className="px-3 py-2 rounded-xl border border-[#CBD5E1] bg-white text-xs"
                >
                  <option value="MODERATOR">MODERATOR</option>
                  <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={isCreatingAdmin}
                className="px-4 py-2 rounded-xl bg-[#14532D] hover:bg-[#15803D] text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                {isCreatingAdmin ? 'உருவாக்கப்படுகிறது...' : 'நிர்வாகியைச் சேர் (Create Admin)'}
              </button>
            </form>

            {users.length > 0 && (
              <div className="space-y-2">
                <h5 className="text-xs font-black text-[#475569] uppercase">
                  தற்போதைய நிர்வாகிகள் ({users.length})
                </h5>
                <div className="space-y-1.5">
                  {users.map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs"
                    >
                      <div>
                        <span className="font-bold text-[#14532D]">{u.name}</span>{' '}
                        <span className="text-[#64748B] font-mono">({u.email})</span>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#14532D] text-[10px] font-black">
                        <ShieldCheck className="w-3 h-3" />
                        {u.role}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, Crown, User as UserIcon, Check, Search, 
  RefreshCw, Sparkles, AlertCircle, X, ChevronDown, CheckCircle2,
  ArrowLeft, HardDrive, Database, Users
} from 'lucide-react';
import { User, UserRole } from '../types';

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  onUserUpdated?: () => void;
}

export const AdminModal: React.FC<AdminModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onUserUpdated
}) => {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [quickEmail, setQuickEmail] = useState<string>('');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [isGrantingQuick, setIsGrantingQuick] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [dbStatus, setDbStatus] = useState<any>(null);

  const fetchUsers = async () => {
    if (!currentUser) return;
    setIsLoading(true);
    try {
      const res = await fetch('/api/admin/users', {
        headers: {
          'x-user-id': currentUser.id
        }
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.users)) {
        setUsers(data.users);
      } else {
        setStatusMessage({ type: 'error', text: data.error || 'Failed to load users list' });
      }
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Error connecting to admin API' });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchDbStatus = async () => {
    try {
      const res = await fetch('/api/database/status');
      const data = await res.json();
      if (data.success) {
        setDbStatus(data);
      }
    } catch (e) {
      // Ignore
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchUsers();
      fetchDbStatus();
    }
  }, [isOpen]);

  const handleUpdateRole = async (identifier: string, role: UserRole) => {
    if (!currentUser) return;
    setActionLoadingId(identifier);
    try {
      const res = await fetch('/api/admin/update-role', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUser.id
        },
        body: JSON.stringify({ identifier, role })
      });
      const data = await res.json();
      if (data.success) {
        setStatusMessage({ type: 'success', text: data.message || `Role updated to ${role}` });
        await fetchUsers();
        if (onUserUpdated) onUserUpdated();
      } else {
        setStatusMessage({ type: 'error', text: data.error || 'Failed to update role' });
      }
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Network error updating role' });
    } finally {
      setActionLoadingId(null);
      setTimeout(() => setStatusMessage(null), 4000);
    }
  };

  const handleGrantQuickPremium = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !quickEmail.trim()) return;

    setIsGrantingQuick(true);
    try {
      const res = await fetch('/api/admin/grant-premium', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUser.id
        },
        body: JSON.stringify({ email: quickEmail.trim() })
      });
      const data = await res.json();
      if (data.success) {
        setStatusMessage({ type: 'success', text: data.message || `Premium granted to ${quickEmail}` });
        setQuickEmail('');
        await fetchUsers();
        if (onUserUpdated) onUserUpdated();
      } else {
        setStatusMessage({ type: 'error', text: data.error || 'Could not grant premium' });
      }
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Network error granting premium' });
    } finally {
      setIsGrantingQuick(false);
      setTimeout(() => setStatusMessage(null), 4000);
    }
  };

  const handleManualUploadReset = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch('/api/admin/reset-daily-uploads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUser.id
        }
      });
      const data = await res.json();
      if (data.success) {
        setStatusMessage({ type: 'success', text: `Daily upload limits reset for all users!` });
        await fetchUsers();
        if (onUserUpdated) onUserUpdated();
      } else {
        setStatusMessage({ type: 'error', text: data.error || 'Failed to reset daily uploads' });
      }
    } catch (e: any) {
      setStatusMessage({ type: 'error', text: e.message || 'Network error' });
    }
  };

  if (!isOpen) return null;

  const filteredUsers = users.filter(u => 
    u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const premiumCount = users.filter(u => u.role === 'premium' || u.role === 'owner').length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div 
        id="admin-modal"
        className="bg-[#121212] border border-[#262626] w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden text-white"
      >
        {/* Header with Back Navigation */}
        <div className="px-6 py-4 border-b border-[#262626] flex items-center justify-between bg-[#171717]/90 shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#A1A1AA] hover:text-white hover:bg-[#27272A] rounded-xl transition-colors cursor-pointer border border-[#2F2F2F] hover:border-[#3F3F3F]"
              title="Return to Chat"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="font-medium">Back</span>
            </button>
            <div className="p-2 bg-rose-500/10 text-rose-400 rounded-xl border border-rose-500/20">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white tracking-tight">Owner Admin Control Hub</h3>
                <span className="text-[10px] bg-rose-500/20 text-rose-300 font-bold px-2 py-0.5 rounded-full border border-rose-500/30">
                  Build X System Control
                </span>
              </div>
              <p className="text-xs text-[#8E8E93]">Manage registered users, upgrade accounts to Premium, and monitor database</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-[#8E8E93] hover:text-white hover:bg-[#262626] rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Notification Banner */}
        {statusMessage && (
          <div className={`px-6 py-3 border-b flex items-center gap-2 text-xs font-medium ${
            statusMessage.type === 'success' 
              ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300' 
              : 'bg-rose-950/40 border-rose-500/30 text-rose-300'
          }`}>
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* Scrollable Content Body */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1 custom-scrollbar">
          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-[#171717] border border-[#262626] flex items-center justify-between">
              <div>
                <span className="text-[10px] text-neutral-400 uppercase tracking-wider block font-semibold">Total Users</span>
                <span className="text-xl font-bold text-white">{users.length}</span>
              </div>
              <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                <Users className="w-4 h-4" />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#171717] border border-[#262626] flex items-center justify-between">
              <div>
                <span className="text-[10px] text-neutral-400 uppercase tracking-wider block font-semibold">Premium / Owners</span>
                <span className="text-xl font-bold text-amber-300">{premiumCount}</span>
              </div>
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                <Crown className="w-4 h-4" />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#171717] border border-[#262626] flex items-center justify-between">
              <div>
                <span className="text-[10px] text-neutral-400 uppercase tracking-wider block font-semibold">Database Engine</span>
                <span className="text-sm font-bold text-emerald-400 uppercase">{dbStatus?.engine || 'MariaDB / SQL'}</span>
              </div>
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <Database className="w-4 h-4" />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#171717] border border-[#262626] flex items-center justify-between">
              <div>
                <span className="text-[10px] text-neutral-400 uppercase tracking-wider block font-semibold">Total Messages</span>
                <span className="text-xl font-bold text-white">{dbStatus?.stats?.messageCount ?? 0}</span>
              </div>
              <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                <HardDrive className="w-4 h-4" />
              </div>
            </div>
          </div>

          {/* Quick Grant Premium Form */}
          <div className="p-5 rounded-2xl bg-gradient-to-r from-amber-950/30 via-[#1A1A1A] to-[#171717] border border-amber-500/30 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Instant 1-Click Upgrade to Premium</h4>
            </div>
            <p className="text-[11px] text-[#A1A1AA]">
              Enter a customer's registered email to instantly upgrade them to the Premium plan (unlimited photo uploads & high speed).
            </p>
            <form onSubmit={handleGrantQuickPremium} className="flex gap-2">
              <input
                type="email"
                placeholder="customer@example.com"
                value={quickEmail}
                onChange={(e) => setQuickEmail(e.target.value)}
                required
                className="flex-1 px-3.5 py-2 bg-[#212121] border border-[#333333] rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-amber-500 transition-colors"
              />
              <button
                type="submit"
                disabled={isGrantingQuick}
                className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all shadow-md cursor-pointer disabled:opacity-50"
              >
                <Crown className="w-3.5 h-3.5" />
                <span>{isGrantingQuick ? 'Granting...' : 'Grant Premium Plan'}</span>
              </button>
            </form>
          </div>

          {/* User Management Table */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold text-white">Registered Users Directory</h4>
                <p className="text-xs text-[#8E8E93]">Manage roles, view uploaded photos, and grant permissions</p>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search users by name, email, or role..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8 pr-3 py-1.5 bg-[#1C1C1C] border border-[#2F2F2F] rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-indigo-500 transition-colors w-64"
                  />
                </div>
                <button
                  onClick={fetchUsers}
                  disabled={isLoading}
                  className="p-1.5 bg-[#1C1C1C] hover:bg-[#262626] border border-[#2F2F2F] text-neutral-300 rounded-xl transition-colors cursor-pointer"
                  title="Refresh user list"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  onClick={handleManualUploadReset}
                  className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Force reset all user upload counters to 0 (automatically runs every night at 12:00 AM)"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Reset Upload Limits (12 AM)</span>
                </button>
              </div>
            </div>

            {isLoading && users.length === 0 ? (
              <div className="p-8 text-center text-xs text-neutral-400">Loading user database...</div>
            ) : filteredUsers.length === 0 ? (
              <div className="p-8 text-center text-xs text-neutral-500 bg-[#171717] rounded-2xl border border-[#262626]">
                No users found matching your search.
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-[#262626] bg-[#171717]">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#1F1F1F] text-[#A1A1AA] uppercase tracking-wider text-[10px] font-semibold border-b border-[#262626]">
                      <tr>
                        <th className="px-4 py-3">User</th>
                        <th className="px-4 py-3">Role</th>
                        <th className="px-4 py-3">Uploads</th>
                        <th className="px-4 py-3">Created</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#262626]">
                      {filteredUsers.map((u) => {
                        const isActionLoading = actionLoadingId === u.id;
                        return (
                          <tr key={u.id} className="hover:bg-[#1E1E1E] transition-colors">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-lg bg-neutral-800 flex items-center justify-center font-bold text-white text-[11px]">
                                  {u.name ? u.name[0].toUpperCase() : 'U'}
                                </div>
                                <div>
                                  <div className="font-semibold text-white">{u.name}</div>
                                  <div className="text-[11px] text-neutral-400 font-mono">{u.email}</div>
                                </div>
                              </div>
                            </td>

                            <td className="px-4 py-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1 ${
                                u.role === 'owner'
                                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                  : u.role === 'premium'
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                  : u.role === 'developer'
                                  ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                                  : 'bg-neutral-800 text-neutral-400 border border-neutral-700'
                              }`}>
                                {u.role === 'owner' ? <ShieldCheck className="w-3 h-3 text-rose-400" /> : u.role === 'premium' ? <Crown className="w-3 h-3 text-amber-400" /> : null}
                                {u.role}
                              </span>
                            </td>

                            <td className="px-4 py-3 text-neutral-300 font-mono">
                              {u.uploadsCount ?? 0} photos
                            </td>

                            <td className="px-4 py-3 text-neutral-400 text-[11px]">
                              {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'N/A'}
                            </td>

                            <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end gap-2">
                                {u.role === 'free' ? (
                                  <button
                                    onClick={() => handleUpdateRole(u.id, 'premium')}
                                    disabled={isActionLoading}
                                    className="px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-[11px] font-semibold transition-all cursor-pointer"
                                    title="Make Premium"
                                  >
                                    Upgrade to Premium
                                  </button>
                                ) : u.role === 'premium' ? (
                                  <button
                                    onClick={() => handleUpdateRole(u.id, 'free')}
                                    disabled={isActionLoading}
                                    className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-300 text-[11px] font-medium transition-all cursor-pointer"
                                    title="Revoke Premium"
                                  >
                                    Revoke Premium
                                  </button>
                                ) : null}

                                <select
                                  value={u.role}
                                  onChange={(e) => handleUpdateRole(u.id, e.target.value as UserRole)}
                                  disabled={isActionLoading}
                                  className="px-2 py-1 bg-[#212121] border border-[#333333] rounded-lg text-[11px] text-neutral-300 focus:outline-none focus:border-indigo-500 cursor-pointer"
                                >
                                  <option value="free">Free</option>
                                  <option value="premium">Premium</option>
                                  <option value="developer">Developer</option>
                                  <option value="owner">Owner</option>
                                </select>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-[#242424] bg-[#171717] flex items-center justify-between text-xs text-neutral-400 shrink-0">
          <span>Logged in as: <strong className="text-white">{currentUser?.email}</strong></span>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#A1A1AA] hover:text-white hover:bg-[#27272A] rounded-xl transition-colors cursor-pointer border border-[#2F2F2F]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Chat</span>
            </button>
            <button
              onClick={onClose}
              className="px-4 py-1.5 bg-[#262626] hover:bg-[#333333] text-white rounded-xl font-medium transition-colors cursor-pointer"
            >
              Close Admin Hub
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

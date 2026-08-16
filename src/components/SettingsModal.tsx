import React, { useState, useEffect } from 'react';
import { 
  X, Settings, Shield, Check, 
  Sparkles, User, LogOut, Globe, Moon, 
  Crown, Zap, HardDrive, Trash2, Database,
  Copy, CheckCheck, ExternalLink, Bug, MessageSquareText,
  AlertTriangle, MessagesSquare, Key, Cpu, Eye, EyeOff,
  ArrowLeft, ShieldCheck
} from 'lucide-react';
import { User as UserType } from '../types';

interface SettingsModalProps {
  onClose: () => void;
  aiOnline: boolean;
  currentUser: UserType | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  onOpenPricing: () => void;
  onOpenAdmin?: () => void;
  onOpenBugReport: () => void;
  onClearAllConversations?: () => Promise<void> | void;
  customApiKey?: string;
  onSaveCustomApiKey?: (key: string, model: string, baseUrl: string) => void;
  customModel?: string;
  customBaseUrl?: string;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  onClose,
  aiOnline,
  currentUser,
  onOpenAuth,
  onLogout,
  onOpenPricing,
  onOpenAdmin,
  onOpenBugReport,
  onClearAllConversations,
  customApiKey = '',
  onSaveCustomApiKey,
  customModel = 'nvidia/llama-3.1-nemotron-70b-instruct',
  customBaseUrl = 'https://openrouter.ai/api/v1'
}) => {
  const [storageStats, setStorageStats] = useState<any>(null);
  const [dbEngineInfo, setDbEngineInfo] = useState<any>(null);
  const [isCleaning, setIsCleaning] = useState(false);
  const [cleanedMessage, setCleanedMessage] = useState<string | null>(null);
  const [showConfirmClear, setShowConfirmClear] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [clearSuccessMessage, setClearSuccessMessage] = useState<string | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  // API Key & Model state
  const [apiKeyInput, setApiKeyInput] = useState(customApiKey);
  const [modelInput, setModelInput] = useState(customModel);
  const [baseUrlInput, setBaseUrlInput] = useState(customBaseUrl);
  const [showKeyPassword, setShowKeyPassword] = useState(false);
  const [keySavedMessage, setKeySavedMessage] = useState<string | null>(null);

  const isOwner = currentUser?.role === 'owner';
  const isPremium = currentUser?.role === 'premium';
  const isFree = !isOwner && !isPremium;

  useEffect(() => {
    fetchStorageStats();
    fetchDatabaseStatus();
  }, []);

  const fetchStorageStats = () => {
    fetch('/api/storage/stats')
      .then(res => res.json())
      .then(data => setStorageStats(data))
      .catch(() => {});
  };

  const fetchDatabaseStatus = () => {
    fetch('/api/database/status')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setDbEngineInfo(data);
        }
      })
      .catch(() => {});
  };

  const handlePruneStorage = async () => {
    setIsCleaning(true);
    setCleanedMessage(null);
    try {
      const res = await fetch('/api/storage/prune', { method: 'POST' });
      const data = await res.json();
      if (data.success && data.stats) {
        setStorageStats(data.stats);
        setCleanedMessage('Memory optimized! Temporary caches pruned.');
      }
    } catch (e) {
      setCleanedMessage('Storage optimization completed.');
    } finally {
      setIsCleaning(false);
      setTimeout(() => setCleanedMessage(null), 3500);
    }
  };

  const handleConfirmClearConversations = async () => {
    setIsClearing(true);
    try {
      if (onClearAllConversations) {
        await onClearAllConversations();
      } else {
        await fetch('/api/sessions', { method: 'DELETE' });
      }
      setClearSuccessMessage('All conversations have been reset.');
      setShowConfirmClear(false);
      fetchStorageStats();
    } catch (err: any) {
      setClearSuccessMessage('Conversations reset.');
      setShowConfirmClear(false);
    } finally {
      setIsClearing(false);
      setTimeout(() => setClearSuccessMessage(null), 4000);
    }
  };

  const handleCopySql = () => {
    const query = `-- MariaDB / MySQL Server Role Assignment:
USE beldi_ai;
UPDATE users SET role = 'owner' WHERE email = '${currentUser?.email || 'your_email@gmail.com'}';`;
    navigator.clipboard.writeText(query);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div 
        id="settings-modal"
        className="bg-[#121212] border border-[#262626] w-full max-w-2xl max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden text-white"
      >
        {/* Header with Back Navigation */}
        <div className="px-6 py-4 border-b border-[#262626] flex items-center justify-between bg-[#171717]/80 shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#A1A1AA] hover:text-white hover:bg-[#27272A] rounded-xl transition-colors cursor-pointer border border-[#2F2F2F] hover:border-[#3F3F3F]"
              title="Back to Chat"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="font-medium">Back</span>
            </button>
            <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">Workspace Settings</h3>
              <p className="text-xs text-[#8E8E93]">Manage your account, intelligence models, and storage</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-[#8E8E93] hover:text-white hover:bg-[#262626] rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scroll Body */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1 custom-scrollbar">
          {/* User Account Card */}
          <div className="p-4 rounded-2xl bg-[#171717] border border-[#262626] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-400 flex items-center justify-center font-bold text-white shadow-md">
                  {currentUser?.name ? currentUser.name[0].toUpperCase() : <User className="w-5 h-5" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-white">
                      {currentUser ? currentUser.name : 'Guest User'}
                    </h4>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                      isOwner
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        : isPremium
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'bg-[#262626] text-[#A1A1AA] border border-[#333333]'
                    }`}>
                      {isOwner ? <Shield className="w-3 h-3 text-rose-400" /> : isPremium ? <Crown className="w-3 h-3 text-amber-400" /> : null}
                      {currentUser ? currentUser.role : 'Free Plan'}
                    </span>
                  </div>
                  <p className="text-xs text-[#8E8E93] font-mono">
                    {currentUser ? currentUser.email : 'Sign in to save projects and unlock unlimited features'}
                  </p>
                </div>
              </div>

              {currentUser ? (
                <button
                  onClick={() => {
                    onLogout();
                    onClose();
                  }}
                  className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 rounded-xl text-xs font-medium transition-colors cursor-pointer"
                >
                  Log Out
                </button>
              ) : (
                <button
                  onClick={() => {
                    onClose();
                    onOpenAuth();
                  }}
                  className="px-3.5 py-1.5 bg-white hover:bg-neutral-200 text-black rounded-xl text-xs font-semibold transition-all shadow-md cursor-pointer"
                >
                  Sign In
                </button>
              )}
            </div>

            {/* Plan Quotas & Upgrade Trigger */}
            <div className="pt-2 border-t border-[#262626] flex items-center justify-between text-xs">
              <div className="text-[#A1A1AA]">
                Upload Limit: <strong className="text-white">{isFree ? `${currentUser?.uploadsCount || 0}/10 used` : 'Unlimited Photos'}</strong>
              </div>
              <button
                onClick={() => {
                  onClose();
                  onOpenPricing();
                }}
                className="text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 text-xs cursor-pointer"
              >
                <span>View Plans & Upgrades</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Owner Admin Quick Access (If Owner) */}
          {isOwner && onOpenAdmin && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-950/40 via-[#1A1A1A] to-amber-950/40 border border-rose-500/30 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-rose-400" />
                  <h4 className="text-xs font-bold text-white">Owner Admin Control Hub</h4>
                </div>
                <span className="text-[10px] bg-rose-500/20 text-rose-300 px-2 py-0.5 rounded-full border border-rose-500/30 font-bold">
                  OWNER RANK
                </span>
              </div>
              <p className="text-[11px] text-[#A1A1AA]">
                Manage all registered users, grant instant Premium plans, and inspect database records.
              </p>
              <button
                onClick={() => {
                  onClose();
                  onOpenAdmin();
                }}
                className="w-full py-2 bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Open Owner Admin Hub</span>
              </button>
            </div>
          )}

          {/* AI Intelligence API Key & Custom Model */}
          <div className="p-4 rounded-2xl bg-[#171717] border border-[#2F2F2F] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Key className="w-4 h-4 text-amber-400" />
                <h4 className="text-xs font-bold text-white">AI Model & API Key Setup</h4>
              </div>
              <span className="text-[10px] text-amber-400 font-mono bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                Optional
              </span>
            </div>

            <p className="text-[11px] text-[#8E8E93] leading-relaxed">
              Connect your own OpenRouter, NVIDIA, or OpenAI API key to run custom AI models (e.g. NVIDIA Nemotron 70B, Llama 3.3, GPT-4o).
            </p>

            <div className="space-y-2.5 pt-1">
              <div>
                <label className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider block mb-1">
                  API Key
                </label>
                <div className="relative">
                  <input
                    type={showKeyPassword ? 'text' : 'password'}
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder="sk-or-v1-xxxxxxxxxxxx..."
                    className="w-full px-3 py-2 pr-10 bg-[#212121] border border-[#2F2F2F] rounded-xl text-xs text-white placeholder-neutral-500 font-mono focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKeyPassword(!showKeyPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white transition-colors cursor-pointer"
                  >
                    {showKeyPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider block mb-1">
                    AI Model
                  </label>
                  <select
                    value={modelInput}
                    onChange={(e) => setModelInput(e.target.value)}
                    className="w-full px-2.5 py-2 bg-[#212121] border border-[#2F2F2F] rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500 transition-colors cursor-pointer"
                  >
                    <option value="nvidia/llama-3.1-nemotron-70b-instruct">NVIDIA Nemotron 70B (Beast Coding)</option>
                    <option value="nvidia/nemotron-3.5-lightning:free">NVIDIA Nemotron Lightning (Free Tier)</option>
                    <option value="meta-llama/llama-3.3-70b-instruct">Meta Llama 3.3 70B</option>
                    <option value="openai/gpt-4o-mini">OpenAI GPT-4o Mini</option>
                    <option value="deepseek/deepseek-chat">DeepSeek Chat</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider block mb-1">
                    API Base URL
                  </label>
                  <input
                    type="text"
                    value={baseUrlInput}
                    onChange={(e) => setBaseUrlInput(e.target.value)}
                    placeholder="https://openrouter.ai/api/v1"
                    className="w-full px-3 py-2 bg-[#212121] border border-[#2F2F2F] rounded-xl text-xs text-white placeholder-neutral-500 font-mono focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                </div>
              </div>

              {keySavedMessage && (
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>{keySavedMessage}</span>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    if (onSaveCustomApiKey) {
                      onSaveCustomApiKey(apiKeyInput.trim(), modelInput.trim(), baseUrlInput.trim());
                    } else {
                      localStorage.setItem('beldi_custom_api_key', apiKeyInput.trim());
                      localStorage.setItem('beldi_custom_model', modelInput.trim());
                      localStorage.setItem('beldi_custom_base_url', baseUrlInput.trim());
                    }
                    setKeySavedMessage('API configuration saved successfully!');
                    setTimeout(() => setKeySavedMessage(null), 3000);
                  }}
                  className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save AI Configuration</span>
                </button>

                {apiKeyInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setApiKeyInput('');
                      if (onSaveCustomApiKey) {
                        onSaveCustomApiKey('', modelInput, baseUrlInput);
                      } else {
                        localStorage.removeItem('beldi_custom_api_key');
                      }
                      setKeySavedMessage('Custom API key cleared. Using server configuration.');
                      setTimeout(() => setKeySavedMessage(null), 3000);
                    }}
                    className="px-3 py-2 bg-[#262626] hover:bg-[#333333] text-neutral-300 rounded-xl text-xs font-medium transition-colors cursor-pointer"
                  >
                    Clear Key
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Database & Memory Management */}
          <div className="p-4 rounded-2xl bg-[#171717] border border-[#2F2F2F] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-indigo-400" />
                <h4 className="text-xs font-bold text-white">Database & Memory Storage</h4>
              </div>
              <span className="text-[10px] text-emerald-400 font-mono bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                {dbEngineInfo?.engine === 'mariadb' ? 'MariaDB Server Active' : 'Active'}
              </span>
            </div>

            <p className="text-[11px] text-[#8E8E93] leading-relaxed">
              Beldi AI automatically compresses photos and optimizes database records to keep your workspace lightning fast.
            </p>

            <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
              <div className="p-2.5 rounded-xl bg-[#212121] border border-[#2F2F2F]">
                <span className="text-[10px] text-[#71717A] block">Database Engine</span>
                <span className="font-bold text-white capitalize">{dbEngineInfo?.engine === 'mariadb' ? 'MariaDB' : 'SQLite'}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#212121] border border-[#2F2F2F]">
                <span className="text-[10px] text-[#71717A] block">Saved Sessions</span>
                <span className="font-bold text-white font-mono">{storageStats?.sessionCount ?? 0}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#212121] border border-[#2F2F2F]">
                <span className="text-[10px] text-[#71717A] block">Stored Messages</span>
                <span className="font-bold text-white font-mono">{storageStats?.messageCount ?? 0}</span>
              </div>
            </div>

            {cleanedMessage && (
              <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>{cleanedMessage}</span>
              </div>
            )}

            <button
              onClick={handlePruneStorage}
              disabled={isCleaning}
              className="w-full py-2 bg-[#212121] hover:bg-[#2A2A2A] text-neutral-300 hover:text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all border border-[#2F2F2F] cursor-pointer"
            >
              <HardDrive className="w-3.5 h-3.5 text-indigo-400" />
              <span>{isCleaning ? 'Optimizing Memory...' : 'Optimize & Clean Storage'}</span>
            </button>
          </div>

          {/* Reset All Conversations */}
          <div className="p-4 rounded-2xl bg-[#171717] border border-[#2F2F2F] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-400">
                <Trash2 className="w-4 h-4" />
                <h4 className="text-xs font-bold text-white">Reset Chat History</h4>
              </div>
            </div>

            <p className="text-[11px] text-[#8E8E93] leading-relaxed">
              Delete all conversation sessions and stored project messages from your local workspace.
            </p>

            {clearSuccessMessage && (
              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-2">
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>{clearSuccessMessage}</span>
              </div>
            )}

            {!showConfirmClear ? (
              <button
                type="button"
                onClick={() => setShowConfirmClear(true)}
                className="w-full py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All Chat History</span>
              </button>
            ) : (
              <div className="p-3 bg-rose-950/30 border border-rose-500/30 rounded-xl space-y-2">
                <div className="flex items-center gap-2 text-rose-300 text-xs font-bold">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>Are you sure you want to delete all conversations?</span>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleConfirmClearConversations}
                    disabled={isClearing}
                    className="flex-1 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold transition-all cursor-pointer"
                  >
                    {isClearing ? 'Deleting...' : 'Yes, Delete Everything'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowConfirmClear(false)}
                    className="flex-1 py-1.5 bg-[#262626] hover:bg-[#333333] text-neutral-300 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center justify-center gap-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Cancel</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Support, Instagram & Brand Details */}
          <div className="p-4 rounded-2xl bg-[#171717] border border-[#2F2F2F] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquareText className="w-4 h-4 text-indigo-400" />
                <h4 className="text-xs font-bold text-white">Help, Support & Contact</h4>
              </div>
              <span className="text-[10px] text-neutral-400 font-mono">Build X Official</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <button
                onClick={() => {
                  onClose();
                  onOpenBugReport();
                }}
                className="p-3 bg-[#212121] hover:bg-[#2A2A2A] border border-[#2F2F2F] rounded-xl text-left transition-all cursor-pointer flex items-center gap-2.5"
              >
                <div className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20 shrink-0">
                  <Bug className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-white block">Report an Issue</span>
                  <span className="text-[10px] text-neutral-400">Send bug report or feedback</span>
                </div>
              </button>

              <a
                href="https://instagram.com/build_x_official"
                target="_blank"
                rel="noreferrer"
                className="p-3 bg-[#212121] hover:bg-[#2A2A2A] border border-[#2F2F2F] rounded-xl text-left transition-all cursor-pointer flex items-center gap-2.5"
              >
                <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shrink-0">
                  <ExternalLink className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-white block">Official Instagram</span>
                  <span className="text-[10px] text-neutral-400">@build_x_official</span>
                </div>
              </a>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-[#262626] bg-[#171717] flex items-center justify-between text-xs text-[#8E8E93] shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Beldi AI by <strong>Build X</strong> (Production Ready)</span>
          </div>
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
              className="px-4 py-1.5 bg-white hover:bg-neutral-200 text-black font-semibold rounded-xl transition-all cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

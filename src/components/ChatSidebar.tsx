import React, { useState } from 'react';
import { 
  Plus, MessageSquare, Trash2, Search, Sparkles, 
  Settings, Layers, ChevronRight, User, LogIn, LogOut,
  SquarePen, PanelLeftClose, PanelLeft, Crown, Zap, Bug,
  ExternalLink, MessageSquareText, ShieldCheck
} from 'lucide-react';
import { ChatSession, User as UserType } from '../types';
import { Logo } from './Logo';

interface ChatSidebarProps {
  sessions: ChatSession[];
  activeSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewSession: () => void;
  onDeleteSession: (id: string, e: React.MouseEvent) => void;
  onOpenSettings: () => void;
  onOpenAdmin?: () => void;
  onOpenPricing: () => void;
  onOpenBugReport: () => void;
  aiOnline: boolean;
  isOpen: boolean;
  onCloseMobile: () => void;
  onToggleSidebar: () => void;
  currentUser: UserType | null;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export const ChatSidebar: React.FC<ChatSidebarProps> = ({
  sessions,
  activeSessionId,
  onSelectSession,
  onNewSession,
  onDeleteSession,
  onOpenSettings,
  onOpenAdmin,
  onOpenPricing,
  onOpenBugReport,
  aiOnline,
  isOpen,
  onCloseMobile,
  onToggleSidebar,
  currentUser,
  onOpenAuth,
  onLogout
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredSessions = sessions.filter(s => 
    (s.title || 'Untitled Chat').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const isOwner = currentUser?.role === 'owner';
  const isPremium = currentUser?.role === 'premium';
  const isFree = !isOwner && !isPremium;

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          onClick={onCloseMobile}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 md:hidden animate-fadeIn"
        />
      )}

      {/* Sidebar Container */}
      <aside 
        id="chat-sidebar"
        className={`fixed md:static inset-y-0 left-0 z-40 w-72 bg-[#171717] border-r border-[#262626] flex flex-col transition-transform duration-200 ease-in-out select-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0 md:w-0 md:border-none md:overflow-hidden'
        }`}
      >
        {/* Top Header & Brand */}
        <div className="p-3.5 border-b border-[#262626] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Logo className="w-8 h-8" />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-sm tracking-tight text-white">Beldi AI</span>
                <span className="text-[10px] bg-indigo-500/10 text-indigo-400 font-semibold px-1.5 py-0.5 rounded border border-indigo-500/20">
                  Build X
                </span>
              </div>
              <p className="text-[10px] text-[#8E8E93]">Autonomous Intelligence</p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={onNewSession}
              title="New Chat"
              className="p-1.5 text-[#A1A1AA] hover:text-white hover:bg-[#262626] rounded-lg transition-colors cursor-pointer"
            >
              <SquarePen className="w-4 h-4" />
            </button>
            <button
              onClick={onToggleSidebar}
              title="Close sidebar"
              className="p-1.5 text-[#A1A1AA] hover:text-white hover:bg-[#262626] rounded-lg transition-colors cursor-pointer hidden md:flex"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* New Chat Primary Action Button */}
        <div className="p-3">
          <button
            onClick={onNewSession}
            className="w-full py-2.5 px-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-medium text-xs flex items-center justify-center gap-2 transition-all shadow-md shadow-indigo-600/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Chat</span>
          </button>
        </div>

        {/* Search Conversations */}
        <div className="px-3 pb-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search chat history..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-[#212121] border border-[#2F2F2F] rounded-lg text-xs text-white placeholder-[#71717A] focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto px-2 space-y-1 custom-scrollbar">
          <div className="px-2 py-1 text-[11px] font-semibold text-[#71717A] uppercase tracking-wider">
            Conversations
          </div>

          {filteredSessions.length === 0 ? (
            <div className="p-4 text-center text-xs text-[#71717A]">
              {searchQuery ? 'No chats found' : 'No conversation history yet'}
            </div>
          ) : (
            filteredSessions.map((s) => {
              const isActive = s.id === activeSessionId;
              return (
                <div
                  key={s.id}
                  onClick={() => {
                    onSelectSession(s.id);
                    onCloseMobile();
                  }}
                  className={`group relative flex items-center justify-between px-3 py-2 rounded-xl text-xs cursor-pointer transition-all ${
                    isActive 
                      ? 'bg-[#262626] text-white font-medium shadow-xs' 
                      : 'text-[#A1A1AA] hover:bg-[#212121] hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 pr-2">
                    <MessageSquare className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-indigo-400' : 'text-[#71717A]'}`} />
                    <span className="truncate">{s.title || 'Untitled Project'}</span>
                  </div>

                  <button
                    onClick={(e) => onDeleteSession(s.id, e)}
                    title="Delete Chat"
                    className="opacity-0 group-hover:opacity-100 p-1 text-[#71717A] hover:text-rose-400 rounded transition-all cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Action Widgets & User Role Details */}
        <div className="p-3 border-t border-[#262626] space-y-2 bg-[#171717]">
          {/* Owner Admin Button (if Owner) */}
          {isOwner && onOpenAdmin && (
            <button
              onClick={onOpenAdmin}
              className="w-full py-2 px-2.5 rounded-xl bg-rose-950/40 hover:bg-rose-900/50 border border-rose-500/30 flex items-center justify-between text-xs text-rose-300 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-rose-400" />
                <span className="font-bold text-[11px]">Owner Admin Hub</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-rose-400" />
            </button>
          )}

          {/* Plan Status / Upgrade Button */}
          {isFree ? (
            <button
              onClick={onOpenPricing}
              className="w-full py-2 px-2.5 rounded-xl bg-gradient-to-r from-indigo-950/50 to-[#212121] hover:from-indigo-900/60 hover:to-[#262626] border border-indigo-500/20 flex items-center justify-between text-xs text-white transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-indigo-400 group-hover:scale-110 transition-transform" />
                <div className="text-left">
                  <p className="font-semibold text-[11px] leading-tight">Upgrade Plan</p>
                  <p className="text-[9px] text-[#8E8E93]">Unlimited uploads & AI speed</p>
                </div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-[#71717A]" />
            </button>
          ) : isPremium ? (
            <div className="py-1.5 px-2.5 rounded-xl bg-indigo-950/40 border border-indigo-500/30 flex items-center justify-between text-xs text-indigo-300">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                <span className="font-bold text-[11px]">PREMIUM ACTIVE</span>
              </div>
              <span className="text-[9px] text-indigo-400 font-mono">Unlimited</span>
            </div>
          ) : (
            <div className="py-1.5 px-2.5 rounded-xl bg-rose-950/40 border border-rose-500/30 flex items-center justify-between text-xs text-rose-300">
              <div className="flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-rose-400" />
                <span className="font-bold text-[11px]">OWNER RANK</span>
              </div>
              <span className="text-[9px] text-rose-400">Unrestricted</span>
            </div>
          )}

          {/* Bug Report Button */}
          <button
            onClick={onOpenBugReport}
            className="w-full py-1.5 px-2 text-[#8E8E93] hover:text-white hover:bg-[#212121] rounded-lg transition-colors flex items-center justify-between text-[11px] cursor-pointer"
          >
            <div className="flex items-center gap-1.5">
              <Bug className="w-3.5 h-3.5 text-rose-400" />
              <span>Report a Bug (@build_x_official)</span>
            </div>
            <ExternalLink className="w-3 h-3 text-[#71717A]" />
          </button>
        </div>

        {/* User Account / Auth Bar */}
        <div className="p-3 border-t border-[#262626] bg-[#141416]">
          {currentUser ? (
            <div className="p-2 rounded-xl bg-[#212121] border border-[#2F2F2F] flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className={`w-7 h-7 rounded-full ${
                  isOwner ? 'bg-rose-600' : (isPremium ? 'bg-indigo-600' : 'bg-neutral-700')
                } flex items-center justify-center text-white font-bold text-xs shrink-0 shadow-sm`}>
                  {isOwner ? '👑' : currentUser.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <p className="text-xs font-medium text-white truncate">{currentUser.name}</p>
                  </div>
                  <p className="text-[10px] text-[#71717A] truncate font-sans">
                    {isOwner ? '👑 Owner' : isPremium ? '⭐ Premium' : `Free (${currentUser.uploadsCount || 0}/10 uploads)`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={onOpenSettings}
                  title="Settings & Storage"
                  className="p-1 text-[#71717A] hover:text-white rounded transition-colors cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={onLogout}
                  title="Log Out"
                  className="p-1 text-[#71717A] hover:text-rose-400 rounded transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="w-full py-2.5 px-3 bg-white hover:bg-neutral-200 text-black font-semibold rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Log in or Sign up</span>
            </button>
          )}

          {/* Model Status */}
          <div className="pt-2.5 px-1 flex items-center justify-between text-[11px] text-[#71717A]">
            <div className="flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${aiOnline ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              <span>Beldi AI Beast Mode</span>
            </div>
            <a 
              href="https://instagram.com/build_x_official" 
              target="_blank" 
              rel="noreferrer"
              className="text-[10px] text-indigo-400 hover:underline"
            >
              @build_x_official
            </a>
          </div>
        </div>
      </aside>
    </>
  );
};

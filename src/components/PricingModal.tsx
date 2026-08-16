<<<<<<< HEAD
import React, { useState } from 'react';
import { 
  X, Check, Sparkles, Shield, Crown, 
  ExternalLink, Copy, CheckCheck, MessageSquareText,
  Lock, Zap, Database, AlertCircle
=======
import React from 'react';
import { 
  X, Check, Sparkles, Zap, MessageSquareText,
  ExternalLink, AlertCircle, Code2, Globe, FileCode2,
  ArrowLeft
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
} from 'lucide-react';
import { User } from '../types';

interface PricingModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
}

export const PricingModal: React.FC<PricingModalProps> = ({
  isOpen,
  onClose,
  currentUser
}) => {
<<<<<<< HEAD
  const [copiedSql, setCopiedSql] = useState(false);

  if (!isOpen) return null;

  const currentRole = currentUser?.role || 'free';
  const isOwner = currentRole === 'owner';
  const isPremium = currentRole === 'premium';
  const isFree = currentRole === 'free' || currentRole === 'user';

  const sqlQuery = `UPDATE users SET role = 'owner' WHERE email = '${currentUser?.email || 'your_email@domain.com'}';`;

  const copySql = () => {
    navigator.clipboard.writeText(sqlQuery);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 select-none overflow-y-auto">
      <div className="w-full max-w-4xl bg-[#1C1C1E] border border-[#2F2F2F] rounded-3xl shadow-2xl overflow-hidden flex flex-col my-8 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 sm:px-8 py-5 border-b border-[#2F2F2F] bg-[#141416] flex items-center justify-between">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" /> Plan & Rank Hierarchy
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Beldi AI Plans & Privilege Tiers
            </h2>
            <p className="text-xs text-[#8E8E93]">
              Supercharge your creative workflow and choose the plan that fits your needs.
            </p>
=======
  if (!isOpen) return null;

  const currentRole = currentUser?.role || 'free';
  const isPremium = currentRole === 'premium' || currentRole === 'owner' || currentRole === 'developer';
  const isFree = !isPremium;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 select-none overflow-y-auto">
      <div className="w-full max-w-3xl bg-[#1C1C1E] border border-[#2F2F2F] rounded-3xl shadow-2xl overflow-hidden flex flex-col my-8 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 sm:px-8 py-5 border-b border-[#2F2F2F] bg-[#141416] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#A1A1AA] hover:text-white hover:bg-[#27272A] rounded-xl transition-colors cursor-pointer border border-[#2F2F2F] hover:border-[#3F3F3F]"
              title="Back to Chat"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="font-medium">Back</span>
            </button>

            <div className="space-y-0.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[11px] font-semibold">
                <Sparkles className="w-3 h-3" /> Beldi AI Plans
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                Upgrade Your Experience
              </h2>
            </div>
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
          </div>

          <button
            onClick={onClose}
<<<<<<< HEAD
            className="p-2 text-[#8E8E93] hover:text-white hover:bg-[#2F2F2F] rounded-xl transition-colors shrink-0"
=======
            className="p-2 text-[#8E8E93] hover:text-white hover:bg-[#2F2F2F] rounded-xl transition-colors shrink-0 cursor-pointer"
            title="Close"
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
          >
            <X className="w-5 h-5" />
          </button>
        </div>

<<<<<<< HEAD
        {/* Pricing Cards Grid */}
        <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-6 bg-[#171719]">
=======
        {/* Pricing Cards Grid - Clean 2 Column */}
        <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#171719]">
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
          
          {/* 1. FREE PLAN */}
          <div className={`p-6 rounded-2xl bg-[#212124] border ${isFree ? 'border-indigo-500/50 ring-1 ring-indigo-500/20' : 'border-[#2F2F2F]'} flex flex-col justify-between space-y-6 shadow-sm`}>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#8E8E93]">Free Plan</span>
                {isFree && (
<<<<<<< HEAD
                  <span className="text-[10px] font-bold bg-neutral-800 text-neutral-300 px-2 py-0.5 rounded-md border border-neutral-700">
=======
                  <span className="text-[10px] font-bold bg-neutral-800 text-neutral-300 px-2.5 py-0.5 rounded-full border border-neutral-700">
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
                    CURRENT PLAN
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <div className="text-3xl font-black text-white">$0</div>
<<<<<<< HEAD
                <p className="text-xs text-[#8E8E93]">Free forever for everyone</p>
              </div>

              <ul className="space-y-2.5 text-xs text-[#C5C5D2] pt-2">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span><strong>10 Total</strong> File & Photo Uploads</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Standard Beldi AI Intelligence</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Live Web & Game Canvas Builder</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Local SQLite Chat History</span>
=======
                <p className="text-xs text-[#8E8E93]">Free for all general chats & apps</p>
              </div>

              <ul className="space-y-3 text-xs text-[#C5C5D2] pt-2">
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>All-Purpose AI for chat, writing, homework & ideas</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Interactive Live Website & Game Canvas Builder</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span><strong>10 Total</strong> Photo & File Uploads</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Local SQLite Persistent Chat History</span>
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
                </li>
              </ul>
            </div>

            <div className="pt-4 border-t border-[#2F2F2F]">
              <div className="text-center text-xs text-[#71717A] py-2 font-medium">
<<<<<<< HEAD
                {currentUser ? `Uploads Used: ${currentUser.uploadsCount || 0}/10` : 'Default tier on sign up'}
=======
                {currentUser ? `Uploads Used: ${currentUser.uploadsCount || 0}/10` : 'Default on sign up'}
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
              </div>
            </div>
          </div>

<<<<<<< HEAD
          {/* 2. PREMIUM PLAN (POPULAR) */}
          <div className="p-6 rounded-2xl bg-gradient-to-b from-indigo-950/40 via-[#212124] to-[#212124] border-2 border-indigo-500/60 flex flex-col justify-between space-y-6 shadow-xl relative">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-[10px] font-extrabold px-3 py-1 rounded-full shadow-lg tracking-wider">
              RECOMMENDED
=======
          {/* 2. PREMIUM PRO PLAN */}
          <div className="p-6 rounded-2xl bg-gradient-to-b from-indigo-950/40 via-[#212124] to-[#212124] border-2 border-indigo-500/60 flex flex-col justify-between space-y-6 shadow-xl relative">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-[10px] font-extrabold px-3 py-1 rounded-full shadow-lg tracking-wider">
              MOST POPULAR
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
            </div>

            <div className="space-y-4 pt-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-400" />
<<<<<<< HEAD
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">Premium Plan</span>
                </div>
                {isPremium && (
                  <span className="text-[10px] font-bold bg-indigo-500 text-white px-2 py-0.5 rounded-md">
=======
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">Premium Pro</span>
                </div>
                {isPremium && (
                  <span className="text-[10px] font-bold bg-indigo-500 text-white px-2.5 py-0.5 rounded-full">
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
                    ACTIVE
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <div className="text-3xl font-black text-white">DM to Upgrade</div>
<<<<<<< HEAD
                <p className="text-xs text-indigo-300">Custom pricing via Instagram</p>
              </div>

              <ul className="space-y-2.5 text-xs text-white pt-2">
                <li className="flex items-center gap-2 font-medium">
                  <Zap className="w-4 h-4 text-amber-400 shrink-0" />
                  <span><strong>Unlimited</strong> File & Image Uploads</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Ultra-High Priority Speed</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Extended Memory & Reasoning Context</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Exclusive Starter Blueprints</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Glowing Premium Member Badge</span>
=======
                <p className="text-xs text-indigo-300">Instant VIP activation</p>
              </div>

              <ul className="space-y-3 text-xs text-white pt-2">
                <li className="flex items-center gap-2.5 font-semibold text-amber-300">
                  <Zap className="w-4 h-4 text-amber-400 shrink-0" />
                  <span><strong>Unlimited</strong> File & Photo Uploads</span>
                </li>
                <li className="flex items-center gap-2.5 font-semibold text-amber-300">
                  <FileCode2 className="w-4 h-4 text-amber-400 shrink-0" />
                  <span><strong>Full Project ZIP Archive Export</strong></span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Beast-Mode Code Engine & Complex App Architecture</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Ultra-High Priority Generation Speed</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Extended Memory & Reasoning Context</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Pro Badge on Account Profile</span>
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
                </li>
              </ul>
            </div>

<<<<<<< HEAD
            {/* Direct DM on Instagram Upgrade CTA */}
=======
            {/* DM CTA */}
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
            <div className="pt-4 border-t border-indigo-500/30 space-y-2">
              <a
                href="https://instagram.com/build_x_official"
                target="_blank"
                rel="noreferrer"
                className="w-full py-3 px-4 bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:opacity-95 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-lg cursor-pointer"
              >
                <MessageSquareText className="w-4 h-4" />
                <span>DM us on Instagram @build_x_official</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <p className="text-[10px] text-center text-[#8E8E93]">
                Instant activation upon DM confirmation
              </p>
            </div>
          </div>

<<<<<<< HEAD
          {/* 3. OWNER RANK (CANNOT BE BOUGHT) */}
          <div className={`p-6 rounded-2xl bg-[#212124] border ${isOwner ? 'border-rose-500 ring-1 ring-rose-500/30' : 'border-rose-500/30'} flex flex-col justify-between space-y-6 shadow-sm`}>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-rose-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-rose-400">Owner Rank</span>
                </div>
                {isOwner && (
                  <span className="text-[10px] font-bold bg-rose-500 text-white px-2 py-0.5 rounded-md">
                    CREATOR
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <div className="text-2xl font-black text-rose-300">Not For Sale</div>
                <div className="inline-flex items-center gap-1 text-[11px] text-rose-400 font-semibold bg-rose-500/10 px-2 py-0.5 rounded-md border border-rose-500/20">
                  <Lock className="w-3 h-3" /> Cannot be bought
                </div>
              </div>

              <ul className="space-y-2.5 text-xs text-[#E4E4E7] pt-1">
                <li className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-rose-400 shrink-0" />
                  <span><strong>Uncensored Developer AI Mode</strong></span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Unlimited Everything (Zero Limits)</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Unfiltered Code Generation</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Full Database Administrator Privileges</span>
                </li>
                <li className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Glowing Owner Crown Badge</span>
                </li>
              </ul>
            </div>

            {/* SQL Assignment Instructions for the Owner */}
            <div className="pt-4 border-t border-[#2F2F2F] space-y-2">
              <div className="p-2.5 rounded-xl bg-black/60 border border-[#2F2F2F] space-y-1.5">
                <div className="flex items-center justify-between text-[10px] text-[#A1A1AA]">
                  <span className="font-mono flex items-center gap-1">
                    <Database className="w-3 h-3 text-rose-400" /> SQL Grant Role:
                  </span>
                  <button
                    onClick={copySql}
                    className="text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                    title="Copy SQL Query"
                  >
                    {copiedSql ? <CheckCheck className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedSql ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="text-[10px] text-neutral-300 font-mono overflow-x-auto whitespace-pre-wrap bg-neutral-900 p-1.5 rounded-lg border border-neutral-800">
                  {sqlQuery}
                </pre>
              </div>
            </div>
          </div>

=======
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
        </div>

        {/* Footer Support Info */}
        <div className="px-6 sm:px-8 py-4 border-t border-[#2F2F2F] bg-[#141416] flex flex-wrap items-center justify-between gap-3 text-xs text-[#8E8E93]">
<<<<<<< HEAD
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400" />
            <span>Got a bug or question? Report it directly to our official Instagram: <strong>@build_x_official</strong></span>
=======
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#A1A1AA] hover:text-white hover:bg-[#27272A] rounded-xl transition-colors cursor-pointer border border-[#2F2F2F] hover:border-[#3F3F3F]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Chat</span>
          </button>

          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400" />
            <span>Need help? DM us on Instagram: <strong>@build_x_official</strong></span>
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
          </div>

          <a
            href="https://instagram.com/build_x_official"
            target="_blank"
            rel="noreferrer"
            className="text-indigo-400 hover:underline font-semibold flex items-center gap-1"
          >
<<<<<<< HEAD
            <span>Open Instagram @build_x_official</span>
=======
            <span>@build_x_official</span>
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import { 
  X, Check, Sparkles, Zap, MessageSquareText,
  ExternalLink, AlertCircle, Code2, Globe, FileCode2,
  ArrowLeft, Crown, Shield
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
  if (!isOpen) return null;

  const currentRole = currentUser?.role || 'free';
  const isOwner = currentRole === 'owner';
  const isPremium = currentRole === 'premium' || isOwner;
  const isFree = !isPremium;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 select-none overflow-y-auto animate-fadeIn">
      <div 
        id="pricing-modal"
        className="w-full max-w-3xl bg-[#1C1C1E] border border-[#2F2F2F] rounded-3xl shadow-2xl overflow-hidden flex flex-col my-8"
      >
        {/* Header with Back Navigation */}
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
                Upgrade Your Creative Workspace
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-[#8E8E93] hover:text-white hover:bg-[#2F2F2F] rounded-xl transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pricing Cards Grid */}
        <div className="p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Free Plan */}
            <div className={`p-6 rounded-2xl border flex flex-col justify-between transition-all ${
              isFree 
                ? 'bg-[#18181B] border-indigo-500/50 shadow-lg' 
                : 'bg-[#141416] border-[#2F2F2F]'
            }`}>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-white uppercase tracking-wider">Free Starter</span>
                  {isFree && (
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[10px] font-bold uppercase">
                      Current Plan
                    </span>
                  )}
                </div>

                <div>
                  <span className="text-3xl font-extrabold text-white">$0</span>
                  <span className="text-xs text-[#8E8E93] ml-1">/ forever</span>
                </div>

                <p className="text-xs text-[#A1A1AA] leading-relaxed">
                  Perfect for everyday reasoning, homework, coding questions, and trying live sandboxed apps.
                </p>

                <ul className="space-y-2.5 pt-2 text-xs text-[#ECECEC]">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span><strong>10 uploads daily</strong> (Resets every night at 12:00 AM)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Live Interactive HTML/CSS/JS sandbox</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Standard streaming speed</span>
                  </li>
                  <li className="flex items-center gap-2 text-[#71717A]">
                    <X className="w-4 h-4 text-neutral-500 shrink-0" />
                    <span>ZIP project bundle export</span>
                  </li>
                </ul>
              </div>

              <div className="pt-6">
                <div className="w-full py-2.5 rounded-xl bg-[#27272A] text-center text-xs font-semibold text-[#A1A1AA]">
                  {isFree ? 'Active Tier' : 'Included'}
                </div>
              </div>
            </div>

            {/* Premium Plan */}
            <div className={`p-6 rounded-2xl border flex flex-col justify-between relative transition-all ${
              isPremium 
                ? 'bg-gradient-to-b from-indigo-950/40 to-[#18181B] border-amber-500/50 shadow-xl' 
                : 'bg-[#18181B] border-indigo-500/30 shadow-md'
            }`}>
              <div className="absolute -top-3 right-6 bg-gradient-to-r from-amber-500 to-indigo-500 text-black text-[10px] font-extrabold px-3 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
                Most Popular
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Crown className="w-4 h-4 text-amber-400" />
                    <span className="text-sm font-bold text-white uppercase tracking-wider">Premium Pro</span>
                  </div>
                  {isPremium && (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold uppercase">
                      Active
                    </span>
                  )}
                </div>

                <div>
                  <span className="text-3xl font-extrabold text-white">Custom</span>
                  <span className="text-xs text-[#8E8E93] ml-1">via Instagram</span>
                </div>

                <p className="text-xs text-[#A1A1AA] leading-relaxed">
                  Maximum power for developers, designers, and creators who need unlimited capabilities.
                </p>

                <ul className="space-y-2.5 pt-2 text-xs text-[#ECECEC]">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-amber-400 shrink-0" />
                    <span><strong>Unlimited photo & file uploads</strong></span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-amber-400 shrink-0" />
                    <span><strong>1-Click Multi-File ZIP Package Export</strong></span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Ultra high-speed reasoning priority</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Direct priority support from Build X</span>
                  </li>
                </ul>
              </div>

              <div className="pt-6">
                <a
                  href="https://instagram.com/build_x_official"
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer"
                >
                  <MessageSquareText className="w-4 h-4" />
                  <span>DM @build_x_official to Upgrade</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Contact Support Banner */}
          <div className="p-4 rounded-2xl bg-[#141416] border border-[#2F2F2F] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <p className="font-semibold text-white">Need a Custom Software Solution or Enterprise Tier?</p>
                <p className="text-[#8E8E93]">Talk directly with our development team at Build X.</p>
              </div>
            </div>

            <a
              href="https://instagram.com/build_x_official"
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2 bg-[#27272A] hover:bg-[#323238] text-white font-medium rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <span>Contact Build X</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#8E8E93]" />
            </a>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-[#2F2F2F] bg-[#141416] flex items-center justify-between text-xs text-[#8E8E93]">
          <span>Official Support: <strong>@build_x_official</strong></span>
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#A1A1AA] hover:text-white hover:bg-[#27272A] rounded-xl transition-colors cursor-pointer border border-[#2F2F2F]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Workspace</span>
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useRef, useEffect } from 'react';
import { 
  ArrowUp, Square, Paperclip, Mic, MicOff, 
  Sparkles, Globe, Lock, X, Image as ImageIcon,
  FileText, Zap, Crown, Key
} from 'lucide-react';
import { FileAttachment, User } from '../types';
import { optimizeFileForStorage } from '../utils/imageOptimizer';

interface ChatInputBarProps {
  onSendMessage: (text: string, attachments?: FileAttachment[]) => void;
  isGenerating: boolean;
  onStopGeneration: () => void;
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  currentUser: User | null;
  onOpenPricing: () => void;
  onOpenSettings?: () => void;
  customModel?: string;
  hasCustomKey?: boolean;
}

export const ChatInputBar: React.FC<ChatInputBarProps> = ({
  onSendMessage,
  isGenerating,
  onStopGeneration,
  isAuthenticated,
  onRequireAuth,
  currentUser,
  onOpenPricing,
  onOpenSettings,
  customModel = 'nvidia/llama-3.1-nemotron-70b-instruct',
  hasCustomKey = false
}) => {
  const [input, setInput] = useState<string>('');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [attachments, setAttachments] = useState<FileAttachment[]>([]);
  const [isCompressing, setIsCompressing] = useState<boolean>(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  const isOwner = currentUser?.role === 'owner';
  const isPremium = currentUser?.role === 'premium';
  const isFree = !isOwner && !isPremium;
  const currentUploads = currentUser?.uploadsCount || 0;
  const maxUploads = isFree ? 10 : Infinity;
  const remainingUploads = Math.max(0, 10 - currentUploads);

  // Auto-resize textarea like ChatGPT
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const scrollHeight = textareaRef.current.scrollHeight;
      textareaRef.current.style.height = `${Math.min(Math.max(scrollHeight, 24), 200)}px`;
    }
  }, [input]);

  // Voice Speech-to-Text Recognition setup
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(prev => (prev ? `${prev} ${transcript}` : transcript));
        setIsListening(false);
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, []);

  const toggleVoiceInput = () => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }

    if (!recognitionRef.current) {
      alert('Speech recognition is not supported in your browser.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        console.error('Voice start error:', err);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleSubmit = () => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }

    if (isGenerating) return;
    if (!input.trim() && attachments.length === 0) return;

    onSendMessage(input.trim(), attachments.length > 0 ? attachments : undefined);
    setInput('');
    setAttachments([]);

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }

    if (isFree && currentUploads + attachments.length + files.length > 10) {
      onOpenPricing();
      return;
    }

    setIsCompressing(true);
    try {
      const newAttachments: FileAttachment[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const isImage = file.type.startsWith('image/');
        const base64 = await optimizeFileForStorage(file);

        newAttachments.push({
          id: `file_${Date.now()}_${i}`,
          name: file.name,
          type: isImage ? 'image' : 'document',
          mimeType: file.type || 'application/octet-stream',
          dataUrl: base64,
          size: file.size
        });
      }

      setAttachments(prev => [...prev, ...newAttachments]);
    } catch (err) {
      console.error('File optimization error:', err);
    } finally {
      setIsCompressing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removeAttachment = (id: string) => {
    setAttachments(prev => prev.filter(a => a.id !== id));
  };

  return (
    <div id="chat-input-bar-container" className="p-4 max-w-4xl mx-auto w-full">
      {/* File Attachment previews */}
      {attachments.length > 0 && (
        <div className="flex items-center gap-2 mb-2 px-2 overflow-x-auto pb-1">
          {attachments.map(att => (
            <div
              key={att.id}
              className="relative group bg-[#212121] border border-[#2F2F2F] rounded-xl p-1.5 flex items-center gap-2 text-xs text-white shrink-0 shadow-md"
            >
              {att.type === 'image' ? (
                <img src={att.dataUrl} alt={att.name} className="w-9 h-9 object-cover rounded-lg" />
              ) : (
                <div className="w-9 h-9 rounded-lg bg-neutral-800 flex items-center justify-center text-indigo-400">
                  <FileText className="w-5 h-5" />
                </div>
              )}
              <div className="max-w-[120px] truncate text-[11px]">
                <p className="truncate font-medium">{att.name}</p>
                <p className="text-[9px] text-[#8E8E93]">{Math.round((att.size || 0) / 1024)} KB</p>
              </div>
              <button
                type="button"
                onClick={() => removeAttachment(att.id)}
                className="p-1 hover:bg-neutral-700 text-neutral-400 hover:text-rose-400 rounded-full transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,text/*,.pdf,.json,.md,.csv,.js,.ts,.html,.css"
        onChange={handleFileUpload}
        className="hidden"
      />

      {/* Modern Capsule Input Box */}
      <div 
        onClick={() => {
          if (!isAuthenticated) {
            onRequireAuth();
          }
        }}
        className={`relative flex flex-col bg-[#212121] rounded-3xl border ${
          isGenerating ? 'border-indigo-500/50 ring-1 ring-indigo-500/30' : 'border-[#2F2F2F] hover:border-[#383838] focus-within:border-[#4E4E52]'
        } shadow-lg transition-all p-2.5 sm:p-3`}
      >
        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            !isAuthenticated 
              ? "Sign in or sign up to chat with Beldi AI..." 
              : isOwner
                ? "👑 [Owner Rank] Ask anything uncensored or request web app/game generation..."
                : isPremium
                  ? "⭐ [Premium Plan] Message Beldi AI, attach unlimited files or request live web apps..."
                  : "Message Beldi AI, attach photos (up to 10), or request a live web app..."
          }
          rows={1}
          className="w-full bg-transparent text-[#ECECEC] placeholder-[#8E8E93] text-[14px] sm:text-[15px] focus:outline-none resize-none px-2 py-1 max-h-48 leading-relaxed font-sans"
        />

        {/* Bottom Toolbar & Action Buttons */}
        <div className="flex items-center justify-between pt-2 px-1 mt-1 border-t border-[#2F2F2F]/50">
          
          {/* Left tools: Paperclip Upload + Quota + Quick prompts */}
          <div className="flex items-center gap-2 text-xs text-[#8E8E93]">
            {/* Paperclip File Upload */}
            <button
              type="button"
              onClick={() => {
                if (!isAuthenticated) onRequireAuth();
                else fileInputRef.current?.click();
              }}
              disabled={isCompressing}
              title={
                isOwner 
                  ? "Attach files/images (Owner: Unlimited)" 
                  : isPremium 
                    ? "Attach files/images (Premium: Unlimited)" 
                    : `Attach files/images (Free: ${remainingUploads} remaining)`
              }
              className="p-1.5 text-[#8E8E93] hover:text-white hover:bg-[#2F2F2F] rounded-lg transition-colors flex items-center gap-1 text-[11px] cursor-pointer"
            >
              <Paperclip className="w-4 h-4" />
              {isFree ? (
                <span className="hidden sm:inline text-[10px] text-[#71717A] bg-[#2A2A2A] px-1.5 py-0.5 rounded border border-[#383838]">
                  {currentUploads}/10
                </span>
              ) : isOwner ? (
                <span className="hidden sm:inline text-[10px] text-rose-400 bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/20">
                  Unlimited
                </span>
              ) : (
                <span className="hidden sm:inline text-[10px] text-indigo-300 bg-indigo-500/10 px-1.5 py-0.5 rounded border border-indigo-500/20">
                  Unlimited
                </span>
              )}
            </button>

            {/* Quick Template Shortcuts */}
            <button
              type="button"
              onClick={() => {
                if (!isAuthenticated) onRequireAuth();
                else setInput(prev => `${prev ? prev + ' ' : ''}Build a modern live website for `);
              }}
              className="p-1.5 hover:text-white hover:bg-[#2F2F2F] rounded-lg transition-colors flex items-center gap-1 text-[11px] font-medium cursor-pointer"
              title="Build website prompt shortcut"
            >
              <Globe className="w-3.5 h-3.5 text-indigo-400" />
              <span className="hidden md:inline">Website</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!isAuthenticated) onRequireAuth();
                else setInput(prev => `${prev ? prev + ' ' : ''}Create a playable arcade game with `);
              }}
              className="p-1.5 hover:text-white hover:bg-[#2F2F2F] rounded-lg transition-colors flex items-center gap-1 text-[11px] font-medium cursor-pointer"
              title="Create game prompt shortcut"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden md:inline">Game</span>
            </button>

            {/* Custom API Key & Model Configuration Shortcut */}
            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className={`p-1.5 rounded-lg transition-all flex items-center gap-1.5 text-[11px] font-medium border cursor-pointer ${
                  hasCustomKey 
                    ? 'text-amber-300 bg-amber-500/10 border-amber-500/30 hover:bg-amber-500/20' 
                    : 'text-[#8E8E93] hover:text-white hover:bg-[#2F2F2F] border-transparent'
                }`}
                title="Configure custom API Key & Model (OpenRouter / NVIDIA Nemotron / OpenAI)"
              >
                <Key className={`w-3.5 h-3.5 ${hasCustomKey ? 'text-amber-400' : 'text-neutral-400'}`} />
                <span className="hidden sm:inline font-mono text-[10px]">
                  {hasCustomKey ? 'Nemotron / Custom Key' : 'API Key'}
                </span>
              </button>
            )}
          </div>

          {/* Right Controls: Voice + Send */}
          <div className="flex items-center gap-1.5">
            {/* Voice Input */}
            <button
              type="button"
              onClick={toggleVoiceInput}
              title={isListening ? 'Stop listening' : 'Voice input'}
              className={`p-2 rounded-full transition-colors cursor-pointer ${
                isListening 
                  ? 'bg-rose-500 text-white animate-pulse' 
                  : 'text-[#8E8E93] hover:text-white hover:bg-[#2F2F2F]'
              }`}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            {/* Submit / Stop Button */}
            {isGenerating ? (
              <button
                type="button"
                onClick={onStopGeneration}
                title="Stop generation"
                className="w-8 h-8 rounded-full bg-white text-black flex items-center justify-center hover:bg-neutral-200 transition-all shadow-md cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!input.trim() && attachments.length === 0 && isAuthenticated}
                title={isAuthenticated ? 'Send message' : 'Sign in to use AI'}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                  input.trim() || attachments.length > 0 || !isAuthenticated
                    ? 'bg-white text-black hover:bg-neutral-200 shadow-md cursor-pointer'
                    : 'bg-[#2F2F2F] text-[#71717A] cursor-not-allowed'
                }`}
              >
                {!isAuthenticated ? (
                  <Lock className="w-3.5 h-3.5 text-black" />
                ) : (
                  <ArrowUp className="w-4 h-4 stroke-[2.5]" />
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ChatGPT Disclaimer & Upgrade Hint */}
      <div className="flex items-center justify-between mt-2 px-1 text-[11px] text-[#71717A] font-sans">
        <span>Beldi AI can make mistakes. Verify code and generated apps.</span>
        {isFree && (
          <button
            onClick={onOpenPricing}
            className="text-indigo-400 hover:text-indigo-300 font-medium hover:underline hidden sm:inline cursor-pointer"
          >
            Upgrade to Premium &rarr;
          </button>
        )}
      </div>
    </div>
  );
};

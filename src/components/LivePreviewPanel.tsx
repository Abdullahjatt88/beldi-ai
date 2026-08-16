import React, { useState, useEffect, useRef } from 'react';
import { 
  Monitor, Smartphone, Tablet, RotateCw, ExternalLink, 
  Code2, Eye, Terminal, Download, Maximize2, Minimize2, 
<<<<<<< HEAD
  Copy, Check, Sparkles, Send, X, Layers
} from 'lucide-react';
import { LiveArtifact } from '../types';
=======
  Copy, Check, Sparkles, Send, X, Layers, Archive, Lock, AlertTriangle,
  ArrowLeft
} from 'lucide-react';
import { LiveArtifact, User } from '../types';
import { exportProjectZip } from '../utils/zipExport';
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))

interface LivePreviewPanelProps {
  artifact: LiveArtifact | null;
  onClose: () => void;
  onModifyArtifact: (instruction: string) => void;
  isGenerating?: boolean;
<<<<<<< HEAD
=======
  currentUser?: User | null;
  onOpenPricing?: () => void;
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
}

export const LivePreviewPanel: React.FC<LivePreviewPanelProps> = ({
  artifact,
  onClose,
  onModifyArtifact,
<<<<<<< HEAD
  isGenerating = false
=======
  isGenerating = false,
  currentUser,
  onOpenPricing
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
}) => {
  const [viewMode, setViewMode] = useState<'preview' | 'code' | 'console'>('preview');
  const [deviceSize, setDeviceSize] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [iframeKey, setIframeKey] = useState<number>(0);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [modifyInput, setModifyInput] = useState<string>('');
  const [consoleLogs, setConsoleLogs] = useState<Array<{ type: string; message: string; timestamp: string }>>([]);
<<<<<<< HEAD
  const iframeRef = useRef<HTMLIFrameElement>(null);

=======
  const [isExportingZip, setIsExportingZip] = useState<boolean>(false);
  const [zipMessage, setZipMessage] = useState<string | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const isPremiumOrOwner = currentUser?.role === 'premium' || 
                           currentUser?.role === 'owner' || 
                           currentUser?.role === 'developer';

>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
  // Reset console logs when artifact changes
  useEffect(() => {
    setConsoleLogs([
      {
        type: 'info',
        message: `Build X sandboxed runtime loaded: "${artifact?.title || 'Applet'}"`,
        timestamp: new Date().toLocaleTimeString()
      }
    ]);
  }, [artifact?.id]);

  // Listen to postMessage from sandboxed iframe for console logs
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'BUILD_X_CONSOLE_LOG') {
        setConsoleLogs(prev => [
          ...prev,
          {
            type: event.data.level || 'log',
            message: event.data.message || '',
            timestamp: new Date().toLocaleTimeString()
          }
        ]);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  if (!artifact) return null;

<<<<<<< HEAD
  // Prepare iframe HTML with wrapped console interceptor
  const injectedCode = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <script>
          // Build X Console Interceptor
          (function() {
            const originalLog = console.log;
            const originalError = console.error;
            const originalWarn = console.warn;

            console.log = function(...args) {
              window.parent.postMessage({ type: 'BUILD_X_CONSOLE_LOG', level: 'info', message: args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ') }, '*');
              originalLog.apply(console, args);
            };
            console.error = function(...args) {
              window.parent.postMessage({ type: 'BUILD_X_CONSOLE_LOG', level: 'error', message: args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ') }, '*');
              originalError.apply(console, args);
            };
            console.warn = function(...args) {
              window.parent.postMessage({ type: 'BUILD_X_CONSOLE_LOG', level: 'warn', message: args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ') }, '*');
              originalWarn.apply(console, args);
            };
          })();
        </script>
      </head>
      <body>
        ${artifact.code.includes('<!DOCTYPE') ? artifact.code : `
          <script src="https://cdn.tailwindcss.com"></script>
          ${artifact.code}
        `}
      </body>
    </html>
  `;

=======
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
  const handleCopyCode = () => {
    navigator.clipboard.writeText(artifact.code);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([artifact.code], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${artifact.title.toLowerCase().replace(/[^a-z0-9]/g, '-') || 'build-x-app'}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

<<<<<<< HEAD
=======
  const handleZipDownload = async () => {
    if (!isPremiumOrOwner) {
      if (onOpenPricing) onOpenPricing();
      return;
    }

    setIsExportingZip(true);
    setZipMessage(null);
    try {
      const res = await exportProjectZip({
        artifact,
        currentUser,
        onRequireUpgrade: onOpenPricing
      });
      if (!res.success && res.message) {
        setZipMessage(res.message);
        setTimeout(() => setZipMessage(null), 4000);
      }
    } catch (err: any) {
      setZipMessage('Failed to create ZIP package.');
      setTimeout(() => setZipMessage(null), 4000);
    } finally {
      setIsExportingZip(false);
    }
  };

>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
  const handleOpenNewTab = () => {
    const blob = new Blob([artifact.code], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  };

  const handleModifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modifyInput.trim() || isGenerating) return;
    onModifyArtifact(`Update the current ${artifact.title}: ${modifyInput.trim()}`);
    setModifyInput('');
  };

  return (
    <div className={`flex flex-col bg-[#09090B] border-l border-[#1C1C1E] transition-all duration-200 z-30 ${
      isFullscreen ? 'fixed inset-0 z-50 bg-[#09090B]' : 'w-full lg:w-[50%] h-full'
    }`}>
      {/* Top Controls Bar */}
      <div className="h-14 px-4 bg-[#0C0C0E] border-b border-[#1C1C1E] flex items-center justify-between shrink-0">
<<<<<<< HEAD
        <div className="flex items-center gap-3">
          <div className="p-1.5 bg-indigo-500/10 text-indigo-400 rounded-lg border border-indigo-500/20">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold text-white truncate max-w-[200px] sm:max-w-xs">{artifact.title}</h3>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                {artifact.type}
              </span>
            </div>
            <p className="text-[10px] text-[#71717A] font-mono">Live Build X Sandbox</p>
=======
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={onClose}
            className="flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#A1A1AA] hover:text-white hover:bg-[#1C1C1E] rounded-xl transition-colors cursor-pointer border border-[#1C1C1E] hover:border-[#2C2C2E] shrink-0"
            title="Back to Chat"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline font-medium">Back</span>
          </button>
          <div className="p-1.5 bg-indigo-500/10 text-indigo-400 rounded-lg border border-indigo-500/20 shrink-0">
            <Layers className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold text-white truncate max-w-[140px] sm:max-w-xs">{artifact.title}</h3>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shrink-0">
                {artifact.type}
              </span>
            </div>
            <p className="text-[10px] text-[#71717A] font-mono truncate">Live Build X Sandbox</p>
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
          </div>
        </div>

        {/* View mode toggle (Preview / Code / Console) */}
        <div className="flex items-center gap-1 bg-[#18181B] p-1 rounded-xl border border-[#1C1C1E]">
          <button
            onClick={() => setViewMode('preview')}
<<<<<<< HEAD
            className={`px-3 py-1 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-all ${
=======
            className={`px-3 py-1 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
              viewMode === 'preview' ? 'bg-indigo-600 text-white shadow-sm' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Preview</span>
          </button>
          <button
            onClick={() => setViewMode('code')}
<<<<<<< HEAD
            className={`px-3 py-1 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-all ${
=======
            className={`px-3 py-1 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
              viewMode === 'code' ? 'bg-indigo-600 text-white shadow-sm' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Code</span>
          </button>
          <button
            onClick={() => setViewMode('console')}
<<<<<<< HEAD
            className={`px-3 py-1 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-all ${
=======
            className={`px-3 py-1 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
              viewMode === 'console' ? 'bg-indigo-600 text-white shadow-sm' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logs</span>
          </button>
        </div>

        {/* Actions & Responsive controls */}
        <div className="flex items-center gap-1.5">
          {viewMode === 'preview' && (
            <div className="hidden sm:flex items-center gap-1 bg-[#18181B] p-1 rounded-xl border border-[#1C1C1E] mr-1">
              <button
                onClick={() => setDeviceSize('desktop')}
                title="Desktop View (100%)"
<<<<<<< HEAD
                className={`p-1.5 rounded-lg transition-colors ${
=======
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
                  deviceSize === 'desktop' ? 'bg-[#27272A] text-white' : 'text-[#71717A] hover:text-[#E4E4E7]'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setDeviceSize('tablet')}
                title="Tablet View (768px)"
<<<<<<< HEAD
                className={`p-1.5 rounded-lg transition-colors ${
=======
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
                  deviceSize === 'tablet' ? 'bg-[#27272A] text-white' : 'text-[#71717A] hover:text-[#E4E4E7]'
                }`}
              >
                <Tablet className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setDeviceSize('mobile')}
                title="Mobile View (375px)"
<<<<<<< HEAD
                className={`p-1.5 rounded-lg transition-colors ${
=======
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
                  deviceSize === 'mobile' ? 'bg-[#27272A] text-white' : 'text-[#71717A] hover:text-[#E4E4E7]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

<<<<<<< HEAD
          <button
            onClick={() => setIframeKey(k => k + 1)}
            title="Reload sandbox"
            className="p-2 text-[#71717A] hover:text-white hover:bg-[#18181B] rounded-lg transition-colors"
=======
          {/* Download ZIP Package Button (Premium Only) */}
          <button
            onClick={handleZipDownload}
            disabled={isExportingZip}
            title={isPremiumOrOwner ? 'Download complete multi-file project ZIP archive' : 'ZIP Bundle Download is a Premium Feature'}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm cursor-pointer ${
              isPremiumOrOwner 
                ? 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40' 
                : 'bg-[#18181B] hover:bg-neutral-800 text-neutral-400 border border-neutral-700'
            }`}
          >
            {isPremiumOrOwner ? (
              <Archive className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Lock className="w-3.5 h-3.5 text-amber-400/80" />
            )}
            <span className="hidden md:inline">{isExportingZip ? 'Packaging...' : 'ZIP'}</span>
            {!isPremiumOrOwner && (
              <span className="text-[9px] bg-amber-500/30 text-amber-300 px-1 py-0.2 rounded font-mono font-bold">PRO</span>
            )}
          </button>

          <button
            onClick={() => setIframeKey(k => k + 1)}
            title="Reload sandbox"
            className="p-2 text-[#71717A] hover:text-white hover:bg-[#18181B] rounded-lg transition-colors cursor-pointer"
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleDownload}
            title="Download .html source file"
<<<<<<< HEAD
            className="p-2 text-[#71717A] hover:text-white hover:bg-[#18181B] rounded-lg transition-colors"
=======
            className="p-2 text-[#71717A] hover:text-white hover:bg-[#18181B] rounded-lg transition-colors cursor-pointer"
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleOpenNewTab}
            title="Open in new tab"
<<<<<<< HEAD
            className="p-2 text-[#71717A] hover:text-white hover:bg-[#18181B] rounded-lg transition-colors"
=======
            className="p-2 text-[#71717A] hover:text-white hover:bg-[#18181B] rounded-lg transition-colors cursor-pointer"
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
<<<<<<< HEAD
            className="p-2 text-[#71717A] hover:text-white hover:bg-[#18181B] rounded-lg transition-colors"
=======
            className="p-2 text-[#71717A] hover:text-white hover:bg-[#18181B] rounded-lg transition-colors cursor-pointer"
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={onClose}
            title="Close Preview Panel"
<<<<<<< HEAD
            className="p-2 text-[#71717A] hover:text-white hover:bg-[#18181B] rounded-lg transition-colors ml-1"
=======
            className="p-2 text-[#71717A] hover:text-white hover:bg-[#18181B] rounded-lg transition-colors ml-1 cursor-pointer"
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

<<<<<<< HEAD
=======
      {/* ZIP Alert / Rate limit feedback bar */}
      {zipMessage && (
        <div className="bg-amber-950/80 border-b border-amber-500/30 px-4 py-2 flex items-center justify-between text-xs text-amber-300">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>{zipMessage}</span>
          </div>
          <button onClick={() => setZipMessage(null)} className="text-amber-400 hover:text-white text-xs">
            Dismiss
          </button>
        </div>
      )}

>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
      {/* Main Preview Area */}
      <div className="flex-1 bg-[#09090B] overflow-hidden relative flex flex-col items-center justify-center p-2 sm:p-4">
        {viewMode === 'preview' && (
          <div className={`h-full transition-all duration-300 rounded-2xl overflow-hidden border border-[#1C1C1E] bg-[#0C0C0E] shadow-2xl flex flex-col ${
<<<<<<< HEAD
            deviceSize === 'desktop' ? 'w-full' : (deviceSize === 'tablet' ? 'w-[768px] max-w-full' : 'w-[375px] max-w-full')
=======
            deviceSize === 'mobile' ? 'w-[375px]' : deviceSize === 'tablet' ? 'w-[768px]' : 'w-full'
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
          }`}>
            <iframe
              key={iframeKey}
              ref={iframeRef}
<<<<<<< HEAD
              srcDoc={injectedCode}
              title={artifact.title}
              sandbox="allow-scripts allow-forms allow-modals allow-same-origin"
              className="w-full h-full bg-white border-0"
=======
              srcDoc={artifact.code.includes('<!DOCTYPE') ? artifact.code : `
                <!DOCTYPE html>
                <html>
                  <head>
                    <meta charset="utf-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <script src="https://cdn.tailwindcss.com"></script>
                  </head>
                  <body class="bg-black text-white min-h-screen">
                    ${artifact.code}
                  </body>
                </html>
              `}
              title={artifact.title}
              sandbox="allow-scripts allow-modals allow-forms allow-same-origin"
              className="w-full h-full border-0 bg-white"
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
            />
          </div>
        )}

        {viewMode === 'code' && (
<<<<<<< HEAD
          <div className="w-full h-full bg-[#0C0C0E] rounded-2xl border border-[#1C1C1E] overflow-hidden flex flex-col">
            <div className="px-4 py-2 bg-[#09090B] border-b border-[#1C1C1E] flex items-center justify-between">
              <span className="text-xs font-mono text-[#71717A]">index.html</span>
              <button
                onClick={handleCopyCode}
                className="px-3 py-1 bg-[#18181B] hover:bg-[#27272A] text-white text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors border border-[#1C1C1E]"
              >
                {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-[#A1A1AA]" />}
                <span>{isCopied ? 'Copied!' : 'Copy Code'}</span>
              </button>
            </div>
            <pre className="flex-1 p-4 font-mono text-xs text-[#E4E4E7] overflow-auto leading-relaxed select-text">
=======
          <div className="w-full h-full rounded-2xl overflow-hidden border border-[#1C1C1E] bg-[#0C0C0E] flex flex-col">
            <div className="px-4 py-2.5 bg-[#141416] border-b border-[#1C1C1E] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Code2 className="w-3.5 h-3.5 text-indigo-400" />
                <span className="text-xs font-mono text-[#A1A1AA]">{artifact.title.toLowerCase().replace(/\s+/g, '-')}.html</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleZipDownload}
                  className="px-2.5 py-1 bg-[#212124] hover:bg-[#2A2A2E] text-amber-300 border border-amber-500/30 rounded-lg text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Archive className="w-3 h-3 text-amber-400" />
                  <span>Download ZIP</span>
                </button>
                <button
                  onClick={handleCopyCode}
                  className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {isCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{isCopied ? 'Copied' : 'Copy Code'}</span>
                </button>
              </div>
            </div>
            <pre className="flex-1 p-4 overflow-auto font-mono text-xs text-[#E4E4E7] leading-relaxed bg-[#0C0C0E] select-text">
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
              <code>{artifact.code}</code>
            </pre>
          </div>
        )}

        {viewMode === 'console' && (
<<<<<<< HEAD
          <div className="w-full h-full bg-[#0C0C0E] rounded-2xl border border-[#1C1C1E] overflow-hidden flex flex-col">
            <div className="px-4 py-2 bg-[#09090B] border-b border-[#1C1C1E] flex items-center justify-between">
              <span className="text-xs font-mono text-[#71717A]">Runtime Sandbox Console</span>
              <button
                onClick={() => setConsoleLogs([])}
                className="text-xs text-[#71717A] hover:text-white font-mono"
              >
                Clear
              </button>
            </div>
            <div className="flex-1 p-4 font-mono text-xs space-y-2 overflow-auto">
              {consoleLogs.map((log, index) => (
                <div key={index} className="flex items-start gap-2 border-b border-[#1C1C1E]/50 pb-1.5">
                  <span className="text-[#71717A] text-[10px] shrink-0">{log.timestamp}</span>
                  <span className={`text-[10px] uppercase font-bold px-1.5 rounded ${
                    log.type === 'error' ? 'bg-rose-500/20 text-rose-400' :
                    log.type === 'warn' ? 'bg-amber-500/20 text-amber-400' :
                    'bg-indigo-500/20 text-indigo-400'
                  }`}>
                    {log.type}
                  </span>
                  <span className="text-[#E4E4E7] break-all">{log.message}</span>
=======
          <div className="w-full h-full rounded-2xl overflow-hidden border border-[#1C1C1E] bg-[#0C0C0E] flex flex-col font-mono text-xs">
            <div className="px-4 py-2.5 bg-[#141416] border-b border-[#1C1C1E] flex items-center justify-between">
              <span className="text-[#A1A1AA]">Sandbox Console Output</span>
              <button
                onClick={() => setConsoleLogs([])}
                className="text-[11px] text-[#71717A] hover:text-white transition-colors cursor-pointer"
              >
                Clear logs
              </button>
            </div>
            <div className="flex-1 p-4 overflow-auto space-y-1.5 select-text">
              {consoleLogs.map((log, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <span className="text-[#71717A] text-[10px] shrink-0">{log.timestamp}</span>
                  <span className={
                    log.type === 'error' ? 'text-rose-400' :
                    log.type === 'warn' ? 'text-amber-400' : 'text-emerald-400'
                  }>
                    {log.message}
                  </span>
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

<<<<<<< HEAD
      {/* Multi-turn Modification Bar */}
      <div className="p-3 bg-[#0C0C0E] border-t border-[#1C1C1E]">
        <form onSubmit={handleModifySubmit} className="flex items-center gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={modifyInput}
              onChange={(e) => setModifyInput(e.target.value)}
              placeholder={`Ask Beldi AI to modify this ${artifact.type} (e.g., "Add dark mode toggle", "Make it faster")...`}
              disabled={isGenerating}
              className="w-full bg-[#09090B] border border-[#1C1C1E] rounded-xl px-4 py-2.5 text-xs text-[#E4E4E7] placeholder-[#71717A] focus:outline-none focus:border-indigo-500 pr-10"
            />
            <Sparkles className="w-4 h-4 text-indigo-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
          <button
            type="submit"
            disabled={!modifyInput.trim() || isGenerating}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:hover:bg-indigo-600 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/20"
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Apply Edit</span>
          </button>
        </form>
      </div>
=======
      {/* Bottom Quick Iterate / Modify Prompt Bar */}
      <form onSubmit={handleModifySubmit} className="p-3 bg-[#0C0C0E] border-t border-[#1C1C1E] flex items-center gap-2">
        <input
          type="text"
          value={modifyInput}
          onChange={(e) => setModifyInput(e.target.value)}
          placeholder="Ask Beldi AI to modify this website/game (e.g. 'Add a dark mode toggle', 'Add sound effects')..."
          disabled={isGenerating}
          className="flex-1 bg-[#18181B] border border-[#27272A] focus:border-indigo-500 rounded-xl px-4 py-2 text-xs text-white placeholder-[#71717A] focus:outline-none transition-colors"
        />
        <button
          type="submit"
          disabled={!modifyInput.trim() || isGenerating}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-md cursor-pointer shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Update</span>
        </button>
      </form>
>>>>>>> a52199d (Auto-sync: update codebase from Beldi AI / Build X (2026-08-16 11:34:23 UTC))
    </div>
  );
};

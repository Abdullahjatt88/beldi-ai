import React, { useState, useEffect, useRef } from 'react';
import { 
  Monitor, Smartphone, Tablet, RotateCw, ExternalLink, 
  Code2, Eye, Terminal, Download, Maximize2, Minimize2, 
  Copy, Check, Sparkles, Send, X, Layers
} from 'lucide-react';
import { LiveArtifact } from '../types';

interface LivePreviewPanelProps {
  artifact: LiveArtifact | null;
  onClose: () => void;
  onModifyArtifact: (instruction: string) => void;
  isGenerating?: boolean;
}

export const LivePreviewPanel: React.FC<LivePreviewPanelProps> = ({
  artifact,
  onClose,
  onModifyArtifact,
  isGenerating = false
}) => {
  const [viewMode, setViewMode] = useState<'preview' | 'code' | 'console'>('preview');
  const [deviceSize, setDeviceSize] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [iframeKey, setIframeKey] = useState<number>(0);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [modifyInput, setModifyInput] = useState<string>('');
  const [consoleLogs, setConsoleLogs] = useState<Array<{ type: string; message: string; timestamp: string }>>([]);
  const iframeRef = useRef<HTMLIFrameElement>(null);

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
          </div>
        </div>

        {/* View mode toggle (Preview / Code / Console) */}
        <div className="flex items-center gap-1 bg-[#18181B] p-1 rounded-xl border border-[#1C1C1E]">
          <button
            onClick={() => setViewMode('preview')}
            className={`px-3 py-1 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-all ${
              viewMode === 'preview' ? 'bg-indigo-600 text-white shadow-sm' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Preview</span>
          </button>
          <button
            onClick={() => setViewMode('code')}
            className={`px-3 py-1 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-all ${
              viewMode === 'code' ? 'bg-indigo-600 text-white shadow-sm' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Code</span>
          </button>
          <button
            onClick={() => setViewMode('console')}
            className={`px-3 py-1 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-all ${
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
                className={`p-1.5 rounded-lg transition-colors ${
                  deviceSize === 'desktop' ? 'bg-[#27272A] text-white' : 'text-[#71717A] hover:text-[#E4E4E7]'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setDeviceSize('tablet')}
                title="Tablet View (768px)"
                className={`p-1.5 rounded-lg transition-colors ${
                  deviceSize === 'tablet' ? 'bg-[#27272A] text-white' : 'text-[#71717A] hover:text-[#E4E4E7]'
                }`}
              >
                <Tablet className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setDeviceSize('mobile')}
                title="Mobile View (375px)"
                className={`p-1.5 rounded-lg transition-colors ${
                  deviceSize === 'mobile' ? 'bg-[#27272A] text-white' : 'text-[#71717A] hover:text-[#E4E4E7]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            onClick={() => setIframeKey(k => k + 1)}
            title="Reload sandbox"
            className="p-2 text-[#71717A] hover:text-white hover:bg-[#18181B] rounded-lg transition-colors"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleDownload}
            title="Download .html source file"
            className="p-2 text-[#71717A] hover:text-white hover:bg-[#18181B] rounded-lg transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleOpenNewTab}
            title="Open in new tab"
            className="p-2 text-[#71717A] hover:text-white hover:bg-[#18181B] rounded-lg transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            className="p-2 text-[#71717A] hover:text-white hover:bg-[#18181B] rounded-lg transition-colors"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={onClose}
            title="Close Preview Panel"
            className="p-2 text-[#71717A] hover:text-white hover:bg-[#18181B] rounded-lg transition-colors ml-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Preview Area */}
      <div className="flex-1 bg-[#09090B] overflow-hidden relative flex flex-col items-center justify-center p-2 sm:p-4">
        {viewMode === 'preview' && (
          <div className={`h-full transition-all duration-300 rounded-2xl overflow-hidden border border-[#1C1C1E] bg-[#0C0C0E] shadow-2xl flex flex-col ${
            deviceSize === 'desktop' ? 'w-full' : (deviceSize === 'tablet' ? 'w-[768px] max-w-full' : 'w-[375px] max-w-full')
          }`}>
            <iframe
              key={iframeKey}
              ref={iframeRef}
              srcDoc={injectedCode}
              title={artifact.title}
              sandbox="allow-scripts allow-forms allow-modals allow-same-origin"
              className="w-full h-full bg-white border-0"
            />
          </div>
        )}

        {viewMode === 'code' && (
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
              <code>{artifact.code}</code>
            </pre>
          </div>
        )}

        {viewMode === 'console' && (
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
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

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
    </div>
  );
};

import React, { useState, useEffect, useRef } from 'react';
import { 
  PanelLeft, PanelLeftClose, SquarePen, Sparkles, 
  Settings, Eye, EyeOff, LogIn, LogOut, ChevronDown, 
  Bot, Lock, CheckCircle, ShieldCheck, Crown, Zap, Bug,
  ExternalLink
} from 'lucide-react';
import { ChatSession, ChatMessage, LiveArtifact, User as UserType, FileAttachment } from './types';
import { Logo } from './components/Logo';
import { ChatSidebar } from './components/ChatSidebar';
import { ChatMessageItem } from './components/ChatMessageItem';
import { ChatInputBar } from './components/ChatInputBar';
import { HeroWelcome } from './components/HeroWelcome';
import { LivePreviewPanel } from './components/LivePreviewPanel';
import { SettingsModal } from './components/SettingsModal';
import { AuthModal } from './components/AuthModal';
import { PricingModal } from './components/PricingModal';
import { BugReportModal } from './components/BugReportModal';
import { AdminModal } from './components/AdminModal';

export const App: React.FC = () => {
  // Current User State
  const [currentUser, setCurrentUser] = useState<UserType | null>(() => {
    const saved = localStorage.getItem('buildx_user');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { console.error(e); }
    }
    return null;
  });

  // Session State
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    const initialSession: ChatSession = {
      id: 'session_init_001',
      title: 'New chat',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: [],
      activeArtifact: null
    };
    return [initialSession];
  });

  const [activeSessionId, setActiveSessionId] = useState<string>('session_init_001');

  // UI State
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [showPreviewPanel, setShowPreviewPanel] = useState<boolean>(false);
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const [showAdminModal, setShowAdminModal] = useState<boolean>(false);
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);
  const [showPricingModal, setShowPricingModal] = useState<boolean>(false);
  const [showBugReportModal, setShowBugReportModal] = useState<boolean>(false);
  const [authModalTitle, setAuthModalTitle] = useState<string>('Sign in to Beldi AI');
  const [authModalDesc, setAuthModalDesc] = useState<string>('You must be signed in or signed up to chat with Beldi AI by Build X.');
  const [aiOnline, setAiOnline] = useState<boolean>(true);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  // Custom API Key & Model settings state (persisted locally)
  const [customApiKey, setCustomApiKey] = useState<string>(() => {
    return localStorage.getItem('beldi_custom_api_key') || '';
  });
  const [customModel, setCustomModel] = useState<string>(() => {
    return localStorage.getItem('beldi_custom_model') || 'nvidia/llama-3.1-nemotron-70b-instruct';
  });
  const [customBaseUrl, setCustomBaseUrl] = useState<string>(() => {
    return localStorage.getItem('beldi_custom_base_url') || 'https://openrouter.ai/api/v1';
  });

  const handleSaveCustomApiKey = (key: string, model: string, baseUrl: string) => {
    setCustomApiKey(key);
    setCustomModel(model);
    setCustomBaseUrl(baseUrl);
    if (key) {
      localStorage.setItem('beldi_custom_api_key', key);
    } else {
      localStorage.removeItem('beldi_custom_api_key');
    }
    if (model) localStorage.setItem('beldi_custom_model', model);
    if (baseUrl) localStorage.setItem('beldi_custom_base_url', baseUrl);
  };

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const isOwner = currentUser?.role === 'owner';
  const isPremium = currentUser?.role === 'premium';
  const isFree = !isOwner && !isPremium;

  // Active session helper
  const activeSession = sessions.find(s => s.id === activeSessionId) || sessions[0] || {
    id: 'session_init_001',
    title: 'New chat',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    messages: [],
    activeArtifact: null
  };

  // Refresh user data from server (to get latest uploadsCount and role)
  const refreshUserData = async () => {
    if (!currentUser?.id) return;
    try {
      const res = await fetch('/api/auth/me', {
        headers: { 'x-user-id': currentUser.id }
      });
      const data = await res.json();
      if (data.user) {
        setCurrentUser(data.user);
        localStorage.setItem('buildx_user', JSON.stringify(data.user));
      }
    } catch (e) {
      console.error('Failed to sync user data:', e);
    }
  };

  // Load sessions from API
  const loadSessionsFromDb = async () => {
    if (!currentUser) return;
    try {
      const headers: Record<string, string> = {
        'x-user-id': currentUser.id
      };
      const res = await fetch('/api/sessions', { headers });
      const data = await res.json();
      if (data.sessions && Array.isArray(data.sessions) && data.sessions.length > 0) {
        setSessions(data.sessions);
        if (!data.sessions.some((s: ChatSession) => s.id === activeSessionId)) {
          setActiveSessionId(data.sessions[0].id);
        }
      }
    } catch (e) {
      console.error('Failed to fetch sessions from backend:', e);
    }
  };

  useEffect(() => {
    if (currentUser) {
      loadSessionsFromDb();
      refreshUserData();
    }
  }, [currentUser?.id]);

  // Check health on mount
  useEffect(() => {
    fetch('/api/health')
      .then(res => res.json())
      .then(data => {
        setAiOnline(!!data.aiOnline);
      })
      .catch(err => console.error('Health check error:', err));
  }, []);

  // Auto-scroll to bottom of chat
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [activeSession?.messages, isGenerating]);

  // If active session has an artifact, keep preview panel open
  useEffect(() => {
    if (activeSession?.activeArtifact) {
      setShowPreviewPanel(true);
    }
  }, [activeSessionId]);

  // Require auth prompt helper
  const requireAuthPrompt = (title?: string, desc?: string) => {
    if (title) setAuthModalTitle(title);
    if (desc) setAuthModalDesc(desc);
    setShowAuthModal(true);
  };

  // Auth success handler
  const handleAuthSuccess = (user: UserType) => {
    setCurrentUser(user);
    localStorage.setItem('buildx_user', JSON.stringify(user));
    setShowAuthModal(false);
  };

  // Logout handler
  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('buildx_user');
    const freshSession: ChatSession = {
      id: `sess_${Date.now()}`,
      title: 'New chat',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: [],
      activeArtifact: null
    };
    setSessions([freshSession]);
    setActiveSessionId(freshSession.id);
    setShowPreviewPanel(false);
  };

  // Clear all conversations handler
  const handleClearAllConversations = async () => {
    try {
      const headers: Record<string, string> = {};
      if (currentUser?.id) {
        headers['x-user-id'] = currentUser.id;
      }
      await fetch('/api/sessions', {
        method: 'DELETE',
        headers
      });

      const freshSession: ChatSession = {
        id: `sess_${Date.now()}`,
        title: 'New chat',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: [],
        activeArtifact: null
      };
      setSessions([freshSession]);
      setActiveSessionId(freshSession.id);
      setShowPreviewPanel(false);
    } catch (e) {
      console.error('Failed to clear sessions:', e);
    }
  };

  // New Chat Handler
  const handleNewSession = () => {
    const newId = `sess_${Date.now()}`;
    const newSession: ChatSession = {
      id: newId,
      title: 'New chat',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: [],
      activeArtifact: null
    };

    setSessions(prev => [newSession, ...prev]);
    setActiveSessionId(newId);
    setShowPreviewPanel(false);
  };

  // Delete single session
  const handleDeleteSession = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await fetch(`/api/sessions/${id}`, { method: 'DELETE' });
    } catch (err) {
      console.error('Failed to delete session:', err);
    }

    setSessions(prev => {
      const remaining = prev.filter(s => s.id !== id);
      if (remaining.length === 0) {
        const fresh: ChatSession = {
          id: `sess_${Date.now()}`,
          title: 'New chat',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          messages: [],
          activeArtifact: null
        };
        setActiveSessionId(fresh.id);
        return [fresh];
      }
      if (activeSessionId === id) {
        setActiveSessionId(remaining[0].id);
      }
      return remaining;
    });
  };

  // Stop Generation
  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsGenerating(false);
  };

  // Send Message Handler
  const handleSendMessage = async (text: string, attachments?: FileAttachment[]) => {
    if (!currentUser) {
      requireAuthPrompt('Sign In Required', 'Please sign in or create an account to start chatting with Beldi AI by Build X.');
      return;
    }

    if (!text.trim() && (!attachments || attachments.length === 0)) return;

    // Check upload limits for free tier
    if (attachments && attachments.length > 0 && isFree) {
      const currentUploads = currentUser.uploadsCount || 0;
      if (currentUploads + attachments.length > 10) {
        setShowPricingModal(true);
        return;
      }
    }

    const userMessageId = `msg_u_${Date.now()}`;
    const userMessage: ChatMessage = {
      id: userMessageId,
      sender: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      attachments
    };

    // Auto-update session title on first message
    let sessionTitle = activeSession.title;
    if (activeSession.messages.length === 0) {
      sessionTitle = text.slice(0, 35) || 'New Build X Project';
    }

    // Add user message to state
    setSessions(prev => prev.map(s => {
      if (s.id === activeSessionId) {
        return {
          ...s,
          title: sessionTitle,
          updatedAt: new Date().toISOString(),
          messages: [...s.messages, userMessage]
        };
      }
      return s;
    }));

    // Create placeholder assistant message
    const aiMessageId = `msg_a_${Date.now()}`;
    const aiPlaceholderMessage: ChatMessage = {
      id: aiMessageId,
      sender: 'assistant',
      content: '',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isStreaming: true
    };

    setSessions(prev => prev.map(s => {
      if (s.id === activeSessionId) {
        return {
          ...s,
          messages: [...s.messages, aiPlaceholderMessage]
        };
      }
      return s;
    }));

    setIsGenerating(true);
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUser.id
        },
        body: JSON.stringify({
          messages: [
            ...activeSession.messages.map(m => ({ role: m.sender, content: m.content })),
            { role: 'user', content: text }
          ],
          userText: text,
          sessionId: activeSessionId,
          sessionTitle,
          mode: 'chat',
          attachments,
          customApiKey: customApiKey || undefined,
          customBaseUrl: customBaseUrl || undefined,
          customModel: customModel || undefined
        }),
        signal: abortController.signal
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        if (response.status === 403 && errorData.error?.includes('quota')) {
          setShowPricingModal(true);
        }
        throw new Error(errorData.error || `Server responded with status ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullResponseText = '';
      let buffer = '';

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith('data: ')) continue;
            const dataStr = trimmed.slice(6);

            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.text) {
                fullResponseText += parsed.text;
                setSessions(prev => prev.map(s => {
                  if (s.id === activeSessionId) {
                    return {
                      ...s,
                      messages: s.messages.map(m => {
                        if (m.id === aiMessageId) {
                          return { ...m, content: fullResponseText, isStreaming: true };
                        }
                        return m;
                      })
                    };
                  }
                  return s;
                }));
              }

              if (parsed.done) {
                const detectedArtifact: LiveArtifact | undefined = parsed.artifact;
                setSessions(prev => prev.map(s => {
                  if (s.id === activeSessionId) {
                    return {
                      ...s,
                      activeArtifact: detectedArtifact || s.activeArtifact,
                      messages: s.messages.map(m => {
                        if (m.id === aiMessageId) {
                          return {
                            ...m,
                            content: fullResponseText,
                            isStreaming: false,
                            artifact: detectedArtifact
                          };
                        }
                        return m;
                      })
                    };
                  }
                  return s;
                }));

                if (detectedArtifact) {
                  setShowPreviewPanel(true);
                }
              }
            } catch (e) {
              // Ignore partial JSON chunks
            }
          }
        }
      }

      // Finalize assistant message streaming state
      setSessions(prev => prev.map(s => {
        if (s.id === activeSessionId) {
          return {
            ...s,
            messages: s.messages.map(m => {
              if (m.id === aiMessageId) {
                return { ...m, isStreaming: false };
              }
              return m;
            })
          };
        }
        return s;
      }));

      // Refresh user stats (uploads count)
      refreshUserData();

    } catch (err: any) {
      if (err.name === 'AbortError') {
        console.log('AI generation stopped by user.');
      } else {
        console.error('Chat error:', err);
        setSessions(prev => prev.map(s => {
          if (s.id === activeSessionId) {
            return {
              ...s,
              messages: s.messages.map(m => {
                if (m.id === aiMessageId) {
                  return {
                    ...m,
                    content: m.content || `⚠️ Error: ${err.message || 'Failed to complete request. Please try again.'}`,
                    isStreaming: false
                  };
                }
                return m;
              })
            };
          }
          return s;
        }));
      }
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  };

  // Modify Artifact through chat instruction
  const handleModifyArtifact = (instruction: string) => {
    handleSendMessage(`Modify this project artifact: ${instruction}`);
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#171717] text-[#ECECEC] font-sans antialiased select-none">
      {/* Left Sidebar */}
      <ChatSidebar
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={(id) => setActiveSessionId(id)}
        onNewSession={handleNewSession}
        onDeleteSession={handleDeleteSession}
        onOpenSettings={() => setShowSettingsModal(true)}
        onOpenAdmin={() => setShowAdminModal(true)}
        onOpenPricing={() => setShowPricingModal(true)}
        onOpenBugReport={() => setShowBugReportModal(true)}
        aiOnline={aiOnline}
        isOpen={isSidebarOpen}
        onCloseMobile={() => setIsSidebarOpen(false)}
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        currentUser={currentUser}
        onOpenAuth={() => requireAuthPrompt('Sign In / Sign Up')}
        onLogout={handleLogout}
      />

      {/* Main App Workspace */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden bg-[#171717]">
        {/* Top Navbar */}
        <header className="h-14 border-b border-[#262626] px-4 flex items-center justify-between bg-[#171717] shrink-0 z-10">
          <div className="flex items-center gap-3">
            {!isSidebarOpen && (
              <button
                onClick={() => setIsSidebarOpen(true)}
                title="Open Sidebar"
                className="p-2 text-[#A1A1AA] hover:text-white hover:bg-[#262626] rounded-xl transition-colors cursor-pointer"
              >
                <PanelLeft className="w-5 h-5" />
              </button>
            )}
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-white tracking-tight">
                {activeSession.title || 'New chat'}
              </span>
              <span className="text-[10px] text-emerald-400 font-mono bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20 hidden sm:inline-block">
                v3.2 Beast Mode
              </span>
            </div>
          </div>

          {/* Right Header Navigation & Actions */}
          <div className="flex items-center gap-2">
            {/* Owner Admin Hub Button */}
            {isOwner && (
              <button
                onClick={() => setShowAdminModal(true)}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-rose-400" />
                <span className="hidden sm:inline">Admin Hub</span>
              </button>
            )}

            {/* Upgrade Button */}
            {isFree && (
              <button
                onClick={() => setShowPricingModal(true)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-indigo-600 to-purple-600 hover:opacity-90 text-white flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Upgrade</span>
              </button>
            )}

            {/* Toggle Live Preview Canvas Button if artifact exists */}
            {activeSession.activeArtifact && (
              <button
                onClick={() => setShowPreviewPanel(!showPreviewPanel)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  showPreviewPanel
                    ? 'bg-white text-black shadow-md'
                    : 'bg-[#2F2F2F] text-white hover:bg-[#383838]'
                }`}
              >
                {showPreviewPanel ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showPreviewPanel ? 'Hide Canvas' : 'View Canvas'}</span>
              </button>
            )}

            {/* User Auth controls / CTA */}
            {currentUser ? (
              <div 
                onClick={() => setShowSettingsModal(true)}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-[#2F2F2F] cursor-pointer transition-colors"
              >
                <div className={`w-6 h-6 rounded-full ${
                  isOwner ? 'bg-rose-600' : isPremium ? 'bg-indigo-600' : 'bg-gradient-to-tr from-indigo-600 to-indigo-400'
                } flex items-center justify-center text-white font-bold text-xs shadow-sm`}>
                  {isOwner ? '👑' : currentUser.name.charAt(0).toUpperCase()}
                </div>
                <span className="text-xs font-medium text-white hidden md:inline">{currentUser.name}</span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => requireAuthPrompt('Log in to Beldi AI')}
                  className="px-3.5 py-1.5 bg-[#2F2F2F] hover:bg-[#3E3E3E] text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  Log in
                </button>
                <button
                  onClick={() => requireAuthPrompt('Sign up for Beldi AI')}
                  className="px-3.5 py-1.5 bg-white hover:bg-neutral-200 text-black rounded-xl text-xs font-semibold transition-all shadow-md cursor-pointer"
                >
                  Sign up
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Auth Gate Notification Banner if Logged Out */}
        {!currentUser && (
          <div className="bg-[#171717] border-b border-[#2F2F2F] px-4 py-2 flex items-center justify-between text-xs text-[#A1A1AA]">
            <div className="flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              <span>Authentication required: Sign up or log in to unlock Beldi AI chatting and live website building.</span>
            </div>
            <button
              onClick={() => requireAuthPrompt('Sign in to Beldi AI')}
              className="text-white hover:underline font-semibold text-xs cursor-pointer"
            >
              Sign In Now &rarr;
            </button>
          </div>
        )}

        {/* Split View: Single Unified Chat Feed + Canvas Preview */}
        <div className="flex-1 flex min-h-0 overflow-hidden relative">
          {/* Chat Stream Column */}
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="flex-1 overflow-y-auto custom-scrollbar">
              {activeSession.messages.length === 0 ? (
                <HeroWelcome 
                  onSelectPrompt={(prompt) => handleSendMessage(prompt)}
                  userName={currentUser?.name}
                />
              ) : (
                <div className="pb-6">
                  {activeSession.messages.map((message, idx) => {
                    const prevMsg = idx > 0 ? activeSession.messages[idx - 1] : null;
                    const userPrompt = prevMsg && prevMsg.sender === 'user' ? prevMsg.content : '';
                    return (
                      <ChatMessageItem
                        key={message.id}
                        message={message}
                        userPrompt={userPrompt}
                        onOpenArtifact={(art) => {
                          setSessions(prev => prev.map(s => s.id === activeSessionId ? { ...s, activeArtifact: art } : s));
                          setShowPreviewPanel(true);
                        }}
                        activeArtifactId={activeSession.activeArtifact?.id}
                        currentUser={currentUser}
                        onOpenPricing={() => setShowPricingModal(true)}
                      />
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            {/* Bottom ChatGPT Pill Input */}
            <ChatInputBar
              onSendMessage={handleSendMessage}
              isGenerating={isGenerating}
              onStopGeneration={handleStopGeneration}
              isAuthenticated={!!currentUser}
              onRequireAuth={() => requireAuthPrompt('Authentication Required', 'Please sign in or create an account to chat with Beldi AI by Build X.')}
              currentUser={currentUser}
              onOpenPricing={() => setShowPricingModal(true)}
              onOpenSettings={() => setShowSettingsModal(true)}
              customModel={customModel}
              hasCustomKey={!!customApiKey}
            />
          </div>

          {/* Right Live Preview Docked Canvas */}
          {showPreviewPanel && activeSession.activeArtifact && (
            <LivePreviewPanel
              artifact={activeSession.activeArtifact}
              onClose={() => setShowPreviewPanel(false)}
              onModifyArtifact={handleModifyArtifact}
              isGenerating={isGenerating}
              currentUser={currentUser}
              onOpenPricing={() => setShowPricingModal(true)}
            />
          )}
        </div>
      </div>

      {/* Authentication Modal */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onAuthSuccess={handleAuthSuccess}
        title={authModalTitle}
        description={authModalDesc}
      />

      {/* Settings Modal */}
      {showSettingsModal && (
        <SettingsModal
          onClose={() => setShowSettingsModal(false)}
          aiOnline={aiOnline}
          currentUser={currentUser}
          onOpenAuth={() => requireAuthPrompt('Sign In / Sign Up')}
          onLogout={handleLogout}
          onOpenPricing={() => {
            setShowSettingsModal(false);
            setShowPricingModal(true);
          }}
          onOpenAdmin={() => {
            setShowSettingsModal(false);
            setShowAdminModal(true);
          }}
          onOpenBugReport={() => {
            setShowSettingsModal(false);
            setShowBugReportModal(true);
          }}
          onClearAllConversations={handleClearAllConversations}
          customApiKey={customApiKey}
          onSaveCustomApiKey={handleSaveCustomApiKey}
          customModel={customModel}
          customBaseUrl={customBaseUrl}
        />
      )}

      {/* Pricing & Plan Modal */}
      <PricingModal
        isOpen={showPricingModal}
        onClose={() => setShowPricingModal(false)}
        currentUser={currentUser}
      />

      {/* Bug Report & Instagram Modal */}
      <BugReportModal
        isOpen={showBugReportModal}
        onClose={() => setShowBugReportModal(false)}
        currentUser={currentUser}
      />

      {/* Owner Admin Management Modal */}
      <AdminModal
        isOpen={showAdminModal}
        onClose={() => setShowAdminModal(false)}
        currentUser={currentUser}
        onUserUpdated={refreshUserData}
      />
    </div>
  );
};

export default App;

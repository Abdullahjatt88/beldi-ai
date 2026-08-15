import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { streamAIChat, getCustomApiKey, getGeminiClient } from './server/ai';
import { 
  getDb, createUser, verifyUser, getUserById, 
  getSessions, upsertSession, deleteSession, deleteAllSessions, saveMessage,
  incrementUserUploads, getStorageStats, pruneStorage
} from './server/db';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '25mb' }));

// Static logo handler supporting /logo.png, /download.png from root, public/, assets/
app.get(['/logo.png', '/download.png'], (req: Request, res: Response, next) => {
  const candidatePaths = [
    path.join(process.cwd(), 'public', req.path),
    path.join(process.cwd(), req.path.slice(1)),
    path.join(process.cwd(), 'assets', req.path.slice(1)),
    path.join(process.cwd(), 'src', 'assets', req.path.slice(1)),
    path.join(process.cwd(), 'logo.png'),
    path.join(process.cwd(), 'download.png')
  ];

  for (const p of candidatePaths) {
    if (fs.existsSync(p) && fs.statSync(p).isFile()) {
      return res.sendFile(p);
    }
  }
  next();
});

// Initialize SQLite database
getDb().then(() => {
  console.log('[Build X SQLite] SQLite database loaded from buildx.sqlite');
}).catch(err => {
  console.error('[Build X SQLite] Failed to initialize SQLite database:', err);
});

// Helper: Extract runnable HTML/CSS/JS artifacts from AI response text
function extractArtifact(text: string): { title: string; code: string; type: 'website' | 'game' | 'app' | 'component' } | null {
  const htmlMatch = text.match(/```html([\s\S]*?)```/i);
  if (htmlMatch && htmlMatch[1].trim().length > 50) {
    const rawCode = htmlMatch[1].trim();
    let title = 'Interactive Application';
    let type: 'website' | 'game' | 'app' | 'component' = 'app';

    if (rawCode.toLowerCase().includes('<canvas') || rawCode.toLowerCase().includes('game') || text.toLowerCase().includes('game')) {
      title = 'Playable Game';
      type = 'game';
    } else if (rawCode.toLowerCase().includes('landing') || rawCode.toLowerCase().includes('portfolio') || rawCode.toLowerCase().includes('website')) {
      title = 'Live Website';
      type = 'website';
    } else if (rawCode.toLowerCase().includes('dashboard') || rawCode.toLowerCase().includes('analytics')) {
      title = 'Live Dashboard';
      type = 'app';
    }

    return { title, code: rawCode, type };
  }
  return null;
}

// -------------------------------------------------------------
// 1. Health & Status
// -------------------------------------------------------------
app.get('/api/health', (req: Request, res: Response) => {
  const isOnline = !!getCustomApiKey() || !!getGeminiClient();
  res.json({
    status: 'healthy',
    aiName: 'Beldi AI',
    parentCompany: 'Build X',
    instagram: 'build_x_official',
    version: '3.1.0',
    aiOnline: true,
    hasApiKey: isOnline,
    uptimeSeconds: Math.floor(process.uptime())
  });
});

// -------------------------------------------------------------
// 2. Authentication API (Sign Up, Login, Current User)
// -------------------------------------------------------------
app.post('/api/auth/signup', async (req: Request, res: Response) => {
  try {
    const { email, password, name } = req.body;
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const user = await createUser(email, password, name);
    res.json({ success: true, user });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Failed to create account' });
  }
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await verifyUser(email, password);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    res.json({ success: true, user });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Login failed' });
  }
});

app.get('/api/auth/me', async (req: Request, res: Response) => {
  const userId = req.headers['x-user-id'] as string;
  if (!userId) {
    return res.json({ user: null });
  }

  try {
    const user = await getUserById(userId);
    res.json({ user });
  } catch (err) {
    res.json({ user: null });
  }
});

// -------------------------------------------------------------
// 3. Storage Optimization & Diagnostic APIs
// -------------------------------------------------------------
app.get('/api/storage/stats', async (req: Request, res: Response) => {
  try {
    const stats = await getStorageStats();
    res.json({ success: true, stats });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to fetch storage stats' });
  }
});

app.post('/api/storage/clean', async (req: Request, res: Response) => {
  try {
    const stats = await pruneStorage();
    res.json({ success: true, message: 'Storage cleaned successfully', stats });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to clean storage' });
  }
});

// -------------------------------------------------------------
// 4. Chat Sessions & History stored in SQLite
// -------------------------------------------------------------
app.get('/api/sessions', async (req: Request, res: Response) => {
  try {
    const userId = req.headers['x-user-id'] as string | undefined;
    const sessions = await getSessions(userId);
    res.json({ sessions });
  } catch (err: any) {
    console.error('Failed to load sessions from SQLite:', err);
    res.status(500).json({ error: 'Failed to load sessions' });
  }
});

app.post('/api/sessions', async (req: Request, res: Response) => {
  try {
    const { id, title = 'New Chat & Build', mode = 'chat' } = req.body;
    const userId = req.headers['x-user-id'] as string || null;
    const sessionId = id || `session_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    await upsertSession(sessionId, userId, title, mode);
    res.json({ session: { id: sessionId, title, mode, messages: [] } });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to create session' });
  }
});

app.delete('/api/sessions', async (req: Request, res: Response) => {
  try {
    const userId = req.headers['x-user-id'] as string | undefined;
    await deleteAllSessions(userId);
    res.json({ success: true, message: 'All conversations cleared successfully' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to clear conversations' });
  }
});

app.delete('/api/sessions/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await deleteSession(id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to delete session' });
  }
});

// -------------------------------------------------------------
// 5. AI Streaming Chat & Universal App Builder
// -------------------------------------------------------------
app.post('/api/ai/chat', async (req: Request, res: Response) => {
  const { messages, sessionId, attachments = [], customApiKey, customBaseUrl, customModel } = req.body;
  const userHeaderApiKey = (req.headers['x-custom-api-key'] as string) || customApiKey;
  const userHeaderBaseUrl = (req.headers['x-custom-base-url'] as string) || customBaseUrl;
  const userHeaderModel = (req.headers['x-custom-model'] as string) || customModel;
  const userId = req.headers['x-user-id'] as string || null;

  // STRICT AUTHENTICATION GATE
  if (!userId) {
    return res.status(401).json({ 
      error: 'Authentication required. Please sign in or create an account to chat with Beldi AI.' 
    });
  }

  const user = await getUserById(userId);
  if (!user) {
    return res.status(401).json({ 
      error: 'Invalid or expired user session. Please sign in again.' 
    });
  }

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Valid messages array is required' });
  }

  // TIER ENFORCEMENT: Upload limits
  const isOwner = user.role === 'owner';
  const isPremium = user.role === 'premium';
  const attachmentCount = Array.isArray(attachments) ? attachments.length : 0;

  if (attachmentCount > 0) {
    if (!isOwner && !isPremium) {
      const currentUploads = user.uploadsCount || 0;
      if (currentUploads + attachmentCount > 10) {
        return res.status(403).json({
          error: `Free Plan limit reached (${currentUploads}/10 uploads used). Upgrade to Premium for unlimited uploads by messaging @build_x_official on Instagram.`,
          upgradeRequired: true,
          instagram: 'build_x_official'
        });
      }
      // Increment user uploads count
      await incrementUserUploads(userId, attachmentCount);
    }
  }

  const latestMessage = messages[messages.length - 1];
  const userText = latestMessage.content || '';
  const currentSessionId = sessionId || `session_${Date.now()}`;

  // Ensure session exists in SQLite
  try {
    const firstTitle = userText.slice(0, 32) + (userText.length > 32 ? '...' : '');
    await upsertSession(currentSessionId, userId, firstTitle || 'New Conversation', 'chat');
    
    // Save user message to SQLite with attachments if any
    const userMsgId = latestMessage.id || `msg_user_${Date.now()}`;
    await saveMessage(
      userMsgId,
      currentSessionId,
      'user',
      userText,
      new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      undefined,
      attachments
    );
  } catch (e) {
    console.error('Failed to save user message to SQLite:', e);
  }

  // Set SSE Headers for real-time streaming
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const sendEvent = (event: string, data: unknown) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  const ERROR_404_MESSAGE = 'Error 404: If you are a developer then fix it, or if you are a user then report it to our Instagram @build_x_official.';

  try {
    sendEvent('start', { isOwner, isPremium });

    let fullOutput = '';
    
    await streamAIChat({
      messages: messages.map(m => ({
        role: m.role || (m.sender === 'user' ? 'user' : 'assistant'),
        content: m.content || ''
      })),
      userText,
      isOwner,
      isPremium,
      customApiKey: userHeaderApiKey,
      customBaseUrl: userHeaderBaseUrl,
      customModel: userHeaderModel,
      onChunk: (text: string) => {
        fullOutput += text;
        sendEvent('chunk', { text });
      }
    });

    if (!fullOutput.trim()) {
      fullOutput = ERROR_404_MESSAGE;
      sendEvent('chunk', { text: ERROR_404_MESSAGE });
    }

    // Check if the AI generated a runnable website/app artifact
    const artifact = extractArtifact(fullOutput);
    if (artifact) {
      const artifactObj = {
        id: `art_${Date.now()}`,
        title: artifact.title,
        type: artifact.type,
        code: artifact.code,
        language: 'html'
      };
      sendEvent('artifact', artifactObj);

      // Save assistant response with artifact to SQLite
      await saveMessage(
        `msg_ast_${Date.now()}`,
        currentSessionId,
        'assistant',
        fullOutput,
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        artifactObj
      );
    } else {
      // Save assistant response to SQLite
      await saveMessage(
        `msg_ast_${Date.now()}`,
        currentSessionId,
        'assistant',
        fullOutput,
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
    }

    sendEvent('done', {});
    res.end();
  } catch (error: any) {
    console.error('Beldi AI Chat Error:', error);
    sendEvent('chunk', { text: ERROR_404_MESSAGE });
    await saveMessage(
      `msg_err_${Date.now()}`,
      currentSessionId,
      'assistant',
      ERROR_404_MESSAGE,
      new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    );
    sendEvent('done', {});
    res.end();
  }
});

// -------------------------------------------------------------
// 6. Starter Blueprint Templates API
// -------------------------------------------------------------
app.get('/api/templates', (req: Request, res: Response) => {
  res.json({
    templates: [
      {
        id: 'tmpl_saas_landing',
        title: 'Modern SaaS Landing Page',
        category: 'Websites',
        description: 'High-conversion dark aesthetic landing page with sticky navbar, pricing tiers, and interactive feature cards.',
        prompt: 'Build a modern dark-mode SaaS landing page for an AI productivity tool with hero section, feature cards, pricing tiers, FAQ accordion, and interactive newsletter signup.'
      },
      {
        id: 'tmpl_snake_arcade',
        title: 'Cyber Snake 2D Arcade Game',
        category: 'Games',
        description: 'Playable retro-arcade Snake game with particle effects, score history, and mobile touch controls.',
        prompt: 'Create a playable Cyber Snake arcade game with custom glowing neon canvas graphics, speed difficulty levels, high score tracker, and sound effect toggles.'
      },
      {
        id: 'tmpl_crypto_dashboard',
        title: 'Crypto Market Intelligence Hub',
        category: 'Dashboards',
        description: 'Real-time cryptocurrency analytics tracker with interactive price charts, portfolio calculator, and dark mode.',
        prompt: 'Build a real-time cryptocurrency tracker dashboard with live price simulation charts, currency converter, portfolio allocation pie chart, and watchlist.'
      },
      {
        id: 'tmpl_kanban_board',
        title: 'Kanban Task Manager',
        category: 'Apps',
        description: 'Drag-and-drop productivity board with column states (To Do, In Progress, Review, Done), tags, and search.',
        prompt: 'Create a fully functional Kanban board application with drag-and-drop cards, priority badges, subtasks checklist, local storage persistence, and export to JSON.'
      }
    ]
  });
});

// -------------------------------------------------------------
// 7. Vite Middleware Setup
// -------------------------------------------------------------
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Beldi AI Server] Running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

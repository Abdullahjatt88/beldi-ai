import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { streamAIChat, getCustomApiKey, getGeminiClient } from './server/ai';
import { 
  getDb, createUser, verifyUser, getUserById, checkEmailExists,
  getSessions, upsertSession, deleteSession, deleteAllSessions, saveMessage,
  incrementUserUploads, getStorageStats, pruneStorage,
  getAllUsers, updateUserRole, DEFAULT_OWNER_EMAILS, isDefaultOwnerEmail,
  getDatabaseEngineStatus, saveFeedbackReport, resetDailyUploadLimits, checkAndTriggerDailyUploadReset,
  resetAllUsersAndSeedOwner
} from './server/db';
import JSZip from 'jszip';

const app = express();
const PORT = 3000;

// Rate limiting tracker for ZIP exports (Anti-Abuse / Anti-ZIP Bomb)
const zipDownloadRateLimits: Map<string, number[]> = new Map();
const MAX_ZIP_PER_MINUTE = 5;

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
// 1. Health & Database Engine Status
// -------------------------------------------------------------
app.get('/api/health', async (req: Request, res: Response) => {
  const isOnline = !!getCustomApiKey() || !!getGeminiClient();
  const dbStatus = await getDatabaseEngineStatus();

  res.json({
    status: 'healthy',
    aiName: 'Beldi AI',
    parentCompany: 'Build X',
    instagram: 'build_x_official',
    version: '3.2.0',
    aiOnline: true,
    hasApiKey: isOnline,
    databaseEngine: dbStatus.engine,
    databaseHost: dbStatus.host || 'local',
    uptimeSeconds: Math.floor(process.uptime())
  });
});

app.get('/api/database/status', async (req: Request, res: Response) => {
  try {
    const dbStatus = await getDatabaseEngineStatus();
    const stats = await getStorageStats();
    res.json({
      success: true,
      engine: dbStatus.engine,
      host: dbStatus.host || 'localhost',
      database: dbStatus.database,
      stats
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// -------------------------------------------------------------
// 2. Authentication API (Sign Up, Login, Check Email, Current User)
// -------------------------------------------------------------
app.get('/api/auth/check-email', async (req: Request, res: Response) => {
  try {
    const email = (req.query.email as string || '').trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ error: 'Email parameter is required', exists: false, validFormat: false });
    }

    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    const validFormat = emailRegex.test(email);

    if (!validFormat) {
      return res.json({ exists: false, validFormat: false, message: 'Invalid email address format' });
    }

    const exists = await checkEmailExists(email);
    res.json({ exists, validFormat: true, message: exists ? 'Email is already registered' : 'Email is available' });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error checking email' });
  }
});

app.post('/api/auth/signup', async (req: Request, res: Response) => {
  try {
    const { email, password, name } = req.body;
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    const user = await createUser(email, password, name);
    res.json({ success: true, user });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Registration failed' });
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
    res.status(500).json({ error: err.message || 'Authentication error' });
  }
});

app.get('/api/auth/me', async (req: Request, res: Response) => {
  try {
    // Check if daily midnight upload count reset is due
    await checkAndTriggerDailyUploadReset();

    const userId = req.headers['x-user-id'] as string;
    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const user = await getUserById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ success: true, user });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Session validation error' });
  }
});

// -------------------------------------------------------------
// 3. Admin & Role Management API (Owner Rank Only)
// -------------------------------------------------------------
app.get('/api/admin/users', async (req: Request, res: Response) => {
  try {
    const callerId = req.headers['x-user-id'] as string;
    if (!callerId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const caller = await getUserById(callerId);
    if (!caller || (caller.role !== 'owner' && !isDefaultOwnerEmail(caller.email))) {
      return res.status(403).json({ error: 'Access denied: Owner privileges required.' });
    }

    const users = await getAllUsers();
    res.json({ success: true, users });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to fetch user directory' });
  }
});

app.post('/api/admin/update-role', async (req: Request, res: Response) => {
  try {
    const callerId = req.headers['x-user-id'] as string;
    const { identifier, role } = req.body;

    if (!callerId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const caller = await getUserById(callerId);
    if (!caller || (caller.role !== 'owner' && !isDefaultOwnerEmail(caller.email))) {
      return res.status(403).json({ error: 'Access denied: Owner privileges required.' });
    }

    if (!identifier || !role) {
      return res.status(400).json({ error: 'User identifier and target role are required' });
    }

    const validRoles = ['free', 'premium', 'developer', 'owner'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ error: `Invalid role. Must be one of: ${validRoles.join(', ')}` });
    }

    const updatedUser = await updateUserRole(identifier, role);
    if (!updatedUser) {
      return res.status(404).json({ error: 'User not found in system' });
    }

    res.json({ 
      success: true, 
      message: `User ${updatedUser.email} successfully updated to role: ${updatedUser.role.toUpperCase()}`,
      user: updatedUser 
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to update user role' });
  }
});

app.post('/api/admin/grant-premium', async (req: Request, res: Response) => {
  try {
    const callerId = req.headers['x-user-id'] as string;
    const { email } = req.body;

    if (!callerId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const caller = await getUserById(callerId);
    if (!caller || (caller.role !== 'owner' && !isDefaultOwnerEmail(caller.email))) {
      return res.status(403).json({ error: 'Access denied: Owner privileges required.' });
    }

    if (!email) {
      return res.status(400).json({ error: 'User email is required' });
    }

    const updatedUser = await updateUserRole(email, 'premium');
    if (!updatedUser) {
      return res.status(404).json({ error: `No registered account found with email "${email}"` });
    }

    res.json({
      success: true,
      message: `Successfully granted Premium Plan to ${updatedUser.name} (${updatedUser.email})!`,
      user: updatedUser
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to grant premium access' });
  }
});

// Admin: Manually trigger Daily Upload Limit Reset
app.post('/api/admin/reset-daily-uploads', async (req: Request, res: Response) => {
  try {
    const callerId = req.headers['x-user-id'] as string;
    if (!callerId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const caller = await getUserById(callerId);
    if (!caller || (caller.role !== 'owner' && !isDefaultOwnerEmail(caller.email))) {
      return res.status(403).json({ error: 'Access denied: Owner privileges required.' });
    }

    const result = await resetDailyUploadLimits();
    res.json({
      success: true,
      message: `Daily file upload limits successfully reset to 0 for all users!`,
      result
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to reset daily upload limits' });
  }
});

// -------------------------------------------------------------
// 4. Session & Conversation History API
// -------------------------------------------------------------
app.get('/api/sessions', async (req: Request, res: Response) => {
  try {
    const userId = (req.headers['x-user-id'] as string) || null;
    const sessions = await getSessions(userId);
    res.json({ sessions });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error fetching conversation history' });
  }
});

app.post('/api/sessions', async (req: Request, res: Response) => {
  try {
    const userId = (req.headers['x-user-id'] as string) || null;
    const { id, title, mode } = req.body;
    if (!id || !title) {
      return res.status(400).json({ error: 'Session ID and Title are required' });
    }

    await upsertSession(id, userId, title, mode || 'chat');
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error creating session' });
  }
});

app.delete('/api/sessions/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await deleteSession(id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error deleting session' });
  }
});

app.delete('/api/sessions', async (req: Request, res: Response) => {
  try {
    const userId = (req.headers['x-user-id'] as string) || null;
    await deleteAllSessions(userId);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error resetting conversations' });
  }
});

// -------------------------------------------------------------
// 5. Streaming AI Chat Execution Endpoint (SSE)
// -------------------------------------------------------------
app.post('/api/chat', async (req: Request, res: Response) => {
  const { 
    messages, 
    userText, 
    sessionId, 
    sessionTitle, 
    mode, 
    attachments,
    customApiKey,
    customBaseUrl,
    customModel 
  } = req.body;

  const userId = (req.headers['x-user-id'] as string) || null;

  if (!userText && (!messages || messages.length === 0)) {
    return res.status(400).json({ error: 'Prompt is required' });
  }

  // Check upload quotas for free users
  let isOwner = false;
  let isPremium = false;

  if (userId) {
    const user = await getUserById(userId);
    if (user) {
      isOwner = user.role === 'owner' || isDefaultOwnerEmail(user.email);
      isPremium = user.role === 'premium' || isOwner;

      if (attachments && attachments.length > 0 && !isPremium) {
        const currentCount = user.uploadsCount || 0;
        if (currentCount + attachments.length > 10) {
          return res.status(403).json({
            error: 'Free upload quota reached (10/10 photos used). DM @build_x_official on Instagram to upgrade to Unlimited Premium!'
          });
        }
        await incrementUserUploads(userId, attachments.length);
      }
    }
  }

  // Set SSE Headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const currentSessionId = sessionId || `sess_${Date.now()}`;
  const currentTitle = sessionTitle || userText.slice(0, 32) || 'New Build X Project';

  try {
    await upsertSession(currentSessionId, userId, currentTitle, mode || 'chat');

    // Save user message to database
    const userMsgId = `msg_u_${Date.now()}`;
    const userTimestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    await saveMessage(userMsgId, currentSessionId, 'user', userText, userTimestamp, undefined, attachments);

    let fullAiResponse = '';
    const abortController = new AbortController();

    req.on('close', () => {
      abortController.abort();
    });

    fullAiResponse = await streamAIChat({
      messages: messages || [],
      userText,
      isOwner,
      isPremium,
      onChunk: (chunk: string) => {
        res.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
      },
      signal: abortController.signal,
      customApiKey,
      customBaseUrl,
      customModel
    });

    // Check if runnable artifact was generated
    const artifact = extractArtifact(fullAiResponse);

    // Save assistant message to database
    const assistantMsgId = `msg_a_${Date.now()}`;
    const aiTimestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    await saveMessage(assistantMsgId, currentSessionId, 'assistant', fullAiResponse, aiTimestamp, artifact || undefined);

    // Send completion event
    res.write(`data: ${JSON.stringify({ 
      done: true, 
      artifact,
      sessionId: currentSessionId,
      sessionTitle: currentTitle
    })}\n\n`);
    res.end();

  } catch (err: any) {
    console.error('Chat execution failed:', err);
    res.write(`data: ${JSON.stringify({ error: err.message || 'Failed to complete generation' })}\n\n`);
    res.end();
  }
});

// -------------------------------------------------------------
// 6. Bug & Support Report API
// -------------------------------------------------------------
app.post('/api/support/bug-report', async (req: Request, res: Response) => {
  try {
    const { email, subject, message } = req.body;
    if (!subject || !message) {
      return res.status(400).json({ error: 'Subject and message are required' });
    }

    const id = `bug_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    await saveFeedbackReport(id, email || null, subject, message);

    res.json({
      success: true,
      message: 'Bug report received! Our engineering team at Build X will investigate promptly.'
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to submit bug report' });
  }
});

// -------------------------------------------------------------
// 7. Storage Management API
// -------------------------------------------------------------
app.get('/api/storage/stats', async (req: Request, res: Response) => {
  try {
    const stats = await getStorageStats();
    res.json(stats);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error checking storage stats' });
  }
});

app.post('/api/storage/prune', async (req: Request, res: Response) => {
  try {
    const stats = await pruneStorage();
    res.json({ success: true, message: 'Database optimized successfully!', stats });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error pruning database' });
  }
});

// -------------------------------------------------------------
// 8. ZIP Project Package Downloader (Premium / Owner Only)
// -------------------------------------------------------------
app.post('/api/export-zip', async (req: Request, res: Response) => {
  try {
    const userId = req.headers['x-user-id'] as string;
    const { artifact } = req.body;

    if (!userId) {
      return res.status(401).json({ error: 'Please sign in to download project archives.' });
    }

    const user = await getUserById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User account not found.' });
    }

    const isAllowed = user.role === 'premium' || user.role === 'owner' || user.role === 'developer';
    if (!isAllowed) {
      return res.status(403).json({
        error: 'Multi-file ZIP bundle packaging is a Premium feature. DM @build_x_official on Instagram to upgrade.'
      });
    }

    if (!artifact || !artifact.code) {
      return res.status(400).json({ error: 'No valid project artifact was provided for export.' });
    }

    // Rate Limiting Check
    const now = Date.now();
    const timestamps = zipDownloadRateLimits.get(userId) || [];
    const recentTimestamps = timestamps.filter(t => now - t < 60000);

    if (recentTimestamps.length >= MAX_ZIP_PER_MINUTE) {
      return res.status(429).json({
        error: `Export rate limit exceeded. You can export up to ${MAX_ZIP_PER_MINUTE} ZIP packages per minute.`
      });
    }

    recentTimestamps.push(now);
    zipDownloadRateLimits.set(userId, recentTimestamps);

    const zip = new JSZip();
    const sanitizedTitle = (artifact.title || 'Applet').replace(/[^a-zA-Z0-9_-]/g, '_');
    const folderSlug = sanitizedTitle.toLowerCase();
    const type = artifact.type || 'app';

    let fullHtml = artifact.code.trim();
    if (!fullHtml.toLowerCase().includes('<!doctype html>')) {
      fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${sanitizedTitle} - Generated by Beldi AI</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="style.css">
</head>
<body class="bg-[#09090B] text-white min-h-screen">
  ${fullHtml}
  <script src="app.js"></script>
</body>
</html>`;
    }

    zip.file('index.html', fullHtml);
    zip.file('style.css', `/* Built with Beldi AI by Build X */
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');

body {
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

*, *:before, *:after {
  box-sizing: inherit;
}
`);
    zip.file('app.js', `// Interactive logic generated by Beldi AI
console.log('Beldi AI Applet "${sanitizedTitle}" initialized successfully.');
`);
    zip.file('README.md', `# ${sanitizedTitle}

> Generated by **Beldi AI** (Crafted by **Build X** &bull; [@build_x_official](https://instagram.com/build_x_official))

## 🚀 Overview
- **Project Name:** ${sanitizedTitle}
- **Artifact Type:** ${String(type).toUpperCase()}
- **Generated For:** ${user.name} (${user.email})
- **Generated On:** ${new Date().toUTCString()}

## 🛠️ Quick Start & Running Locally
1. Unzip this package to any folder.
2. Open \`index.html\` directly in any web browser (Chrome, Safari, Firefox, Edge, Brave).
3. Alternatively, launch a local web server:
   \`\`\`bash
   # Using Python
   python3 -m http.server 8000
   
   # Using Node.js npx
   npx serve .
   \`\`\`
4. Navigate to \`http://localhost:8000\`.

## 📦 Deployment
You can deploy this site in seconds to:
- **Vercel**: \`npx vercel\`
- **Netlify**: Drag and drop the unzipped folder into Netlify Drop.
- **GitHub Pages**: Push this repository to GitHub and enable Pages in Settings.

---
*Beldi AI &copy; 2026 Build X. All rights reserved.*
`);
    zip.file('metadata.json', JSON.stringify({
      name: sanitizedTitle,
      type,
      author: user.name,
      userRole: user.role,
      generator: 'Beldi AI v3.2 (Build X)',
      createdAt: new Date().toISOString(),
      framework: 'HTML5 + Tailwind CSS'
    }, null, 2));

    const zipBuffer = await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 }
    });

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${folderSlug}.zip"`);
    res.setHeader('Content-Length', zipBuffer.length);
    res.send(zipBuffer);

  } catch (err: any) {
    console.error('Failed to generate server ZIP bundle:', err);
    res.status(500).json({ error: 'Failed to generate ZIP archive' });
  }
});

// -------------------------------------------------------------
// 9. Daily Midnight (12:00 AM) Upload Limits Reset Scheduler
// -------------------------------------------------------------
function scheduleMidnightUploadReset() {
  const now = new Date();
  const nextMidnight = new Date(now);
  nextMidnight.setHours(24, 0, 0, 0); // Next 12:00 AM (midnight)
  const msUntilMidnight = Math.max(1000, nextMidnight.getTime() - now.getTime());

  console.log(`[Midnight Scheduler] File upload limit daily reset scheduled in ${Math.round(msUntilMidnight / 1000 / 60)} minutes (at 12:00 AM).`);

  setTimeout(async () => {
    try {
      console.log('[Midnight Scheduler] 12:00 AM Midnight reached! Resetting user file upload limits to 0...');
      await resetDailyUploadLimits();
    } catch (err) {
      console.error('[Midnight Scheduler] Error during midnight upload limit reset:', err);
    }
    // Schedule for the next day's 12:00 AM midnight
    scheduleMidnightUploadReset();
  }, msUntilMidnight);
}

// -------------------------------------------------------------
// 10. Vite Middleware Setup & Server Initialization
// -------------------------------------------------------------
async function startServer() {
  try {
    await getDb();
    console.log('[Database] Beldi AI Database initialized and ready.');
    // Delete existing users and seed the requested owner user account
    await resetAllUsersAndSeedOwner();
    // Check and trigger daily reset on startup if needed
    await checkAndTriggerDailyUploadReset();
    // Schedule daily midnight reset
    scheduleMidnightUploadReset();
  } catch (dbErr) {
    console.error('[Database] Error during initial database setup:', dbErr);
  }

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

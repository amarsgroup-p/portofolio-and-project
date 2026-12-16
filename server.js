'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');

// Load local .env file if present (process.env takes precedence)
function loadDotEnv(envPath) {
    try {
        if (!fs.existsSync(envPath)) return;
        const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
        for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line || line.startsWith('#')) continue;
            const eqIdx = line.indexOf('=');
            if (eqIdx <= 0) continue;
            const key = line.slice(0, eqIdx).trim();
            let val = line.slice(eqIdx + 1).trim();
            if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
                val = val.slice(1, -1);
            }
            if (!(key in process.env)) {
                process.env[key] = val;
            }
        }
    } catch (err) {
        console.error('Warning: could not parse .env:', err.message);
    }
}

loadDotEnv(path.join(__dirname, '.env'));

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

// Store all Marbook data and uploaded files on Drive D (or custom MARBOOK_DATA_DIR)
const DATA_DIR = path.resolve(process.env.MARBOOK_DATA_DIR || path.join(__dirname, 'storage'));
const FILES_DIR = path.join(DATA_DIR, 'files');
const PORTFOLIO_FILES_DIR = path.join(DATA_DIR, 'portfolio-files');
const DB_FILE = path.join(DATA_DIR, 'database.json');
const PORTFOLIO_DB_FILE = path.join(DATA_DIR, 'portfolio.json');
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');
const LOGS_FILE = path.join(DATA_DIR, 'activity_logs.json');
const PORTFOLIO_DIR = path.resolve(__dirname, 'portofolio and project');
const PORTFOLIO_SEED_FILE = path.join(PORTFOLIO_DIR, 'data', 'portfolio.json');
const MAX_LOGS = 2000;

const OWNER_USERNAME = 'amar';
const OWNER_PASSWORD = process.env.MARBOOK_OWNER_PASS || '';

const DEFAULT_COURSES = [
    { id: 'course-general', name: 'General', code: 'GEN', color: '#1a77f1' },
    { id: 'course-web', name: 'Web Programming', code: 'IF-WEB', color: '#0ea5e9' },
    { id: 'course-algo', name: 'Algorithms & Data Structures', code: 'IF-ALG', color: '#8b5cf6' }
];

const STATIC_FILES = {
    '/': { file: 'facebook_latihan.html', type: 'text/html; charset=utf-8' },
    '/marbook': { file: 'facebook_latihan.html', type: 'text/html; charset=utf-8' },
    '/facebook_latihan.html': { file: 'facebook_latihan.html', type: 'text/html; charset=utf-8' },
    '/facebook.css': { file: 'facebook.css', type: 'text/css; charset=utf-8' },
    '/supabase-client.js': { file: 'supabase-client.js', type: 'application/javascript; charset=utf-8' },
    '/marbook.js': { file: 'marbook.js', type: 'application/javascript; charset=utf-8' },
    '/skodev.html': { file: 'skodev.html', type: 'text/html; charset=utf-8' },
    '/style.css': { file: 'style.css', type: 'text/css; charset=utf-8' },
    '/image/contoh.jpg': { file: 'image/contoh.jpg', type: 'image/jpeg' }
};

function ensureStorageDirs() {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.mkdirSync(FILES_DIR, { recursive: true });
    fs.mkdirSync(PORTFOLIO_FILES_DIR, { recursive: true });
}

function readJsonSafe(filePath, fallback) {
    try {
        if (!fs.existsSync(filePath)) return fallback;
        return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch (err) {
        return fallback;
    }
}

function writeJsonAtomic(filePath, data) {
    const tmpPath = filePath + '.tmp-' + process.pid;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpPath, filePath);
}

function initDatabase() {
    ensureStorageDirs();
    let db = readJsonSafe(DB_FILE, null);
    if (!db || typeof db !== 'object') {
        const now = new Date().toISOString();
        db = {
            initialized: true,
            courses: DEFAULT_COURSES.map((c) => ({ ...c, createdAt: now })),
            assignments: [],
            files: [],
            studyNotes: [],
            ownerProfile: {
                username: OWNER_USERNAME,
                displayName: 'Amar',
                bio: 'Course Database & Exercises'
            }
        };
        writeJsonAtomic(DB_FILE, db);
    }
    if (!Array.isArray(db.courses)) db.courses = [];
    if (!Array.isArray(db.assignments)) db.assignments = [];
    if (!Array.isArray(db.files)) db.files = [];
    if (!Array.isArray(db.studyNotes)) db.studyNotes = [];
    if (!db.ownerProfile) {
        db.ownerProfile = {
            username: OWNER_USERNAME,
            displayName: 'Amar',
            bio: 'Course Database & Exercises'
        };
    }
    return db;
}

let dbState = initDatabase();
let sessions = readJsonSafe(SESSIONS_FILE, {});
let activityLogs = readJsonSafe(LOGS_FILE, []);
if (!Array.isArray(activityLogs)) activityLogs = [];

function initPortfolio() {
    ensureStorageDirs();
    const seed = readJsonSafe(PORTFOLIO_SEED_FILE, {
        version: 2,
        updatedAt: new Date().toISOString(),
        profile: { name: 'Amar', brand: 'Amar.dev', skills: [] },
        projects: [],
        coursework: [],
        studyPlan: null,
        notes: [],
        files: []
    });
    let p = readJsonSafe(PORTFOLIO_DB_FILE, null);
    let dirty = false;
    if (!p || typeof p !== 'object') {
        p = seed;
        dirty = true;
    }
    if (!Array.isArray(p.projects)) { p.projects = []; dirty = true; }
    if (!Array.isArray(p.coursework)) { p.coursework = []; dirty = true; }
    if (!Array.isArray(p.files)) { p.files = []; dirty = true; }
    if ((!p.studyPlan || typeof p.studyPlan !== 'object') && seed && seed.studyPlan) {
        p.studyPlan = seed.studyPlan;
        dirty = true;
    } else if (p.studyPlan && seed && seed.studyPlan) {
        if (!p.studyPlan.journeyTitle && seed.studyPlan.journeyTitle) {
            p.studyPlan.journeyTitle = seed.studyPlan.journeyTitle;
            dirty = true;
        }
        if (!Array.isArray(p.studyPlan.milestones) && Array.isArray(seed.studyPlan.milestones)) {
            p.studyPlan.milestones = seed.studyPlan.milestones;
            dirty = true;
        }
    }
    if (!Array.isArray(p.notes)) {
        p.notes = Array.isArray(seed && seed.notes) ? seed.notes : [];
        dirty = true;
    } else if (Array.isArray(seed && seed.notes) && seed.notes.length > 1) {
        const existingIds = new Set(p.notes.map((n) => n && n.id));
        if (p.notes.length <= 1 && existingIds.has('note-welcome')) {
            for (const sn of seed.notes) {
                if (sn && !existingIds.has(sn.id)) {
                    p.notes.push(sn);
                    dirty = true;
                }
            }
        }
    }
    if (dirty) {
        writeJsonAtomic(PORTFOLIO_DB_FILE, p);
    }
    return p;
}

let portfolioState = initPortfolio();

function saveDb() {
    writeJsonAtomic(DB_FILE, dbState);
}

function savePortfolio() {
    portfolioState.updatedAt = new Date().toISOString();
    writeJsonAtomic(PORTFOLIO_DB_FILE, portfolioState);
}

function saveSessions() {
    writeJsonAtomic(SESSIONS_FILE, sessions);
}

function saveLogs() {
    writeJsonAtomic(LOGS_FILE, activityLogs);
}

function getClientIp(req) {
    const xff = req.headers['x-forwarded-for'];
    let ip = '';
    if (typeof xff === 'string' && xff.trim()) {
        ip = xff.split(',')[0].trim();
    } else {
        ip = (req.socket && req.socket.remoteAddress) || '';
    }
    if (ip.startsWith('::ffff:')) {
        ip = ip.slice(7);
    }
    if (ip === '::1') {
        ip = '127.0.0.1';
    }
    return ip || 'unknown';
}

function parseUserAgentShort(uaRaw) {
    const ua = String(uaRaw || '');
    if (!ua) return 'Unknown device';

    let browser = 'Browser';
    if (/Edg\//i.test(ua)) browser = 'Edge';
    else if (/OPR\//i.test(ua)) browser = 'Opera';
    else if (/Chrome\//i.test(ua)) browser = 'Chrome';
    else if (/Firefox\//i.test(ua)) browser = 'Firefox';
    else if (/Safari\//i.test(ua)) browser = 'Safari';
    else if (/curl/i.test(ua)) browser = 'curl';

    let osName = 'Unknown OS';
    if (/Windows/i.test(ua)) osName = 'Windows';
    else if (/Android/i.test(ua)) osName = 'Android';
    else if (/iPhone|iPad|iPod/i.test(ua)) osName = 'iOS';
    else if (/Mac OS X/i.test(ua)) osName = 'macOS';
    else if (/Linux/i.test(ua)) osName = 'Linux';

    return `${browser} · ${osName}`;
}

function recordActivity(req, eventType, details = {}) {
    const entry = {
        id: generateId('log'),
        timestamp: new Date().toISOString(),
        event: eventType,
        username: details.username || '',
        displayName: details.displayName || '',
        role: details.role || '',
        detail: details.detail || '',
        ip: getClientIp(req),
        device: parseUserAgentShort(req.headers['user-agent']),
        userAgent: String(req.headers['user-agent'] || '').slice(0, 220)
    };
    activityLogs.unshift(entry);
    if (activityLogs.length > MAX_LOGS) {
        activityLogs.length = MAX_LOGS;
    }
    saveLogs();
}

function getDiskInfo() {
    const root = path.parse(DATA_DIR).root || DATA_DIR;
    try {
        const stats = fs.statfsSync(DATA_DIR);
        const freeBytes = Number(stats.bavail) * Number(stats.bsize);
        const totalBytes = Number(stats.blocks) * Number(stats.bsize);
        return {
            drive: root.replace(/\\+$/, ''),
            storageDir: DATA_DIR,
            freeBytes,
            totalBytes
        };
    } catch (err) {
        return {
            drive: root.replace(/\\+$/, ''),
            storageDir: DATA_DIR,
            freeBytes: null,
            totalBytes: null
        };
    }
}

function generateId(prefix) {
    return prefix + '-' + Date.now().toString(36) + '-' + crypto.randomBytes(4).toString('hex');
}

function safeFileName(name) {
    return String(name || 'file')
        .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
        .slice(0, 120);
}

function sendJson(res, status, payload) {
    const body = JSON.stringify(payload);
    res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': Buffer.byteLength(body),
        'Cache-Control': 'no-store'
    });
    res.end(body);
}

function readBodyBuffer(req, maxBytes) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let total = 0;
        req.on('data', (chunk) => {
            total += chunk.length;
            if (maxBytes && total > maxBytes) {
                reject(new Error('Payload too large'));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on('end', () => resolve(Buffer.concat(chunks)));
        req.on('error', reject);
    });
}

async function readJsonBody(req) {
    const buf = await readBodyBuffer(req, 50 * 1024 * 1024);
    if (!buf.length) return {};
    return JSON.parse(buf.toString('utf8'));
}

function timingSafeEqualsStr(a, b) {
    const bufA = Buffer.from(String(a || ''), 'utf8');
    const bufB = Buffer.from(String(b || ''), 'utf8');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
}

function getAuthSession(req, urlObj) {
    const authHeader = req.headers.authorization || '';
    let token = '';
    if (authHeader.startsWith('Bearer ')) {
        token = authHeader.slice(7).trim();
    } else if (urlObj && urlObj.searchParams.get('token')) {
        token = urlObj.searchParams.get('token').trim();
    }
    if (!token || !sessions[token]) return null;
    return { token, ...sessions[token] };
}

function requireAuth(req, res, urlObj) {
    const session = getAuthSession(req, urlObj);
    if (!session) {
        sendJson(res, 401, { error: 'Authentication required.' });
        return null;
    }
    return session;
}

function requireOwner(req, res, urlObj) {
    const session = requireAuth(req, res, urlObj);
    if (!session) return null;
    if (session.role !== 'owner') {
        sendJson(res, 403, { error: 'Read-only access: only owner (amar) can perform this action.' });
        return null;
    }
    return session;
}

function getFileDiskPath(fileRecord) {
    const resolved = path.resolve(FILES_DIR, fileRecord.storedName);
    if (!resolved.startsWith(FILES_DIR + path.sep)) {
        throw new Error('Invalid file storage path');
    }
    return resolved;
}

function removeStoredFileIfExists(fileRecord, baseDir = FILES_DIR) {
    if (!fileRecord || !fileRecord.storedName) return;
    try {
        const p = path.resolve(baseDir, fileRecord.storedName);
        if (p.startsWith(baseDir + path.sep) && fs.existsSync(p)) {
            fs.unlinkSync(p);
        }
    } catch (err) {
        console.error('Failed to remove file from disk:', err.message);
    }
}

function getPortfolioMime(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    const map = {
        '.html': 'text/html; charset=utf-8',
        '.css': 'text/css; charset=utf-8',
        '.js': 'application/javascript; charset=utf-8',
        '.json': 'application/json; charset=utf-8',
        '.svg': 'image/svg+xml',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.webp': 'image/webp',
        '.ico': 'image/x-icon',
        '.pdf': 'application/pdf',
        '.txt': 'text/plain; charset=utf-8',
        '.md': 'text/markdown; charset=utf-8'
    };
    return map[ext] || 'application/octet-stream';
}

async function handleApi(req, res, urlObj) {
    const pathname = urlObj.pathname;
    const method = req.method.toUpperCase();

    // Health & storage info
    if (method === 'GET' && pathname === '/api/health') {
        return sendJson(res, 200, { ok: true, disk: getDiskInfo() });
    }

    // Login: amar + MARBOOK_OWNER_PASS = owner; anyone else = read-only viewer
    if (method === 'POST' && pathname === '/api/auth/login') {
        const body = await readJsonBody(req);
        const username = String(body.username || '').trim();
        const password = String(body.password || '');
        if (!username) {
            return sendJson(res, 400, { error: 'Please enter a username.' });
        }

        let user;
        if (username.toLowerCase() === OWNER_USERNAME) {
            if (!OWNER_PASSWORD) {
                recordActivity(req, 'login_failed', {
                    username: OWNER_USERNAME,
                    role: 'owner',
                    detail: 'Owner password not configured on server'
                });
                return sendJson(res, 500, { error: 'Owner password is not configured on the server (.env MARBOOK_OWNER_PASS).' });
            }
            if (!timingSafeEqualsStr(password, OWNER_PASSWORD)) {
                recordActivity(req, 'login_failed', {
                    username: OWNER_USERNAME,
                    role: 'owner',
                    detail: 'Incorrect password attempt for owner account'
                });
                return sendJson(res, 401, { error: 'Incorrect password for owner account "amar".' });
            }
            user = {
                username: OWNER_USERNAME,
                displayName: dbState.ownerProfile.displayName || 'Amar',
                bio: dbState.ownerProfile.bio || 'Course Database & Exercises',
                role: 'owner'
            };
        } else {
            user = {
                username,
                displayName: username,
                bio: 'Viewer (Read-Only)',
                role: 'viewer'
            };
        }

        const token = crypto.randomBytes(24).toString('hex');
        sessions[token] = { ...user, createdAt: new Date().toISOString() };
        saveSessions();

        recordActivity(req, 'login', {
            username: user.username,
            displayName: user.displayName,
            role: user.role,
            detail: user.role === 'owner' ? 'Owner logged in' : 'Viewer logged in'
        });

        return sendJson(res, 200, { token, user, disk: getDiskInfo() });
    }

    // Sign Up: viewer accounts only (username 'amar' reserved)
    if (method === 'POST' && pathname === '/api/auth/signup') {
        const body = await readJsonBody(req);
        const username = String(body.username || '').trim();
        if (!username) {
            return sendJson(res, 400, { error: 'Please enter a username.' });
        }
        if (username.toLowerCase() === OWNER_USERNAME) {
            recordActivity(req, 'login_failed', {
                username: OWNER_USERNAME,
                role: 'owner',
                detail: 'Blocked attempt to sign up as reserved username "amar"'
            });
            return sendJson(res, 403, { error: 'Username "amar" is reserved for the owner. Please use another username for viewer access.' });
        }
        const user = {
            username,
            displayName: String(body.displayName || '').trim() || username,
            bio: String(body.bio || '').trim() || 'Viewer (Read-Only)',
            role: 'viewer'
        };
        const token = crypto.randomBytes(24).toString('hex');
        sessions[token] = { ...user, createdAt: new Date().toISOString() };
        saveSessions();

        recordActivity(req, 'signup', {
            username: user.username,
            displayName: user.displayName,
            role: 'viewer',
            detail: 'New viewer signed up'
        });

        return sendJson(res, 200, { token, user, disk: getDiskInfo() });
    }

    if (method === 'GET' && pathname === '/api/auth/me') {
        const session = requireAuth(req, res, urlObj);
        if (!session) return;
        const { token, createdAt, ...user } = session;
        return sendJson(res, 200, { user, disk: getDiskInfo() });
    }

    if (method === 'POST' && pathname === '/api/auth/logout') {
        const session = getAuthSession(req, urlObj);
        if (session && sessions[session.token]) {
            delete sessions[session.token];
            saveSessions();
        }
        return sendJson(res, 200, { ok: true });
    }

    // Get all courses, assignments, and file metadata (owner + viewer)
    if (method === 'GET' && pathname === '/api/data') {
        const session = requireAuth(req, res, urlObj);
        if (!session) return;
        const visibleNotes = session.role === 'owner'
            ? dbState.studyNotes
            : dbState.studyNotes.filter((n) => n && n.visibility !== 'private');
        return sendJson(res, 200, {
            courses: dbState.courses,
            assignments: dbState.assignments,
            files: dbState.files,
            studyNotes: visibleNotes,
            disk: getDiskInfo()
        });
    }

    // Stream file content for preview or download (owner + viewer)
    const fileContentMatch = pathname.match(/^\/api\/files\/([^/]+)\/content$/);
    if (method === 'GET' && fileContentMatch) {
        const session = requireAuth(req, res, urlObj);
        if (!session) return;
        const fileId = decodeURIComponent(fileContentMatch[1]);
        const fileRec = dbState.files.find((f) => f.id === fileId);
        if (!fileRec) return sendJson(res, 404, { error: 'File not found.' });

        const diskPath = getFileDiskPath(fileRec);
        if (!fs.existsSync(diskPath)) {
            return sendJson(res, 404, { error: 'Stored file missing on disk.' });
        }

        const stat = fs.statSync(diskPath);
        const isDownload = urlObj.searchParams.get('download') === '1';
        const disposition = isDownload ? 'attachment' : 'inline';
        const encodedName = encodeURIComponent(fileRec.name).replace(/['()]/g, escape).replace(/\*/g, '%2A');

        if (isDownload && session.role !== 'owner') {
            recordActivity(req, 'download', {
                username: session.username,
                displayName: session.displayName,
                role: session.role,
                detail: `Downloaded "${fileRec.name}"`
            });
        }

        res.writeHead(200, {
            'Content-Type': fileRec.type || 'application/octet-stream',
            'Content-Length': stat.size,
            'Content-Disposition': `${disposition}; filename="${safeFileName(fileRec.name)}"; filename*=UTF-8''${encodedName}`,
            'Cache-Control': 'private, no-store'
        });
        fs.createReadStream(diskPath).pipe(res);
        return;
    }

    // =====================================================
    // Owner-Only Visitor & Login History Routes
    // =====================================================

    if (method === 'GET' && pathname === '/api/admin/logs') {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;
        return sendJson(res, 200, { logs: activityLogs });
    }

    if (method === 'DELETE' && pathname === '/api/admin/logs') {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;
        activityLogs = [];
        saveLogs();
        return sendJson(res, 200, { ok: true });
    }

    // =====================================================
    // Owner-Only Mutating Routes
    // =====================================================

    if (method === 'PUT' && pathname === '/api/profile') {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;
        const body = await readJsonBody(req);
        dbState.ownerProfile = {
            username: OWNER_USERNAME,
            displayName: String(body.displayName || '').trim() || 'Amar',
            bio: String(body.bio || '').trim() || 'Course Database & Exercises'
        };
        sessions[session.token] = {
            ...sessions[session.token],
            ...dbState.ownerProfile
        };
        saveDb();
        saveSessions();
        return sendJson(res, 200, { user: { ...dbState.ownerProfile, role: 'owner' } });
    }

    // Courses
    if (method === 'POST' && pathname === '/api/courses') {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;
        const body = await readJsonBody(req);
        const name = String(body.name || '').trim();
        if (!name) return sendJson(res, 400, { error: 'Course name is required.' });
        const course = {
            id: generateId('course'),
            name,
            code: String(body.code || '').trim(),
            color: String(body.color || '#1a77f1'),
            createdAt: new Date().toISOString()
        };
        dbState.courses.push(course);
        saveDb();
        return sendJson(res, 201, { course });
    }

    const courseMatch = pathname.match(/^\/api\/courses\/([^/]+)$/);
    if (courseMatch) {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;
        const courseId = decodeURIComponent(courseMatch[1]);
        const course = dbState.courses.find((c) => c.id === courseId);
        if (!course) return sendJson(res, 404, { error: 'Course not found.' });

        if (method === 'PUT') {
            const body = await readJsonBody(req);
            const name = String(body.name || '').trim();
            if (!name) return sendJson(res, 400, { error: 'Course name is required.' });
            course.name = name;
            course.code = String(body.code || '').trim();
            course.color = String(body.color || '#1a77f1');
            saveDb();
            return sendJson(res, 200, { course });
        }

        if (method === 'DELETE') {
            dbState.assignments.forEach((a) => {
                if (a.courseId === courseId) a.courseId = '';
            });
            dbState.files.forEach((f) => {
                if (f.courseId === courseId) f.courseId = '';
            });
            dbState.courses = dbState.courses.filter((c) => c.id !== courseId);
            saveDb();
            return sendJson(res, 200, { ok: true });
        }
    }

    // Upload File (raw binary stream directly written to Drive D)
    if (method === 'POST' && pathname === '/api/files') {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;

        ensureStorageDirs();
        const fileId = generateId('file');
        const originalName = decodeURIComponent(req.headers['x-file-name'] || 'upload.bin');
        const mimeType = decodeURIComponent(req.headers['x-file-type'] || 'application/octet-stream');
        const courseId = String(req.headers['x-course-id'] || '');
        const assignmentIdRaw = String(req.headers['x-assignment-id'] || '').trim();
        const assignmentId = assignmentIdRaw || null;
        const description = decodeURIComponent(req.headers['x-description'] || '');

        const storedName = `${fileId}-${safeFileName(originalName)}`;
        const diskPath = path.join(FILES_DIR, storedName);

        let totalBytes = 0;
        await new Promise((resolve, reject) => {
            const ws = fs.createWriteStream(diskPath);
            req.on('data', (chunk) => {
                totalBytes += chunk.length;
            });
            req.on('error', (err) => {
                ws.destroy();
                reject(err);
            });
            ws.on('error', reject);
            ws.on('finish', resolve);
            req.pipe(ws);
        });

        const fileRecord = {
            id: fileId,
            name: originalName,
            storedName,
            type: mimeType,
            size: totalBytes,
            courseId,
            assignmentId,
            description,
            createdAt: new Date().toISOString()
        };

        dbState.files.push(fileRecord);
        saveDb();
        return sendJson(res, 201, { file: fileRecord });
    }

    const fileMatch = pathname.match(/^\/api\/files\/([^/]+)$/);
    if (fileMatch) {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;
        const fileId = decodeURIComponent(fileMatch[1]);
        const fileRec = dbState.files.find((f) => f.id === fileId);
        if (!fileRec) return sendJson(res, 404, { error: 'File not found.' });

        if (method === 'PUT') {
            const body = await readJsonBody(req);
            const name = String(body.name || '').trim();
            if (!name) return sendJson(res, 400, { error: 'File name is required.' });
            fileRec.name = name;
            fileRec.courseId = String(body.courseId || '');
            fileRec.description = String(body.description || '').trim();
            saveDb();
            return sendJson(res, 200, { file: fileRec });
        }

        if (method === 'DELETE') {
            dbState.assignments.forEach((a) => {
                if (Array.isArray(a.attachmentIds)) {
                    a.attachmentIds = a.attachmentIds.filter((id) => id !== fileId);
                }
            });
            removeStoredFileIfExists(fileRec);
            dbState.files = dbState.files.filter((f) => f.id !== fileId);
            saveDb();
            return sendJson(res, 200, { ok: true });
        }
    }

    // Study Notes (Owner creates/edits/deletes; Viewers see public notes only)
    if (method === 'POST' && pathname === '/api/notes') {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;
        const body = await readJsonBody(req);
        const title = String(body.title || '').trim();
        const content = String(body.content || '').trim();
        if (!title || !content) {
            return sendJson(res, 400, { error: 'Note title and content are required.' });
        }
        const now = new Date().toISOString();
        const note = {
            id: generateId('snote'),
            title,
            courseId: String(body.courseId || ''),
            category: String(body.category || 'Ringkasan Materi').trim(),
            visibility: body.visibility === 'private' ? 'private' : 'public',
            tags: Array.isArray(body.tags) ? body.tags.map((t) => String(t).trim()).filter(Boolean) : [],
            content,
            pinned: Boolean(body.pinned),
            createdAt: now,
            updatedAt: now
        };
        dbState.studyNotes.unshift(note);
        saveDb();
        return sendJson(res, 201, { note });
    }

    const noteMatch = pathname.match(/^\/api\/notes\/([^/]+)$/);
    if (noteMatch) {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;
        const noteId = decodeURIComponent(noteMatch[1]);
        const note = dbState.studyNotes.find((n) => n.id === noteId);
        if (!note) return sendJson(res, 404, { error: 'Study note not found.' });

        if (method === 'PUT') {
            const body = await readJsonBody(req);
            if (body.title !== undefined) note.title = String(body.title || '').trim() || note.title;
            if (body.courseId !== undefined) note.courseId = String(body.courseId || '');
            if (body.category !== undefined) note.category = String(body.category || '').trim() || note.category;
            if (body.visibility !== undefined) note.visibility = body.visibility === 'private' ? 'private' : 'public';
            if (body.tags !== undefined) {
                note.tags = Array.isArray(body.tags) ? body.tags.map((t) => String(t).trim()).filter(Boolean) : [];
            }
            if (body.content !== undefined) note.content = String(body.content || '').trim() || note.content;
            if (body.pinned !== undefined) note.pinned = Boolean(body.pinned);
            note.updatedAt = new Date().toISOString();
            saveDb();
            return sendJson(res, 200, { note });
        }

        if (method === 'DELETE') {
            dbState.studyNotes = dbState.studyNotes.filter((n) => n.id !== noteId);
            saveDb();
            return sendJson(res, 200, { ok: true });
        }
    }

    // Assignments
    if (method === 'POST' && pathname === '/api/assignments') {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;
        const body = await readJsonBody(req);
        const title = String(body.title || '').trim();
        if (!title) return sendJson(res, 400, { error: 'Assignment title is required.' });
        const now = new Date().toISOString();
        const assignment = {
            id: body.id && String(body.id).startsWith('task-') ? String(body.id) : generateId('task'),
            title,
            courseId: String(body.courseId || ''),
            dueDate: String(body.dueDate || ''),
            priority: String(body.priority || 'medium'),
            status: String(body.status || 'todo'),
            notes: String(body.notes || '').trim(),
            attachmentIds: Array.isArray(body.attachmentIds) ? body.attachmentIds : [],
            createdAt: now,
            updatedAt: now
        };
        dbState.assignments.push(assignment);
        saveDb();
        return sendJson(res, 201, { assignment });
    }

    const taskMatch = pathname.match(/^\/api\/assignments\/([^/]+)$/);
    if (taskMatch) {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;
        const taskId = decodeURIComponent(taskMatch[1]);
        const task = dbState.assignments.find((a) => a.id === taskId);
        if (!task) return sendJson(res, 404, { error: 'Assignment not found.' });

        if (method === 'PUT') {
            const body = await readJsonBody(req);
            const title = String(body.title || '').trim();
            if (!title) return sendJson(res, 400, { error: 'Assignment title is required.' });
            const previousIds = new Set(task.attachmentIds || []);
            const nextIds = Array.isArray(body.attachmentIds) ? body.attachmentIds : [];
            const nextSet = new Set(nextIds);

            for (const fid of previousIds) {
                if (!nextSet.has(fid)) {
                    const f = dbState.files.find((x) => x.id === fid);
                    if (f) f.assignmentId = null;
                }
            }
            for (const fid of nextIds) {
                const f = dbState.files.find((x) => x.id === fid);
                if (f) f.assignmentId = task.id;
            }

            task.title = title;
            task.courseId = String(body.courseId || '');
            task.dueDate = String(body.dueDate || '');
            task.priority = String(body.priority || 'medium');
            task.status = String(body.status || 'todo');
            task.notes = String(body.notes || '').trim();
            task.attachmentIds = nextIds;
            task.updatedAt = new Date().toISOString();
            saveDb();
            return sendJson(res, 200, { assignment: task });
        }

        if (method === 'DELETE') {
            for (const fid of task.attachmentIds || []) {
                const f = dbState.files.find((x) => x.id === fid);
                if (f) f.assignmentId = null;
            }
            dbState.assignments = dbState.assignments.filter((a) => a.id !== taskId);
            saveDb();
            return sendJson(res, 200, { ok: true });
        }
    }

    const taskStatusMatch = pathname.match(/^\/api\/assignments\/([^/]+)\/status$/);
    if (method === 'PATCH' && taskStatusMatch) {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;
        const taskId = decodeURIComponent(taskStatusMatch[1]);
        const task = dbState.assignments.find((a) => a.id === taskId);
        if (!task) return sendJson(res, 404, { error: 'Assignment not found.' });
        const body = await readJsonBody(req);
        task.status = String(body.status || 'todo');
        task.updatedAt = new Date().toISOString();
        saveDb();
        return sendJson(res, 200, { assignment: task });
    }

    // Export Backup (owner only)
    if (method === 'GET' && pathname === '/api/backup/export') {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;

        const exportedFiles = dbState.files.map((f) => {
            let dataBase64 = '';
            try {
                const diskPath = getFileDiskPath(f);
                if (fs.existsSync(diskPath)) {
                    dataBase64 = fs.readFileSync(diskPath).toString('base64');
                }
            } catch (err) {
                console.error('Export read error:', err.message);
            }
            return {
                id: f.id,
                name: f.name,
                type: f.type,
                size: f.size,
                courseId: f.courseId || '',
                assignmentId: f.assignmentId || null,
                description: f.description || '',
                dataBase64,
                createdAt: f.createdAt
            };
        });

        return sendJson(res, 200, {
            app: 'Marbook',
            version: 2,
            exportedAt: new Date().toISOString(),
            courses: dbState.courses,
            assignments: dbState.assignments,
            files: exportedFiles,
            studyNotes: dbState.studyNotes
        });
    }

    // Import Backup (owner only)
    if (method === 'POST' && pathname === '/api/backup/import') {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;
        const body = await readJsonBody(req);
        const payload = body.payload;
        const mode = body.mode === 'replace' ? 'replace' : 'merge';
        if (!payload || !Array.isArray(payload.courses) || !Array.isArray(payload.assignments) || !Array.isArray(payload.files)) {
            return sendJson(res, 400, { error: 'Invalid Marbook backup file.' });
        }

        ensureStorageDirs();
        if (mode === 'replace') {
            for (const f of dbState.files) removeStoredFileIfExists(f);
            dbState.courses = [];
            dbState.assignments = [];
            dbState.files = [];
            dbState.studyNotes = [];
        }

        const upsertById = (arr, item) => {
            const idx = arr.findIndex((x) => x.id === item.id);
            if (idx >= 0) arr[idx] = item;
            else arr.push(item);
        };

        for (const c of payload.courses) {
            if (c && c.id) upsertById(dbState.courses, c);
        }
        for (const a of payload.assignments) {
            if (a && a.id) upsertById(dbState.assignments, a);
        }
        for (const n of Array.isArray(payload.studyNotes) ? payload.studyNotes : []) {
            if (n && n.id) upsertById(dbState.studyNotes, n);
        }
        for (const f of payload.files) {
            if (!f || !f.id) continue;
            const buf = f.dataBase64 ? Buffer.from(f.dataBase64, 'base64') : Buffer.alloc(0);
            const storedName = `${f.id}-${safeFileName(f.name)}`;
            fs.writeFileSync(path.join(FILES_DIR, storedName), buf);
            upsertById(dbState.files, {
                id: f.id,
                name: f.name,
                storedName,
                type: f.type || 'application/octet-stream',
                size: buf.length,
                courseId: f.courseId || '',
                assignmentId: f.assignmentId || null,
                description: f.description || '',
                createdAt: f.createdAt || new Date().toISOString()
            });
        }

        saveDb();
        return sendJson(res, 200, { ok: true });
    }

    // Load Sample Data (owner only)
    if (method === 'POST' && pathname === '/api/demo') {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;

        ensureStorageDirs();
        if (dbState.courses.length === 0) {
            const now = new Date().toISOString();
            dbState.courses = DEFAULT_COURSES.map((c) => ({ ...c, createdAt: now }));
        }
        const webCourse = dbState.courses.find((c) => c.id === 'course-web') || dbState.courses[0];
        const algoCourse = dbState.courses.find((c) => c.id === 'course-algo') || dbState.courses[0];
        const nowMs = Date.now();

        const f1Text =
            '# Flexbox & Grid Notes\n\n' +
            '- display: flex aligns children along the main axis.\n' +
            '- @media (max-width: 800px) switches to column layout.\n' +
            '- Keep cards rounded with subtle box-shadow.\n';
        const f1Buf = Buffer.from(f1Text, 'utf8');
        const taskId1 = generateId('task');
        const fileId1 = generateId('file');
        const stored1 = `${fileId1}-flexbox-notes.md`;
        fs.writeFileSync(path.join(FILES_DIR, stored1), f1Buf);

        const sampleFile1 = {
            id: fileId1,
            name: 'flexbox-notes.md',
            storedName: stored1,
            type: 'text/markdown',
            size: f1Buf.length,
            courseId: webCourse ? webCourse.id : '',
            assignmentId: taskId1,
            description: 'Attached to: Lab 2: Responsive CSS Layout',
            createdAt: new Date(nowMs - 3600 * 1000).toISOString()
        };

        const sampleTask1 = {
            id: taskId1,
            title: 'Lab 2: Responsive CSS Layout',
            courseId: webCourse ? webCourse.id : '',
            dueDate: new Date(nowMs + 2 * 24 * 3600 * 1000).toISOString(),
            priority: 'high',
            status: 'in-progress',
            notes: 'Finish responsive media queries and test mobile card width.',
            attachmentIds: [fileId1],
            createdAt: new Date(nowMs - 3600 * 1000).toISOString(),
            updatedAt: new Date(nowMs - 3600 * 1000).toISOString()
        };

        const f2Text =
            'Quick Sort Complexity Summary:\n' +
            '- Average: O(n log n)\n' +
            '- Worst: O(n^2)\n' +
            '- Space: O(log n) auxiliary stack\n';
        const f2Buf = Buffer.from(f2Text, 'utf8');
        const fileId2 = generateId('file');
        const stored2 = `${fileId2}-quicksort-summary.txt`;
        fs.writeFileSync(path.join(FILES_DIR, stored2), f2Buf);

        const sampleFile2 = {
            id: fileId2,
            name: 'quicksort-summary.txt',
            storedName: stored2,
            type: 'text/plain',
            size: f2Buf.length,
            courseId: algoCourse ? algoCourse.id : '',
            assignmentId: null,
            description: 'Week 4 Algorithm Cheat Sheet',
            createdAt: new Date(nowMs - 1800 * 1000).toISOString()
        };

        dbState.files.push(sampleFile1, sampleFile2);
        dbState.assignments.push(sampleTask1);
        saveDb();
        return sendJson(res, 200, { ok: true });
    }

    // Clear All Data (owner only)
    if (method === 'POST' && pathname === '/api/clear') {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;
        for (const f of dbState.files) removeStoredFileIfExists(f);
        dbState.courses = [];
        dbState.assignments = [];
        dbState.files = [];
        dbState.studyNotes = [];
        saveDb();
        return sendJson(res, 200, { ok: true });
    }

    // =====================================================
    // Portfolio Public & Owner-Only API Routes (Drive D)
    // =====================================================

    if (method === 'GET' && pathname === '/api/portfolio') {
        return sendJson(res, 200, {
            portfolio: portfolioState,
            marbookStats: {
                courses: dbState.courses.length,
                assignments: dbState.assignments.length,
                files: dbState.files.length
            },
            disk: getDiskInfo()
        });
    }

    const pfFileContentMatch = pathname.match(/^\/api\/portfolio\/files\/([^/]+)\/content$/);
    if (method === 'GET' && pfFileContentMatch) {
        const fileId = decodeURIComponent(pfFileContentMatch[1]);
        const fileRec = portfolioState.files.find((f) => f.id === fileId);
        if (!fileRec) return sendJson(res, 404, { error: 'Portfolio file not found.' });

        const diskPath = path.resolve(PORTFOLIO_FILES_DIR, fileRec.storedName);
        if (!diskPath.startsWith(PORTFOLIO_FILES_DIR + path.sep) || !fs.existsSync(diskPath)) {
            return sendJson(res, 404, { error: 'Stored file missing on disk.' });
        }

        const stat = fs.statSync(diskPath);
        const isDownload = urlObj.searchParams.get('download') === '1';
        const disposition = isDownload ? 'attachment' : 'inline';
        const encodedName = encodeURIComponent(fileRec.name).replace(/['()]/g, escape).replace(/\*/g, '%2A');

        res.writeHead(200, {
            'Content-Type': fileRec.type || 'application/octet-stream',
            'Content-Length': stat.size,
            'Content-Disposition': `${disposition}; filename="${safeFileName(fileRec.name)}"; filename*=UTF-8''${encodedName}`,
            'Cache-Control': 'no-cache'
        });
        fs.createReadStream(diskPath).pipe(res);
        return;
    }

    if (method === 'PUT' && pathname === '/api/portfolio/profile') {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;
        const body = await readJsonBody(req);
        portfolioState.profile = {
            ...portfolioState.profile,
            name: String(body.name || 'Amar').trim(),
            brand: String(body.brand || 'Amar.dev').trim(),
            role: String(body.role || '').trim(),
            availability: String(body.availability || '').trim(),
            university: String(body.university || '').trim(),
            location: String(body.location || '').trim(),
            email: String(body.email || '').trim(),
            githubUrl: String(body.githubUrl || '').trim(),
            linkedinUrl: String(body.linkedinUrl || '').trim(),
            marbookUrl: String(body.marbookUrl || '').trim(),
            headline: String(body.headline || '').trim(),
            about: String(body.about || '').trim(),
            skills: Array.isArray(body.skills) ? body.skills : []
        };
        savePortfolio();
        return sendJson(res, 200, { profile: portfolioState.profile });
    }

    if (method === 'POST' && pathname === '/api/portfolio/projects') {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;
        const body = await readJsonBody(req);
        const title = String(body.title || '').trim();
        if (!title) return sendJson(res, 400, { error: 'Project title is required.' });
        const project = {
            id: generateId('proj'),
            title,
            category: String(body.category || 'Project').trim(),
            year: String(body.year || '2026').trim(),
            status: String(body.status || 'Completed').trim(),
            featured: Boolean(body.featured),
            summary: String(body.summary || '').trim(),
            tech: Array.isArray(body.tech) ? body.tech : [],
            repoUrl: String(body.repoUrl || '').trim(),
            demoUrl: String(body.demoUrl || '').trim(),
            highlights: Array.isArray(body.highlights) ? body.highlights : []
        };
        portfolioState.projects.unshift(project);
        savePortfolio();
        return sendJson(res, 201, { project });
    }

    const pfProjMatch = pathname.match(/^\/api\/portfolio\/projects\/([^/]+)$/);
    if (pfProjMatch) {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;
        const projId = decodeURIComponent(pfProjMatch[1]);
        const idx = portfolioState.projects.findIndex((p) => p.id === projId);
        if (idx < 0) return sendJson(res, 404, { error: 'Project not found.' });

        if (method === 'PUT') {
            const body = await readJsonBody(req);
            portfolioState.projects[idx] = {
                ...portfolioState.projects[idx],
                title: String(body.title || '').trim() || portfolioState.projects[idx].title,
                category: String(body.category || '').trim(),
                year: String(body.year || '2026').trim(),
                status: String(body.status || 'Completed').trim(),
                featured: Boolean(body.featured),
                summary: String(body.summary || '').trim(),
                tech: Array.isArray(body.tech) ? body.tech : [],
                repoUrl: String(body.repoUrl || '').trim(),
                demoUrl: String(body.demoUrl || '').trim(),
                highlights: Array.isArray(body.highlights) ? body.highlights : []
            };
            savePortfolio();
            return sendJson(res, 200, { project: portfolioState.projects[idx] });
        }

        if (method === 'DELETE') {
            portfolioState.projects.splice(idx, 1);
            savePortfolio();
            return sendJson(res, 200, { ok: true });
        }
    }

    if (method === 'POST' && pathname === '/api/portfolio/files') {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;
        ensureStorageDirs();
        const fileId = generateId('pfile');
        const originalName = decodeURIComponent(req.headers['x-file-name'] || 'attachment.bin');
        const mimeType = decodeURIComponent(req.headers['x-file-type'] || 'application/octet-stream');
        const storedName = `${fileId}-${safeFileName(originalName)}`;
        const diskPath = path.join(PORTFOLIO_FILES_DIR, storedName);

        let totalBytes = 0;
        await new Promise((resolve, reject) => {
            const ws = fs.createWriteStream(diskPath);
            req.on('data', (chunk) => { totalBytes += chunk.length; });
            req.on('error', (err) => { ws.destroy(); reject(err); });
            ws.on('error', reject);
            ws.on('finish', resolve);
            req.pipe(ws);
        });

        const fileRec = {
            id: fileId,
            name: originalName,
            storedName,
            type: mimeType,
            size: totalBytes,
            createdAt: new Date().toISOString()
        };
        portfolioState.files.push(fileRec);
        savePortfolio();
        return sendJson(res, 201, { file: fileRec });
    }

    if (method === 'POST' && pathname === '/api/portfolio/coursework') {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;
        const body = await readJsonBody(req);
        const title = String(body.title || '').trim();
        if (!title) return sendJson(res, 400, { error: 'Coursework title is required.' });
        const item = {
            id: generateId('cw'),
            title,
            course: String(body.course || 'General').trim(),
            semester: String(body.semester || '').trim(),
            type: String(body.type || 'Assignment').trim(),
            status: String(body.status || 'Completed').trim(),
            date: String(body.date || new Date().toISOString().slice(0, 10)).trim(),
            notes: String(body.notes || '').trim(),
            externalUrl: String(body.externalUrl || '').trim(),
            attachmentId: String(body.attachmentId || '').trim()
        };
        portfolioState.coursework.unshift(item);
        savePortfolio();
        return sendJson(res, 201, { item });
    }

    const pfCwMatch = pathname.match(/^\/api\/portfolio\/coursework\/([^/]+)$/);
    if (pfCwMatch) {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;
        const cwId = decodeURIComponent(pfCwMatch[1]);
        const idx = portfolioState.coursework.findIndex((c) => c.id === cwId);
        if (idx < 0) return sendJson(res, 404, { error: 'Coursework item not found.' });

        if (method === 'PUT') {
            const body = await readJsonBody(req);
            portfolioState.coursework[idx] = {
                ...portfolioState.coursework[idx],
                title: String(body.title || '').trim() || portfolioState.coursework[idx].title,
                course: String(body.course || 'General').trim(),
                semester: String(body.semester || '').trim(),
                type: String(body.type || 'Assignment').trim(),
                status: String(body.status || 'Completed').trim(),
                date: String(body.date || '').trim(),
                notes: String(body.notes || '').trim(),
                externalUrl: String(body.externalUrl || '').trim(),
                attachmentId: String(body.attachmentId || '').trim()
            };
            savePortfolio();
            return sendJson(res, 200, { item: portfolioState.coursework[idx] });
        }

        if (method === 'DELETE') {
            const removed = portfolioState.coursework[idx];
            if (removed.attachmentId) {
                const f = portfolioState.files.find((x) => x.id === removed.attachmentId);
                if (f) {
                    removeStoredFileIfExists(f, PORTFOLIO_FILES_DIR);
                    portfolioState.files = portfolioState.files.filter((x) => x.id !== f.id);
                }
            }
            portfolioState.coursework.splice(idx, 1);
            savePortfolio();
            return sendJson(res, 200, { ok: true });
        }
    }

    if (method === 'POST' && pathname === '/api/portfolio/import') {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;
        const body = await readJsonBody(req);
        const imported = body.portfolio;
        if (!imported || !imported.profile || !Array.isArray(imported.projects) || !Array.isArray(imported.coursework)) {
            return sendJson(res, 400, { error: 'Invalid portfolio payload.' });
        }
        ensureStorageDirs();
        for (const f of portfolioState.files) removeStoredFileIfExists(f, PORTFOLIO_FILES_DIR);
        const nextFiles = [];
        for (const f of imported.files || []) {
            if (!f || !f.id) continue;
            const buf = f.dataBase64 ? Buffer.from(f.dataBase64, 'base64') : Buffer.alloc(0);
            const storedName = `${f.id}-${safeFileName(f.name)}`;
            fs.writeFileSync(path.join(PORTFOLIO_FILES_DIR, storedName), buf);
            nextFiles.push({
                id: f.id,
                name: f.name,
                storedName,
                type: f.type || 'application/octet-stream',
                size: buf.length,
                createdAt: f.createdAt || new Date().toISOString()
            });
        }
        portfolioState = {
            version: 1,
            updatedAt: new Date().toISOString(),
            profile: imported.profile,
            projects: imported.projects,
            coursework: imported.coursework,
            files: nextFiles
        };
        savePortfolio();
        return sendJson(res, 200, { portfolio: portfolioState });
    }

    if (method === 'POST' && pathname === '/api/portfolio/sync-from-marbook') {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;
        ensureStorageDirs();
        let addedCount = 0;

        for (const task of dbState.assignments) {
            if (portfolioState.coursework.some((c) => c.marbookTaskId === task.id)) continue;
            const courseObj = dbState.courses.find((c) => c.id === task.courseId);
            let copiedFileId = '';
            const firstAttId = Array.isArray(task.attachmentIds) && task.attachmentIds[0];
            if (firstAttId) {
                const srcFile = dbState.files.find((f) => f.id === firstAttId);
                if (srcFile) {
                    const srcPath = path.resolve(FILES_DIR, srcFile.storedName);
                    if (fs.existsSync(srcPath)) {
                        const newFileId = generateId('pfile');
                        const storedName = `${newFileId}-${safeFileName(srcFile.name)}`;
                        fs.copyFileSync(srcPath, path.join(PORTFOLIO_FILES_DIR, storedName));
                        portfolioState.files.push({
                            id: newFileId,
                            name: srcFile.name,
                            storedName,
                            type: srcFile.type,
                            size: srcFile.size,
                            createdAt: new Date().toISOString()
                        });
                        copiedFileId = newFileId;
                    }
                }
            }
            portfolioState.coursework.unshift({
                id: generateId('cw'),
                marbookTaskId: task.id,
                title: task.title,
                course: courseObj ? courseObj.name : 'General',
                semester: 'Marbook Sync',
                type: 'Assignment',
                status: task.status === 'completed' ? 'Completed' : task.status === 'in-progress' ? 'In Progress' : 'To Do',
                date: String(task.createdAt || '').slice(0, 10),
                notes: task.notes || '',
                externalUrl: '',
                attachmentId: copiedFileId
            });
            addedCount++;
        }

        if (addedCount > 0) savePortfolio();
        return sendJson(res, 200, { addedCount });
    }

    if (method === 'PUT' && pathname === '/api/portfolio/study') {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;
        const body = await readJsonBody(req);
        if (!body || typeof body !== 'object') {
            return sendJson(res, 400, { error: 'Study plan payload is required.' });
        }
        portfolioState.studyPlan = body;
        savePortfolio();
        return sendJson(res, 200, { studyPlan: portfolioState.studyPlan });
    }

    if (method === 'POST' && pathname === '/api/portfolio/notes') {
        const body = await readJsonBody(req);
        const author = String((body && body.author) || '').trim().slice(0, 40);
        const tag = String((body && body.tag) || 'Semangat').trim().slice(0, 30) || 'Semangat';
        const message = String((body && body.message) || '').trim().slice(0, 300);
        if (!author || !message) {
            return sendJson(res, 400, { error: 'Nama dan pesan wajib diisi.' });
        }
        if (!Array.isArray(portfolioState.notes)) portfolioState.notes = [];
        const note = {
            id: generateId('note'),
            author,
            tag,
            message,
            created_at: new Date().toISOString()
        };
        portfolioState.notes.unshift(note);
        if (portfolioState.notes.length > 200) {
            portfolioState.notes = portfolioState.notes.slice(0, 200);
        }
        savePortfolio();
        return sendJson(res, 201, { note });
    }

    const pfNoteDelMatch = pathname.match(/^\/api\/portfolio\/notes\/([^/]+)$/);
    if (method === 'DELETE' && pfNoteDelMatch) {
        const session = requireOwner(req, res, urlObj);
        if (!session) return;
        const noteId = decodeURIComponent(pfNoteDelMatch[1]);
        const notesArr = Array.isArray(portfolioState.notes) ? portfolioState.notes : [];
        const filtered = notesArr.filter((n) => String(n.id) !== noteId);
        if (filtered.length === notesArr.length) {
            return sendJson(res, 404, { error: 'Catatan tidak ditemukan.' });
        }
        portfolioState.notes = filtered;
        savePortfolio();
        return sendJson(res, 200, { deletedId: noteId });
    }

    return sendJson(res, 404, { error: 'API route not found.' });
}

const server = http.createServer(async (req, res) => {
    try {
        const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

        if (urlObj.pathname.startsWith('/api/')) {
            await handleApi(req, res, urlObj);
            return;
        }

        if (req.method === 'GET' && (urlObj.pathname === '/portofolio' || urlObj.pathname === '/portfolio' || urlObj.pathname === '/portfolio/')) {
            res.writeHead(302, { Location: '/portofolio/' });
            res.end();
            return;
        }

        if (req.method === 'GET' && urlObj.pathname.startsWith('/portofolio/')) {
            const relRaw = decodeURIComponent(urlObj.pathname.slice('/portofolio/'.length)) || 'index.html';
            const segments = relRaw.split('/').filter(Boolean);
            if (segments.some((s) => s.startsWith('.') || s === '..')) {
                res.writeHead(403);
                res.end('Forbidden');
                return;
            }
            const resolved = path.resolve(PORTFOLIO_DIR, segments.join(path.sep) || 'index.html');
            if ((resolved !== PORTFOLIO_DIR && !resolved.startsWith(PORTFOLIO_DIR + path.sep)) || !fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
                res.writeHead(404);
                res.end('Not found');
                return;
            }
            if (relRaw === 'index.html') {
                recordActivity(req, 'visit', { detail: 'Opened Portfolio page' });
            }
            const content = fs.readFileSync(resolved);
            res.writeHead(200, {
                'Content-Type': getPortfolioMime(resolved),
                'Content-Length': content.length,
                'Cache-Control': 'no-cache'
            });
            res.end(content);
            return;
        }

        const staticEntry = STATIC_FILES[urlObj.pathname];
        if (req.method === 'GET' && staticEntry) {
            const fullPath = path.join(__dirname, staticEntry.file);
            if (!fs.existsSync(fullPath)) {
                res.writeHead(404);
                res.end('Not found');
                return;
            }
            if (urlObj.pathname === '/' || urlObj.pathname === '/marbook' || urlObj.pathname === '/facebook_latihan.html') {
                recordActivity(req, 'visit', {
                    detail: 'Opened Marbook page'
                });
            }
            const content = fs.readFileSync(fullPath);
            res.writeHead(200, {
                'Content-Type': staticEntry.type,
                'Content-Length': content.length,
                'Cache-Control': 'no-cache'
            });
            res.end(content);
            return;
        }

        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not found');
    } catch (err) {
        console.error('Request error:', err);
        if (!res.headersSent) {
            sendJson(res, 500, { error: err.message || 'Internal Server Error' });
        }
    }
});

server.listen(PORT, HOST, () => {
    const nets = os.networkInterfaces();
    const lanIps = [];
    for (const iface of Object.values(nets)) {
        for (const info of iface || []) {
            if (info.family === 'IPv4' && !info.internal) {
                lanIps.push(info.address);
            }
        }
    }
    console.log('====================================================');
    console.log('Marbook Server running!');
    console.log(`Storage Folder : ${DATA_DIR}`);
    console.log(`Marbook URL    : http://localhost:${PORT}/`);
    console.log(`Portfolio URL  : http://localhost:${PORT}/portofolio/`);
    lanIps.forEach((ip) => console.log(`Network URL    : http://${ip}:${PORT}/portofolio/`));
    console.log('Owner account  : amar (configured via .env / MARBOOK_OWNER_PASS)');
    console.log('Other accounts : read-only (view & download only)');
    if (!OWNER_PASSWORD) {
        console.warn('WARNING: MARBOOK_OWNER_PASS is empty! Owner login disabled until configured.');
    }
    console.log('====================================================');
});

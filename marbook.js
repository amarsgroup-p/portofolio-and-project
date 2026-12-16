(function () {
    'use strict';

    const DB_NAME = 'marbook_db';
    const DB_VERSION = 2;
    const STUDY_NOTES_FOLDER = 'study-notes';
    const SESSION_KEY = 'marbook_session';
    const TOKEN_KEY = 'marbook_token';
    const PROFILES_KEY = 'marbook_profiles';
    const INIT_KEY = 'marbook_initialized';
    const LOCAL_LOGS_KEY = 'marbook_local_logs';

    const OWNER_USERNAME = 'amar';
    // Used only for offline/static fallback; server.js validates against .env MARBOOK_OWNER_PASS
    const OWNER_PASS_SHA256 = 'fa5320d12ee13d549f72906114b056fe436a73c4b701bf0ecbed8790592b2578';

    let IS_SERVER_MODE = false;
    let IS_SUPABASE_MODE = false;
    let backendDetectPromise = null;

    function getSupabaseClient() {
        return window.marbookSupabase || null;
    }

    function getMarbookConfig() {
        return window.MARBOOK_CONFIG || {
            ownerUsername: 'amar',
            ownerEmail: '',
            ownerUid: '',
            bucket: 'marbook-files'
        };
    }

    function isSupabaseAvailable() {
        const sb = getSupabaseClient();
        const cfg = getMarbookConfig();
        return Boolean(sb && cfg && cfg.ownerEmail && cfg.ownerUid && cfg.bucket);
    }

    function isOwnerLoginInput(username) {
        const cfg = getMarbookConfig();
        const lower = String(username || '').trim().toLowerCase();
        return (
            lower === String(cfg.ownerUsername || OWNER_USERNAME).toLowerCase() ||
            (cfg.ownerEmail && lower === String(cfg.ownerEmail).toLowerCase())
        );
    }

    async function ensureBackendDetected() {
        if (backendDetectPromise) return backendDetectPromise;
        backendDetectPromise = (async () => {
            if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
                const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
                const timer = controller ? window.setTimeout(() => controller.abort(), 2000) : null;
                try {
                    const res = await fetch('/api/health', {
                        cache: 'no-store',
                        signal: controller ? controller.signal : undefined
                    });
                    const ct = res.headers.get('content-type') || '';
                    if (res.ok && ct.includes('application/json')) {
                        const data = await res.json();
                        if (data && data.ok === true && data.disk) {
                            IS_SERVER_MODE = true;
                            IS_SUPABASE_MODE = false;
                            state.diskInfo = data.disk;
                            return true;
                        }
                    }
                } catch (err) {
                    // Static server (e.g. Live Server, Vercel, GitHub Pages)
                } finally {
                    if (timer) window.clearTimeout(timer);
                }
            }
            IS_SERVER_MODE = false;
            IS_SUPABASE_MODE = isSupabaseAvailable();
            return false;
        })();
        return backendDetectPromise;
    }

    const DEFAULT_COURSES = [
        { id: 'course-general', name: 'General', code: 'GEN', color: '#1a77f1' },
        { id: 'course-web', name: 'Web Programming', code: 'IF-WEB', color: '#0ea5e9' },
        { id: 'course-algo', name: 'Algorithms & Data Structures', code: 'IF-ALG', color: '#8b5cf6' }
    ];

    const state = {
        session: null,
        token: null,
        diskInfo: null,
        courses: [],
        assignments: [],
        files: [],
        notes: [],
        logs: [],
        activeTab: 'feed',          // 'feed' | 'assignments' | 'files' | 'courses' | 'notes' | 'logs'
        composerMode: 'assignment', // 'assignment' | 'file' | 'note'
        selectedCourseId: 'all',
        selectedStatus: 'all',
        fileTypeFilter: 'all',
        logTypeFilter: 'all',
        searchQuery: '',
        sortBy: 'newest',
        pendingTaskFiles: [],
        pendingStandaloneFiles: [],
        editTaskRemovedAttachmentIds: new Set(),
        editTaskNewFiles: [],
        activePreviewUrl: null,
        activePreviewFileId: null
    };

    let dbInstance = null;

    function isOwner() {
        return Boolean(
            state.session &&
            state.session.role === 'owner' &&
            String(state.session.username || '').toLowerCase() === OWNER_USERNAME
        );
    }

    // =====================================================
    // Server API Helpers (when running via server.js on Drive D)
    // =====================================================

    async function apiRequest(path, options = {}) {
        const headers = Object.assign({}, options.headers || {});
        if (state.token) {
            headers.Authorization = 'Bearer ' + state.token;
        }
        if (options.json !== undefined) {
            headers['Content-Type'] = 'application/json';
        }
        const res = await fetch(path, {
            method: options.method || 'GET',
            headers,
            body: options.json !== undefined ? JSON.stringify(options.json) : options.body
        });
        const contentType = res.headers.get('content-type') || '';
        const data = contentType.includes('application/json') ? await res.json() : null;
        if (!res.ok) {
            throw new Error((data && data.error) || `Request failed (${res.status})`);
        }
        return data;
    }

    async function apiUploadFile(browserFile, courseId, assignmentId, description) {
        const res = await fetch('/api/files', {
            method: 'POST',
            headers: {
                Authorization: 'Bearer ' + state.token,
                'Content-Type': 'application/octet-stream',
                'X-File-Name': encodeURIComponent(browserFile.name),
                'X-File-Type': encodeURIComponent(browserFile.type || guessMimeType(browserFile.name)),
                'X-Course-Id': courseId || '',
                'X-Assignment-Id': assignmentId || '',
                'X-Description': encodeURIComponent(description || '')
            },
            body: browserFile
        });
        const data = await res.json();
        if (!res.ok) {
            throw new Error((data && data.error) || `Upload failed (${res.status})`);
        }
        return data.file;
    }

    // =====================================================
    // Supabase Helpers (Cloud Postgres + Storage + Auth)
    // =====================================================

    function sbCourseFromRow(row) {
        return {
            id: row.id,
            name: row.name,
            code: row.code || '',
            color: row.color || '#1a77f1',
            createdAt: row.created_at || new Date().toISOString()
        };
    }

    function sbCourseToRow(c) {
        return {
            id: c.id,
            name: c.name,
            code: c.code || '',
            color: c.color || '#1a77f1',
            created_at: c.createdAt || new Date().toISOString()
        };
    }

    function sbTaskFromRow(row) {
        return {
            id: row.id,
            title: row.title,
            courseId: row.course_id || '',
            dueDate: row.due_date || '',
            priority: row.priority || 'medium',
            status: row.status || 'todo',
            notes: row.notes || '',
            attachmentIds: Array.isArray(row.attachment_ids) ? row.attachment_ids : [],
            createdAt: row.created_at || new Date().toISOString(),
            updatedAt: row.updated_at || row.created_at || new Date().toISOString()
        };
    }

    function sbTaskToRow(a) {
        return {
            id: a.id,
            title: a.title,
            course_id: a.courseId || null,
            due_date: a.dueDate || '',
            priority: a.priority || 'medium',
            status: a.status || 'todo',
            notes: a.notes || '',
            attachment_ids: Array.isArray(a.attachmentIds) ? a.attachmentIds : [],
            created_at: a.createdAt || new Date().toISOString(),
            updated_at: a.updatedAt || new Date().toISOString()
        };
    }

    function sbFileFromRow(row) {
        return {
            id: row.id,
            name: row.name,
            storagePath: row.storage_path,
            type: row.type || guessMimeType(row.name),
            size: Number(row.size) || 0,
            courseId: row.course_id || '',
            assignmentId: row.assignment_id || null,
            description: row.description || '',
            createdAt: row.created_at || new Date().toISOString()
        };
    }

    function sbSafeStorageKey(fileId, courseId, filename) {
        const cleanName = String(filename || 'file')
            .replace(/[^a-zA-Z0-9._-]/g, '_')
            .slice(0, 100);
        const folder = courseId ? String(courseId).replace(/[^a-zA-Z0-9_-]/g, '_') : 'general';
        return `${folder}/${fileId}-${cleanName}`;
    }

    async function sbUploadFileRecord(fileOrBlob, filename, mimeType, size, courseId, assignmentId, description, forcedId) {
        const sb = getSupabaseClient();
        const cfg = getMarbookConfig();
        const fileId = forcedId || generateId('file');
        const type = mimeType || guessMimeType(filename);
        const storagePath = sbSafeStorageKey(fileId, courseId, filename);

        const { error: uploadErr } = await sb.storage
            .from(cfg.bucket)
            .upload(storagePath, fileOrBlob, {
                contentType: type,
                upsert: true
            });
        if (uploadErr) throw new Error('Storage upload failed: ' + uploadErr.message);

        const row = {
            id: fileId,
            name: filename,
            storage_path: storagePath,
            type,
            size: Number(size) || fileOrBlob.size || 0,
            course_id: courseId || null,
            assignment_id: assignmentId || null,
            description: description || '',
            created_at: new Date().toISOString()
        };

        const { data, error: dbErr } = await sb.from('files').insert(row).select().single();
        if (dbErr) {
            await sb.storage.from(cfg.bucket).remove([storagePath]).catch(() => {});
            throw new Error('Failed to save file metadata: ' + dbErr.message);
        }
        return sbFileFromRow(data || row);
    }

    async function sbLoadStudyNotes(sb, cfg) {
        try {
            const { data: listData, error: listErr } = await sb.storage
                .from(cfg.bucket)
                .list(STUDY_NOTES_FOLDER, { limit: 200, sortBy: { column: 'created_at', order: 'desc' } });
            if (listErr || !Array.isArray(listData)) return [];
            const jsonFiles = listData.filter((f) => f && f.name && f.name.endsWith('.json') && !f.name.startsWith('.'));
            if (!jsonFiles.length) return [];
            const loaded = await Promise.all(
                jsonFiles.map(async (f) => {
                    const fullPath = `${STUDY_NOTES_FOLDER}/${f.name}`;
                    try {
                        const { data, error } = await sb.storage.from(cfg.bucket).download(fullPath);
                        if (!error && data) {
                            return JSON.parse(await data.text());
                        }
                        const pub = sb.storage.from(cfg.bucket).getPublicUrl(fullPath);
                        const pubUrl = pub && pub.data && pub.data.publicUrl;
                        if (pubUrl) {
                            const res = await fetch(pubUrl, { cache: 'no-store' });
                            if (res.ok) return await res.json();
                        }
                    } catch (err) {
                        // skip unreadable note
                    }
                    return null;
                })
            );
            return loaded
                .filter((n) => n && n.id && n.title)
                .filter((n) => isOwner() || n.visibility !== 'private');
        } catch (err) {
            return [];
        }
    }

    async function sbSaveStudyNote(noteObj) {
        const sb = getSupabaseClient();
        const cfg = getMarbookConfig();
        const fullPath = `${STUDY_NOTES_FOLDER}/${noteObj.id}.json`;
        const blob = new Blob([JSON.stringify(noteObj)], { type: 'application/json' });
        const { error } = await sb.storage
            .from(cfg.bucket)
            .upload(fullPath, blob, { contentType: 'application/json', upsert: true });
        if (error) throw new Error('Storage upload failed: ' + error.message);
        return noteObj;
    }

    async function sbDeleteStudyNote(noteId) {
        const sb = getSupabaseClient();
        const cfg = getMarbookConfig();
        const { error } = await sb.storage.from(cfg.bucket).remove([`${STUDY_NOTES_FOLDER}/${noteId}.json`]);
        if (error) throw new Error('Storage delete failed: ' + error.message);
    }

    // =====================================================
    // IndexedDB Fallback Layer (when opened via file://)
    // =====================================================

    function openDatabase() {
        if (dbInstance) return Promise.resolve(dbInstance);

        return new Promise((resolve, reject) => {
            if (!window.indexedDB) {
                reject(new Error('IndexedDB is not supported in this browser.'));
                return;
            }

            const request = window.indexedDB.open(DB_NAME, DB_VERSION);

            request.onupgradeneeded = function (event) {
                const db = event.target.result;
                if (!db.objectStoreNames.contains('courses')) {
                    db.createObjectStore('courses', { keyPath: 'id' });
                }
                if (!db.objectStoreNames.contains('assignments')) {
                    db.createObjectStore('assignments', { keyPath: 'id' });
                }
                if (!db.objectStoreNames.contains('files')) {
                    db.createObjectStore('files', { keyPath: 'id' });
                }
                if (!db.objectStoreNames.contains('notes')) {
                    db.createObjectStore('notes', { keyPath: 'id' });
                }
            };

            request.onsuccess = function (event) {
                dbInstance = event.target.result;
                resolve(dbInstance);
            };

            request.onerror = function () {
                reject(request.error || new Error('Failed to open IndexedDB.'));
            };
        });
    }

    async function dbGetAll(storeName) {
        const db = await openDatabase();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(storeName, 'readonly');
            const store = tx.objectStore(storeName);
            const req = store.getAll();
            req.onsuccess = () => resolve(req.result || []);
            req.onerror = () => reject(req.error);
        });
    }

    async function dbPut(storeName, item) {
        const db = await openDatabase();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(storeName, 'readwrite');
            tx.objectStore(storeName).put(item);
            tx.oncomplete = () => resolve(item);
            tx.onerror = () => reject(tx.error);
        });
    }

    async function dbDelete(storeName, id) {
        const db = await openDatabase();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(storeName, 'readwrite');
            tx.objectStore(storeName).delete(id);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    }

    async function dbClear(storeName) {
        const db = await openDatabase();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(storeName, 'readwrite');
            tx.objectStore(storeName).clear();
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    }

    // =====================================================
    // Utility Helpers
    // =====================================================

    function generateId(prefix) {
        return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
    }

    function escapeHtml(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function pureSha256Hex(str) {
        const bytes = new TextEncoder().encode(String(str || ''));
        const K = [
            0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
            0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
            0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
            0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
            0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
            0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
            0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
            0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
        ];
        const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
        const bitLen = bytes.length * 8;
        const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
        const padded = new Uint8Array(paddedLen);
        padded.set(bytes);
        padded[bytes.length] = 0x80;
        const view = new DataView(padded.buffer);
        view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
        view.setUint32(paddedLen - 4, bitLen >>> 0, false);

        const W = new Uint32Array(64);
        const rotr = (x, n) => (x >>> n) | (x << (32 - n));
        for (let offset = 0; offset < paddedLen; offset += 64) {
            for (let i = 0; i < 16; i++) W[i] = view.getUint32(offset + i * 4, false);
            for (let i = 16; i < 64; i++) {
                const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
                const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
                W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
            }
            let [a, b, c, d, e, f, g, h] = H;
            for (let i = 0; i < 64; i++) {
                const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
                const ch = (e & f) ^ ((~e) & g);
                const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
                const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
                const maj = (a & b) ^ (a & c) ^ (b & c);
                const temp2 = (S0 + maj) >>> 0;
                h = g; g = f; f = e; e = (d + temp1) >>> 0;
                d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
            }
            H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
            H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
        }
        return H.map((x) => x.toString(16).padStart(8, '0')).join('');
    }

    async function sha256Hex(text) {
        if (window.crypto && window.crypto.subtle) {
            try {
                const bytes = new TextEncoder().encode(String(text || ''));
                const hashBuffer = await window.crypto.subtle.digest('SHA-256', bytes);
                return Array.from(new Uint8Array(hashBuffer))
                    .map((b) => b.toString(16).padStart(2, '0'))
                    .join('');
            } catch (err) {
                // Fall back to pure JS SHA-256
            }
        }
        return pureSha256Hex(text);
    }

    function recordLocalActivity(eventType, details) {
        try {
            const list = JSON.parse(localStorage.getItem(LOCAL_LOGS_KEY) || '[]');
            const entry = {
                id: generateId('log'),
                timestamp: new Date().toISOString(),
                event: eventType,
                username: (details && details.username) || '',
                displayName: (details && details.displayName) || '',
                role: (details && details.role) || '',
                detail: (details && details.detail) || '',
                ip: 'local browser',
                device: navigator.platform || 'Browser'
            };
            list.unshift(entry);
            if (list.length > 500) list.length = 500;
            localStorage.setItem(LOCAL_LOGS_KEY, JSON.stringify(list));
        } catch (err) {
            // Ignore localStorage log failure
        }
    }

    function formatBytes(bytes) {
        const size = Number(bytes) || 0;
        if (size < 1024) return size + ' B';
        if (size < 1024 * 1024) return (size / 1024).toFixed(1) + ' KB';
        if (size < 1024 * 1024 * 1024) return (size / (1024 * 1024)).toFixed(2) + ' MB';
        return (size / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
    }

    function formatDateTime(isoString) {
        if (!isoString) return '';
        const date = new Date(isoString);
        if (Number.isNaN(date.getTime())) return isoString;
        return date.toLocaleString(undefined, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    function toDatetimeLocalValue(isoString) {
        if (!isoString) return '';
        const date = new Date(isoString);
        if (Number.isNaN(date.getTime())) return '';
        const pad = (n) => String(n).padStart(2, '0');
        return [
            date.getFullYear(),
            '-',
            pad(date.getMonth() + 1),
            '-',
            pad(date.getDate()),
            'T',
            pad(date.getHours()),
            ':',
            pad(date.getMinutes())
        ].join('');
    }

    function isOverdue(assignment) {
        if (!assignment.dueDate || assignment.status === 'completed') return false;
        const due = new Date(assignment.dueDate).getTime();
        return !Number.isNaN(due) && due < Date.now();
    }

    function getDueLabel(assignment) {
        if (!assignment.dueDate) return '';
        const dueMs = new Date(assignment.dueDate).getTime();
        if (Number.isNaN(dueMs)) return '';
        if (assignment.status === 'completed') {
            return 'Due ' + formatDateTime(assignment.dueDate);
        }
        const diffHours = (dueMs - Date.now()) / (1000 * 60 * 60);
        if (diffHours < 0) return 'Overdue · ' + formatDateTime(assignment.dueDate);
        if (diffHours < 24) return 'Due within 24h · ' + formatDateTime(assignment.dueDate);
        return 'Due ' + formatDateTime(assignment.dueDate);
    }

    function getExtension(filename) {
        const idx = String(filename || '').lastIndexOf('.');
        return idx >= 0 ? filename.slice(idx + 1).toLowerCase() : '';
    }

    function guessMimeType(filename) {
        const ext = getExtension(filename);
        const map = {
            pdf: 'application/pdf',
            png: 'image/png',
            jpg: 'image/jpeg',
            jpeg: 'image/jpeg',
            gif: 'image/gif',
            webp: 'image/webp',
            svg: 'image/svg+xml',
            txt: 'text/plain',
            md: 'text/markdown',
            html: 'text/html',
            css: 'text/css',
            js: 'text/javascript',
            json: 'application/json',
            csv: 'text/csv',
            py: 'text/x-python',
            zip: 'application/zip'
        };
        return map[ext] || 'application/octet-stream';
    }

    function getFileCategory(file) {
        const ext = getExtension(file.name);
        const type = String(file.type || '').toLowerCase();
        if (type.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg'].includes(ext)) {
            return 'image';
        }
        if (type === 'application/pdf' || ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'odt'].includes(ext)) {
            return 'document';
        }
        if (type.startsWith('text/') || ['txt', 'md', 'html', 'htm', 'css', 'js', 'ts', 'json', 'py', 'c', 'cpp', 'h', 'java', 'sql', 'csv', 'xml', 'yml', 'yaml'].includes(ext)) {
            return 'code';
        }
        return 'archive';
    }

    function getFileBadgeInfo(file) {
        const ext = getExtension(file.name).toUpperCase();
        const cat = getFileCategory(file);
        if (ext === 'PDF') return { label: 'PDF', cls: 'ftype-pdf' };
        if (cat === 'image') return { label: ext || 'IMG', cls: 'ftype-img' };
        if (cat === 'code') return { label: ext || 'TXT', cls: 'ftype-code' };
        if (cat === 'document') return { label: ext || 'DOC', cls: 'ftype-doc' };
        if (['ZIP', 'RAR', '7Z', 'TAR', 'GZ'].includes(ext)) return { label: ext, cls: 'ftype-zip' };
        return { label: ext.slice(0, 4) || 'FILE', cls: 'ftype-file' };
    }

    function getLocalFileBlob(fileRecord) {
        if (fileRecord.data instanceof ArrayBuffer) {
            return new Blob([fileRecord.data], { type: fileRecord.type || guessMimeType(fileRecord.name) });
        }
        if (fileRecord.blob instanceof Blob) {
            return fileRecord.blob;
        }
        return new Blob([], { type: fileRecord.type || 'application/octet-stream' });
    }

    async function fetchFileBlob(fileRecord, isDownload) {
        if (IS_SERVER_MODE) {
            const url = `/api/files/${encodeURIComponent(fileRecord.id)}/content` + (isDownload ? '?download=1' : '');
            const res = await fetch(url, {
                headers: { Authorization: 'Bearer ' + state.token }
            });
            if (!res.ok) {
                throw new Error(`Failed to load file (${res.status})`);
            }
            return await res.blob();
        }
        if (IS_SUPABASE_MODE && fileRecord.storagePath) {
            const sb = getSupabaseClient();
            const cfg = getMarbookConfig();
            const { data, error } = await sb.storage.from(cfg.bucket).download(fileRecord.storagePath);
            if (!error && data) {
                return data;
            }
            const pub = sb.storage.from(cfg.bucket).getPublicUrl(fileRecord.storagePath);
            const pubUrl = pub && pub.data && pub.data.publicUrl;
            if (pubUrl) {
                const res = await fetch(pubUrl);
                if (res.ok) return await res.blob();
            }
            throw new Error((error && error.message) || 'Failed to download file from Supabase Storage.');
        }
        return getLocalFileBlob(fileRecord);
    }

    function arrayBufferToBase64(buffer) {
        const bytes = new Uint8Array(buffer);
        const chunkSize = 0x8000;
        let binary = '';
        for (let i = 0; i < bytes.length; i += chunkSize) {
            const slice = bytes.subarray(i, i + chunkSize);
            binary += String.fromCharCode.apply(null, slice);
        }
        return window.btoa(binary);
    }

    function base64ToArrayBuffer(base64) {
        const binary = window.atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return bytes.buffer;
    }

    async function readBrowserFileRecord(file, courseId, assignmentId, description) {
        const buffer = await file.arrayBuffer();
        return {
            id: generateId('file'),
            name: file.name,
            type: file.type || guessMimeType(file.name),
            size: file.size || buffer.byteLength,
            courseId: courseId || '',
            assignmentId: assignmentId || null,
            description: description || '',
            data: buffer,
            createdAt: new Date().toISOString()
        };
    }

    function showToast(message, variant) {
        const container = document.getElementById('toast-container');
        if (!container) return;
        const el = document.createElement('div');
        el.className = 'toast' + (variant ? ' ' + variant : '');
        el.textContent = message;
        container.appendChild(el);
        window.setTimeout(() => {
            el.remove();
        }, 3200);
    }

    function openModal(id) {
        const modal = document.getElementById(id);
        if (modal) modal.classList.remove('hidden');
    }

    function closeModal(id) {
        const modal = document.getElementById(id);
        if (!modal) return;
        modal.classList.add('hidden');
        if (id === 'preview-modal') {
            if (state.activePreviewUrl) {
                URL.revokeObjectURL(state.activePreviewUrl);
                state.activePreviewUrl = null;
            }
            state.activePreviewFileId = null;
            document.getElementById('preview-body').innerHTML = '';
        }
    }

    // =====================================================
    // Session & Authentication Flow (Owner vs Read-Only Viewer)
    // =====================================================

    function loadStoredProfiles() {
        try {
            return JSON.parse(localStorage.getItem(PROFILES_KEY) || '{}');
        } catch (err) {
            return {};
        }
    }

    function saveStoredProfile(profile) {
        const profiles = loadStoredProfiles();
        profiles[profile.username.toLowerCase()] = profile;
        localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
    }

    function setSession(profile, token) {
        state.session = profile;
        localStorage.setItem(SESSION_KEY, JSON.stringify(profile));
        if (token !== undefined) {
            state.token = token;
            if (token) localStorage.setItem(TOKEN_KEY, token);
            else localStorage.removeItem(TOKEN_KEY);
        }
    }

    function clearSession() {
        state.session = null;
        state.token = null;
        localStorage.removeItem(SESSION_KEY);
        localStorage.removeItem(TOKEN_KEY);
    }

    function loadLocalSession() {
        try {
            const raw = localStorage.getItem(SESSION_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            return parsed && parsed.username ? parsed : null;
        } catch (err) {
            return null;
        }
    }

    async function enterWorkspace(profile, token) {
        setSession(profile, token);
        if (!IS_SERVER_MODE) {
            saveStoredProfile(profile);
        }

        document.getElementById('auth-view').classList.add('hidden');
        document.getElementById('app-view').classList.remove('hidden');
        document.title = 'Marbook - Course Database & Exercises';

        await loadDataFromStore();
        renderAll();
    }

    async function exitWorkspace() {
        if (IS_SERVER_MODE && state.token) {
            try {
                await apiRequest('/api/auth/logout', { method: 'POST' });
            } catch (err) {
                // Ignore logout network errors
            }
        }
        if (IS_SUPABASE_MODE && getSupabaseClient()) {
            try {
                await getSupabaseClient().auth.signOut();
            } catch (err) {
                // Ignore Supabase signOut error
            }
        }
        clearSession();
        state.logs = [];
        state.activeTab = 'feed';
        state.pendingTaskFiles = [];
        state.pendingStandaloneFiles = [];
        document.getElementById('app-view').classList.add('hidden');
        document.getElementById('auth-view').classList.remove('hidden');
        document.title = 'Marbook - log in or sign up';
        document.getElementById('login-password').value = '';
        document.getElementById('login-error').classList.add('hidden');
    }

    // =====================================================
    // Data Loading
    // =====================================================

    async function loadLogsFromStore() {
        if (!isOwner()) {
            state.logs = [];
            return;
        }
        try {
            if (IS_SERVER_MODE) {
                const res = await apiRequest('/api/admin/logs');
                state.logs = res.logs || [];
            } else {
                state.logs = JSON.parse(localStorage.getItem(LOCAL_LOGS_KEY) || '[]');
            }
        } catch (err) {
            state.logs = [];
        }
    }

    async function loadDataFromStore() {
        try {
            if (IS_SERVER_MODE) {
                const data = await apiRequest('/api/data');
                state.courses = data.courses || [];
                state.assignments = data.assignments || [];
                state.files = data.files || [];
                state.notes = data.studyNotes || [];
                state.diskInfo = data.disk || null;
                if (isOwner()) {
                    await loadLogsFromStore();
                } else {
                    state.logs = [];
                }
                return;
            }

            if (IS_SUPABASE_MODE) {
                const sb = getSupabaseClient();
                const cfg = getMarbookConfig();
                const [coursesRes, tasksRes, filesRes, studyNotes] = await Promise.all([
                    sb.from('courses').select('*').order('created_at', { ascending: true }),
                    sb.from('assignments').select('*').order('created_at', { ascending: false }),
                    sb.from('files').select('*').order('created_at', { ascending: false }),
                    sbLoadStudyNotes(sb, cfg)
                ]);
                if (coursesRes.error) throw new Error(coursesRes.error.message);
                if (tasksRes.error) throw new Error(tasksRes.error.message);
                if (filesRes.error) throw new Error(filesRes.error.message);

                let courses = (coursesRes.data || []).map(sbCourseFromRow);
                if (isOwner() && courses.length === 0 && !localStorage.getItem(INIT_KEY)) {
                    const now = new Date().toISOString();
                    const seedRows = DEFAULT_COURSES.map((c) => sbCourseToRow({ ...c, createdAt: now }));
                    const { data: inserted, error: seedErr } = await sb
                        .from('courses')
                        .upsert(seedRows, { onConflict: 'id' })
                        .select();
                    if (!seedErr) {
                        courses = (inserted || seedRows).map(sbCourseFromRow);
                        localStorage.setItem(INIT_KEY, '1');
                    }
                }

                state.courses = courses;
                state.assignments = (tasksRes.data || []).map(sbTaskFromRow);
                state.files = (filesRes.data || []).map(sbFileFromRow);
                state.notes = Array.isArray(studyNotes) ? studyNotes : [];
                if (isOwner()) {
                    await loadLogsFromStore();
                } else {
                    state.logs = [];
                }
                return;
            }

            let [courses, assignments, files, notes] = await Promise.all([
                dbGetAll('courses'),
                dbGetAll('assignments'),
                dbGetAll('files'),
                dbGetAll('notes').catch(() => [])
            ]);

            if (!localStorage.getItem(INIT_KEY) && courses.length === 0) {
                const now = new Date().toISOString();
                for (const c of DEFAULT_COURSES) {
                    const courseObj = { ...c, createdAt: now };
                    await dbPut('courses', courseObj);
                    courses.push(courseObj);
                }
                localStorage.setItem(INIT_KEY, '1');
            }

            state.courses = courses;
            state.assignments = assignments;
            state.files = files;
            state.notes = (notes || []).filter((n) => n && (isOwner() || n.visibility !== 'private'));
            if (isOwner()) {
                await loadLogsFromStore();
            } else {
                state.logs = [];
            }
        } catch (err) {
            console.error(err);
            showToast('Failed to load workspace data: ' + err.message, 'error');
        }
    }

    function getCourseById(courseId) {
        return state.courses.find((c) => c.id === courseId) || null;
    }

    function getFileById(fileId) {
        return state.files.find((f) => f.id === fileId) || null;
    }

    // =====================================================
    // Rendering
    // =====================================================

    function renderAll() {
        renderRolePermissionsUI();
        renderProfileUI();
        renderCourseSelects();
        renderSidebar();
        renderComposerState();
        renderMainContent();
    }

    function renderRolePermissionsUI() {
        const owner = isOwner();

        const roleBadge = document.getElementById('user-role-badge');
        roleBadge.textContent = owner ? 'Owner · Full Access' : 'Viewer · Read-Only';
        roleBadge.classList.toggle('owner', owner);

        document.getElementById('btn-backup').classList.toggle('hidden', !owner);
        document.getElementById('btn-add-course-sidebar').classList.toggle('hidden', !owner);
        document.getElementById('nav-tab-logs').classList.toggle('hidden', !owner);
        document.getElementById('viewer-banner').classList.toggle('hidden', owner);

        const badgeLogs = document.getElementById('badge-logs');
        if (owner && state.logs.length > 0) {
            badgeLogs.textContent = String(state.logs.length);
            badgeLogs.classList.remove('hidden');
        } else {
            badgeLogs.classList.add('hidden');
        }

        const profileBtn = document.getElementById('btn-profile');
        profileBtn.classList.toggle('readonly', !owner);
        profileBtn.title = owner ? 'Edit profile' : 'Viewer account (read-only)';

        const storageBadge = document.getElementById('storage-location-badge');
        if (IS_SERVER_MODE) {
            storageBadge.classList.remove('browser-mode');
            const disk = state.diskInfo;
            if (disk && disk.storageDir) {
                const freeStr = disk.freeBytes != null ? ` (${formatBytes(disk.freeBytes)} free)` : '';
                storageBadge.textContent = `Saved on ${disk.drive || 'Drive D'} · ${disk.storageDir}${freeStr}`;
            } else {
                storageBadge.textContent = 'Saved on Drive D (server storage)';
            }
        } else if (IS_SUPABASE_MODE) {
            storageBadge.classList.remove('browser-mode');
            storageBadge.textContent = `Saved on Supabase Cloud (${getMarbookConfig().bucket})`;
        } else {
            storageBadge.classList.add('browser-mode');
            if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
                storageBadge.textContent = 'Static server (no Node backend). Using browser storage — run start_marbook.bat (localhost:3000) to store on Drive D.';
            } else {
                storageBadge.textContent = 'Browser storage (Drive C AppData). Run start_marbook.bat to save files on Drive D.';
            }
        }
    }

    function renderProfileUI() {
        if (!state.session) return;
        const name = state.session.displayName || state.session.username;
        const initial = name.trim().charAt(0).toUpperCase() || 'A';
        document.getElementById('user-display-name').textContent = name;
        document.getElementById('user-avatar').textContent = initial;
        document.getElementById('composer-avatar').textContent = initial;
        const noteAvatar = document.getElementById('note-composer-avatar');
        if (noteAvatar) noteAvatar.textContent = initial;
        document.getElementById('sidebar-user-bio').textContent = state.session.bio || (isOwner() ? 'Owner Vault' : 'Viewer (Read-Only)');
    }

    function populateCourseSelect(selectEl, selectedValue, includeNone) {
        if (!selectEl) return;
        const previous = selectedValue !== undefined ? selectedValue : selectEl.value;
        const options = [];
        if (includeNone) {
            options.push('<option value="">No Course / General</option>');
        }
        state.courses.forEach((course) => {
            const label = course.code ? `${course.code} — ${course.name}` : course.name;
            options.push(`<option value="${escapeHtml(course.id)}">${escapeHtml(label)}</option>`);
        });
        if (!options.length) {
            options.push('<option value="">No Course</option>');
        }
        selectEl.innerHTML = options.join('');
        if (previous && Array.from(selectEl.options).some((o) => o.value === previous)) {
            selectEl.value = previous;
        }
    }

    function renderCourseSelects() {
        populateCourseSelect(document.getElementById('task-course'), undefined, state.courses.length === 0);
        populateCourseSelect(document.getElementById('file-course'), undefined, state.courses.length === 0);
        populateCourseSelect(document.getElementById('note-course'), undefined, true);
        populateCourseSelect(document.getElementById('edit-task-course'), undefined, true);
        populateCourseSelect(document.getElementById('edit-file-course'), undefined, true);
        populateCourseSelect(document.getElementById('edit-note-course'), undefined, true);
    }

    function getVisibleNotes() {
        return (state.notes || []).filter((n) => n && (isOwner() || n.visibility !== 'private'));
    }

    function renderSidebar() {
        const pendingCount = state.assignments.filter((a) => a.status !== 'completed').length;
        const completedCount = state.assignments.filter((a) => a.status === 'completed').length;
        const totalSize = state.files.reduce((sum, f) => sum + (Number(f.size) || 0), 0);

        document.getElementById('stat-pending').textContent = String(pendingCount);
        document.getElementById('stat-done').textContent = String(completedCount);
        document.getElementById('stat-files').textContent = String(state.files.length);
        document.getElementById('stat-storage').textContent = formatBytes(totalSize);

        const badgePending = document.getElementById('badge-pending');
        badgePending.textContent = String(pendingCount);
        badgePending.classList.toggle('hidden', pendingCount === 0);

        const badgeFiles = document.getElementById('badge-files');
        badgeFiles.textContent = String(state.files.length);
        badgeFiles.classList.toggle('hidden', state.files.length === 0);

        const visibleNotes = getVisibleNotes();
        const badgeNotes = document.getElementById('badge-notes');
        if (badgeNotes) {
            badgeNotes.textContent = String(visibleNotes.length);
            badgeNotes.classList.toggle('hidden', visibleNotes.length === 0);
        }

        const todoCount = state.assignments.filter((a) => a.status === 'todo').length;
        const progressCount = state.assignments.filter((a) => a.status === 'in-progress').length;
        const overdueCount = state.assignments.filter((a) => isOverdue(a)).length;

        document.getElementById('count-status-all').textContent = String(state.assignments.length);
        document.getElementById('count-status-todo').textContent = String(todoCount);
        document.getElementById('count-status-progress').textContent = String(progressCount);
        document.getElementById('count-status-completed').textContent = String(completedCount);
        document.getElementById('count-status-overdue').textContent = String(overdueCount);

        document.querySelectorAll('#sidebar-status-filters .filter-btn').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.status === state.selectedStatus);
        });

        const coursesUl = document.getElementById('sidebar-courses');
        const totalItems = state.assignments.length + state.files.filter((f) => !f.assignmentId).length + visibleNotes.length;
        let html = `
            <li>
                <button type="button" class="filter-btn ${state.selectedCourseId === 'all' ? 'active' : ''}" data-course-filter="all">
                    <span class="course-label-wrap">
                        <span class="course-dot" style="background:#1a77f1"></span>
                        <span class="truncate">All Courses</span>
                    </span>
                    <span class="count-pill">${totalItems}</span>
                </button>
            </li>
        `;

        state.courses.forEach((course) => {
            const count =
                state.assignments.filter((a) => a.courseId === course.id).length +
                state.files.filter((f) => !f.assignmentId && f.courseId === course.id).length +
                visibleNotes.filter((n) => n.courseId === course.id).length;
            const active = state.selectedCourseId === course.id ? 'active' : '';
            html += `
                <li>
                    <button type="button" class="filter-btn ${active}" data-course-filter="${escapeHtml(course.id)}">
                        <span class="course-label-wrap">
                            <span class="course-dot" style="background:${escapeHtml(course.color || '#1a77f1')}"></span>
                            <span class="truncate">${escapeHtml(course.name)}</span>
                        </span>
                        <span class="count-pill">${count}</span>
                    </button>
                </li>
            `;
        });

        coursesUl.innerHTML = html;
    }

    function renderComposerState() {
        const composerCard = document.getElementById('composer-card');
        composerCard.classList.toggle('hidden', !isOwner() || state.activeTab === 'courses' || state.activeTab === 'logs');

        document.querySelectorAll('.composer-tab').forEach((tab) => {
            tab.classList.toggle('active', tab.dataset.composer === state.composerMode);
        });

        document.getElementById('assignment-composer-form').classList.toggle('hidden', state.composerMode !== 'assignment');
        document.getElementById('file-composer-form').classList.toggle('hidden', state.composerMode !== 'file');
        const noteForm = document.getElementById('note-composer-form');
        if (noteForm) noteForm.classList.toggle('hidden', state.composerMode !== 'note');

        renderPendingFilesList('task-pending-files', state.pendingTaskFiles, 'task');
        renderPendingFilesList('standalone-pending-files', state.pendingStandaloneFiles, 'standalone');
    }

    function renderPendingFilesList(containerId, filesArray, kind) {
        const el = document.getElementById(containerId);
        if (!el) return;
        if (!filesArray.length) {
            el.innerHTML = '';
            return;
        }
        el.innerHTML = filesArray
            .map(
                (file, index) => `
                    <span class="file-chip">
                        <span class="file-chip-name">${escapeHtml(file.name)}</span>
                        <span>(${formatBytes(file.size)})</span>
                        <button type="button" class="chip-remove" data-remove-pending="${kind}" data-index="${index}" aria-label="Remove ${escapeHtml(file.name)}">&times;</button>
                    </span>
                `
            )
            .join('');
    }

    function matchesSearch(textParts) {
        if (!state.searchQuery) return true;
        const q = state.searchQuery.toLowerCase();
        return textParts.some((part) => String(part || '').toLowerCase().includes(q));
    }

    function getFilteredAssignments() {
        return state.assignments.filter((a) => {
            if (state.selectedCourseId !== 'all' && a.courseId !== state.selectedCourseId) return false;
            if (state.selectedStatus === 'overdue') {
                if (!isOverdue(a)) return false;
            } else if (state.selectedStatus !== 'all' && a.status !== state.selectedStatus) {
                return false;
            }
            const course = getCourseById(a.courseId);
            const attachmentNames = (a.attachmentIds || [])
                .map((id) => getFileById(id)?.name || '')
                .join(' ');
            return matchesSearch([a.title, a.notes, course?.name, course?.code, attachmentNames]);
        });
    }

    function getFilteredFiles(standaloneOnly) {
        return state.files.filter((f) => {
            if (standaloneOnly && f.assignmentId) return false;
            if (state.selectedCourseId !== 'all' && f.courseId !== state.selectedCourseId) return false;
            if (state.activeTab === 'files' && state.fileTypeFilter !== 'all') {
                if (getFileCategory(f) !== state.fileTypeFilter) return false;
            }
            const course = getCourseById(f.courseId);
            return matchesSearch([f.name, f.description, course?.name, course?.code]);
        });
    }

    function getFilteredNotes() {
        return getVisibleNotes().filter((n) => {
            if (state.selectedCourseId !== 'all' && n.courseId !== state.selectedCourseId) return false;
            const course = getCourseById(n.courseId);
            return matchesSearch([n.title, n.content, n.category, (n.tags || []).join(' '), course?.name, course?.code]);
        });
    }

    function sortItems(items) {
        const copy = items.slice();
        if (state.sortBy === 'newest') {
            copy.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        } else if (state.sortBy === 'due-soon') {
            copy.sort((a, b) => {
                const aDue = a.dueDate ? new Date(a.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
                const bDue = b.dueDate ? new Date(b.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
                if (aDue !== bDue) return aDue - bDue;
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            });
        } else if (state.sortBy === 'title') {
            copy.sort((a, b) => String(a.title || a.name).localeCompare(String(b.title || b.name)));
        } else if (state.sortBy === 'size') {
            copy.sort((a, b) => (Number(b.size) || 0) - (Number(a.size) || 0));
        }
        return copy;
    }

    function renderMainContent() {
        document.querySelectorAll('.nav-tab').forEach((tab) => {
            const isActive = tab.dataset.tab === state.activeTab;
            tab.classList.toggle('active', isActive);
            tab.setAttribute('aria-selected', String(isActive));
        });

        const headingMap = {
            feed: 'Course Feed',
            assignments: 'Assignments & Exercises',
            files: 'Saved Files Vault',
            courses: isOwner() ? 'Manage Courses' : 'Courses',
            notes: 'Study Notes · Catatan Belajar',
            logs: 'Visitor & Login History'
        };
        document.getElementById('view-heading').textContent = headingMap[state.activeTab] || 'Course Feed';

        document.getElementById('file-type-filter').classList.toggle('hidden', state.activeTab !== 'files');
        document.getElementById('log-type-filter').classList.toggle('hidden', state.activeTab !== 'logs' || !isOwner());
        document.getElementById('sort-select').classList.toggle('hidden', state.activeTab === 'courses' || state.activeTab === 'logs');

        const activeFilterParts = [];
        if (state.selectedCourseId !== 'all') {
            const c = getCourseById(state.selectedCourseId);
            if (c) activeFilterParts.push(c.name);
        }
        if (state.selectedStatus !== 'all' && state.activeTab !== 'files' && state.activeTab !== 'courses') {
            activeFilterParts.push('Status: ' + state.selectedStatus);
        }
        if (state.searchQuery) {
            activeFilterParts.push(`Search: "${state.searchQuery}"`);
        }

        const filterLabelEl = document.getElementById('active-filter-label');
        const clearBtn = document.getElementById('btn-clear-filters');
        if (activeFilterParts.length > 0) {
            filterLabelEl.textContent = activeFilterParts.join(' · ');
            filterLabelEl.classList.remove('hidden');
            clearBtn.classList.remove('hidden');
        } else {
            filterLabelEl.classList.add('hidden');
            clearBtn.classList.add('hidden');
        }

        const listEl = document.getElementById('main-content-list');

        if (state.activeTab === 'logs') {
            if (!isOwner()) {
                state.activeTab = 'feed';
                renderMainContent();
                return;
            }
            renderLogsView(listEl);
            return;
        }

        if (state.activeTab === 'courses') {
            renderCoursesView(listEl);
            return;
        }

        if (state.activeTab === 'notes') {
            const filtered = getFilteredNotes();
            const pinned = sortItems(filtered.filter((n) => n.pinned));
            const regular = sortItems(filtered.filter((n) => !n.pinned));
            const items = pinned.concat(regular);
            if (!items.length) {
                listEl.innerHTML = renderEmptyState(
                    'No study notes yet',
                    isOwner()
                        ? 'Write your study summaries, formulas, coding cheatsheets, or IELTS vocabulary notes above.'
                        : 'No public study notes have been shared by the owner yet.'
                );
                return;
            }
            listEl.innerHTML = items.map(renderStudyNoteCard).join('');
            return;
        }

        if (state.activeTab === 'assignments') {
            const items = sortItems(getFilteredAssignments());
            if (!items.length) {
                listEl.innerHTML = renderEmptyState(
                    'No assignments found',
                    isOwner()
                        ? 'Create an assignment above to track deadlines, notes, and attached files.'
                        : 'No assignments have been shared for this filter yet.'
                );
                return;
            }
            listEl.innerHTML = items.map(renderAssignmentCard).join('');
            return;
        }

        if (state.activeTab === 'files') {
            const files = sortItems(getFilteredFiles(false));
            if (!files.length) {
                listEl.innerHTML = renderEmptyState(
                    'No files stored yet',
                    isOwner()
                        ? 'Switch to "Upload Files" above or attach files to any assignment to store them here.'
                        : 'No files have been uploaded for this filter yet.'
                );
                return;
            }
            listEl.innerHTML = `<div class="files-grid">${files.map(renderFileCard).join('')}</div>`;
            return;
        }

        const assignments = getFilteredAssignments().map((a) => ({ kind: 'assignment', ...a }));
        const standaloneFiles =
            state.selectedStatus === 'all'
                ? getFilteredFiles(true).map((f) => ({ kind: 'file', ...f }))
                : [];
        const feedNotes =
            state.selectedStatus === 'all'
                ? getFilteredNotes().map((n) => ({ kind: 'note', ...n }))
                : [];

        const combined = sortItems(assignments.concat(standaloneFiles).concat(feedNotes));
        if (!combined.length) {
            listEl.innerHTML = renderEmptyState(
                'Your Marbook feed is empty',
                isOwner()
                    ? 'Post your first course exercise, study note, or upload lecture files above.'
                    : 'No files or assignments have been uploaded by the owner (amar) yet.'
            );
            return;
        }

        listEl.innerHTML = combined
            .map((item) => {
                if (item.kind === 'assignment') return renderAssignmentCard(item);
                if (item.kind === 'note') return renderStudyNoteCard(item);
                return renderFeedFileCard(item);
            })
            .join('');
    }

    function renderStudyNoteCard(n) {
        const owner = isOwner();
        const tagsHtml = Array.isArray(n.tags) && n.tags.length
            ? `<div class="note-tags-row">${n.tags.map((t) => `<span class="note-tag-chip">#${escapeHtml(t)}</span>`).join('')}</div>`
            : '';

        const headerActionsHtml = owner
            ? `
                <div class="post-header-actions">
                    <button type="button" class="btn-ghost-sm" data-pin-note="${escapeHtml(n.id)}">${n.pinned ? 'Unpin' : 'Pin'}</button>
                    <button type="button" class="btn-ghost-sm" data-edit-note="${escapeHtml(n.id)}">Edit</button>
                    <button type="button" class="btn-ghost-sm danger" data-delete-note="${escapeHtml(n.id)}">Delete</button>
                </div>
            `
            : '';

        return `
            <article class="cards post-card study-note-card ${n.pinned ? 'is-pinned' : ''}">
                <div class="post-header">
                    <div class="post-meta-left">
                        ${renderCourseBadgeHtml(n.courseId)}
                        <span class="pill pill-category">${escapeHtml(n.category || 'Ringkasan Materi')}</span>
                        ${n.pinned ? '<span class="pill pill-pinned">Pinned</span>' : ''}
                        ${n.visibility === 'private' ? '<span class="pill pill-private">Private · Owner Only</span>' : ''}
                    </div>
                    ${headerActionsHtml}
                </div>

                <h3 class="post-title">${escapeHtml(n.title)}</h3>
                <div class="note-content-body">${escapeHtml(n.content || '')}</div>
                ${tagsHtml}

                <div class="post-submeta">
                    <span>Updated ${escapeHtml(formatDateTime(n.updatedAt || n.createdAt))}</span>
                </div>

                <div class="post-footer">
                    <div class="post-footer-left">
                        <button type="button" class="btn-secondary-sm" data-copy-note="${escapeHtml(n.id)}">Copy Note</button>
                    </div>
                </div>
            </article>
        `;
    }

    function renderEmptyState(title, subtitle) {
        if (!isOwner()) {
            return `
                <div class="cards empty-state">
                    <h3>${escapeHtml(title)}</h3>
                    <p>${escapeHtml(subtitle)}</p>
                </div>
            `;
        }
        const showDemoBtn = state.assignments.length === 0 && state.files.length === 0;
        return `
            <div class="cards empty-state">
                <h3>${escapeHtml(title)}</h3>
                <p>${escapeHtml(subtitle)}</p>
                <div class="empty-actions">
                    <button type="button" class="btn-primary" data-quick-focus="assignment">New Assignment</button>
                    <button type="button" class="btn-secondary" data-quick-focus="file">Upload Files</button>
                    <button type="button" class="btn-secondary" data-quick-focus="note">Write Study Note</button>
                    ${showDemoBtn ? '<button type="button" class="btn-secondary" data-action="load-demo">Load Sample Course &amp; Exercise</button>' : ''}
                </div>
            </div>
        `;
    }

    function renderCourseBadgeHtml(courseId) {
        const course = getCourseById(courseId);
        if (!course) {
            return '<span class="course-badge"><span class="course-dot" style="background:#65676b"></span>General</span>';
        }
        return `
            <span class="course-badge">
                <span class="course-dot" style="background:${escapeHtml(course.color || '#1a77f1')}"></span>
                <span>${escapeHtml(course.name)}</span>
            </span>
        `;
    }

    function renderAssignmentCard(a) {
        const owner = isOwner();
        const overdue = isOverdue(a);
        const statusLabels = {
            todo: 'To Do',
            'in-progress': 'In Progress',
            completed: 'Completed'
        };
        const priorityLabels = {
            high: 'High Priority',
            medium: 'Medium',
            low: 'Low'
        };

        const attachments = (a.attachmentIds || []).map((id) => getFileById(id)).filter(Boolean);
        const attachmentsHtml = attachments.length
            ? `
                <div class="attachments-grid">
                    ${attachments
                        .map(
                            (f) => `
                            <div class="attachment-item">
                                <span class="attachment-name" title="${escapeHtml(f.name)}">${escapeHtml(f.name)}</span>
                                <span class="muted-xs">(${formatBytes(f.size)})</span>
                                <div class="attachment-actions">
                                    <button type="button" class="btn-link-sm" data-preview-file="${escapeHtml(f.id)}">Preview</button>
                                    <button type="button" class="btn-link-sm" data-download-file="${escapeHtml(f.id)}">Download</button>
                                </div>
                            </div>
                        `
                        )
                        .join('')}
                </div>
            `
            : '';

        const dueLabel = getDueLabel(a);

        const headerActionsHtml = owner
            ? `
                <div class="post-header-actions">
                    <button type="button" class="btn-ghost-sm" data-edit-task="${escapeHtml(a.id)}">Edit</button>
                    <button type="button" class="btn-ghost-sm danger" data-delete-task="${escapeHtml(a.id)}">Delete</button>
                </div>
            `
            : '';

        const footerHtml = owner
            ? `
                <div class="post-footer">
                    <div class="post-footer-left">
                        <button type="button" class="btn-done-toggle ${a.status === 'completed' ? 'done' : ''}" data-toggle-task="${escapeHtml(a.id)}">
                            ${a.status === 'completed' ? 'Completed ✓' : 'Mark Complete'}
                        </button>
                        <select class="status-select-inline" data-status-select="${escapeHtml(a.id)}" aria-label="Change assignment status">
                            <option value="todo" ${a.status === 'todo' ? 'selected' : ''}>To Do</option>
                            <option value="in-progress" ${a.status === 'in-progress' ? 'selected' : ''}>In Progress</option>
                            <option value="completed" ${a.status === 'completed' ? 'selected' : ''}>Completed</option>
                        </select>
                    </div>
                    <button type="button" class="btn-ghost-sm" data-edit-task="${escapeHtml(a.id)}">Manage / Attach Files</button>
                </div>
            `
            : '';

        return `
            <article class="cards post-card ${a.status === 'completed' ? 'is-completed' : ''}">
                <div class="post-header">
                    <div class="post-meta-left">
                        ${renderCourseBadgeHtml(a.courseId)}
                        <span class="pill pill-priority-${escapeHtml(a.priority || 'medium')}">${escapeHtml(priorityLabels[a.priority] || 'Medium')}</span>
                        <span class="pill pill-status-${escapeHtml(a.status || 'todo')}">${escapeHtml(statusLabels[a.status] || 'To Do')}</span>
                        ${overdue ? '<span class="pill pill-overdue">Overdue</span>' : ''}
                    </div>
                    ${headerActionsHtml}
                </div>

                <h3 class="post-title">${escapeHtml(a.title)}</h3>
                ${a.notes ? `<p class="post-notes">${escapeHtml(a.notes)}</p>` : ''}

                <div class="post-submeta">
                    ${dueLabel ? `<span>${escapeHtml(dueLabel)}</span>` : ''}
                    <span>Saved ${escapeHtml(formatDateTime(a.createdAt))}</span>
                    ${attachments.length ? `<span>${attachments.length} attached file${attachments.length > 1 ? 's' : ''}</span>` : ''}
                </div>

                ${attachmentsHtml}
                ${footerHtml}
            </article>
        `;
    }

    function renderFeedFileCard(f) {
        const owner = isOwner();
        const badge = getFileBadgeInfo(f);
        const headerActionsHtml = owner
            ? `
                <div class="post-header-actions">
                    <button type="button" class="btn-ghost-sm" data-edit-file="${escapeHtml(f.id)}">Edit</button>
                    <button type="button" class="btn-ghost-sm danger" data-delete-file="${escapeHtml(f.id)}">Delete</button>
                </div>
            `
            : '';

        return `
            <article class="cards post-card">
                <div class="post-header">
                    <div class="post-meta-left">
                        ${renderCourseBadgeHtml(f.courseId)}
                        <span class="pill pill-status-in-progress">Course File</span>
                    </div>
                    ${headerActionsHtml}
                </div>
                <div class="file-card-row">
                    <div class="file-type-badge ${badge.cls}">${escapeHtml(badge.label)}</div>
                    <div class="file-info">
                        <div class="file-name">${escapeHtml(f.name)}</div>
                        <div class="muted-xs">${formatBytes(f.size)} · Uploaded ${escapeHtml(formatDateTime(f.createdAt))}</div>
                        ${f.description ? `<p class="file-desc">${escapeHtml(f.description)}</p>` : ''}
                    </div>
                </div>
                <div class="post-footer">
                    <div class="post-footer-left">
                        <button type="button" class="btn-secondary-sm" data-preview-file="${escapeHtml(f.id)}">Preview</button>
                        <button type="button" class="btn-primary" data-download-file="${escapeHtml(f.id)}">Download</button>
                    </div>
                </div>
            </article>
        `;
    }

    function renderFileCard(f) {
        const owner = isOwner();
        const badge = getFileBadgeInfo(f);
        const linkedTask = f.assignmentId ? state.assignments.find((a) => a.id === f.assignmentId) : null;
        const headerActionsHtml = owner
            ? `
                <div class="post-header-actions">
                    <button type="button" class="btn-ghost-sm" data-edit-file="${escapeHtml(f.id)}">Edit</button>
                    <button type="button" class="btn-ghost-sm danger" data-delete-file="${escapeHtml(f.id)}">Delete</button>
                </div>
            `
            : '';

        return `
            <article class="cards file-card">
                <div>
                    <div class="post-header">
                        <div class="post-meta-left">
                            ${renderCourseBadgeHtml(f.courseId)}
                        </div>
                        ${headerActionsHtml}
                    </div>
                    <div class="file-card-row">
                        <div class="file-type-badge ${badge.cls}">${escapeHtml(badge.label)}</div>
                        <div class="file-info">
                            <div class="file-name">${escapeHtml(f.name)}</div>
                            <div class="muted-xs">${formatBytes(f.size)} · ${escapeHtml(formatDateTime(f.createdAt))}</div>
                            ${linkedTask ? `<div class="muted-xs">Task: ${escapeHtml(linkedTask.title)}</div>` : ''}
                            ${f.description ? `<p class="file-desc">${escapeHtml(f.description)}</p>` : ''}
                        </div>
                    </div>
                </div>
                <div class="file-card-actions">
                    <button type="button" class="btn-secondary-sm" data-preview-file="${escapeHtml(f.id)}">Preview</button>
                    <button type="button" class="btn-primary" data-download-file="${escapeHtml(f.id)}">Download</button>
                </div>
            </article>
        `;
    }

    function renderCoursesView(listEl) {
        const owner = isOwner();
        const cardsHtml = state.courses
            .map((course) => {
                const taskCount = state.assignments.filter((a) => a.courseId === course.id).length;
                const fileCount = state.files.filter((f) => f.courseId === course.id).length;
                const actionsHtml = owner
                    ? `
                        <div class="post-header-actions">
                            <button type="button" class="btn-ghost-sm" data-edit-course="${escapeHtml(course.id)}">Edit</button>
                            <button type="button" class="btn-ghost-sm danger" data-delete-course="${escapeHtml(course.id)}">Delete</button>
                        </div>
                    `
                    : '';
                return `
                    <article class="cards course-card" style="border-top-color:${escapeHtml(course.color || '#1a77f1')}">
                        <div class="course-card-top">
                            <div>
                                <div class="course-card-title">${escapeHtml(course.name)}</div>
                                ${course.code ? `<div class="course-card-code">${escapeHtml(course.code)}</div>` : ''}
                            </div>
                            ${actionsHtml}
                        </div>
                        <div class="course-card-stats">
                            <span>${taskCount} assignment${taskCount !== 1 ? 's' : ''}</span>
                            <span>·</span>
                            <span>${fileCount} file${fileCount !== 1 ? 's' : ''}</span>
                        </div>
                        <div>
                            <button type="button" class="btn-secondary-sm" data-open-course="${escapeHtml(course.id)}">View Course Feed</button>
                        </div>
                    </article>
                `;
            })
            .join('');

        const headerAction = owner
            ? '<button type="button" class="btn-primary" data-action="new-course">+ Add Course</button>'
            : '';

        listEl.innerHTML = `
            <div class="cards" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                <div>
                    <h3 style="font-size:16px;font-weight:700;">${owner ? 'Your Courses' : 'Available Courses'}</h3>
                    <p class="muted-sm">Browse assignments and study files grouped by subject.</p>
                </div>
                ${headerAction}
            </div>
            <div class="courses-grid">
                ${cardsHtml || '<div class="cards empty-state"><h3>No courses yet</h3><p>No courses have been added yet.</p></div>'}
            </div>
        `;
    }

    function renderLogsView(listEl) {
        if (!isOwner()) return;

        const logs = state.logs || [];
        const totalVisits = logs.filter((l) => l.event === 'visit').length;
        const totalLogins = logs.filter((l) => l.event === 'login' || l.event === 'signup').length;
        const uniqueUsers = new Set(
            logs
                .filter((l) => (l.event === 'login' || l.event === 'signup') && l.username)
                .map((l) => String(l.username).toLowerCase())
        ).size;
        const failedAttempts = logs.filter((l) => l.event === 'login_failed').length;

        const filtered = logs.filter((entry) => {
            if (state.logTypeFilter === 'login') {
                if (entry.event !== 'login' && entry.event !== 'signup') return false;
            } else if (state.logTypeFilter !== 'all' && entry.event !== state.logTypeFilter) {
                return false;
            }
            return matchesSearch([entry.username, entry.displayName, entry.detail, entry.ip, entry.device, entry.event]);
        });

        const getEventBadge = (entry) => {
            if (entry.event === 'visit') return '<span class="pill pill-event-visit">Visit</span>';
            if (entry.event === 'login_failed') return '<span class="pill pill-event-failed">Failed Login</span>';
            if (entry.event === 'download') return '<span class="pill pill-event-download">Download</span>';
            if (entry.event === 'signup') return '<span class="pill pill-event-signup">Viewer Sign Up</span>';
            if (entry.role === 'owner') return '<span class="pill pill-event-owner">Owner Login</span>';
            return '<span class="pill pill-event-login">Viewer Login</span>';
        };

        const rowsHtml = filtered
            .map((entry) => {
                const userCell = entry.username
                    ? `<strong>${escapeHtml(entry.username)}</strong>${entry.displayName && entry.displayName !== entry.username ? ` <span class="muted-xs">(${escapeHtml(entry.displayName)})</span>` : ''}`
                    : '<span class="muted-xs">Anonymous visitor</span>';
                return `
                    <tr>
                        <td>${escapeHtml(formatDateTime(entry.timestamp))}</td>
                        <td>${getEventBadge(entry)}</td>
                        <td>${userCell}</td>
                        <td>${escapeHtml(entry.detail || '-')}</td>
                        <td><code>${escapeHtml(entry.ip || '-')}</code></td>
                        <td>${escapeHtml(entry.device || '-')}</td>
                    </tr>
                `;
            })
            .join('');

        listEl.innerHTML = `
            <div class="cards logs-header-card">
                <div>
                    <h3 style="font-size:16px;font-weight:700;">Visitor &amp; Login History (Private · Owner Only)</h3>
                    <p class="muted-sm">Tracks everyone who opens the site, logs in, signs up, or downloads files. Hidden from all viewers.</p>
                </div>
                <div class="logs-header-actions">
                    <button type="button" class="btn-secondary-sm" data-action="refresh-logs">Refresh</button>
                    <button type="button" class="btn-danger" data-action="clear-logs">Clear History</button>
                </div>
            </div>

            <div class="logs-summary-grid">
                <div class="cards stat-box" style="margin-bottom:0">
                    <span class="stat-value">${totalVisits}</span>
                    <span class="stat-label">Page Visits</span>
                </div>
                <div class="cards stat-box" style="margin-bottom:0">
                    <span class="stat-value">${totalLogins}</span>
                    <span class="stat-label">Logins &amp; Signups</span>
                </div>
                <div class="cards stat-box" style="margin-bottom:0">
                    <span class="stat-value">${uniqueUsers}</span>
                    <span class="stat-label">Unique Users</span>
                </div>
                <div class="cards stat-box" style="margin-bottom:0">
                    <span class="stat-value" style="color:var(--fb-red)">${failedAttempts}</span>
                    <span class="stat-label">Failed Attempts</span>
                </div>
            </div>

            <div class="cards logs-table-wrap">
                ${
                    filtered.length
                        ? `
                            <table class="logs-table">
                                <thead>
                                    <tr>
                                        <th>Time</th>
                                        <th>Event</th>
                                        <th>User</th>
                                        <th>Details</th>
                                        <th>IP</th>
                                        <th>Device</th>
                                    </tr>
                                </thead>
                                <tbody>${rowsHtml}</tbody>
                            </table>
                        `
                        : '<p class="muted-sm" style="text-align:center;padding:18px 0;">No visitor or login events recorded for this filter yet.</p>'
                }
            </div>
        `;
    }

    // =====================================================
    // Owner-Only Guard & CRUD Actions
    // =====================================================

    function requireOwnerAction() {
        if (isOwner()) return true;
        showToast('Read-only access: only owner (amar) can upload, edit, or delete.', 'error');
        return false;
    }

    async function handleCreateAssignment(event) {
        event.preventDefault();
        if (!requireOwnerAction()) return;

        const titleInput = document.getElementById('task-title');
        const title = titleInput.value.trim();
        if (!title) {
            titleInput.focus();
            return;
        }

        const courseId = document.getElementById('task-course').value;
        const dueValue = document.getElementById('task-due').value;
        const priority = document.getElementById('task-priority').value;
        const status = document.getElementById('task-status').value;
        const notes = document.getElementById('task-notes').value.trim();

        const assignmentId = generateId('task');
        const now = new Date().toISOString();
        const attachmentIds = [];

        try {
            if (IS_SERVER_MODE) {
                for (const browserFile of state.pendingTaskFiles) {
                    const savedFile = await apiUploadFile(
                        browserFile,
                        courseId,
                        assignmentId,
                        'Attached to: ' + title
                    );
                    state.files.push(savedFile);
                    attachmentIds.push(savedFile.id);
                }

                const res = await apiRequest('/api/assignments', {
                    method: 'POST',
                    json: {
                        id: assignmentId,
                        title,
                        courseId,
                        dueDate: dueValue ? new Date(dueValue).toISOString() : '',
                        priority,
                        status,
                        notes,
                        attachmentIds
                    }
                });
                state.assignments.push(res.assignment);
            } else if (IS_SUPABASE_MODE) {
                const sb = getSupabaseClient();
                const dueIso = dueValue ? new Date(dueValue).toISOString() : '';
                const baseAssignment = {
                    id: assignmentId,
                    title,
                    courseId: courseId || '',
                    dueDate: dueIso,
                    priority,
                    status,
                    notes,
                    attachmentIds: [],
                    createdAt: now,
                    updatedAt: now
                };
                const { error: taskErr } = await sb.from('assignments').insert(sbTaskToRow(baseAssignment));
                if (taskErr) throw new Error(taskErr.message);

                for (const browserFile of state.pendingTaskFiles) {
                    const savedFile = await sbUploadFileRecord(
                        browserFile,
                        browserFile.name,
                        browserFile.type,
                        browserFile.size,
                        courseId,
                        assignmentId,
                        'Attached to: ' + title
                    );
                    state.files.push(savedFile);
                    attachmentIds.push(savedFile.id);
                }

                if (attachmentIds.length > 0) {
                    const { error: updErr } = await sb
                        .from('assignments')
                        .update({ attachment_ids: attachmentIds, updated_at: new Date().toISOString() })
                        .eq('id', assignmentId);
                    if (updErr) throw new Error(updErr.message);
                }

                baseAssignment.attachmentIds = attachmentIds;
                state.assignments.push(baseAssignment);
            } else {
                for (const browserFile of state.pendingTaskFiles) {
                    const fileRec = await readBrowserFileRecord(
                        browserFile,
                        courseId,
                        assignmentId,
                        'Attached to: ' + title
                    );
                    await dbPut('files', fileRec);
                    state.files.push(fileRec);
                    attachmentIds.push(fileRec.id);
                }

                const assignment = {
                    id: assignmentId,
                    title,
                    courseId,
                    dueDate: dueValue ? new Date(dueValue).toISOString() : '',
                    priority,
                    status,
                    notes,
                    attachmentIds,
                    createdAt: now,
                    updatedAt: now
                };

                await dbPut('assignments', assignment);
                state.assignments.push(assignment);
            }

            event.target.reset();
            state.pendingTaskFiles = [];
            renderAll();
            showToast('Assignment saved!', 'success');
        } catch (err) {
            console.error(err);
            showToast('Failed to save assignment: ' + err.message, 'error');
        }
    }

    async function handleUploadStandaloneFiles(event) {
        event.preventDefault();
        if (!requireOwnerAction()) return;

        if (!state.pendingStandaloneFiles.length) {
            showToast('Please select or drop at least one file first.', 'error');
            return;
        }

        const courseId = document.getElementById('file-course').value;
        const description = document.getElementById('file-description').value.trim();

        try {
            let count = 0;
            if (IS_SERVER_MODE) {
                for (const browserFile of state.pendingStandaloneFiles) {
                    const savedFile = await apiUploadFile(browserFile, courseId, null, description);
                    state.files.push(savedFile);
                    count++;
                }
            } else if (IS_SUPABASE_MODE) {
                for (const browserFile of state.pendingStandaloneFiles) {
                    const savedFile = await sbUploadFileRecord(
                        browserFile,
                        browserFile.name,
                        browserFile.type,
                        browserFile.size,
                        courseId,
                        null,
                        description
                    );
                    state.files.push(savedFile);
                    count++;
                }
            } else {
                for (const browserFile of state.pendingStandaloneFiles) {
                    const fileRec = await readBrowserFileRecord(browserFile, courseId, null, description);
                    await dbPut('files', fileRec);
                    state.files.push(fileRec);
                    count++;
                }
            }

            event.target.reset();
            state.pendingStandaloneFiles = [];
            renderAll();
            showToast(`Saved ${count} file${count > 1 ? 's' : ''} to Marbook!`, 'success');
        } catch (err) {
            console.error(err);
            showToast('Failed to upload files: ' + err.message, 'error');
        }
    }

    async function handleCreateStudyNote(event) {
        event.preventDefault();
        if (!requireOwnerAction()) return;

        const title = document.getElementById('note-title').value.trim();
        const courseId = document.getElementById('note-course').value;
        const category = document.getElementById('note-category').value;
        const visibility = document.getElementById('note-visibility').value === 'private' ? 'private' : 'public';
        const tags = document.getElementById('note-tags').value.split(',').map((t) => t.trim()).filter(Boolean);
        const content = document.getElementById('note-content').value.trim();
        const pinned = document.getElementById('note-pinned').checked;

        if (!title || !content) {
            showToast('Note title and content are required.', 'error');
            return;
        }

        try {
            const now = new Date().toISOString();
            const noteId = generateId('snote');
            let savedNote = {
                id: noteId,
                title,
                courseId: courseId || '',
                category,
                visibility,
                tags,
                content,
                pinned,
                createdAt: now,
                updatedAt: now
            };

            if (IS_SERVER_MODE) {
                const res = await apiRequest('/api/notes', { method: 'POST', json: savedNote });
                savedNote = res.note;
            } else if (IS_SUPABASE_MODE) {
                await sbSaveStudyNote(savedNote);
            } else {
                await dbPut('notes', savedNote);
            }

            state.notes.unshift(savedNote);
            event.target.reset();
            renderAll();
            showToast('Study note saved!', 'success');
        } catch (err) {
            showToast('Failed to save note: ' + err.message, 'error');
        }
    }

    function openEditStudyNoteModal(noteId) {
        if (!requireOwnerAction()) return;
        const note = state.notes.find((n) => n.id === noteId);
        if (!note) return;

        document.getElementById('edit-note-id').value = note.id;
        document.getElementById('edit-note-title').value = note.title || '';
        populateCourseSelect(document.getElementById('edit-note-course'), note.courseId || '', true);
        document.getElementById('edit-note-category').value = note.category || 'Ringkasan Materi';
        document.getElementById('edit-note-visibility').value = note.visibility === 'private' ? 'private' : 'public';
        document.getElementById('edit-note-tags').value = Array.isArray(note.tags) ? note.tags.join(', ') : '';
        document.getElementById('edit-note-content').value = note.content || '';
        document.getElementById('edit-note-pinned').checked = Boolean(note.pinned);
        openModal('edit-note-modal');
    }

    async function handleSaveEditStudyNote(event) {
        event.preventDefault();
        if (!requireOwnerAction()) return;

        const noteId = document.getElementById('edit-note-id').value;
        const note = state.notes.find((n) => n.id === noteId);
        if (!note) return;

        const updated = {
            ...note,
            title: document.getElementById('edit-note-title').value.trim(),
            courseId: document.getElementById('edit-note-course').value,
            category: document.getElementById('edit-note-category').value,
            visibility: document.getElementById('edit-note-visibility').value === 'private' ? 'private' : 'public',
            tags: document.getElementById('edit-note-tags').value.split(',').map((t) => t.trim()).filter(Boolean),
            content: document.getElementById('edit-note-content').value.trim(),
            pinned: document.getElementById('edit-note-pinned').checked,
            updatedAt: new Date().toISOString()
        };

        if (!updated.title || !updated.content) {
            showToast('Title and content cannot be empty.', 'error');
            return;
        }

        try {
            if (IS_SERVER_MODE) {
                const res = await apiRequest(`/api/notes/${encodeURIComponent(noteId)}`, { method: 'PUT', json: updated });
                Object.assign(note, res.note);
            } else if (IS_SUPABASE_MODE) {
                await sbSaveStudyNote(updated);
                Object.assign(note, updated);
            } else {
                await dbPut('notes', updated);
                Object.assign(note, updated);
            }
            closeModal('edit-note-modal');
            renderAll();
            showToast('Study note updated!', 'success');
        } catch (err) {
            showToast('Failed to update note: ' + err.message, 'error');
        }
    }

    async function togglePinStudyNote(noteId) {
        if (!requireOwnerAction()) return;
        const note = state.notes.find((n) => n.id === noteId);
        if (!note) return;
        const nextNote = { ...note, pinned: !note.pinned, updatedAt: new Date().toISOString() };
        try {
            if (IS_SERVER_MODE) {
                const res = await apiRequest(`/api/notes/${encodeURIComponent(noteId)}`, { method: 'PUT', json: { pinned: nextNote.pinned } });
                Object.assign(note, res.note);
            } else if (IS_SUPABASE_MODE) {
                await sbSaveStudyNote(nextNote);
                Object.assign(note, nextNote);
            } else {
                await dbPut('notes', nextNote);
                Object.assign(note, nextNote);
            }
            renderAll();
            showToast(note.pinned ? 'Note pinned to top' : 'Note unpinned', 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    async function deleteStudyNote(noteId) {
        if (!requireOwnerAction()) return;
        const note = state.notes.find((n) => n.id === noteId);
        if (!note) return;
        if (!window.confirm(`Delete study note "${note.title}"?`)) return;

        try {
            if (IS_SERVER_MODE) {
                await apiRequest(`/api/notes/${encodeURIComponent(noteId)}`, { method: 'DELETE' });
            } else if (IS_SUPABASE_MODE) {
                await sbDeleteStudyNote(noteId);
            } else {
                await dbDelete('notes', noteId);
            }
            state.notes = state.notes.filter((n) => n.id !== noteId);
            renderAll();
            showToast('Study note deleted.', 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    async function copyStudyNote(noteId) {
        const note = getVisibleNotes().find((n) => n.id === noteId);
        if (!note) return;
        const text = `${note.title}\n\n${note.content || ''}`;
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(text);
                showToast('Study note copied!', 'success');
            } else {
                showToast('Clipboard not supported in this browser.', 'error');
            }
        } catch (err) {
            showToast('Failed to copy note.', 'error');
        }
    }

    async function updateAssignmentStatus(taskId, newStatus) {
        if (!requireOwnerAction()) return;
        const task = state.assignments.find((a) => a.id === taskId);
        if (!task) return;

        try {
            if (IS_SERVER_MODE) {
                const res = await apiRequest(`/api/assignments/${encodeURIComponent(taskId)}/status`, {
                    method: 'PATCH',
                    json: { status: newStatus }
                });
                Object.assign(task, res.assignment);
            } else if (IS_SUPABASE_MODE) {
                const updatedAt = new Date().toISOString();
                const { error } = await getSupabaseClient()
                    .from('assignments')
                    .update({ status: newStatus, updated_at: updatedAt })
                    .eq('id', taskId);
                if (error) throw new Error(error.message);
                task.status = newStatus;
                task.updatedAt = updatedAt;
            } else {
                task.status = newStatus;
                task.updatedAt = new Date().toISOString();
                await dbPut('assignments', task);
            }
            renderAll();
            showToast('Status updated to ' + newStatus.replace('-', ' '), 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    async function deleteAssignment(taskId) {
        if (!requireOwnerAction()) return;
        const task = state.assignments.find((a) => a.id === taskId);
        if (!task) return;

        const hasFiles = (task.attachmentIds || []).length > 0;
        const msg = hasFiles
            ? `Delete "${task.title}"? Attached files will remain safely in your Files tab.`
            : `Delete assignment "${task.title}"?`;
        if (!window.confirm(msg)) return;

        try {
            if (IS_SERVER_MODE) {
                await apiRequest(`/api/assignments/${encodeURIComponent(taskId)}`, { method: 'DELETE' });
                for (const fid of task.attachmentIds || []) {
                    const f = getFileById(fid);
                    if (f) f.assignmentId = null;
                }
            } else if (IS_SUPABASE_MODE) {
                const sb = getSupabaseClient();
                if (hasFiles) {
                    const { error: unlinkErr } = await sb
                        .from('files')
                        .update({ assignment_id: null })
                        .eq('assignment_id', taskId);
                    if (unlinkErr) throw new Error(unlinkErr.message);
                    for (const fid of task.attachmentIds || []) {
                        const f = getFileById(fid);
                        if (f) f.assignmentId = null;
                    }
                }
                const { error: delErr } = await sb.from('assignments').delete().eq('id', taskId);
                if (delErr) throw new Error(delErr.message);
            } else {
                for (const fileId of task.attachmentIds || []) {
                    const f = getFileById(fileId);
                    if (f) {
                        f.assignmentId = null;
                        await dbPut('files', f);
                    }
                }
                await dbDelete('assignments', taskId);
            }

            state.assignments = state.assignments.filter((a) => a.id !== taskId);
            renderAll();
            showToast(hasFiles ? 'Assignment deleted (files kept in Files tab)' : 'Assignment deleted', 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    function openEditAssignmentModal(taskId) {
        if (!requireOwnerAction()) return;
        const task = state.assignments.find((a) => a.id === taskId);
        if (!task) return;

        state.editTaskRemovedAttachmentIds = new Set();
        state.editTaskNewFiles = [];

        document.getElementById('edit-task-id').value = task.id;
        document.getElementById('edit-task-title').value = task.title;
        populateCourseSelect(document.getElementById('edit-task-course'), task.courseId || '', true);
        document.getElementById('edit-task-due').value = toDatetimeLocalValue(task.dueDate);
        document.getElementById('edit-task-priority').value = task.priority || 'medium';
        document.getElementById('edit-task-status').value = task.status || 'todo';
        document.getElementById('edit-task-notes').value = task.notes || '';
        document.getElementById('edit-task-add-files').value = '';

        renderEditTaskAttachments(task);
        openModal('edit-task-modal');
    }

    function renderEditTaskAttachments(task) {
        const el = document.getElementById('edit-task-attachments');
        const existingChips = (task.attachmentIds || [])
            .filter((id) => !state.editTaskRemovedAttachmentIds.has(id))
            .map((id) => getFileById(id))
            .filter(Boolean)
            .map(
                (f) => `
                    <span class="file-chip">
                        <span class="file-chip-name">${escapeHtml(f.name)}</span>
                        <span>(${formatBytes(f.size)})</span>
                        <button type="button" class="chip-remove" data-unlink-existing="${escapeHtml(f.id)}" title="Unlink from assignment">&times;</button>
                    </span>
                `
            );

        const newChips = state.editTaskNewFiles.map(
            (file, idx) => `
                <span class="file-chip">
                    <span class="file-chip-name">+ ${escapeHtml(file.name)}</span>
                    <span>(${formatBytes(file.size)})</span>
                    <button type="button" class="chip-remove" data-remove-edit-new="${idx}">&times;</button>
                </span>
            `
        );

        const all = existingChips.concat(newChips);
        el.innerHTML = all.length ? all.join('') : '<span class="muted-xs">No files attached.</span>';
    }

    async function handleSaveEditAssignment(event) {
        event.preventDefault();
        if (!requireOwnerAction()) return;

        const taskId = document.getElementById('edit-task-id').value;
        const task = state.assignments.find((a) => a.id === taskId);
        if (!task) return;

        const title = document.getElementById('edit-task-title').value.trim();
        if (!title) return;

        const courseId = document.getElementById('edit-task-course').value;
        const dueValue = document.getElementById('edit-task-due').value;
        const dueIso = dueValue ? new Date(dueValue).toISOString() : '';
        const priority = document.getElementById('edit-task-priority').value;
        const status = document.getElementById('edit-task-status').value;
        const notes = document.getElementById('edit-task-notes').value.trim();

        const remainingIds = (task.attachmentIds || []).filter((fid) => !state.editTaskRemovedAttachmentIds.has(fid));

        try {
            if (IS_SERVER_MODE) {
                for (const browserFile of state.editTaskNewFiles) {
                    const savedFile = await apiUploadFile(
                        browserFile,
                        courseId,
                        task.id,
                        'Attached to: ' + title
                    );
                    state.files.push(savedFile);
                    remainingIds.push(savedFile.id);
                }

                const res = await apiRequest(`/api/assignments/${encodeURIComponent(task.id)}`, {
                    method: 'PUT',
                    json: {
                        title,
                        courseId,
                        dueDate: dueIso,
                        priority,
                        status,
                        notes,
                        attachmentIds: remainingIds
                    }
                });
                Object.assign(task, res.assignment);
                for (const fid of state.editTaskRemovedAttachmentIds) {
                    const f = getFileById(fid);
                    if (f) f.assignmentId = null;
                }
            } else if (IS_SUPABASE_MODE) {
                const sb = getSupabaseClient();
                const removedIds = Array.from(state.editTaskRemovedAttachmentIds);
                if (removedIds.length > 0) {
                    const { error: unlinkErr } = await sb
                        .from('files')
                        .update({ assignment_id: null })
                        .in('id', removedIds);
                    if (unlinkErr) throw new Error(unlinkErr.message);
                    for (const fid of removedIds) {
                        const f = getFileById(fid);
                        if (f) f.assignmentId = null;
                    }
                }
                for (const browserFile of state.editTaskNewFiles) {
                    const savedFile = await sbUploadFileRecord(
                        browserFile,
                        browserFile.name,
                        browserFile.type,
                        browserFile.size,
                        courseId,
                        task.id,
                        'Attached to: ' + title
                    );
                    state.files.push(savedFile);
                    remainingIds.push(savedFile.id);
                }
                const updatedAt = new Date().toISOString();
                const { error: updErr } = await sb
                    .from('assignments')
                    .update({
                        title,
                        course_id: courseId || null,
                        due_date: dueIso,
                        priority,
                        status,
                        notes,
                        attachment_ids: remainingIds,
                        updated_at: updatedAt
                    })
                    .eq('id', task.id);
                if (updErr) throw new Error(updErr.message);

                task.title = title;
                task.courseId = courseId;
                task.dueDate = dueIso;
                task.priority = priority;
                task.status = status;
                task.notes = notes;
                task.attachmentIds = remainingIds;
                task.updatedAt = updatedAt;
            } else {
                for (const fid of state.editTaskRemovedAttachmentIds) {
                    const fileRec = getFileById(fid);
                    if (fileRec) {
                        fileRec.assignmentId = null;
                        await dbPut('files', fileRec);
                    }
                }
                for (const browserFile of state.editTaskNewFiles) {
                    const fileRec = await readBrowserFileRecord(
                        browserFile,
                        courseId,
                        task.id,
                        'Attached to: ' + title
                    );
                    await dbPut('files', fileRec);
                    state.files.push(fileRec);
                    remainingIds.push(fileRec.id);
                }

                task.title = title;
                task.courseId = courseId;
                task.dueDate = dueIso;
                task.priority = priority;
                task.status = status;
                task.notes = notes;
                task.attachmentIds = remainingIds;
                task.updatedAt = new Date().toISOString();
                await dbPut('assignments', task);
            }

            closeModal('edit-task-modal');
            renderAll();
            showToast('Assignment updated!', 'success');
        } catch (err) {
            showToast('Failed to update assignment: ' + err.message, 'error');
        }
    }

    async function deleteFile(fileId) {
        if (!requireOwnerAction()) return;
        const fileRec = getFileById(fileId);
        if (!fileRec) return;
        if (!window.confirm(`Permanently delete "${fileRec.name}"?`)) return;

        try {
            if (IS_SERVER_MODE) {
                await apiRequest(`/api/files/${encodeURIComponent(fileId)}`, { method: 'DELETE' });
                state.assignments.forEach((a) => {
                    if (Array.isArray(a.attachmentIds)) {
                        a.attachmentIds = a.attachmentIds.filter((id) => id !== fileId);
                    }
                });
            } else if (IS_SUPABASE_MODE) {
                const sb = getSupabaseClient();
                const cfg = getMarbookConfig();
                for (const task of state.assignments) {
                    if ((task.attachmentIds || []).includes(fileId)) {
                        const nextIds = task.attachmentIds.filter((id) => id !== fileId);
                        const { error: updErr } = await sb
                            .from('assignments')
                            .update({ attachment_ids: nextIds, updated_at: new Date().toISOString() })
                            .eq('id', task.id);
                        if (updErr) throw new Error(updErr.message);
                        task.attachmentIds = nextIds;
                    }
                }
                if (fileRec.storagePath) {
                    await sb.storage.from(cfg.bucket).remove([fileRec.storagePath]);
                }
                const { error: delErr } = await sb.from('files').delete().eq('id', fileId);
                if (delErr) throw new Error(delErr.message);
            } else {
                for (const task of state.assignments) {
                    if ((task.attachmentIds || []).includes(fileId)) {
                        task.attachmentIds = task.attachmentIds.filter((id) => id !== fileId);
                        await dbPut('assignments', task);
                    }
                }
                await dbDelete('files', fileId);
            }

            state.files = state.files.filter((f) => f.id !== fileId);
            renderAll();
            showToast('File deleted', 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    function openEditFileModal(fileId) {
        if (!requireOwnerAction()) return;
        const fileRec = getFileById(fileId);
        if (!fileRec) return;
        document.getElementById('edit-file-id').value = fileRec.id;
        document.getElementById('edit-file-name').value = fileRec.name;
        populateCourseSelect(document.getElementById('edit-file-course'), fileRec.courseId || '', true);
        document.getElementById('edit-file-description').value = fileRec.description || '';
        openModal('edit-file-modal');
    }

    async function handleSaveEditFile(event) {
        event.preventDefault();
        if (!requireOwnerAction()) return;

        const fileId = document.getElementById('edit-file-id').value;
        const fileRec = getFileById(fileId);
        if (!fileRec) return;

        const name = document.getElementById('edit-file-name').value.trim();
        if (!name) return;

        const courseId = document.getElementById('edit-file-course').value;
        const description = document.getElementById('edit-file-description').value.trim();

        try {
            if (IS_SERVER_MODE) {
                const res = await apiRequest(`/api/files/${encodeURIComponent(fileId)}`, {
                    method: 'PUT',
                    json: { name, courseId, description }
                });
                Object.assign(fileRec, res.file);
            } else if (IS_SUPABASE_MODE) {
                const { error } = await getSupabaseClient()
                    .from('files')
                    .update({
                        name,
                        course_id: courseId || null,
                        description
                    })
                    .eq('id', fileId);
                if (error) throw new Error(error.message);
                fileRec.name = name;
                fileRec.courseId = courseId;
                fileRec.description = description;
            } else {
                fileRec.name = name;
                fileRec.courseId = courseId;
                fileRec.description = description;
                await dbPut('files', fileRec);
            }

            closeModal('edit-file-modal');
            renderAll();
            showToast('File details updated!', 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    async function downloadFile(fileId) {
        const fileRec = getFileById(fileId);
        if (!fileRec) return;
        try {
            const blob = await fetchFileBlob(fileRec, true);
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = fileRec.name || 'download';
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (err) {
            showToast('Download failed: ' + err.message, 'error');
        }
    }

    async function previewFile(fileId) {
        const fileRec = getFileById(fileId);
        if (!fileRec) return;

        if (state.activePreviewUrl) {
            URL.revokeObjectURL(state.activePreviewUrl);
            state.activePreviewUrl = null;
        }

        state.activePreviewFileId = fileId;
        document.getElementById('preview-modal-title').textContent = fileRec.name;
        const course = getCourseById(fileRec.courseId);
        document.getElementById('preview-modal-meta').textContent =
            `${formatBytes(fileRec.size)} · ${fileRec.type || 'Unknown type'}` +
            (course ? ` · ${course.name}` : '');

        const previewBody = document.getElementById('preview-body');
        previewBody.innerHTML = '<p class="muted-sm">Loading preview...</p>';
        openModal('preview-modal');

        try {
            const blob = await fetchFileBlob(fileRec, false);
            previewBody.innerHTML = '';
            const category = getFileCategory(fileRec);
            const ext = getExtension(fileRec.name);

            if (category === 'image') {
                const url = URL.createObjectURL(blob);
                state.activePreviewUrl = url;
                const img = document.createElement('img');
                img.src = url;
                img.alt = fileRec.name;
                previewBody.appendChild(img);
            } else if (ext === 'pdf' || fileRec.type === 'application/pdf') {
                const url = URL.createObjectURL(blob);
                state.activePreviewUrl = url;
                const iframe = document.createElement('iframe');
                iframe.src = url;
                iframe.title = fileRec.name;
                previewBody.appendChild(iframe);
            } else if (category === 'code') {
                const text = await blob.text();
                const pre = document.createElement('pre');
                pre.className = 'preview-code';
                pre.textContent = text.slice(0, 250000);
                previewBody.appendChild(pre);
            } else if (String(fileRec.type || '').startsWith('audio/')) {
                const url = URL.createObjectURL(blob);
                state.activePreviewUrl = url;
                const audio = document.createElement('audio');
                audio.controls = true;
                audio.src = url;
                previewBody.appendChild(audio);
            } else if (String(fileRec.type || '').startsWith('video/')) {
                const url = URL.createObjectURL(blob);
                state.activePreviewUrl = url;
                const video = document.createElement('video');
                video.controls = true;
                video.style.maxWidth = '100%';
                video.style.maxHeight = '64vh';
                video.src = url;
                previewBody.appendChild(video);
            } else {
                previewBody.innerHTML = `
                    <div class="preview-fallback">
                        <p><strong>${escapeHtml(fileRec.name)}</strong></p>
                        <p class="muted-sm">Inline preview is not available for this file format (${escapeHtml(ext.toUpperCase() || 'binary')}). Click Download below to open it on your computer.</p>
                    </div>
                `;
            }
        } catch (err) {
            previewBody.innerHTML = `<div class="preview-fallback"><p class="muted-sm">${escapeHtml(err.message)}</p></div>`;
        }
    }

    // Course CRUD (Owner only)
    function openCourseModal(courseId) {
        if (!requireOwnerAction()) return;
        const course = courseId ? getCourseById(courseId) : null;
        document.getElementById('course-modal-heading').textContent = course ? 'Edit Course' : 'Add Course';
        document.getElementById('course-id').value = course ? course.id : '';
        document.getElementById('course-name').value = course ? course.name : '';
        document.getElementById('course-code').value = course ? course.code || '' : '';
        document.getElementById('course-color').value = course ? course.color || '#1a77f1' : '#1a77f1';
        openModal('course-modal');
    }

    async function handleSaveCourse(event) {
        event.preventDefault();
        if (!requireOwnerAction()) return;

        const id = document.getElementById('course-id').value;
        const name = document.getElementById('course-name').value.trim();
        const code = document.getElementById('course-code').value.trim();
        const color = document.getElementById('course-color').value || '#1a77f1';
        if (!name) return;

        try {
            if (IS_SERVER_MODE) {
                if (id) {
                    const res = await apiRequest(`/api/courses/${encodeURIComponent(id)}`, {
                        method: 'PUT',
                        json: { name, code, color }
                    });
                    const existing = getCourseById(id);
                    if (existing) Object.assign(existing, res.course);
                } else {
                    const res = await apiRequest('/api/courses', {
                        method: 'POST',
                        json: { name, code, color }
                    });
                    state.courses.push(res.course);
                }
            } else if (IS_SUPABASE_MODE) {
                const sb = getSupabaseClient();
                if (id) {
                    const { error } = await sb
                        .from('courses')
                        .update({ name, code, color })
                        .eq('id', id);
                    if (error) throw new Error(error.message);
                    const existing = getCourseById(id);
                    if (existing) {
                        existing.name = name;
                        existing.code = code;
                        existing.color = color;
                    }
                } else {
                    const course = {
                        id: generateId('course'),
                        name,
                        code,
                        color,
                        createdAt: new Date().toISOString()
                    };
                    const { error } = await sb.from('courses').insert(sbCourseToRow(course));
                    if (error) throw new Error(error.message);
                    state.courses.push(course);
                }
            } else {
                if (id) {
                    const existing = getCourseById(id);
                    if (existing) {
                        existing.name = name;
                        existing.code = code;
                        existing.color = color;
                        await dbPut('courses', existing);
                    }
                } else {
                    const course = {
                        id: generateId('course'),
                        name,
                        code,
                        color,
                        createdAt: new Date().toISOString()
                    };
                    await dbPut('courses', course);
                    state.courses.push(course);
                }
            }

            closeModal('course-modal');
            renderAll();
            showToast('Course saved!', 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    async function deleteCourse(courseId) {
        if (!requireOwnerAction()) return;
        const course = getCourseById(courseId);
        if (!course) return;
        if (!window.confirm(`Delete course "${course.name}"? Assignments and files in this course will be kept as General.`)) {
            return;
        }

        try {
            if (IS_SERVER_MODE) {
                await apiRequest(`/api/courses/${encodeURIComponent(courseId)}`, { method: 'DELETE' });
                state.assignments.forEach((a) => {
                    if (a.courseId === courseId) a.courseId = '';
                });
                state.files.forEach((f) => {
                    if (f.courseId === courseId) f.courseId = '';
                });
            } else if (IS_SUPABASE_MODE) {
                const sb = getSupabaseClient();
                const { error: tErr } = await sb
                    .from('assignments')
                    .update({ course_id: null })
                    .eq('course_id', courseId);
                if (tErr) throw new Error(tErr.message);
                const { error: fErr } = await sb
                    .from('files')
                    .update({ course_id: null })
                    .eq('course_id', courseId);
                if (fErr) throw new Error(fErr.message);
                const { error: cErr } = await sb.from('courses').delete().eq('id', courseId);
                if (cErr) throw new Error(cErr.message);
                state.assignments.forEach((a) => {
                    if (a.courseId === courseId) a.courseId = '';
                });
                state.files.forEach((f) => {
                    if (f.courseId === courseId) f.courseId = '';
                });
            } else {
                for (const a of state.assignments) {
                    if (a.courseId === courseId) {
                        a.courseId = '';
                        await dbPut('assignments', a);
                    }
                }
                for (const f of state.files) {
                    if (f.courseId === courseId) {
                        f.courseId = '';
                        await dbPut('files', f);
                    }
                }
                await dbDelete('courses', courseId);
            }

            state.courses = state.courses.filter((c) => c.id !== courseId);
            if (state.selectedCourseId === courseId) {
                state.selectedCourseId = 'all';
            }
            renderAll();
            showToast('Course removed', 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    // =====================================================
    // Backup, Restore & Sample Data (Owner Only)
    // =====================================================

    async function exportBackupJson() {
        if (!requireOwnerAction()) return;
        try {
            let payload;
            if (IS_SERVER_MODE) {
                payload = await apiRequest('/api/backup/export');
            } else if (IS_SUPABASE_MODE) {
                const serializedFiles = [];
                for (const f of state.files) {
                    let dataBase64 = '';
                    try {
                        const blob = await fetchFileBlob(f, false);
                        dataBase64 = arrayBufferToBase64(await blob.arrayBuffer());
                    } catch (err) {
                        // skip unreadable blob
                    }
                    serializedFiles.push({
                        id: f.id,
                        name: f.name,
                        type: f.type,
                        size: f.size,
                        courseId: f.courseId || '',
                        assignmentId: f.assignmentId || null,
                        description: f.description || '',
                        dataBase64,
                        createdAt: f.createdAt
                    });
                }
                payload = {
                    app: 'Marbook',
                    version: 2,
                    exportedAt: new Date().toISOString(),
                    courses: state.courses,
                    assignments: state.assignments,
                    files: serializedFiles,
                    studyNotes: state.notes
                };
            } else {
                const serializedFiles = state.files.map((f) => {
                    let dataBase64 = '';
                    if (f.data instanceof ArrayBuffer) {
                        dataBase64 = arrayBufferToBase64(f.data);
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

                payload = {
                    app: 'Marbook',
                    version: 2,
                    exportedAt: new Date().toISOString(),
                    courses: state.courses,
                    assignments: state.assignments,
                    files: serializedFiles,
                    studyNotes: state.notes
                };
            }

            const jsonStr = JSON.stringify(payload, null, 2);
            const blob = new Blob([jsonStr], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `marbook-backup-${new Date().toISOString().slice(0, 10)}.json`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            showToast('Backup exported!', 'success');
        } catch (err) {
            console.error(err);
            showToast('Backup export failed: ' + err.message, 'error');
        }
    }

    async function importBackupFile(file) {
        if (!requireOwnerAction() || !file) return;
        try {
            const text = await file.text();
            const payload = JSON.parse(text);
            if (!payload || !Array.isArray(payload.courses) || !Array.isArray(payload.assignments) || !Array.isArray(payload.files)) {
                throw new Error('Invalid Marbook backup file.');
            }

            const mode = document.getElementById('import-mode').value;

            if (IS_SERVER_MODE) {
                await apiRequest('/api/backup/import', {
                    method: 'POST',
                    json: { mode, payload }
                });
            } else if (IS_SUPABASE_MODE) {
                const sb = getSupabaseClient();
                const cfg = getMarbookConfig();
                if (mode === 'replace') {
                    const storagePaths = state.files.map((f) => f.storagePath).filter(Boolean);
                    if (storagePaths.length) {
                        await sb.storage.from(cfg.bucket).remove(storagePaths);
                    }
                    await sb.from('files').delete().neq('id', '');
                    await sb.from('assignments').delete().neq('id', '');
                    await sb.from('courses').delete().neq('id', '');
                }
                if (payload.courses.length) {
                    const cRows = payload.courses.filter((c) => c && c.id).map(sbCourseToRow);
                    if (cRows.length) {
                        const { error } = await sb.from('courses').upsert(cRows, { onConflict: 'id' });
                        if (error) throw new Error(error.message);
                    }
                }
                if (payload.assignments.length) {
                    const aRows = payload.assignments.filter((a) => a && a.id).map((a) => sbTaskToRow({ ...a, attachmentIds: [] }));
                    if (aRows.length) {
                        const { error } = await sb.from('assignments').upsert(aRows, { onConflict: 'id' });
                        if (error) throw new Error(error.message);
                    }
                }
                for (const f of payload.files) {
                    if (!f || !f.id) continue;
                    const buffer = f.dataBase64 ? base64ToArrayBuffer(f.dataBase64) : new ArrayBuffer(0);
                    const blob = new Blob([buffer], { type: f.type || guessMimeType(f.name) });
                    await sb.from('files').delete().eq('id', f.id);
                    await sbUploadFileRecord(
                        blob,
                        f.name,
                        f.type || guessMimeType(f.name),
                        buffer.byteLength,
                        f.courseId || '',
                        f.assignmentId || null,
                        f.description || '',
                        f.id
                    );
                }
                for (const a of payload.assignments) {
                    if (a && a.id && Array.isArray(a.attachmentIds) && a.attachmentIds.length) {
                        await sb.from('assignments').update({ attachment_ids: a.attachmentIds }).eq('id', a.id);
                    }
                }
                for (const n of Array.isArray(payload.studyNotes) ? payload.studyNotes : []) {
                    if (n && n.id) await sbSaveStudyNote(n);
                }
                localStorage.setItem(INIT_KEY, '1');
            } else {
                if (mode === 'replace') {
                    await Promise.all([dbClear('courses'), dbClear('assignments'), dbClear('files'), dbClear('notes')]);
                    state.courses = [];
                    state.assignments = [];
                    state.files = [];
                    state.notes = [];
                }

                for (const c of payload.courses) {
                    if (c && c.id) await dbPut('courses', c);
                }
                for (const a of payload.assignments) {
                    if (a && a.id) await dbPut('assignments', a);
                }
                for (const n of Array.isArray(payload.studyNotes) ? payload.studyNotes : []) {
                    if (n && n.id) await dbPut('notes', n);
                }
                for (const f of payload.files) {
                    if (!f || !f.id) continue;
                    const buffer = f.dataBase64 ? base64ToArrayBuffer(f.dataBase64) : new ArrayBuffer(0);
                    const rec = {
                        id: f.id,
                        name: f.name,
                        type: f.type || guessMimeType(f.name),
                        size: f.size || buffer.byteLength,
                        courseId: f.courseId || '',
                        assignmentId: f.assignmentId || null,
                        description: f.description || '',
                        data: buffer,
                        createdAt: f.createdAt || new Date().toISOString()
                    };
                    await dbPut('files', rec);
                }
                localStorage.setItem(INIT_KEY, '1');
            }

            await loadDataFromStore();
            renderAll();
            closeModal('backup-modal');
            showToast('Backup restored successfully!', 'success');
        } catch (err) {
            console.error(err);
            showToast('Failed to import backup: ' + err.message, 'error');
        }
    }

    async function loadSampleData() {
        if (!requireOwnerAction()) return;
        try {
            if (IS_SERVER_MODE) {
                await apiRequest('/api/demo', { method: 'POST' });
                await loadDataFromStore();
            } else if (IS_SUPABASE_MODE) {
                const sb = getSupabaseClient();
                if (state.courses.length === 0) {
                    const now = new Date().toISOString();
                    const seedRows = DEFAULT_COURSES.map((c) => sbCourseToRow({ ...c, createdAt: now }));
                    await sb.from('courses').upsert(seedRows, { onConflict: 'id' });
                    state.courses = seedRows.map(sbCourseFromRow);
                }

                const webCourse = state.courses.find((c) => c.id === 'course-web') || state.courses[0];
                const algoCourse = state.courses.find((c) => c.id === 'course-algo') || state.courses[0];
                const nowMs = Date.now();
                const taskId1 = generateId('task');

                const sampleTask1 = {
                    id: taskId1,
                    title: 'Lab 2: Responsive CSS Layout',
                    courseId: webCourse ? webCourse.id : '',
                    dueDate: new Date(nowMs + 2 * 24 * 3600 * 1000).toISOString(),
                    priority: 'high',
                    status: 'in-progress',
                    notes: 'Finish responsive media queries and test mobile card width.',
                    attachmentIds: [],
                    createdAt: new Date(nowMs - 3600 * 1000).toISOString(),
                    updatedAt: new Date(nowMs - 3600 * 1000).toISOString()
                };
                const { error: tErr } = await sb.from('assignments').insert(sbTaskToRow(sampleTask1));
                if (tErr) throw new Error(tErr.message);

                const f1Text =
                    '# Flexbox & Grid Notes\n\n' +
                    '- display: flex aligns children along the main axis.\n' +
                    '- @media (max-width: 800px) switches to column layout.\n' +
                    '- Keep cards rounded with subtle box-shadow.\n';
                const f1Blob = new Blob([f1Text], { type: 'text/markdown' });
                const f1Rec = await sbUploadFileRecord(
                    f1Blob,
                    'flexbox-notes.md',
                    'text/markdown',
                    f1Blob.size,
                    webCourse ? webCourse.id : '',
                    taskId1,
                    'Attached to: Lab 2: Responsive CSS Layout'
                );

                await sb.from('assignments').update({ attachment_ids: [f1Rec.id] }).eq('id', taskId1);

                const f2Text =
                    'Quick Sort Complexity Summary:\n' +
                    '- Average: O(n log n)\n' +
                    '- Worst: O(n^2)\n' +
                    '- Space: O(log n) auxiliary stack\n';
                const f2Blob = new Blob([f2Text], { type: 'text/plain' });
                await sbUploadFileRecord(
                    f2Blob,
                    'quicksort-summary.txt',
                    'text/plain',
                    f2Blob.size,
                    algoCourse ? algoCourse.id : '',
                    null,
                    'Week 4 Algorithm Cheat Sheet'
                );

                localStorage.setItem(INIT_KEY, '1');
                await loadDataFromStore();
            } else {
                if (state.courses.length === 0) {
                    const now = new Date().toISOString();
                    for (const c of DEFAULT_COURSES) {
                        const obj = { ...c, createdAt: now };
                        await dbPut('courses', obj);
                        state.courses.push(obj);
                    }
                }

                const webCourse = state.courses.find((c) => c.id === 'course-web') || state.courses[0];
                const algoCourse = state.courses.find((c) => c.id === 'course-algo') || state.courses[0];
                const nowMs = Date.now();

                const sampleFile1Text =
                    '# Flexbox & Grid Notes\n\n' +
                    '- display: flex aligns children along the main axis.\n' +
                    '- @media (max-width: 800px) switches to column layout.\n' +
                    '- Keep cards rounded with subtle box-shadow.\n';
                const sampleBuffer1 = new TextEncoder().encode(sampleFile1Text).buffer;
                const taskId1 = generateId('task');
                const fileId1 = generateId('file');

                const sampleFile1 = {
                    id: fileId1,
                    name: 'flexbox-notes.md',
                    type: 'text/markdown',
                    size: sampleBuffer1.byteLength,
                    courseId: webCourse ? webCourse.id : '',
                    assignmentId: taskId1,
                    description: 'Attached to: Lab 2: Responsive CSS Layout',
                    data: sampleBuffer1,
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

                const sampleFile2Text =
                    'Quick Sort Complexity Summary:\n' +
                    '- Average: O(n log n)\n' +
                    '- Worst: O(n^2)\n' +
                    '- Space: O(log n) auxiliary stack\n';
                const sampleBuffer2 = new TextEncoder().encode(sampleFile2Text).buffer;
                const fileId2 = generateId('file');
                const sampleFile2 = {
                    id: fileId2,
                    name: 'quicksort-summary.txt',
                    type: 'text/plain',
                    size: sampleBuffer2.byteLength,
                    courseId: algoCourse ? algoCourse.id : '',
                    assignmentId: null,
                    description: 'Week 4 Algorithm Cheat Sheet',
                    data: sampleBuffer2,
                    createdAt: new Date(nowMs - 1800 * 1000).toISOString()
                };

                await dbPut('files', sampleFile1);
                await dbPut('files', sampleFile2);
                await dbPut('assignments', sampleTask1);

                state.files.push(sampleFile1, sampleFile2);
                state.assignments.push(sampleTask1);
                localStorage.setItem(INIT_KEY, '1');
            }

            closeModal('backup-modal');
            renderAll();
            showToast('Sample course data loaded!', 'success');
        } catch (err) {
            console.error(err);
            showToast('Could not load sample data: ' + err.message, 'error');
        }
    }

    async function clearAllData() {
        if (!requireOwnerAction()) return;
        if (!window.confirm('Clear ALL courses, assignments, and saved files? This cannot be undone.')) {
            return;
        }
        try {
            if (IS_SERVER_MODE) {
                await apiRequest('/api/clear', { method: 'POST' });
            } else if (IS_SUPABASE_MODE) {
                const sb = getSupabaseClient();
                const cfg = getMarbookConfig();
                const storagePaths = state.files.map((f) => f.storagePath).filter(Boolean);
                if (storagePaths.length) {
                    await sb.storage.from(cfg.bucket).remove(storagePaths);
                }
                const { error: fErr } = await sb.from('files').delete().neq('id', '');
                if (fErr) throw new Error(fErr.message);
                const { error: tErr } = await sb.from('assignments').delete().neq('id', '');
                if (tErr) throw new Error(tErr.message);
                const { error: cErr } = await sb.from('courses').delete().neq('id', '');
                if (cErr) throw new Error(cErr.message);
                const notePaths = (state.notes || []).map((n) => `${STUDY_NOTES_FOLDER}/${n.id}.json`);
                if (notePaths.length) {
                    await sb.storage.from(cfg.bucket).remove(notePaths).catch(() => {});
                }
                localStorage.setItem(INIT_KEY, '1');
            } else {
                await Promise.all([dbClear('courses'), dbClear('assignments'), dbClear('files'), dbClear('notes')]);
                localStorage.setItem(INIT_KEY, '1');
            }

            state.courses = [];
            state.assignments = [];
            state.files = [];
            state.notes = [];
            state.selectedCourseId = 'all';
            state.selectedStatus = 'all';
            closeModal('backup-modal');
            renderAll();
            showToast('All stored data cleared.', 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    // =====================================================
    // Event Wiring
    // =====================================================

    function addFilesToQueue(fileList, targetArray) {
        if (!fileList || !fileList.length) return;
        Array.from(fileList).forEach((f) => {
            targetArray.push(f);
        });
    }

    function wireEvents() {
        // Initial Login Form
        document.getElementById('login-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const usernameInput = document.getElementById('login-username');
            const passwordInput = document.getElementById('login-password');
            const errorEl = document.getElementById('login-error');
            const username = usernameInput.value.trim();
            const password = passwordInput.value;

            if (!username) {
                errorEl.textContent = 'Please enter a username.';
                errorEl.classList.remove('hidden');
                usernameInput.focus();
                return;
            }

            errorEl.classList.add('hidden');

            try {
                await ensureBackendDetected();

                if (IS_SERVER_MODE) {
                    const res = await apiRequest('/api/auth/login', {
                        method: 'POST',
                        json: { username, password }
                    });
                    state.diskInfo = res.disk || null;
                    await enterWorkspace(res.user, res.token);
                    return;
                }

                if (IS_SUPABASE_MODE) {
                    const sb = getSupabaseClient();
                    const cfg = getMarbookConfig();
                    if (isOwnerLoginInput(username)) {
                        if (!password) {
                            errorEl.textContent = 'Please enter your owner password.';
                            errorEl.classList.remove('hidden');
                            passwordInput.focus();
                            return;
                        }
                        const { data, error } = await sb.auth.signInWithPassword({
                            email: cfg.ownerEmail,
                            password
                        });
                        if (error || !data || !data.user || data.user.id !== cfg.ownerUid) {
                            if (data && data.user && data.user.id !== cfg.ownerUid) {
                                await sb.auth.signOut().catch(() => {});
                            }
                            recordLocalActivity('login_failed', {
                                username: cfg.ownerUsername || OWNER_USERNAME,
                                role: 'owner',
                                detail: 'Failed Supabase owner login attempt'
                            });
                            errorEl.textContent = (error && error.message) || 'Invalid credentials for owner account.';
                            errorEl.classList.remove('hidden');
                            passwordInput.focus();
                            return;
                        }
                        const profiles = loadStoredProfiles();
                        const existing = profiles[OWNER_USERNAME];
                        const ownerProfile = {
                            username: cfg.ownerUsername || OWNER_USERNAME,
                            displayName: (existing && existing.displayName) || 'Amar',
                            bio: (existing && existing.bio) || 'Course Database & Exercises',
                            role: 'owner'
                        };
                        recordLocalActivity('login', {
                            username: ownerProfile.username,
                            displayName: ownerProfile.displayName,
                            role: 'owner',
                            detail: 'Owner logged in via Supabase Auth'
                        });
                        await enterWorkspace(ownerProfile, null);
                    } else {
                        await sb.auth.signOut().catch(() => {});
                        const profiles = loadStoredProfiles();
                        const existing = profiles[username.toLowerCase()];
                        const viewerProfile = {
                            username,
                            displayName: (existing && existing.displayName) || username,
                            bio: 'Viewer (Read-Only)',
                            role: 'viewer'
                        };
                        recordLocalActivity('login', {
                            username: viewerProfile.username,
                            displayName: viewerProfile.displayName,
                            role: 'viewer',
                            detail: 'Viewer logged in (Supabase read-only)'
                        });
                        await enterWorkspace(viewerProfile, null);
                    }
                    return;
                }

                // Local browser fallback auth
                if (username.toLowerCase() === OWNER_USERNAME) {
                    const enteredHash = await sha256Hex(password);
                    if (enteredHash !== OWNER_PASS_SHA256) {
                        recordLocalActivity('login_failed', {
                            username: OWNER_USERNAME,
                            role: 'owner',
                            detail: 'Incorrect password attempt for owner account'
                        });
                        errorEl.textContent = 'Incorrect password for owner account "amar".';
                        errorEl.classList.remove('hidden');
                        passwordInput.focus();
                        return;
                    }
                    const profiles = loadStoredProfiles();
                    const existing = profiles[OWNER_USERNAME];
                    const ownerProfile = {
                        username: OWNER_USERNAME,
                        displayName: (existing && existing.displayName) || 'Amar',
                        bio: (existing && existing.bio) || 'Course Database & Exercises',
                        role: 'owner'
                    };
                    recordLocalActivity('login', {
                        username: ownerProfile.username,
                        displayName: ownerProfile.displayName,
                        role: 'owner',
                        detail: 'Owner logged in (browser mode)'
                    });
                    await enterWorkspace(ownerProfile, null);
                } else {
                    const profiles = loadStoredProfiles();
                    const existing = profiles[username.toLowerCase()];
                    const viewerProfile = {
                        username,
                        displayName: (existing && existing.displayName) || username,
                        bio: 'Viewer (Read-Only)',
                        role: 'viewer'
                    };
                    recordLocalActivity('login', {
                        username: viewerProfile.username,
                        displayName: viewerProfile.displayName,
                        role: 'viewer',
                        detail: 'Viewer logged in (browser mode)'
                    });
                    await enterWorkspace(viewerProfile, null);
                }
            } catch (err) {
                errorEl.textContent = err.message;
                errorEl.classList.remove('hidden');
            }
        });

        // Open Sign Up Modal
        document.getElementById('open-signup-link').addEventListener('click', (e) => {
            e.preventDefault();
            document.getElementById('signup-error').classList.add('hidden');
            openModal('signup-modal');
            document.getElementById('signup-username').focus();
        });

        // Sign Up Form (viewer-only accounts)
        document.getElementById('signup-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const errorEl = document.getElementById('signup-error');
            const username = document.getElementById('signup-username').value.trim();
            if (!username) return;

            if (isOwnerLoginInput(username)) {
                errorEl.textContent = 'Username "amar" is reserved for the owner. Please use another username for viewer access.';
                errorEl.classList.remove('hidden');
                return;
            }
            errorEl.classList.add('hidden');

            const displayName = document.getElementById('signup-display').value.trim() || username;
            const bio = document.getElementById('signup-bio').value.trim() || 'Viewer (Read-Only)';

            try {
                await ensureBackendDetected();

                if (IS_SERVER_MODE) {
                    const res = await apiRequest('/api/auth/signup', {
                        method: 'POST',
                        json: { username, displayName, bio }
                    });
                    state.diskInfo = res.disk || null;
                    closeModal('signup-modal');
                    e.target.reset();
                    await enterWorkspace(res.user, res.token);
                } else {
                    if (IS_SUPABASE_MODE && getSupabaseClient()) {
                        await getSupabaseClient().auth.signOut().catch(() => {});
                    }
                    const profile = { username, displayName, bio, role: 'viewer' };
                    recordLocalActivity('signup', {
                        username: profile.username,
                        displayName: profile.displayName,
                        role: 'viewer',
                        detail: IS_SUPABASE_MODE ? 'New viewer signed up (Supabase read-only)' : 'New viewer signed up (browser mode)'
                    });
                    closeModal('signup-modal');
                    e.target.reset();
                    await enterWorkspace(profile, null);
                }
                showToast(`Welcome, ${displayName} (Read-Only Viewer)!`, 'success');
            } catch (err) {
                errorEl.textContent = err.message;
                errorEl.classList.remove('hidden');
            }
        });

        // Navbar tabs & actions
        document.getElementById('nav-brand-btn').addEventListener('click', () => {
            state.activeTab = 'feed';
            renderMainContent();
            renderComposerState();
        });

        document.querySelectorAll('.nav-tab').forEach((tab) => {
            tab.addEventListener('click', async () => {
                if (tab.dataset.tab === 'logs' && !isOwner()) return;
                state.activeTab = tab.dataset.tab;
                if (state.activeTab === 'files') {
                    state.composerMode = 'file';
                } else if (state.activeTab === 'assignments') {
                    state.composerMode = 'assignment';
                } else if (state.activeTab === 'notes') {
                    state.composerMode = 'note';
                } else if (state.activeTab === 'logs') {
                    await loadLogsFromStore();
                    renderRolePermissionsUI();
                }
                renderComposerState();
                renderMainContent();
            });
        });

        document.getElementById('global-search').addEventListener('input', (e) => {
            state.searchQuery = e.target.value.trim();
            renderMainContent();
        });

        document.getElementById('btn-logout').addEventListener('click', exitWorkspace);
        document.getElementById('btn-backup').addEventListener('click', () => {
            if (requireOwnerAction()) openModal('backup-modal');
        });

        document.getElementById('btn-profile').addEventListener('click', () => {
            if (!state.session || !isOwner()) return;
            const usernameEl = document.getElementById('profile-username');
            usernameEl.value = state.session.username;
            usernameEl.readOnly = true;
            document.getElementById('profile-display').value = state.session.displayName || state.session.username;
            document.getElementById('profile-bio').value = state.session.bio || '';
            openModal('profile-modal');
        });

        document.getElementById('profile-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!requireOwnerAction()) return;
            const displayName = document.getElementById('profile-display').value.trim() || 'Amar';
            const bio = document.getElementById('profile-bio').value.trim() || 'Course Database & Exercises';

            try {
                await ensureBackendDetected();

                if (IS_SERVER_MODE) {
                    const res = await apiRequest('/api/profile', {
                        method: 'PUT',
                        json: { displayName, bio }
                    });
                    setSession(res.user);
                } else {
                    const updated = { username: OWNER_USERNAME, displayName, bio, role: 'owner' };
                    setSession(updated);
                    saveStoredProfile(updated);
                }
                renderProfileUI();
                closeModal('profile-modal');
                showToast('Profile updated!', 'success');
            } catch (err) {
                showToast(err.message, 'error');
            }
        });

        // Sidebar filters
        document.getElementById('sidebar-courses').addEventListener('click', (e) => {
            const btn = e.target.closest('[data-course-filter]');
            if (!btn) return;
            state.selectedCourseId = btn.dataset.courseFilter;
            if (state.activeTab === 'courses') state.activeTab = 'feed';
            renderSidebar();
            renderComposerState();
            renderMainContent();
        });

        document.getElementById('sidebar-status-filters').addEventListener('click', (e) => {
            const btn = e.target.closest('[data-status]');
            if (!btn) return;
            state.selectedStatus = btn.dataset.status;
            if (state.activeTab === 'files' || state.activeTab === 'courses') {
                state.activeTab = 'assignments';
            }
            renderSidebar();
            renderComposerState();
            renderMainContent();
        });

        document.getElementById('btn-add-course-sidebar').addEventListener('click', () => openCourseModal(null));

        // Composer tabs & forms
        document.querySelectorAll('.composer-tab').forEach((tab) => {
            tab.addEventListener('click', () => {
                state.composerMode = tab.dataset.composer;
                renderComposerState();
            });
        });

        document.getElementById('assignment-composer-form').addEventListener('submit', handleCreateAssignment);
        document.getElementById('file-composer-form').addEventListener('submit', handleUploadStandaloneFiles);
        const noteComposerForm = document.getElementById('note-composer-form');
        if (noteComposerForm) noteComposerForm.addEventListener('submit', handleCreateStudyNote);

        // Task pending file attachments
        document.getElementById('task-files-input').addEventListener('change', (e) => {
            if (!requireOwnerAction()) {
                e.target.value = '';
                return;
            }
            addFilesToQueue(e.target.files, state.pendingTaskFiles);
            e.target.value = '';
            renderComposerState();
        });

        // Standalone file picker & drag-and-drop
        const dropzone = document.getElementById('file-dropzone');
        const standaloneInput = document.getElementById('standalone-file-input');

        dropzone.addEventListener('click', () => {
            if (requireOwnerAction()) standaloneInput.click();
        });
        dropzone.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (requireOwnerAction()) standaloneInput.click();
            }
        });
        dropzone.addEventListener('dragover', (e) => {
            e.preventDefault();
            if (isOwner()) dropzone.classList.add('drag-over');
        });
        dropzone.addEventListener('dragleave', () => {
            dropzone.classList.remove('drag-over');
        });
        dropzone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropzone.classList.remove('drag-over');
            if (!requireOwnerAction()) return;
            addFilesToQueue(e.dataTransfer.files, state.pendingStandaloneFiles);
            renderComposerState();
        });

        standaloneInput.addEventListener('change', (e) => {
            if (!requireOwnerAction()) {
                e.target.value = '';
                return;
            }
            addFilesToQueue(e.target.files, state.pendingStandaloneFiles);
            e.target.value = '';
            renderComposerState();
        });

        // Remove pending files chips
        document.getElementById('composer-card').addEventListener('click', (e) => {
            const btn = e.target.closest('[data-remove-pending]');
            if (!btn) return;
            const kind = btn.dataset.removePending;
            const index = Number(btn.dataset.index);
            if (kind === 'task') {
                state.pendingTaskFiles.splice(index, 1);
            } else {
                state.pendingStandaloneFiles.splice(index, 1);
            }
            renderComposerState();
        });

        // Toolbar filters & sort
        document.getElementById('sort-select').addEventListener('change', (e) => {
            state.sortBy = e.target.value;
            renderMainContent();
        });

        document.getElementById('file-type-filter').addEventListener('change', (e) => {
            state.fileTypeFilter = e.target.value;
            renderMainContent();
        });

        document.getElementById('log-type-filter').addEventListener('change', (e) => {
            state.logTypeFilter = e.target.value;
            renderMainContent();
        });

        document.getElementById('btn-clear-filters').addEventListener('click', () => {
            state.selectedCourseId = 'all';
            state.selectedStatus = 'all';
            state.fileTypeFilter = 'all';
            state.searchQuery = '';
            document.getElementById('global-search').value = '';
            document.getElementById('file-type-filter').value = 'all';
            renderSidebar();
            renderMainContent();
        });

        // Delegated actions inside main feed list
        const listEl = document.getElementById('main-content-list');
        listEl.addEventListener('click', (e) => {
            const target = e.target.closest('button');
            if (!target) return;

            if (target.dataset.toggleTask) {
                const task = state.assignments.find((a) => a.id === target.dataset.toggleTask);
                if (task) {
                    const nextStatus = task.status === 'completed' ? 'todo' : 'completed';
                    updateAssignmentStatus(task.id, nextStatus);
                }
            } else if (target.dataset.editTask) {
                openEditAssignmentModal(target.dataset.editTask);
            } else if (target.dataset.deleteTask) {
                deleteAssignment(target.dataset.deleteTask);
            } else if (target.dataset.previewFile) {
                previewFile(target.dataset.previewFile);
            } else if (target.dataset.downloadFile) {
                downloadFile(target.dataset.downloadFile);
            } else if (target.dataset.editFile) {
                openEditFileModal(target.dataset.editFile);
            } else if (target.dataset.deleteFile) {
                deleteFile(target.dataset.deleteFile);
            } else if (target.dataset.editCourse) {
                openCourseModal(target.dataset.editCourse);
            } else if (target.dataset.deleteCourse) {
                deleteCourse(target.dataset.deleteCourse);
            } else if (target.dataset.editNote) {
                openEditStudyNoteModal(target.dataset.editNote);
            } else if (target.dataset.deleteNote) {
                deleteStudyNote(target.dataset.deleteNote);
            } else if (target.dataset.pinNote) {
                togglePinStudyNote(target.dataset.pinNote);
            } else if (target.dataset.copyNote) {
                copyStudyNote(target.dataset.copyNote);
            } else if (target.dataset.openCourse) {
                state.selectedCourseId = target.dataset.openCourse;
                state.activeTab = 'feed';
                renderSidebar();
                renderComposerState();
                renderMainContent();
            } else if (target.dataset.action === 'new-course') {
                openCourseModal(null);
            } else if (target.dataset.action === 'refresh-logs') {
                if (!requireOwnerAction()) return;
                loadLogsFromStore().then(() => {
                    renderRolePermissionsUI();
                    renderMainContent();
                    showToast('Visitor history refreshed', 'success');
                });
            } else if (target.dataset.action === 'clear-logs') {
                if (!requireOwnerAction()) return;
                if (!window.confirm('Clear all visitor and login history logs?')) return;
                (async () => {
                    if (IS_SERVER_MODE) {
                        await apiRequest('/api/admin/logs', { method: 'DELETE' });
                    } else {
                        localStorage.removeItem(LOCAL_LOGS_KEY);
                    }
                    state.logs = [];
                    renderRolePermissionsUI();
                    renderMainContent();
                    showToast('Visitor history cleared.', 'success');
                })().catch((err) => showToast(err.message, 'error'));
            } else if (target.dataset.action === 'load-demo') {
                loadSampleData();
            } else if (target.dataset.quickFocus) {
                if (!requireOwnerAction()) return;
                state.composerMode = target.dataset.quickFocus;
                renderComposerState();
                if (state.composerMode === 'assignment') {
                    document.getElementById('task-title').focus();
                } else if (state.composerMode === 'note') {
                    document.getElementById('note-title').focus();
                } else {
                    document.getElementById('file-dropzone').focus();
                }
            }
        });

        listEl.addEventListener('change', (e) => {
            const select = e.target.closest('[data-status-select]');
            if (select) {
                updateAssignmentStatus(select.dataset.statusSelect, select.value);
            }
        });

        // Edit assignment modal interactions
        document.getElementById('edit-task-form').addEventListener('submit', handleSaveEditAssignment);
        document.getElementById('edit-task-add-files').addEventListener('change', (e) => {
            if (!requireOwnerAction()) {
                e.target.value = '';
                return;
            }
            addFilesToQueue(e.target.files, state.editTaskNewFiles);
            e.target.value = '';
            const taskId = document.getElementById('edit-task-id').value;
            const task = state.assignments.find((a) => a.id === taskId);
            if (task) renderEditTaskAttachments(task);
        });

        document.getElementById('edit-task-attachments').addEventListener('click', (e) => {
            const unlinkBtn = e.target.closest('[data-unlink-existing]');
            const removeNewBtn = e.target.closest('[data-remove-edit-new]');
            const taskId = document.getElementById('edit-task-id').value;
            const task = state.assignments.find((a) => a.id === taskId);
            if (!task) return;

            if (unlinkBtn) {
                state.editTaskRemovedAttachmentIds.add(unlinkBtn.dataset.unlinkExisting);
                renderEditTaskAttachments(task);
            } else if (removeNewBtn) {
                state.editTaskNewFiles.splice(Number(removeNewBtn.dataset.removeEditNew), 1);
                renderEditTaskAttachments(task);
            }
        });

        // Edit file & course forms
        document.getElementById('edit-file-form').addEventListener('submit', handleSaveEditFile);
        const editNoteForm = document.getElementById('edit-note-form');
        if (editNoteForm) editNoteForm.addEventListener('submit', handleSaveEditStudyNote);
        document.getElementById('course-form').addEventListener('submit', handleSaveCourse);

        // Preview modal download button
        document.getElementById('preview-download-btn').addEventListener('click', () => {
            if (state.activePreviewFileId) {
                downloadFile(state.activePreviewFileId);
            }
        });

        // Backup & Demo modal
        document.getElementById('btn-export-json').addEventListener('click', exportBackupJson);
        document.getElementById('import-json-input').addEventListener('change', (e) => {
            const file = e.target.files && e.target.files[0];
            if (file) importBackupFile(file);
            e.target.value = '';
        });
        document.getElementById('btn-load-demo').addEventListener('click', loadSampleData);
        document.getElementById('btn-clear-all-data').addEventListener('click', clearAllData);

        // Generic modal close buttons & backdrops + Escape key
        document.addEventListener('click', (e) => {
            const closeTarget = e.target.closest('[data-close-modal]');
            if (closeTarget) {
                closeModal(closeTarget.dataset.closeModal);
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal:not(.hidden)').forEach((m) => closeModal(m.id));
            }
        });
    }

    // =====================================================
    // Bootstrap
    // =====================================================

    async function init() {
        wireEvents();
        await ensureBackendDetected();

        if (IS_SERVER_MODE) {
            const savedToken = localStorage.getItem(TOKEN_KEY);
            if (savedToken) {
                state.token = savedToken;
                try {
                    const res = await apiRequest('/api/auth/me');
                    state.diskInfo = res.disk || null;
                    await enterWorkspace(res.user, savedToken);
                    return;
                } catch (err) {
                    clearSession();
                }
            }
            return;
        }

        if (IS_SUPABASE_MODE) {
            const sb = getSupabaseClient();
            const cfg = getMarbookConfig();
            try {
                const { data } = await sb.auth.getSession();
                const supaSession = data && data.session;
                if (supaSession && supaSession.user && supaSession.user.id === cfg.ownerUid) {
                    const profiles = loadStoredProfiles();
                    const existing = profiles[OWNER_USERNAME];
                    await enterWorkspace({
                        username: cfg.ownerUsername || OWNER_USERNAME,
                        displayName: (existing && existing.displayName) || 'Amar',
                        bio: (existing && existing.bio) || 'Course Database & Exercises',
                        role: 'owner'
                    }, null);
                    return;
                }
            } catch (err) {
                // ignore session probe errors
            }

            const existingSession = loadLocalSession();
            if (existingSession && existingSession.role === 'viewer') {
                await enterWorkspace(existingSession, null);
            } else {
                if (existingSession && existingSession.role === 'owner') {
                    clearSession();
                }
                recordLocalActivity('visit', { detail: 'Opened Marbook page (Supabase mode)' });
            }
            return;
        }

        const existingSession = loadLocalSession();
        if (existingSession) {
            await enterWorkspace(existingSession, null);
        } else {
            recordLocalActivity('visit', { detail: 'Opened Marbook page (browser mode)' });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();

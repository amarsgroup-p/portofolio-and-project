(function () {
    'use strict';

    const OWNER_USERNAME = 'amar';
    const OWNER_PASS_SHA256 = 'fa5320d12ee13d549f72906114b056fe436a73c4b701bf0ecbed8790592b2578';

    const TOKEN_KEY = 'marbook_token';
    const SESSION_KEY = 'marbook_session';
    const LOCAL_PORTFOLIO_KEY = 'amar_portfolio_local_v2';
    const LOCAL_FILES_DB = 'amar_portfolio_files_db';

    const DEFAULT_PORTFOLIO = {
        version: 1,
        updatedAt: '2026-12-14T12:58:00.000Z',
        profile: {
            name: 'Amar',
            brand: 'Amar.dev',
            role: 'Mahasiswa Informatika & Web Developer',
            university: 'Universitas Diponegoro (UNDIP)',
            location: 'Semarang, Indonesia',
            headline: 'Membangun web modern, mengarsipkan tugas kuliah, dan terhubung ke Marbook.',
            about: 'Mahasiswa Informatika UNDIP yang fokus pada pengembangan web, basis data, dan struktur data. Halaman ini menjadi etalase project, arsip tugas kuliah, sekaligus pintu masuk ke Marbook.',
            email: 'amar@example.com',
            githubUrl: 'https://github.com/amarsgroup-p',
            linkedinUrl: '',
            marbookUrl: '',
            availability: 'Terbuka untuk Project & Kolaborasi',
            skills: [
                'HTML5 & CSS3',
                'JavaScript',
                'Node.js',
                'Responsive UI',
                'SQL & Database',
                'Algoritma',
                'Git & GitHub'
            ]
        },
        projects: [
            {
                id: 'proj-marbook',
                title: 'Marbook — Database Kuliah & Tugas',
                category: 'Full-Stack Web',
                year: '2026',
                status: 'Selesai',
                featured: true,
                summary: 'Aplikasi penyimpanan file kuliah dan tugas dengan akses Owner vs Viewer, preview file, dan penyimpanan Drive D.',
                tech: ['HTML5', 'CSS3', 'JavaScript', 'Node.js', 'IndexedDB'],
                repoUrl: 'https://github.com/amarsgroup-p/portofolio-and-project',
                demoUrl: '../facebook_latihan.html',
                highlights: [
                    'Kontrol akses Owner (amar) vs Viewer read-only.',
                    'Penyimpanan Drive D via server Node.js dan fallback IndexedDB.',
                    'Preview PDF, gambar, dan kode langsung di browser.'
                ]
            },
            {
                id: 'proj-amarweb',
                title: 'AmarWeb — Layout Responsif',
                category: 'Frontend UI',
                year: '2026',
                status: 'Selesai',
                featured: false,
                summary: 'Desain web responsif menggunakan Flexbox dan media query untuk tampilan desktop, tablet, dan smartphone.',
                tech: ['HTML5', 'CSS3', 'Flexbox', 'Responsive'],
                repoUrl: '',
                demoUrl: '../skodev.html',
                highlights: [
                    'Grid kartu adaptif 6 kolom -> 3 kolom -> 1 kolom.',
                    'Navigasi otomatis rapi di layar mobile.'
                ]
            }
        ],
        coursework: [
            {
                id: 'cw-web-layout',
                title: 'Web Portofolio & Portal Marbook',
                course: 'Pemrograman Web',
                semester: 'Semester 3',
                type: 'Praktikum',
                status: 'Selesai',
                date: '2026-12-14',
                notes: 'Portofolio dark-tech responsif dengan arsip tugas dan portal akses Marbook.',
                externalUrl: '',
                attachmentId: ''
            },
            {
                id: 'cw-fb-login',
                title: 'Halaman Login Marbook & Vault File',
                course: 'Pemrograman Web',
                semester: 'Semester 3',
                type: 'Tugas',
                status: 'Selesai',
                date: '2026-11-27',
                notes: 'Implementasi UI terinspirasi Facebook dengan manajemen tugas dan file.',
                externalUrl: '../facebook_latihan.html',
                attachmentId: ''
            },
            {
                id: 'cw-algo-sort',
                title: 'Ringkasan Kompleksitas Quick Sort',
                course: 'Algoritma & Struktur Data',
                semester: 'Semester 3',
                type: 'Catatan',
                status: 'Berjalan',
                date: '2026-11-25',
                notes: 'Catatan kompleksitas waktu rata-rata, terburuk, dan ruang memori.',
                externalUrl: '',
                attachmentId: ''
            }
        ],
        files: []
    };

    const state = {
        isServerMode: false,
        diskInfo: null,
        marbookStats: null,
        token: null,
        ownerSession: null,
        data: cloneData(DEFAULT_PORTFOLIO),
        projectCategory: 'Semua',
        projectSearch: '',
        cwSearch: '',
        cwCourse: 'all',
        cwSemester: 'all',
        cwType: 'all',
        activeStudioTab: 'projects',
        activePreviewUrl: null,
        activePreviewFileId: null
    };

    let filesDbInstance = null;
    let backendDetectPromise = null;
    let revealObserver = null;

    function cloneData(obj) {
        return JSON.parse(JSON.stringify(obj));
    }

    function isOwner() {
        return Boolean(
            state.ownerSession &&
            state.ownerSession.role === 'owner' &&
            String(state.ownerSession.username || '').toLowerCase() === OWNER_USERNAME
        );
    }

    // =====================================================
    // Keamanan & Utilitas
    // =====================================================

    function escapeHtml(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function safeHref(rawUrl) {
        const val = String(rawUrl || '').trim();
        if (!val) return '';
        if (val.startsWith('./') || val.startsWith('../') || val.startsWith('/') || val.startsWith('#')) {
            return val;
        }
        try {
            const parsed = new URL(val);
            if (parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:') {
                return val;
            }
        } catch (err) {
            return '';
        }
        return '';
    }

    function generateId(prefix) {
        return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
    }

    function formatBytes(bytes) {
        const size = Number(bytes) || 0;
        if (size < 1024) return size + ' B';
        if (size < 1024 * 1024) return (size / 1024).toFixed(1) + ' KB';
        if (size < 1024 * 1024 * 1024) return (size / (1024 * 1024)).toFixed(2) + ' MB';
        return (size / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
    }

    function getExtension(name) {
        const idx = String(name || '').lastIndexOf('.');
        return idx >= 0 ? name.slice(idx + 1).toLowerCase() : '';
    }

    function guessMimeType(name) {
        const ext = getExtension(name);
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
            sql: 'text/plain',
            zip: 'application/zip'
        };
        return map[ext] || 'application/octet-stream';
    }

    function getFileCategory(file) {
        const ext = getExtension(file.name);
        const type = String(file.type || '').toLowerCase();
        if (type.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg'].includes(ext)) return 'image';
        if (type === 'application/pdf' || ext === 'pdf') return 'pdf';
        if (type.startsWith('text/') || ['txt', 'md', 'html', 'htm', 'css', 'js', 'ts', 'json', 'py', 'c', 'cpp', 'java', 'sql', 'csv', 'xml'].includes(ext)) return 'code';
        return 'other';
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
                const buf = await window.crypto.subtle.digest('SHA-256', bytes);
                return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
            } catch (err) {
                // fallback
            }
        }
        return pureSha256Hex(text);
    }

    function arrayBufferToBase64(buffer) {
        const bytes = new Uint8Array(buffer);
        const chunkSize = 0x8000;
        let binary = '';
        for (let i = 0; i < bytes.length; i += chunkSize) {
            binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
        }
        return window.btoa(binary);
    }

    function base64ToArrayBuffer(base64) {
        const binary = window.atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        return bytes.buffer;
    }

    function showToast(message, variant) {
        const container = document.getElementById('toast-container');
        if (!container) return;
        const el = document.createElement('div');
        el.className = 'toast' + (variant ? ' ' + variant : '');
        el.textContent = message;
        container.appendChild(el);
        window.setTimeout(() => el.remove(), 3200);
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
    // Animasi Scroll, Progress Bar & Smooth Navigation
    // =====================================================

    function setupMotionAndScroll() {
        const progressEl = document.getElementById('scroll-progress');
        const backTopBtn = document.getElementById('btn-back-to-top');
        const navLinks = Array.from(document.querySelectorAll('.nav-link[data-section]'));
        const sections = navLinks
            .map((link) => document.getElementById(link.dataset.section))
            .filter(Boolean);

        let ticking = false;
        const onScroll = () => {
            if (ticking) return;
            ticking = true;
            window.requestAnimationFrame(() => {
                const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
                const docHeight = document.documentElement.scrollHeight - window.innerHeight;
                const progress = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
                if (progressEl) {
                    progressEl.style.transform = `scaleX(${progress.toFixed(4)})`;
                }
                if (backTopBtn) {
                    backTopBtn.classList.toggle('hidden', scrollTop < 320);
                }

                // Sorot menu navigasi sesuai posisi scroll
                const triggerY = scrollTop + 140;
                let activeId = sections[0] ? sections[0].id : 'overview';
                for (const sec of sections) {
                    if (sec.offsetTop <= triggerY) {
                        activeId = sec.id;
                    }
                }
                navLinks.forEach((link) => {
                    link.classList.toggle('active', link.dataset.section === activeId);
                });

                ticking = false;
            });
        };

        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();

        if (backTopBtn) {
            backTopBtn.addEventListener('click', () => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        }

        // Smooth scroll untuk semua link #section
        document.addEventListener('click', (e) => {
            const anchor = e.target.closest('a[href^="#"]');
            if (!anchor) return;
            const targetId = anchor.getAttribute('href').slice(1);
            if (!targetId) return;
            const targetEl = document.getElementById(targetId);
            if (!targetEl) return;
            e.preventDefault();
            targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });

        // IntersectionObserver untuk animasi muncul saat di-scroll
        if ('IntersectionObserver' in window) {
            revealObserver = new IntersectionObserver(
                (entries) => {
                    entries.forEach((entry) => {
                        if (entry.isIntersecting) {
                            entry.target.classList.add('is-visible');
                            revealObserver.unobserve(entry.target);
                        }
                    });
                },
                { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
            );
        }
        observeReveals();
    }

    function observeReveals() {
        const nodes = document.querySelectorAll('.reveal:not(.is-visible)');
        if (!revealObserver) {
            nodes.forEach((el) => el.classList.add('is-visible'));
            return;
        }
        nodes.forEach((el) => {
            const rect = el.getBoundingClientRect();
            if (rect.top < window.innerHeight * 0.95) {
                el.classList.add('is-visible');
            } else {
                revealObserver.observe(el);
            }
        });
    }

    // =====================================================
    // Deteksi Backend & Penyimpanan
    // =====================================================

    async function ensureBackendDetected() {
        if (backendDetectPromise) return backendDetectPromise;
        backendDetectPromise = (async () => {
            if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') {
                state.isServerMode = false;
                return false;
            }
            const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
            const timer = controller ? window.setTimeout(() => controller.abort(), 2000) : null;
            try {
                const res = await fetch('/api/health', {
                    cache: 'no-store',
                    signal: controller ? controller.signal : undefined
                });
                const ct = res.headers.get('content-type') || '';
                if (!res.ok || !ct.includes('application/json')) return false;
                const data = await res.json();
                if (data && data.ok === true && data.disk) {
                    state.isServerMode = true;
                    state.diskInfo = data.disk;
                    return true;
                }
            } catch (err) {
                // Mode statis / Live Server
            } finally {
                if (timer) window.clearTimeout(timer);
            }
            state.isServerMode = false;
            return false;
        })();
        return backendDetectPromise;
    }

    async function apiRequest(url, options = {}) {
        const headers = Object.assign({}, options.headers || {});
        if (state.token) headers.Authorization = 'Bearer ' + state.token;
        if (options.json !== undefined) headers['Content-Type'] = 'application/json';
        const res = await fetch(url, {
            method: options.method || 'GET',
            headers,
            body: options.json !== undefined ? JSON.stringify(options.json) : options.body
        });
        const ct = res.headers.get('content-type') || '';
        const data = ct.includes('application/json') ? await res.json() : null;
        if (!res.ok) throw new Error((data && data.error) || `Permintaan gagal (${res.status})`);
        return data;
    }

    async function apiUploadPortfolioFile(browserFile) {
        const res = await fetch('/api/portfolio/files', {
            method: 'POST',
            headers: {
                Authorization: 'Bearer ' + state.token,
                'Content-Type': 'application/octet-stream',
                'X-File-Name': encodeURIComponent(browserFile.name),
                'X-File-Type': encodeURIComponent(browserFile.type || guessMimeType(browserFile.name))
            },
            body: browserFile
        });
        const data = await res.json();
        if (!res.ok) throw new Error((data && data.error) || `Upload gagal (${res.status})`);
        return data.file;
    }

    function openFilesDb() {
        if (filesDbInstance) return Promise.resolve(filesDbInstance);
        return new Promise((resolve, reject) => {
            if (!window.indexedDB) {
                reject(new Error('IndexedDB tidak didukung browser ini'));
                return;
            }
            const req = window.indexedDB.open(LOCAL_FILES_DB, 1);
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains('files')) {
                    db.createObjectStore('files', { keyPath: 'id' });
                }
            };
            req.onsuccess = (e) => {
                filesDbInstance = e.target.result;
                resolve(filesDbInstance);
            };
            req.onerror = () => reject(req.error);
        });
    }

    async function idbPutFile(record) {
        const db = await openFilesDb();
        return new Promise((resolve, reject) => {
            const tx = db.transaction('files', 'readwrite');
            tx.objectStore('files').put(record);
            tx.oncomplete = () => resolve(record);
            tx.onerror = () => reject(tx.error);
        });
    }

    async function idbGetFile(id) {
        const db = await openFilesDb();
        return new Promise((resolve, reject) => {
            const tx = db.transaction('files', 'readonly');
            const req = tx.objectStore('files').get(id);
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = () => reject(req.error);
        });
    }

    async function idbDeleteFile(id) {
        const db = await openFilesDb();
        return new Promise((resolve, reject) => {
            const tx = db.transaction('files', 'readwrite');
            tx.objectStore('files').delete(id);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    }

    async function idbClearFiles() {
        const db = await openFilesDb();
        return new Promise((resolve, reject) => {
            const tx = db.transaction('files', 'readwrite');
            tx.objectStore('files').clear();
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    }

    function saveLocalPortfolioState() {
        localStorage.setItem(LOCAL_PORTFOLIO_KEY, JSON.stringify(state.data));
    }

    async function loadPortfolioData() {
        if (state.isServerMode) {
            try {
                const res = await apiRequest('/api/portfolio');
                if (res && res.portfolio) {
                    state.data = res.portfolio;
                    state.marbookStats = res.marbookStats || null;
                    state.diskInfo = res.disk || state.diskInfo;
                    return;
                }
            } catch (err) {
                console.error('Gagal memuat data server:', err);
            }
        }

        let baseData = cloneData(DEFAULT_PORTFOLIO);
        if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
            try {
                const res = await fetch('./data/portfolio.json', { cache: 'no-store' });
                if (res.ok) {
                    const parsed = await res.json();
                    if (parsed && parsed.profile) {
                        baseData = parsed;
                    }
                }
            } catch (err) {
                // fallback ke DEFAULT_PORTFOLIO
            }
        }

        try {
            const localRaw = localStorage.getItem(LOCAL_PORTFOLIO_KEY);
            if (localRaw) {
                const localParsed = JSON.parse(localRaw);
                if (localParsed && localParsed.profile) {
                    baseData = localParsed;
                }
            }
        } catch (err) {
            // abaikan
        }

        if (!Array.isArray(baseData.projects)) baseData.projects = [];
        if (!Array.isArray(baseData.coursework)) baseData.coursework = [];
        if (!Array.isArray(baseData.files)) baseData.files = [];
        state.data = baseData;
    }

    async function getPortfolioFileBlob(fileId) {
        const fileRec = (state.data.files || []).find((f) => f.id === fileId);
        if (!fileRec) throw new Error('File tidak ditemukan.');

        if (state.isServerMode) {
            const res = await fetch(`/api/portfolio/files/${encodeURIComponent(fileId)}/content`, { cache: 'no-store' });
            if (!res.ok) throw new Error(`Gagal membuka file (${res.status})`);
            return { fileRec, blob: await res.blob() };
        }

        if (fileRec.staticPath) {
            const href = safeHref(fileRec.staticPath);
            if (!href) throw new Error('Path file tidak valid.');
            const res = await fetch(href);
            if (!res.ok) throw new Error(`Gagal memuat ${href}`);
            return { fileRec, blob: await res.blob() };
        }

        if (fileRec.dataBase64) {
            const buf = base64ToArrayBuffer(fileRec.dataBase64);
            return {
                fileRec,
                blob: new Blob([buf], { type: fileRec.type || guessMimeType(fileRec.name) })
            };
        }

        const idbRec = await idbGetFile(fileId);
        if (idbRec && idbRec.data instanceof ArrayBuffer) {
            return {
                fileRec,
                blob: new Blob([idbRec.data], { type: fileRec.type || guessMimeType(fileRec.name) })
            };
        }

        throw new Error('Isi file belum tersedia di versi statis ini.');
    }

    // =====================================================
    // Akses Portal Marbook
    // =====================================================

    async function launchMarbook() {
        const configured = safeHref(state.data.profile && state.data.profile.marbookUrl);
        if (configured) {
            window.open(configured, '_blank', 'noopener');
            return;
        }

        if (state.isServerMode) {
            window.location.href = '/';
            return;
        }

        if (window.location.protocol === 'file:') {
            window.location.href = '../facebook_latihan.html';
            return;
        }

        try {
            const probe = await fetch('../facebook_latihan.html', { method: 'HEAD', cache: 'no-store' });
            if (probe.ok) {
                window.location.href = '../facebook_latihan.html';
                return;
            }
        } catch (err) {
            // tidak tersedia di path parent
        }

        document.getElementById('quick-marbook-url').value = configured || '';
        openModal('marbook-portal-modal');
    }

    // =====================================================
    // Render Halaman
    // =====================================================

    function renderAll() {
        renderOwnerUi();
        renderProfileSection();
        renderProjectFilters();
        renderProjectsGrid();
        renderCourseworkFilters();
        renderCourseworkList();
        renderMarbookPortalCard();
        renderContactLinks();
        if (isOwner()) renderStudioLists();
        observeReveals();
    }

    function renderOwnerUi() {
        const owner = isOwner();
        document.getElementById('owner-btn-label').textContent = owner ? 'Owner: Amar' : 'Mode Owner';
        document.getElementById('btn-add-project-inline').classList.toggle('hidden', !owner);
        document.getElementById('btn-add-cw-inline').classList.toggle('hidden', !owner);
        document.getElementById('btn-config-marbook-url').classList.toggle('hidden', !owner);
        document.getElementById('btn-footer-publish').classList.toggle('hidden', !owner);
        document.getElementById('btn-sync-marbook').classList.toggle('hidden', !owner || !state.isServerMode);
    }

    function renderProfileSection() {
        const p = state.data.profile || DEFAULT_PORTFOLIO.profile;
        const brand = p.brand || 'Amar.dev';
        document.title = `${brand} — Portofolio, Tugas Kuliah & Portal Marbook`;
        document.getElementById('nav-brand-text').textContent = brand;
        document.getElementById('footer-brand').textContent = brand;
        document.getElementById('hero-availability').textContent = p.availability || 'Terbuka untuk Project';
        document.getElementById('hero-name').textContent = p.name || 'Amar';
        document.getElementById('hero-role').textContent = p.role || 'Mahasiswa Informatika & Web Developer';
        document.getElementById('hero-headline').textContent = p.headline || '';
        document.getElementById('about-bio').textContent = p.about || '';
        document.getElementById('about-university').textContent = p.university || '-';
        document.getElementById('about-location').textContent = p.location || '-';

        const projectsCount = (state.data.projects || []).length;
        const cwCount = (state.data.coursework || []).length;
        const filesCount = (state.data.files || []).length;

        document.getElementById('stat-projects-count').textContent = String(projectsCount);
        document.getElementById('stat-coursework-count').textContent = String(cwCount);
        document.getElementById('stat-files-count').textContent = String(filesCount);

        const modeLabel = state.isServerMode
            ? `Drive ${(state.diskInfo && state.diskInfo.drive) || 'D:'}`
            : window.location.protocol === 'file:'
                ? 'Lokal'
                : 'Statis';
        document.getElementById('stat-mode-label').textContent = modeLabel;

        const skills = Array.isArray(p.skills) ? p.skills : [];
        document.getElementById('skills-grid').innerHTML = skills
            .map((s) => `<span class="skill-badge">${escapeHtml(s)}</span>`)
            .join('');

        document.getElementById('terminal-skills-list').innerHTML = skills
            .map((s) => `<span class="term-chip">${escapeHtml(s)}</span>`)
            .join('');

        const terminalJson = {
            nama: p.name || 'Amar',
            kampus: p.university || 'UNDIP',
            project: projectsCount,
            tugas: cwCount,
            marbook: state.isServerMode ? 'server-drive-d' : (p.marbookUrl ? 'terhubung' : 'siap')
        };
        document.getElementById('terminal-profile-json').textContent = JSON.stringify(terminalJson, null, 2);
    }

    function renderProjectFilters() {
        const categories = ['Semua'];
        (state.data.projects || []).forEach((p) => {
            if (p.category && !categories.includes(p.category)) {
                categories.push(p.category);
            }
        });
        if (!categories.includes(state.projectCategory)) {
            state.projectCategory = 'Semua';
        }
        document.getElementById('project-filters').innerHTML = categories
            .map(
                (cat) => `
                    <button type="button" class="filter-pill ${state.projectCategory === cat ? 'active' : ''}" data-proj-cat="${escapeHtml(cat)}">
                        ${escapeHtml(cat)}
                    </button>
                `
            )
            .join('');
    }

    function renderProjectsGrid() {
        const q = state.projectSearch.toLowerCase();
        const items = (state.data.projects || [])
            .filter((p) => {
                if (state.projectCategory !== 'Semua' && p.category !== state.projectCategory) return false;
                if (!q) return true;
                const haystack = [p.title, p.category, p.summary, (p.tech || []).join(' ')].join(' ').toLowerCase();
                return haystack.includes(q);
            })
            .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));

        const grid = document.getElementById('projects-grid');
        if (!items.length) {
            grid.innerHTML = '<div class="tech-card empty-box"><h3>Belum ada project yang cocok</h3><p class="muted-text">Ubah filter atau tambah lewat Mode Owner.</p></div>';
            return;
        }

        grid.innerHTML = items
            .map((p, idx) => {
                const isDone = p.status === 'Selesai' || p.status === 'Completed';
                const isProgress = p.status === 'Berjalan' || p.status === 'In Progress';
                const statusCls = isDone ? 'badge-done' : isProgress ? 'badge-progress' : 'badge-neutral';
                const repoHref = safeHref(p.repoUrl);
                const demoHref = safeHref(p.demoUrl);
                const techHtml = (p.tech || []).slice(0, 4).map((t) => `<span class="tech-tag mono">${escapeHtml(t)}</span>`).join('');
                return `
                    <article class="tech-card project-card reveal" style="--stagger: ${Math.min(idx * 65, 260)}ms">
                        <div>
                            <div class="project-top">
                                <span class="project-cat mono">${escapeHtml(p.category || 'Project')} · ${escapeHtml(p.year || '2026')}</span>
                                <span class="badge ${statusCls}">${escapeHtml(p.status || 'Selesai')}</span>
                            </div>
                            <h3 class="project-title">${escapeHtml(p.title)}</h3>
                            <p class="project-summary">${escapeHtml(p.summary)}</p>
                            <div class="tech-tags">${techHtml}</div>
                        </div>
                        <div class="project-footer">
                            <button type="button" class="btn btn-ghost btn-sm" data-view-project="${escapeHtml(p.id)}">Detail</button>
                            <div class="project-links">
                                ${repoHref ? `<a href="${escapeHtml(repoHref)}" target="_blank" rel="noopener" class="btn btn-ghost btn-sm">GitHub</a>` : ''}
                                ${demoHref ? `<a href="${escapeHtml(demoHref)}" class="btn btn-accent btn-sm">Buka</a>` : ''}
                            </div>
                        </div>
                    </article>
                `;
            })
            .join('');
    }

    function renderCourseworkFilters() {
        const list = state.data.coursework || [];
        const courses = Array.from(new Set(list.map((c) => c.course).filter(Boolean))).sort();
        const semesters = Array.from(new Set(list.map((c) => c.semester).filter(Boolean))).sort();
        const types = Array.from(new Set(list.map((c) => c.type).filter(Boolean))).sort();

        const fillSelect = (id, allLabel, values, current) => {
            const el = document.getElementById(id);
            el.innerHTML = [`<option value="all">${allLabel}</option>`]
                .concat(values.map((v) => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`))
                .join('');
            el.value = values.includes(current) ? current : 'all';
            return el.value;
        };

        state.cwCourse = fillSelect('cw-course-filter', 'Semua Matkul', courses, state.cwCourse);
        state.cwSemester = fillSelect('cw-semester-filter', 'Semua Semester', semesters, state.cwSemester);
        state.cwType = fillSelect('cw-type-filter', 'Semua Tipe', types, state.cwType);
    }

    function renderCourseworkList() {
        const q = state.cwSearch.toLowerCase();
        const items = (state.data.coursework || []).filter((item) => {
            if (state.cwCourse !== 'all' && item.course !== state.cwCourse) return false;
            if (state.cwSemester !== 'all' && item.semester !== state.cwSemester) return false;
            if (state.cwType !== 'all' && item.type !== state.cwType) return false;
            if (!q) return true;
            return [item.title, item.course, item.semester, item.type, item.notes].join(' ').toLowerCase().includes(q);
        });

        const container = document.getElementById('coursework-list');
        if (!items.length) {
            container.innerHTML = '<div class="tech-card empty-box"><h3>Belum ada tugas yang cocok</h3><p class="muted-text">Ubah filter atau tambah tugas lewat Mode Owner.</p></div>';
            return;
        }

        container.innerHTML = items
            .map((item, idx) => {
                const isDone = item.status === 'Selesai' || item.status === 'Completed';
                const isProgress = item.status === 'Berjalan' || item.status === 'In Progress';
                const statusCls = isDone ? 'badge-done' : isProgress ? 'badge-progress' : 'badge-neutral';
                const fileRec = item.attachmentId ? (state.data.files || []).find((f) => f.id === item.attachmentId) : null;
                const extHref = safeHref(item.externalUrl);

                const fileHtml = fileRec
                    ? `
                        <div class="cw-attachment">
                            <span class="cw-att-name" title="${escapeHtml(fileRec.name)}">${escapeHtml(fileRec.name)} (${formatBytes(fileRec.size)})</span>
                            <div class="cw-actions">
                                <button type="button" class="btn btn-ghost btn-sm" data-preview-cw-file="${escapeHtml(fileRec.id)}">Lihat</button>
                                <button type="button" class="btn btn-accent btn-sm" data-download-cw-file="${escapeHtml(fileRec.id)}">Unduh</button>
                            </div>
                        </div>
                    `
                    : '';

                return `
                    <article class="tech-card cw-card reveal" style="--stagger: ${Math.min(idx * 65, 260)}ms">
                        <div>
                            <div class="cw-meta-row">
                                <span class="badge badge-neutral">${escapeHtml(item.course || 'Matkul')}</span>
                                ${item.semester ? `<span class="badge badge-neutral">${escapeHtml(item.semester)}</span>` : ''}
                                ${item.type ? `<span class="badge badge-neutral">${escapeHtml(item.type)}</span>` : ''}
                                <span class="badge ${statusCls}">${escapeHtml(item.status || 'Selesai')}</span>
                            </div>
                            <h3 class="cw-title">${escapeHtml(item.title)}</h3>
                            ${item.notes ? `<p class="cw-notes">${escapeHtml(item.notes)}</p>` : ''}
                        </div>
                        ${fileHtml}
                        <div class="cw-footer">
                            <span class="muted-xs mono">${escapeHtml(item.date || '')}</span>
                            <div class="cw-actions">
                                ${extHref ? `<a href="${escapeHtml(extHref)}" class="btn btn-ghost btn-sm" target="_blank" rel="noopener">Buka Link</a>` : ''}
                            </div>
                        </div>
                    </article>
                `;
            })
            .join('');
    }

    function renderMarbookPortalCard() {
        const statusEl = document.getElementById('marbook-portal-status');
        const configured = safeHref(state.data.profile && state.data.profile.marbookUrl);
        if (state.isServerMode && state.marbookStats) {
            statusEl.textContent = `Server Drive D Aktif · ${state.marbookStats.courses} Matkul · ${state.marbookStats.assignments} Tugas · ${state.marbookStats.files} File`;
        } else if (configured) {
            statusEl.textContent = `Terhubung ke: ${configured}`;
        } else if (window.location.protocol === 'file:') {
            statusEl.textContent = 'Mode Lokal · Mengarah ke ../facebook_latihan.html';
        } else {
            statusEl.textContent = 'Siap diakses langsung dari portofolio';
        }
    }

    function renderContactLinks() {
        const p = state.data.profile || {};
        const links = [];
        if (p.email) {
            links.push(`<a href="mailto:${escapeHtml(p.email)}" class="btn btn-primary btn-sm">Email</a>`);
        }
        const gh = safeHref(p.githubUrl);
        if (gh) {
            links.push(`<a href="${escapeHtml(gh)}" target="_blank" rel="noopener" class="btn btn-ghost btn-sm">GitHub</a>`);
        }
        const li = safeHref(p.linkedinUrl);
        if (li) {
            links.push(`<a href="${escapeHtml(li)}" target="_blank" rel="noopener" class="btn btn-ghost btn-sm">LinkedIn</a>`);
        }
        document.getElementById('contact-links').innerHTML = links.join('');
    }

    function renderProjectDetailModal(projectId) {
        const proj = (state.data.projects || []).find((p) => p.id === projectId);
        if (!proj) return;

        document.getElementById('detail-modal-category').textContent = `${proj.category || 'Project'} · ${proj.year || '2026'} · ${proj.status || 'Selesai'}`;
        document.getElementById('detail-modal-title').textContent = proj.title;

        const highlights = Array.isArray(proj.highlights) && proj.highlights.length
            ? `<div><h4 style="margin-bottom:8px;">Poin Utama</h4><ul class="highlights-list">${proj.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul></div>`
            : '';

        const techHtml = (proj.tech || []).length
            ? `<div class="tech-tags">${proj.tech.map((t) => `<span class="tech-tag mono">${escapeHtml(t)}</span>`).join('')}</div>`
            : '';

        document.getElementById('detail-modal-body').innerHTML = `
            <p class="muted-text">${escapeHtml(proj.summary)}</p>
            ${techHtml}
            ${highlights}
        `;

        const repoHref = safeHref(proj.repoUrl);
        const demoHref = safeHref(proj.demoUrl);
        document.getElementById('detail-modal-actions').innerHTML = `
            <button type="button" class="btn btn-ghost btn-sm" data-close-modal="project-detail-modal">Tutup</button>
            ${repoHref ? `<a href="${escapeHtml(repoHref)}" target="_blank" rel="noopener" class="btn btn-ghost btn-sm">GitHub</a>` : ''}
            ${demoHref ? `<a href="${escapeHtml(demoHref)}" class="btn btn-primary btn-sm">Buka Project</a>` : ''}
        `;
        openModal('project-detail-modal');
    }

    async function previewCourseworkFile(fileId) {
        if (state.activePreviewUrl) {
            URL.revokeObjectURL(state.activePreviewUrl);
            state.activePreviewUrl = null;
        }
        state.activePreviewFileId = fileId;

        const previewBody = document.getElementById('preview-body');
        previewBody.innerHTML = '<p class="muted-text">Memuat pratinjau...</p>';
        openModal('preview-modal');

        try {
            const { fileRec, blob } = await getPortfolioFileBlob(fileId);
            document.getElementById('preview-modal-title').textContent = fileRec.name;
            document.getElementById('preview-modal-meta').textContent = `${formatBytes(fileRec.size)} · ${fileRec.type || 'Format tidak dikenal'}`;
            previewBody.innerHTML = '';

            const cat = getFileCategory(fileRec);
            if (cat === 'image') {
                const url = URL.createObjectURL(blob);
                state.activePreviewUrl = url;
                const img = document.createElement('img');
                img.src = url;
                img.alt = fileRec.name;
                previewBody.appendChild(img);
            } else if (cat === 'pdf') {
                const url = URL.createObjectURL(blob);
                state.activePreviewUrl = url;
                const iframe = document.createElement('iframe');
                iframe.src = url;
                iframe.title = fileRec.name;
                previewBody.appendChild(iframe);
            } else if (cat === 'code') {
                const text = await blob.text();
                const pre = document.createElement('pre');
                pre.className = 'preview-code';
                pre.textContent = text.slice(0, 250000);
                previewBody.appendChild(pre);
            } else {
                previewBody.innerHTML = `<div class="preview-fallback"><p><strong>${escapeHtml(fileRec.name)}</strong></p><p class="muted-text">Pratinjau tidak tersedia untuk format ini. Klik Unduh File.</p></div>`;
            }
        } catch (err) {
            previewBody.innerHTML = `<div class="preview-fallback"><p class="muted-text">${escapeHtml(err.message)}</p></div>`;
        }
    }

    async function downloadCourseworkFile(fileId) {
        try {
            const { fileRec, blob } = await getPortfolioFileBlob(fileId);
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileRec.name || 'file-tugas';
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    // =====================================================
    // Studio Owner CMS
    // =====================================================

    function openOwnerStudio(tabName) {
        if (!isOwner()) {
            document.getElementById('owner-login-error').classList.add('hidden');
            openModal('owner-login-modal');
            document.getElementById('owner-password').focus();
            return;
        }
        switchStudioTab(tabName || state.activeStudioTab || 'projects');
        populateStudioProfileForm();
        renderStudioLists();
        openModal('owner-studio-modal');
    }

    function switchStudioTab(tabName) {
        state.activeStudioTab = tabName;
        document.querySelectorAll('.studio-tab').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.studioTab === tabName);
        });
        ['projects', 'coursework', 'profile', 'publish'].forEach((panel) => {
            document.getElementById('studio-panel-' + panel).classList.toggle('hidden', panel !== tabName);
        });
    }

    function populateStudioProfileForm() {
        const p = state.data.profile || {};
        document.getElementById('prof-name').value = p.name || '';
        document.getElementById('prof-brand').value = p.brand || '';
        document.getElementById('prof-role').value = p.role || '';
        document.getElementById('prof-availability').value = p.availability || '';
        document.getElementById('prof-university').value = p.university || '';
        document.getElementById('prof-location').value = p.location || '';
        document.getElementById('prof-email').value = p.email || '';
        document.getElementById('prof-github').value = p.githubUrl || '';
        document.getElementById('prof-linkedin').value = p.linkedinUrl || '';
        document.getElementById('prof-marbook-url').value = p.marbookUrl || '';
        document.getElementById('prof-headline').value = p.headline || '';
        document.getElementById('prof-about').value = p.about || '';
        document.getElementById('prof-skills').value = Array.isArray(p.skills) ? p.skills.join(', ') : '';
    }

    function renderStudioLists() {
        document.getElementById('studio-projects-list').innerHTML = (state.data.projects || [])
            .map(
                (p) => `
                <div class="studio-item-row">
                    <div class="studio-item-info">
                        <div class="studio-item-title">${escapeHtml(p.title)}</div>
                        <div class="muted-xs mono">${escapeHtml(p.category || '')} · ${escapeHtml(p.year || '')} · ${escapeHtml(p.status || '')}</div>
                    </div>
                    <div class="studio-item-actions">
                        <button type="button" class="btn btn-ghost btn-sm" data-studio-edit-proj="${escapeHtml(p.id)}">Edit</button>
                        <button type="button" class="btn btn-danger btn-sm" data-studio-del-proj="${escapeHtml(p.id)}">Hapus</button>
                    </div>
                </div>
            `
            )
            .join('') || '<p class="muted-text">Belum ada project.</p>';

        document.getElementById('studio-cw-list').innerHTML = (state.data.coursework || [])
            .map((c) => {
                const fileRec = c.attachmentId ? (state.data.files || []).find((f) => f.id === c.attachmentId) : null;
                return `
                    <div class="studio-item-row">
                        <div class="studio-item-info">
                            <div class="studio-item-title">${escapeHtml(c.title)}</div>
                            <div class="muted-xs mono">${escapeHtml(c.course || '')} · ${escapeHtml(c.semester || '')}${fileRec ? ' · File: ' + escapeHtml(fileRec.name) : ''}</div>
                        </div>
                        <div class="studio-item-actions">
                            <button type="button" class="btn btn-ghost btn-sm" data-studio-edit-cw="${escapeHtml(c.id)}">Edit</button>
                            <button type="button" class="btn btn-danger btn-sm" data-studio-del-cw="${escapeHtml(c.id)}">Hapus</button>
                        </div>
                    </div>
                `;
            })
            .join('') || '<p class="muted-text">Belum ada tugas tersimpan.</p>';
    }

    function requireOwner() {
        if (isOwner()) return true;
        showToast('Khusus Owner (amar).', 'error');
        return false;
    }

    async function saveProjectFromStudio(event) {
        event.preventDefault();
        if (!requireOwner()) return;

        const editId = document.getElementById('proj-edit-id').value;
        const payload = {
            id: editId || undefined,
            title: document.getElementById('proj-title').value.trim(),
            category: document.getElementById('proj-category').value.trim(),
            year: document.getElementById('proj-year').value.trim() || '2026',
            status: document.getElementById('proj-status').value,
            repoUrl: document.getElementById('proj-repo').value.trim(),
            demoUrl: document.getElementById('proj-demo').value.trim(),
            tech: document.getElementById('proj-tech').value.split(',').map((s) => s.trim()).filter(Boolean),
            summary: document.getElementById('proj-summary').value.trim(),
            highlights: document.getElementById('proj-highlights').value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
            featured: document.getElementById('proj-featured').checked
        };

        try {
            if (state.isServerMode) {
                const res = editId
                    ? await apiRequest(`/api/portfolio/projects/${encodeURIComponent(editId)}`, { method: 'PUT', json: payload })
                    : await apiRequest('/api/portfolio/projects', { method: 'POST', json: payload });
                if (editId) {
                    const idx = state.data.projects.findIndex((p) => p.id === editId);
                    if (idx >= 0) state.data.projects[idx] = res.project;
                } else {
                    state.data.projects.unshift(res.project);
                }
            } else {
                if (editId) {
                    const idx = state.data.projects.findIndex((p) => p.id === editId);
                    if (idx >= 0) state.data.projects[idx] = { ...state.data.projects[idx], ...payload, id: editId };
                } else {
                    state.data.projects.unshift({ ...payload, id: generateId('proj') });
                }
                state.data.updatedAt = new Date().toISOString();
                saveLocalPortfolioState();
            }

            event.target.reset();
            document.getElementById('proj-edit-id').value = '';
            document.getElementById('proj-year').value = '2026';
            renderAll();
            showToast('Project tersimpan!', 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    async function deleteProject(projectId) {
        if (!requireOwner()) return;
        if (!window.confirm('Hapus project ini?')) return;
        try {
            if (state.isServerMode) {
                await apiRequest(`/api/portfolio/projects/${encodeURIComponent(projectId)}`, { method: 'DELETE' });
            }
            state.data.projects = state.data.projects.filter((p) => p.id !== projectId);
            if (!state.isServerMode) {
                state.data.updatedAt = new Date().toISOString();
                saveLocalPortfolioState();
            }
            renderAll();
            showToast('Project dihapus', 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    async function saveCourseworkFromStudio(event) {
        event.preventDefault();
        if (!requireOwner()) return;

        const editId = document.getElementById('cw-edit-id').value;
        const existing = editId ? state.data.coursework.find((c) => c.id === editId) : null;
        let attachmentId = existing ? existing.attachmentId || '' : '';

        const fileInput = document.getElementById('cw-file-input');
        const pickedFile = fileInput.files && fileInput.files[0];

        try {
            if (pickedFile) {
                if (state.isServerMode) {
                    const uploaded = await apiUploadPortfolioFile(pickedFile);
                    state.data.files.push(uploaded);
                    attachmentId = uploaded.id;
                } else {
                    const buf = await pickedFile.arrayBuffer();
                    const fileId = generateId('pfile');
                    const meta = {
                        id: fileId,
                        name: pickedFile.name,
                        type: pickedFile.type || guessMimeType(pickedFile.name),
                        size: pickedFile.size || buf.byteLength,
                        createdAt: new Date().toISOString()
                    };
                    await idbPutFile({ ...meta, data: buf });
                    state.data.files.push(meta);
                    attachmentId = fileId;
                }
            }

            const payload = {
                id: editId || undefined,
                title: document.getElementById('cw-title').value.trim(),
                course: document.getElementById('cw-course').value.trim(),
                semester: document.getElementById('cw-semester').value.trim(),
                type: document.getElementById('cw-type').value,
                status: document.getElementById('cw-status').value,
                date: document.getElementById('cw-date').value || new Date().toISOString().slice(0, 10),
                externalUrl: document.getElementById('cw-url').value.trim(),
                notes: document.getElementById('cw-notes').value.trim(),
                attachmentId
            };

            if (state.isServerMode) {
                const res = editId
                    ? await apiRequest(`/api/portfolio/coursework/${encodeURIComponent(editId)}`, { method: 'PUT', json: payload })
                    : await apiRequest('/api/portfolio/coursework', { method: 'POST', json: payload });
                if (editId) {
                    const idx = state.data.coursework.findIndex((c) => c.id === editId);
                    if (idx >= 0) state.data.coursework[idx] = res.item;
                } else {
                    state.data.coursework.unshift(res.item);
                }
            } else {
                if (editId) {
                    const idx = state.data.coursework.findIndex((c) => c.id === editId);
                    if (idx >= 0) state.data.coursework[idx] = { ...state.data.coursework[idx], ...payload, id: editId };
                } else {
                    state.data.coursework.unshift({ ...payload, id: generateId('cw') });
                }
                state.data.updatedAt = new Date().toISOString();
                saveLocalPortfolioState();
            }

            event.target.reset();
            document.getElementById('cw-edit-id').value = '';
            renderAll();
            showToast('Tugas tersimpan!', 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    async function deleteCoursework(cwId) {
        if (!requireOwner()) return;
        const item = state.data.coursework.find((c) => c.id === cwId);
        if (!item || !window.confirm(`Hapus "${item.title}"?`)) return;

        try {
            if (state.isServerMode) {
                await apiRequest(`/api/portfolio/coursework/${encodeURIComponent(cwId)}`, { method: 'DELETE' });
                if (item.attachmentId) {
                    state.data.files = state.data.files.filter((f) => f.id !== item.attachmentId);
                }
            } else {
                if (item.attachmentId) {
                    await idbDeleteFile(item.attachmentId).catch(() => {});
                    state.data.files = state.data.files.filter((f) => f.id !== item.attachmentId);
                }
                state.data.updatedAt = new Date().toISOString();
                saveLocalPortfolioState();
            }
            state.data.coursework = state.data.coursework.filter((c) => c.id !== cwId);
            if (!state.isServerMode) saveLocalPortfolioState();
            renderAll();
            showToast('Tugas dihapus', 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    async function saveProfileFromStudio(event) {
        event.preventDefault();
        if (!requireOwner()) return;

        const profile = {
            name: document.getElementById('prof-name').value.trim() || 'Amar',
            brand: document.getElementById('prof-brand').value.trim() || 'Amar.dev',
            role: document.getElementById('prof-role').value.trim(),
            availability: document.getElementById('prof-availability').value.trim(),
            university: document.getElementById('prof-university').value.trim(),
            location: document.getElementById('prof-location').value.trim(),
            email: document.getElementById('prof-email').value.trim(),
            githubUrl: document.getElementById('prof-github').value.trim(),
            linkedinUrl: document.getElementById('prof-linkedin').value.trim(),
            marbookUrl: document.getElementById('prof-marbook-url').value.trim(),
            headline: document.getElementById('prof-headline').value.trim(),
            about: document.getElementById('prof-about').value.trim(),
            skills: document.getElementById('prof-skills').value.split(',').map((s) => s.trim()).filter(Boolean)
        };

        try {
            if (state.isServerMode) {
                const res = await apiRequest('/api/portfolio/profile', { method: 'PUT', json: profile });
                state.data.profile = res.profile;
            } else {
                state.data.profile = profile;
                state.data.updatedAt = new Date().toISOString();
                saveLocalPortfolioState();
            }
            renderAll();
            showToast('Profil diperbarui!', 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    async function exportPublishJson() {
        if (!requireOwner()) return;
        try {
            const exportPayload = cloneData(state.data);
            exportPayload.updatedAt = new Date().toISOString();
            const exportedFiles = [];

            for (const f of exportPayload.files || []) {
                try {
                    const { blob } = await getPortfolioFileBlob(f.id);
                    const buf = await blob.arrayBuffer();
                    exportedFiles.push({
                        id: f.id,
                        name: f.name,
                        type: f.type,
                        size: f.size || buf.byteLength,
                        createdAt: f.createdAt,
                        dataBase64: arrayBufferToBase64(buf)
                    });
                } catch (err) {
                    exportedFiles.push(f);
                }
            }
            exportPayload.files = exportedFiles;

            const jsonStr = JSON.stringify(exportPayload, null, 2);
            const blob = new Blob([jsonStr], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'portfolio.json';
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            showToast('portfolio.json siap untuk publish!', 'success');
        } catch (err) {
            showToast('Gagal export: ' + err.message, 'error');
        }
    }

    async function importPublishJson(file) {
        if (!requireOwner() || !file) return;
        try {
            const parsed = JSON.parse(await file.text());
            if (!parsed || !parsed.profile || !Array.isArray(parsed.projects) || !Array.isArray(parsed.coursework)) {
                throw new Error('Struktur portfolio.json tidak valid.');
            }
            if (state.isServerMode) {
                const res = await apiRequest('/api/portfolio/import', { method: 'POST', json: { portfolio: parsed } });
                state.data = res.portfolio;
            } else {
                state.data = parsed;
                for (const f of parsed.files || []) {
                    if (f.dataBase64) {
                        await idbPutFile({
                            id: f.id,
                            name: f.name,
                            type: f.type,
                            size: f.size,
                            data: base64ToArrayBuffer(f.dataBase64)
                        });
                    }
                }
                saveLocalPortfolioState();
            }
            renderAll();
            populateStudioProfileForm();
            showToast('portfolio.json berhasil diimpor!', 'success');
        } catch (err) {
            showToast('Gagal impor: ' + err.message, 'error');
        }
    }

    async function syncFromMarbook() {
        if (!requireOwner() || !state.isServerMode) return;
        try {
            const res = await apiRequest('/api/portfolio/sync-from-marbook', { method: 'POST' });
            await loadPortfolioData();
            renderAll();
            showToast(`Berhasil sinkron ${res.addedCount || 0} item dari Marbook!`, 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    // =====================================================
    // Event Listener
    // =====================================================

    function wireEvents() {
        const menuBtn = document.getElementById('btn-mobile-menu');
        const siteNav = document.getElementById('site-nav');
        menuBtn.addEventListener('click', () => {
            const open = siteNav.classList.toggle('open');
            menuBtn.setAttribute('aria-expanded', String(open));
        });
        siteNav.addEventListener('click', (e) => {
            if (e.target.closest('a')) {
                siteNav.classList.remove('open');
                menuBtn.setAttribute('aria-expanded', 'false');
            }
        });

        ['btn-open-marbook-nav', 'btn-open-marbook-hero', 'btn-launch-marbook-portal'].forEach((id) => {
            document.getElementById(id).addEventListener('click', (e) => {
                e.preventDefault();
                launchMarbook();
            });
        });

        document.getElementById('btn-config-marbook-url').addEventListener('click', () => openOwnerStudio('profile'));

        document.getElementById('btn-open-quick-marbook').addEventListener('click', () => {
            const val = safeHref(document.getElementById('quick-marbook-url').value);
            if (!val) {
                showToast('Masukkan URL http:// atau https:// yang valid.', 'error');
                return;
            }
            window.open(val, '_blank', 'noopener');
        });

        document.getElementById('btn-owner-studio').addEventListener('click', () => openOwnerStudio('projects'));
        document.getElementById('btn-footer-studio').addEventListener('click', () => openOwnerStudio('projects'));
        document.getElementById('btn-footer-publish').addEventListener('click', () => openOwnerStudio('publish'));
        document.getElementById('btn-add-project-inline').addEventListener('click', () => openOwnerStudio('projects'));
        document.getElementById('btn-add-cw-inline').addEventListener('click', () => openOwnerStudio('coursework'));

        document.getElementById('owner-login-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = document.getElementById('owner-username').value.trim();
            const password = document.getElementById('owner-password').value;
            const errEl = document.getElementById('owner-login-error');
            errEl.classList.add('hidden');

            try {
                await ensureBackendDetected();

                if (username.toLowerCase() !== OWNER_USERNAME) {
                    throw new Error('Hanya akun owner "amar" yang bisa membuka Mode Owner.');
                }

                if (state.isServerMode) {
                    const res = await apiRequest('/api/auth/login', {
                        method: 'POST',
                        json: { username, password }
                    });
                    state.token = res.token;
                    state.ownerSession = res.user;
                    localStorage.setItem(TOKEN_KEY, res.token);
                    localStorage.setItem(SESSION_KEY, JSON.stringify(res.user));
                } else {
                    const hash = await sha256Hex(password);
                    if (hash !== OWNER_PASS_SHA256) {
                        throw new Error('Password owner salah.');
                    }
                    state.ownerSession = { username: OWNER_USERNAME, displayName: 'Amar', role: 'owner' };
                    localStorage.setItem(SESSION_KEY, JSON.stringify(state.ownerSession));
                }

                e.target.reset();
                document.getElementById('owner-username').value = OWNER_USERNAME;
                closeModal('owner-login-modal');
                renderAll();
                openOwnerStudio('projects');
                showToast('Mode Owner terbuka!', 'success');
            } catch (err) {
                errEl.textContent = err.message;
                errEl.classList.remove('hidden');
            }
        });

        document.getElementById('btn-owner-logout').addEventListener('click', async () => {
            if (state.isServerMode && state.token) {
                await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
            }
            state.token = null;
            state.ownerSession = null;
            localStorage.removeItem(TOKEN_KEY);
            localStorage.removeItem(SESSION_KEY);
            closeModal('owner-studio-modal');
            renderAll();
            showToast('Mode Owner dikunci.', 'success');
        });

        document.getElementById('project-filters').addEventListener('click', (e) => {
            const btn = e.target.closest('[data-proj-cat]');
            if (!btn) return;
            state.projectCategory = btn.dataset.projCat;
            renderProjectFilters();
            renderProjectsGrid();
            observeReveals();
        });

        document.getElementById('project-search').addEventListener('input', (e) => {
            state.projectSearch = e.target.value.trim();
            renderProjectsGrid();
            observeReveals();
        });

        document.getElementById('projects-grid').addEventListener('click', (e) => {
            const btn = e.target.closest('[data-view-project]');
            if (btn) renderProjectDetailModal(btn.dataset.viewProject);
        });

        document.getElementById('cw-search').addEventListener('input', (e) => {
            state.cwSearch = e.target.value.trim();
            renderCourseworkList();
            observeReveals();
        });
        document.getElementById('cw-course-filter').addEventListener('change', (e) => {
            state.cwCourse = e.target.value;
            renderCourseworkList();
            observeReveals();
        });
        document.getElementById('cw-semester-filter').addEventListener('change', (e) => {
            state.cwSemester = e.target.value;
            renderCourseworkList();
            observeReveals();
        });
        document.getElementById('cw-type-filter').addEventListener('change', (e) => {
            state.cwType = e.target.value;
            renderCourseworkList();
            observeReveals();
        });

        document.getElementById('coursework-list').addEventListener('click', (e) => {
            const prevBtn = e.target.closest('[data-preview-cw-file]');
            const dlBtn = e.target.closest('[data-download-cw-file]');
            if (prevBtn) previewCourseworkFile(prevBtn.dataset.previewCwFile);
            else if (dlBtn) downloadCourseworkFile(dlBtn.dataset.downloadCwFile);
        });

        document.getElementById('preview-download-btn').addEventListener('click', () => {
            if (state.activePreviewFileId) downloadCourseworkFile(state.activePreviewFileId);
        });

        document.querySelectorAll('.studio-tab').forEach((tab) => {
            tab.addEventListener('click', () => switchStudioTab(tab.dataset.studioTab));
        });

        document.getElementById('studio-project-form').addEventListener('submit', saveProjectFromStudio);
        document.getElementById('btn-reset-proj-form').addEventListener('click', () => {
            document.getElementById('studio-project-form').reset();
            document.getElementById('proj-edit-id').value = '';
            document.getElementById('proj-year').value = '2026';
        });

        document.getElementById('studio-projects-list').addEventListener('click', (e) => {
            const editBtn = e.target.closest('[data-studio-edit-proj]');
            const delBtn = e.target.closest('[data-studio-del-proj]');
            if (editBtn) {
                const p = state.data.projects.find((x) => x.id === editBtn.dataset.studioEditProj);
                if (!p) return;
                document.getElementById('proj-edit-id').value = p.id;
                document.getElementById('proj-title').value = p.title || '';
                document.getElementById('proj-category').value = p.category || '';
                document.getElementById('proj-year').value = p.year || '2026';
                document.getElementById('proj-status').value = p.status || 'Selesai';
                document.getElementById('proj-repo').value = p.repoUrl || '';
                document.getElementById('proj-demo').value = p.demoUrl || '';
                document.getElementById('proj-tech').value = (p.tech || []).join(', ');
                document.getElementById('proj-summary').value = p.summary || '';
                document.getElementById('proj-highlights').value = (p.highlights || []).join('\n');
                document.getElementById('proj-featured').checked = Boolean(p.featured);
            } else if (delBtn) {
                deleteProject(delBtn.dataset.studioDelProj);
            }
        });

        document.getElementById('studio-cw-form').addEventListener('submit', saveCourseworkFromStudio);
        document.getElementById('btn-reset-cw-form').addEventListener('click', () => {
            document.getElementById('studio-cw-form').reset();
            document.getElementById('cw-edit-id').value = '';
        });

        document.getElementById('studio-cw-list').addEventListener('click', (e) => {
            const editBtn = e.target.closest('[data-studio-edit-cw]');
            const delBtn = e.target.closest('[data-studio-del-cw]');
            if (editBtn) {
                const c = state.data.coursework.find((x) => x.id === editBtn.dataset.studioEditCw);
                if (!c) return;
                document.getElementById('cw-edit-id').value = c.id;
                document.getElementById('cw-title').value = c.title || '';
                document.getElementById('cw-course').value = c.course || '';
                document.getElementById('cw-semester').value = c.semester || '';
                document.getElementById('cw-type').value = c.type || 'Tugas';
                document.getElementById('cw-status').value = c.status || 'Selesai';
                document.getElementById('cw-date').value = c.date || '';
                document.getElementById('cw-url').value = c.externalUrl || '';
                document.getElementById('cw-notes').value = c.notes || '';
            } else if (delBtn) {
                deleteCoursework(delBtn.dataset.studioDelCw);
            }
        });

        document.getElementById('studio-profile-form').addEventListener('submit', saveProfileFromStudio);
        document.getElementById('btn-export-portfolio-json').addEventListener('click', exportPublishJson);
        document.getElementById('import-portfolio-json').addEventListener('change', (e) => {
            const f = e.target.files && e.target.files[0];
            if (f) importPublishJson(f);
            e.target.value = '';
        });
        document.getElementById('btn-sync-marbook').addEventListener('click', syncFromMarbook);

        document.getElementById('btn-reset-local-portfolio').addEventListener('click', async () => {
            if (!requireOwner()) return;
            if (!window.confirm('Hapus cache lokal dan muat ulang data awal?')) return;
            localStorage.removeItem(LOCAL_PORTFOLIO_KEY);
            await idbClearFiles().catch(() => {});
            await loadPortfolioData();
            renderAll();
            populateStudioProfileForm();
            showToast('Cache lokal direset.', 'success');
        });

        document.addEventListener('click', (e) => {
            const target = e.target.closest('[data-close-modal]');
            if (target) closeModal(target.dataset.closeModal);
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal:not(.hidden)').forEach((m) => closeModal(m.id));
            }
        });
    }

    // =====================================================
    // Inisialisasi
    // =====================================================

    async function init() {
        setupMotionAndScroll();
        wireEvents();
        await ensureBackendDetected();

        if (state.isServerMode) {
            const savedToken = localStorage.getItem(TOKEN_KEY);
            if (savedToken) {
                state.token = savedToken;
                try {
                    const me = await apiRequest('/api/auth/me');
                    if (me && me.user && me.user.role === 'owner') {
                        state.ownerSession = me.user;
                    }
                } catch (err) {
                    // abaikan token tidak valid
                }
            }
        } else {
            try {
                const rawSession = localStorage.getItem(SESSION_KEY);
                if (rawSession) {
                    const parsed = JSON.parse(rawSession);
                    if (parsed && parsed.role === 'owner' && String(parsed.username || '').toLowerCase() === OWNER_USERNAME) {
                        state.ownerSession = parsed;
                    }
                }
            } catch (err) {
                // abaikan
            }
        }

        await loadPortfolioData();
        renderAll();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();

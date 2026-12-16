(function () {
    'use strict';

    const OWNER_USERNAME = 'amar';
    const OWNER_PASS_SHA256 = 'fa5320d12ee13d549f72906114b056fe436a73c4b701bf0ecbed8790592b2578';

    const TOKEN_KEY = 'marbook_token';
    const SESSION_KEY = 'marbook_session';
    const THEME_KEY = 'amar_portfolio_theme';
    const VISITOR_TASKS_KEY = 'amar_s2_visitor_checks_v1';
    const LOCAL_PORTFOLIO_KEY = 'amar_portfolio_local_v5';
    const LOCAL_FILES_DB = 'amar_portfolio_files_db';

    const DEFAULT_PORTFOLIO = {
        version: 2,
        updatedAt: '2026-12-14T12:58:00.000Z',
        profile: {
            name: 'Amar',
            brand: 'Amar.dev',
            role: 'Mahasiswa Informatika & Web Developer',
            university: 'Universitas Diponegoro (UNDIP)',
            location: 'Semarang, Indonesia',
            headline: 'Database tugas dan project Amar.',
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
        studyPlan: {
            journeyTitle: 'Kuliah S2 di Hungaria lewat Stipendium Hungaricum',
            goalTitle: 'Targetkan Stipendium Hungaricum siklus 2028.',
            goalSubtitle: 'Persiapan bahasa Inggris, riset kampus S2 Informatika di Hungaria, dan kelengkapan berkas beasiswa siklus 2028.',
            deadlineDate: '2028-01-15',
            deadlineLabel: '15 Jan 2028',
            prepWeeks: 35,
            prepBreakdown: '±27 minggu persiapan bahasa + ±8 minggu dokumen & aplikasi',
            targetLevel: 'B2 (IELTS 6.0+)',
            weeklyTargetHours: 6,
            weeklyTargetLabel: 'Target: 6 jam belajar / minggu',
            officialUrl: 'https://stipendiumhungaricum.hu/',
            milestones: [
                { id: 'ms-1', label: 'Naik ke B2', dates: '15 Des – 21 Jun 27', status: 'current', nowText: 'kamu di sini' },
                { id: 'ms-2', label: 'Tes resmi (IELTS 6.0)', dates: '21 Jun – 5 Jul 27', status: 'upcoming' },
                { id: 'ms-3', label: 'Esai & dokumen', dates: '5 Jul – 16 Agu 27', status: 'upcoming' },
            { id: 'ms-4', label: 'Kirim & wawancara', dates: '16 Agu – 15 Jan 28', status: 'upcoming' },
                { id: 'ms-5', label: 'Lolos!', dates: 'Jan 2028', status: 'goal' }
            ],
            weeklyTasks: [
                { id: 'wt-1', title: 'Ikut Vocab Challenge & rangkum 20 kosakata akademik', duration: '25 menit', category: 'Vocab', done: false },
                { id: 'wt-2', title: 'Latihan IELTS Reading 1 passage + evaluasi jawaban', duration: '45 menit', category: 'Reading', done: false },
                { id: 'wt-3', title: 'Listening BBC Learning English + shadowing pronunciation', duration: '30 menit', category: 'Listening', done: false },
                { id: 'wt-4', title: 'Riset program S2 Hungaria (ELTE / BME / Debrecen)', duration: '35 menit', category: 'Riset', done: false }
            ],
            weeklySchedule: [
                { day: 'Sen', focus: 'Grammar & Tenses' },
                { day: 'Sel', focus: 'Vocab 20 Kata' },
                { day: 'Rab', focus: 'BBC Listening' },
                { day: 'Kam', focus: 'IELTS Reading' },
                { day: 'Jum', focus: 'Writing Practice' },
                { day: 'Sab', focus: 'Mini Simulation' },
                { day: 'Min', focus: 'Riset & Review' }
            ],
            learnTopics: [
                'Grammar fundamental menuju B2: 12 Tenses, Passive Voice, Complex Sentences, dan Conditionals',
                'Academic Vocabulary & Collocations untuk IELTS Writing & Reading',
                'Format tes IELTS Academic (Listening, Reading, Writing Task 1-2, Speaking)',
                'Riset kurikulum S2 Computer Science / AI di kampus Hungaria (ELTE, BME, Szeged, Debrecen)',
                'Bangun portofolio riset & project coding konsisten di GitHub'
            ],
            documentsChecklist: [
                'Motivation Letter spesifik untuk universitas tujuan di Hungaria',
                'Transkrip nilai akademik & ijazah (terjemahan tersumpah Bahasa Inggris)',
                'Sertifikat IELTS Academic (target minimal 6.0 - 6.5 sesuai syarat prodi)',
                '2 Surat Rekomendasi dosen pembimbing atau mentor project',
                'Medical Certificate resmi sesuai ketentuan Tempus Public Foundation',
                'Paspor aktif & registrasi online portal DreamApply + mitra Indonesia'
            ],
            budgetItems: [
                { label: 'Tes Resmi IELTS Academic (IDP / British Council)', cost: 'Rp 3.100.000 - Rp 3.500.000' },
                { label: 'Terjemahan Tersumpah Ijazah & Transkrip', cost: 'Rp 500.000 - Rp 1.000.000' },
                { label: 'Medical Check-Up & Surat Kesehatan Resmi', cost: 'Rp 400.000 - Rp 800.000' },
                { label: 'Biaya Aplikasi Stipendium Hungaricum & Visa', cost: 'Gratis (ditanggung beasiswa)' }
            ],
            learningSources: [
                {
                    id: 'src-bc',
                    badge: 'BC',
                    name: 'British Council LearnEnglish',
                    url: 'https://learnenglish.britishcouncil.org/',
                    description: 'Grammar, vocabulary, listening, dan reading dari dasar sampai lanjutan.',
                    focus: 'Grammar & Vocab'
                },
                {
                    id: 'src-ielts',
                    badge: 'IELTS',
                    name: 'IELTS.org',
                    url: 'https://ielts.org/',
                    description: 'Memahami format tes, sistem penilaian, dan contoh materi.',
                    focus: 'Format & Kriteria Tes'
                },
                {
                    id: 'src-bbc',
                    badge: 'BBC',
                    name: 'BBC Learning English',
                    url: 'https://www.bbc.co.uk/learningenglish',
                    description: 'Meningkatkan listening, pronunciation, dan vocabulary.',
                    focus: 'Listening & Pronunciation'
                },
                {
                    id: 'src-cam',
                    badge: 'CAM',
                    name: 'Cambridge IELTS Practice Tests',
                    url: 'https://www.cambridge.org/',
                    description: 'Buku latihan simulasi IELTS Academic dengan soal-soal latihan dan audio.',
                    focus: 'Simulasi Soal & Audio'
                }
            ]
        },
        notes: [
            {
                id: 'note-welcome',
                author: 'Amar',
                tag: 'Fase Naik ke B2',
                message: 'Kuliah S2 di Hungaria lewat Stipendium Hungaricum (2028) — Keep Going!',
                created_at: '2026-12-15T10:57:00.000Z'
            },
            {
                id: 'note-ex-1',
                author: 'allina ntonn',
                tag: 'Fase Naik ke B1',
                message: 'Kuliah S2 di Korea lewat GKS Korea (S2/S3)',
                created_at: '2026-12-15T11:20:00.000Z'
            },
            {
                id: 'note-ex-2',
                author: 'Nadia · Pejuang Beasiswa',
                tag: 'Persiapan IELTS',
                message: 'Lulus IELTS Academic 6.5+ dan riset prodi ELTE / BME Budapest sebelum pembukaan 2028!',
                created_at: '2026-12-15T11:45:00.000Z'
            },
            {
                id: 'note-ex-3',
                author: 'Raka · Informatika',
                tag: 'Keep Going!',
                message: 'Konsisten belajar 20 vocab per hari & rapihin portofolio GitHub sampai berangkat kuliah S2!',
                created_at: '2026-12-15T12:10:00.000Z'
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
        supabaseNotesReady: false,
        supabaseNotesMode: 'local',
        visitorChecks: {},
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

                observeReveals();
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
                    if (!state.data.studyPlan || typeof state.data.studyPlan !== 'object') {
                        state.data.studyPlan = cloneData(DEFAULT_PORTFOLIO.studyPlan);
                    }
                    if (!Array.isArray(state.data.notes)) {
                        state.data.notes = cloneData(DEFAULT_PORTFOLIO.notes);
                    }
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
        if (!baseData.studyPlan || typeof baseData.studyPlan !== 'object') {
            baseData.studyPlan = cloneData(DEFAULT_PORTFOLIO.studyPlan);
        }
        if (!Array.isArray(baseData.notes)) {
            baseData.notes = cloneData(DEFAULT_PORTFOLIO.notes);
        }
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

    function applyTheme(theme) {
        const normalized = theme === 'light' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', normalized);
        try {
            localStorage.setItem(THEME_KEY, normalized);
        } catch (err) {
            // abaikan
        }
        const btn = document.getElementById('btn-theme-toggle');
        const sunIcon = document.getElementById('icon-sun');
        const moonIcon = document.getElementById('icon-moon');
        const label = document.getElementById('theme-label');
        if (sunIcon) sunIcon.classList.toggle('hidden', normalized === 'light');
        if (moonIcon) moonIcon.classList.toggle('hidden', normalized === 'dark');
        if (label) label.textContent = normalized === 'dark' ? 'Light' : 'Dark';
        if (btn) {
            btn.setAttribute('aria-pressed', normalized === 'light' ? 'true' : 'false');
            btn.title = normalized === 'dark' ? 'Ubah ke tampilan Light' : 'Ubah ke tampilan Dark';
        }
    }

    function setupThemeToggle() {
        let initial = document.documentElement.getAttribute('data-theme') || 'dark';
        try {
            const saved = localStorage.getItem(THEME_KEY);
            if (saved === 'light' || saved === 'dark') initial = saved;
        } catch (err) {
            // abaikan
        }
        applyTheme(initial);
        const btn = document.getElementById('btn-theme-toggle');
        if (btn) {
            btn.addEventListener('click', () => {
                const current = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
                applyTheme(current === 'dark' ? 'light' : 'dark');
            });
        }
    }

    function renderAll() {
        renderOwnerUi();
        renderProfileSection();
        renderStudyPlanSection();
        renderProjectFilters();
        renderProjectsGrid();
        renderCourseworkFilters();
        renderCourseworkList();
        renderNotesSection();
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
        const editS2Btn = document.getElementById('btn-edit-s2-inline');
        if (editS2Btn) editS2Btn.classList.toggle('hidden', !owner);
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
        const notesCount = (state.data.notes || []).length;

        document.getElementById('stat-projects-count').textContent = String(projectsCount);
        document.getElementById('stat-coursework-count').textContent = String(cwCount);
        const notesStatEl = document.getElementById('stat-notes-count');
        if (notesStatEl) notesStatEl.textContent = String(notesCount);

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
            target_s2: 'Hungaria 2028',
            project: projectsCount,
            tugas: cwCount,
            catatan: notesCount,
            marbook: state.isServerMode ? 'server-drive-d' : (p.marbookUrl ? 'terhubung' : 'siap')
        };
        document.getElementById('terminal-profile-json').textContent = JSON.stringify(terminalJson, null, 2);
    }

    function formatDeadlineLabel(dateStr, fallbackLabel) {
        if (fallbackLabel) return fallbackLabel;
        if (!dateStr) return '15 Jan 2028';
        const d = new Date(dateStr + 'T00:00:00Z');
        if (Number.isNaN(d.getTime())) return dateStr;
        return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
    }

    function getStudyPlan() {
        const sp = state.data.studyPlan && typeof state.data.studyPlan === 'object'
            ? state.data.studyPlan
            : cloneData(DEFAULT_PORTFOLIO.studyPlan);
        const def = DEFAULT_PORTFOLIO.studyPlan;
        return {
            ...def,
            ...sp,
            weeklyTasks: Array.isArray(sp.weeklyTasks) ? sp.weeklyTasks : def.weeklyTasks,
            weeklySchedule: Array.isArray(sp.weeklySchedule) && sp.weeklySchedule.length ? sp.weeklySchedule : def.weeklySchedule,
            learnTopics: Array.isArray(sp.learnTopics) && sp.learnTopics.length ? sp.learnTopics : def.learnTopics,
            documentsChecklist: Array.isArray(sp.documentsChecklist) && sp.documentsChecklist.length ? sp.documentsChecklist : def.documentsChecklist,
            budgetItems: Array.isArray(sp.budgetItems) && sp.budgetItems.length ? sp.budgetItems : def.budgetItems,
            milestones: Array.isArray(sp.milestones) && sp.milestones.length ? sp.milestones : def.milestones,
            learningSources: Array.isArray(sp.learningSources) && sp.learningSources.length ? sp.learningSources : def.learningSources
        };
    }

    function isTaskChecked(task) {
        if (!isOwner() && Object.prototype.hasOwnProperty.call(state.visitorChecks, task.id)) {
            return Boolean(state.visitorChecks[task.id]);
        }
        return Boolean(task.done || task.completed);
    }

    function renderStudyPlanSection() {
        const sp = getStudyPlan();
        state.data.studyPlan = sp;

        const deadlineMs = new Date((sp.deadlineDate || '2028-01-15') + 'T23:59:59Z').getTime();
        const weeksLeft = Number.isFinite(deadlineMs)
            ? Math.max(0, Math.ceil((deadlineMs - Date.now()) / (7 * 24 * 60 * 60 * 1000)))
            : 56;

        const setEl = (id, text) => {
            const el = document.getElementById(id);
            if (el) el.textContent = text;
        };

        setEl('s2-goal-title', sp.goalTitle || 'Targetkan Stipendium Hungaricum siklus 2028.');
        setEl('s2-goal-subtitle', sp.goalSubtitle || '');
        setEl('s2-weeks-left', String(weeksLeft));
        setEl('s2-prep-weeks', String(sp.prepWeeks || 35));
        setEl('s2-prep-breakdown', sp.prepBreakdown || '');
        setEl('s2-target-level', sp.targetLevel || 'B2 (IELTS 6.0+)');
        const deadlineText = formatDeadlineLabel(sp.deadlineDate, sp.deadlineLabel);
        setEl('s2-deadline-label', deadlineText);
        setEl('s2-weekly-target', sp.weeklyTargetLabel || `Target: ${sp.weeklyTargetHours || 6} jam belajar / minggu`);

        setEl('coh-journey-title', sp.journeyTitle || sp.goalTitle || 'Kuliah S2 di Hungaria lewat Stipendium Hungaricum');
        setEl('coh-pill-level', `Target ${sp.targetLevel || 'B2 IELTS 6.0+'}`);
        setEl('coh-pill-deadline', `Deadline ${deadlineText}`);
        setEl('coh-pill-weeks', `± ${weeksLeft} minggu lagi`);

        const officialLink = document.getElementById('s2-official-link');
        if (officialLink) {
            officialLink.href = safeHref(sp.officialScholarshipUrl || sp.officialUrl) || 'https://stipendiumhungaricum.hu/';
        }

        const tasks = sp.weeklyTasks || [];
        const doneCount = tasks.filter((t) => isTaskChecked(t)).length;
        setEl('s2-weekly-progress', `${doneCount} dari ${tasks.length} target selesai`);

        // Render Circle of Hope Milestone Stepper & Bento Summary
        const milestones = Array.isArray(sp.milestones) && sp.milestones.length ? sp.milestones : DEFAULT_PORTFOLIO.studyPlan.milestones;
        const timelineEl = document.getElementById('coh-timeline');
        if (timelineEl) {
            timelineEl.innerHTML = milestones.map((ms, idx) => {
                const isCurrent = ms.status === 'current';
                const isGoal = ms.status === 'goal';
                const nodeSymbol = isGoal ? '★' : String(idx + 1);
                return `
                    <div class="coh-stage ${isCurrent ? 'is-current' : ''} ${isGoal ? 'is-goal' : ''}">
                        <span class="coh-node mono" aria-hidden="true">${nodeSymbol}</span>
                        <div>
                            <div class="coh-stage-label">${escapeHtml(ms.label || '')}</div>
                            ${ms.dates ? `<div class="coh-stage-dates mono">${escapeHtml(ms.dates)}</div>` : ''}
                            ${isCurrent ? `<span class="coh-now-tag">${escapeHtml(ms.nowText || 'kamu di sini')}</span>` : ''}
                        </div>
                    </div>
                `;
            }).join('');
        }

        const phasesOnly = milestones.filter((m) => m.status !== 'goal');
        const activePhase = phasesOnly.find((m) => m.status === 'current') || phasesOnly[0];
        const monthUpper = new Date().toLocaleDateString('id-ID', { month: 'long' }).toUpperCase();
        setEl('coh-year-flow', phasesOnly.map((m) => m.label).join(' → '));
        setEl('coh-year-sub', `${phasesOnly.length} fase dalam strategimu`);
        setEl('coh-month-kicker', `BULAN INI · ${monthUpper}`);
        setEl('coh-month-title', activePhase ? `Fase ${activePhase.label}` : 'Fase Persiapan');
        setEl('coh-weekly-count', `${doneCount} dari ${tasks.length} target selesai`);

        const nextTask = tasks.find((t) => !isTaskChecked(t));
        if (nextTask) {
            setEl('coh-today-title', nextTask.title || nextTask.text || 'Fokus belajar bahasa');
            setEl('coh-today-meta', nextTask.duration || 'Target minggu ini');
        } else {
            setEl('coh-today-title', 'Semua target minggu ini selesai!');
            setEl('coh-today-meta', 'Keep going — siap lanjut fase berikutnya');
        }

        const tasksListEl = document.getElementById('s2-weekly-tasks-list');
        if (tasksListEl) {
            tasksListEl.innerHTML = tasks.length
                ? tasks.map((t) => {
                    const checked = isTaskChecked(t);
                    const labelText = t.title || t.text || t.name || 'Target belajar';
                    const durationText = t.duration || t.estimate || '';
                    return `
                        <label class="s2-task-item ${checked ? 'is-done' : ''}">
                            <input type="checkbox" class="s2-task-check" data-study-task-id="${escapeHtml(t.id)}" ${checked ? 'checked' : ''} />
                            <div>
                                <div class="s2-task-title">${escapeHtml(labelText)}</div>
                                ${durationText ? `<div class="s2-task-meta">${escapeHtml(durationText)}</div>` : ''}
                            </div>
                        </label>
                    `;
                }).join('')
                : '<p class="muted-text">Belum ada target mingguan.</p>';
        }

        const scheduleEl = document.getElementById('s2-weekly-schedule');
        if (scheduleEl) {
            scheduleEl.innerHTML = (sp.weeklySchedule || []).map((slot) => `
                <div class="week-day-box">
                    <div class="week-day-name">${escapeHtml(slot.day || '')}</div>
                    <div class="week-day-focus">${escapeHtml(slot.focus || slot.topic || '')}</div>
                    ${slot.time ? `<div class="week-day-time">${escapeHtml(slot.time)}</div>` : ''}
                </div>
            `).join('');
        }

        const learnEl = document.getElementById('s2-learn-list');
        if (learnEl) {
            learnEl.innerHTML = (sp.learnTopics || []).map((item) => {
                const txt = typeof item === 'string' ? item : (item.title || item.label || '');
                return `<li>${escapeHtml(txt)}</li>`;
            }).join('');
        }

        const docsEl = document.getElementById('s2-docs-list');
        if (docsEl) {
            docsEl.innerHTML = (sp.documentsChecklist || []).map((item) => {
                const txt = typeof item === 'string' ? item : (item.title || item.label || '');
                return `<li>${escapeHtml(txt)}</li>`;
            }).join('');
        }

        const budgetEl = document.getElementById('s2-budget-list');
        if (budgetEl) {
            budgetEl.innerHTML = (sp.budgetItems || []).map((item) => {
                if (typeof item === 'string') return `<div class="budget-row"><span>${escapeHtml(item)}</span></div>`;
                return `<div class="budget-row"><span>${escapeHtml(item.label || item.name || '')}</span>${item.cost ? `<span class="budget-cost">${escapeHtml(item.cost)}</span>` : ''}</div>`;
            }).join('');
        }

        const resourcesEl = document.getElementById('s2-resources-grid');
        if (resourcesEl) {
            resourcesEl.innerHTML = (sp.learningSources || []).map((src, idx) => {
                const href = safeHref(src.url) || '#';
                return `
                    <a href="${escapeHtml(href)}" target="_blank" rel="noopener" class="tech-card resource-card reveal" style="--stagger: ${Math.min(idx * 70, 280)}ms">
                        <div class="resource-top">
                            <span class="resource-badge">${escapeHtml(src.code || src.badge || 'WEB')}</span>
                            ${src.focus ? `<span class="badge badge-neutral">${escapeHtml(src.focus)}</span>` : ''}
                        </div>
                        <h4 class="resource-title">${escapeHtml(src.name || '')}</h4>
                        <p class="muted-text">${escapeHtml(src.description || '')}</p>
                        <span class="muted-xs mono">${escapeHtml(src.buttonLabel || 'Buka website')} -></span>
                    </a>
                `;
            }).join('');
        }
    }

    function getPortfolioSupabaseConfig() {
        return {
            ownerEmail: 'naufalamar36@gmail.com',
            ownerUid: '66d2dc80-0930-4770-90e6-2a74f8188a4e',
            bucket: 'marbook-files',
            hopeFolder: 'circle-of-hope',
            notesTable: 'guest_notes',
            ...(window.PORTFOLIO_SUPABASE_CONFIG || {})
        };
    }

    async function readJsonFromSupabaseStorage(sb, bucket, fullPath) {
        try {
            const { data, error } = await sb.storage.from(bucket).download(fullPath);
            if (!error && data) {
                return JSON.parse(await data.text());
            }
        } catch (err) {
            // fallback public URL
        }
        try {
            const pub = sb.storage.from(bucket).getPublicUrl(fullPath);
            const url = pub && pub.data && pub.data.publicUrl;
            if (url) {
                const res = await fetch(url, { cache: 'no-store' });
                if (res.ok) return await res.json();
            }
        } catch (err) {
            // abaikan
        }
        return null;
    }

    async function syncNotesFromSupabaseIfAvailable() {
        const sb = window.portfolioSupabase;
        if (!sb || state.isServerMode) return;
        const cfg = getPortfolioSupabaseConfig();

        // 1. Prioritas utama: Supabase Storage (bucket marbook-files / folder circle-of-hope)
        try {
            const { data: listData, error: listErr } = await sb.storage
                .from(cfg.bucket)
                .list(cfg.hopeFolder, { limit: 100, sortBy: { column: 'created_at', order: 'desc' } });
            if (!listErr && Array.isArray(listData)) {
                state.supabaseNotesReady = true;
                state.supabaseNotesMode = 'storage';
                const jsonFiles = listData.filter((f) => f && f.name && f.name.endsWith('.json') && !f.name.startsWith('.'));
                if (jsonFiles.length > 0) {
                    const loaded = await Promise.all(
                        jsonFiles.slice(0, 60).map(async (f) => {
                            const fullPath = `${cfg.hopeFolder}/${f.name}`;
                            const parsed = await readJsonFromSupabaseStorage(sb, cfg.bucket, fullPath);
                            if (parsed && parsed.author && parsed.message) {
                                return {
                                    ...parsed,
                                    id: parsed.id || f.name.replace(/\.json$/, ''),
                                    storagePath: fullPath,
                                    created_at: parsed.created_at || parsed.createdAt || f.created_at || new Date().toISOString()
                                };
                            }
                            return null;
                        })
                    );
                    const valid = loaded.filter(Boolean).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
                    if (valid.length > 0) {
                        state.data.notes = valid;
                    }
                }
                return;
            }
        } catch (err) {
            // lanjut cek tabel fallback
        }

        // 2. Fallback opsional: tabel guest_notes jika tersedia
        try {
            const { data, error } = await sb
                .from(cfg.notesTable)
                .select('id, author, tag, message, created_at')
                .order('created_at', { ascending: false })
                .limit(60);
            if (!error) {
                state.supabaseNotesReady = true;
                state.supabaseNotesMode = 'table';
                if (Array.isArray(data) && data.length > 0) {
                    state.data.notes = data;
                }
                return;
            }
        } catch (err) {
            // abaikan
        }

        state.supabaseNotesReady = false;
        state.supabaseNotesMode = 'local';
    }

    function formatNoteDate(isoStr) {
        if (!isoStr) return 'Baru saja';
        const d = new Date(isoStr);
        if (Number.isNaN(d.getTime())) return String(isoStr);
        return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    }

    function renderNotesSection() {
        const notes = Array.isArray(state.data.notes) ? state.data.notes : [];
        const statEl = document.getElementById('stat-notes-count');
        if (statEl) statEl.textContent = String(notes.length);

        const hintEl = document.getElementById('notes-sync-hint');
        if (hintEl) {
            if (state.isServerMode) {
                hintEl.textContent = 'Terhubung ke server lokal — semua harapan tersimpan di Drive D.';
            } else if (state.supabaseNotesReady && state.supabaseNotesMode === 'storage') {
                hintEl.textContent = 'Terhubung ke Supabase Storage (circle-of-hope) — semua orang bisa pasang harapan.';
            } else if (state.supabaseNotesReady) {
                hintEl.textContent = 'Terhubung ke Supabase — semua harapan tampil untuk semua pengunjung.';
            } else {
                hintEl.textContent = 'Mode lokal (aktifkan policy Supabase Storage circle-of-hope agar harapan tampil ke semua orang).';
            }
        }

        const gridEl = document.getElementById('notes-grid');
        if (!gridEl) return;
        if (!notes.length) {
            gridEl.innerHTML = '<div class="tech-card empty-box"><h3>Belum ada harapan</h3><p class="muted-text">Jadilah orang pertama yang memasang harapan di Circle of Hope — Keep Going!</p></div>';
            return;
        }

        const owner = isOwner();
        gridEl.innerHTML = notes.map((note, idx) => {
            const author = note.author || 'Anonim';
            const initial = String(author).trim().charAt(0).toUpperCase() || 'T';
            const tag = note.tag || 'Keep Going!';
            const message = note.message || '';
            const created = formatNoteDate(note.created_at || note.createdAt);
            return `
                <article class="tech-card note-card" style="--stagger: ${Math.min(idx * 45, 225)}ms">
                    <div class="hope-card-main">
                        <div class="hope-badges" aria-hidden="true">
                            <span class="hope-index mono">${idx + 1}</span>
                            <span class="note-avatar">${escapeHtml(initial)}</span>
                        </div>
                        <div class="hope-content">
                            <div class="hope-top-row">
                                <span class="note-author-name">${escapeHtml(author)}</span>
                                <span class="muted-xs mono">${escapeHtml(created)}</span>
                            </div>
                            <p class="note-message">${escapeHtml(message)}</p>
                            <div class="hope-meta-row">
                                <span class="hope-phase-pill">${escapeHtml(tag)}</span>
                            </div>
                        </div>
                    </div>
                    ${owner ? `<div class="hope-actions-right"><button type="button" class="btn btn-danger btn-sm" data-del-note="${escapeHtml(String(note.id))}">Hapus</button></div>` : ''}
                </article>
            `;
        }).join('');
    }

    async function handleGuestNoteSubmit(event) {
        event.preventDefault();
        const authorInput = document.getElementById('note-author');
        const tagInput = document.getElementById('note-tag');
        const msgInput = document.getElementById('note-message');
        const author = (authorInput.value || '').trim().slice(0, 40);
        const tag = (tagInput.value || 'Keep Going!').trim().slice(0, 30);
        const message = (msgInput.value || '').trim().slice(0, 300);

        if (!author || !message) {
            showToast('Isi nama dan harapan kamu dulu ya.', 'error');
            return;
        }

        const submitBtn = event.target.querySelector('button[type="submit"]');
        if (submitBtn) submitBtn.disabled = true;

        try {
            let toastMsg = 'Harapan kamu berhasil dipasang!';
            if (state.isServerMode) {
                const res = await apiRequest('/api/portfolio/notes', {
                    method: 'POST',
                    json: { author, tag, message }
                });
                state.data.notes.unshift(res.note);
            } else if (window.portfolioSupabase) {
                const cfg = getPortfolioSupabaseConfig();
                const entryId = generateId('hope');
                const entry = {
                    id: entryId,
                    author,
                    tag,
                    message,
                    created_at: new Date().toISOString()
                };
                const fullPath = `${cfg.hopeFolder}/${entryId}.json`;
                const blob = new Blob([JSON.stringify(entry)], { type: 'application/json' });
                let savedRemote = false;

                try {
                    const { error: upErr } = await window.portfolioSupabase.storage
                        .from(cfg.bucket)
                        .upload(fullPath, blob, { contentType: 'application/json', upsert: false });
                    if (!upErr) {
                        state.supabaseNotesReady = true;
                        state.supabaseNotesMode = 'storage';
                        state.data.notes.unshift({ ...entry, storagePath: fullPath });
                        toastMsg = 'Harapan tersimpan di Supabase Storage!';
                        savedRemote = true;
                    }
                } catch (err) {
                    // lanjut fallback tabel / lokal
                }

                if (!savedRemote && state.supabaseNotesMode === 'table') {
                    const { data, error } = await window.portfolioSupabase
                        .from(cfg.notesTable)
                        .insert([{ author, tag, message }])
                        .select('id, author, tag, message, created_at')
                        .single();
                    if (!error && data) {
                        state.data.notes.unshift(data);
                        savedRemote = true;
                    }
                }

                if (!savedRemote) {
                    state.data.notes.unshift(entry);
                    state.data.updatedAt = new Date().toISOString();
                    saveLocalPortfolioState();
                    toastMsg = 'Harapan disimpan di browser (aktifkan policy upload circle-of-hope di Supabase Storage agar tampil ke semua orang).';
                }
            } else {
                state.data.notes.unshift({
                    id: generateId('hope'),
                    author,
                    tag,
                    message,
                    created_at: new Date().toISOString()
                });
                state.data.updatedAt = new Date().toISOString();
                saveLocalPortfolioState();
            }

            msgInput.value = '';
            const countEl = document.getElementById('note-char-count');
            if (countEl) countEl.textContent = '0 / 300';
            renderNotesSection();
            showToast(toastMsg, 'success');
        } catch (err) {
            showToast('Gagal menyimpan harapan: ' + err.message, 'error');
        } finally {
            if (submitBtn) submitBtn.disabled = false;
        }
    }

    async function deleteGuestNote(noteId) {
        if (!requireOwner()) return;
        const targetNote = (state.data.notes || []).find((n) => String(n.id) === String(noteId));
        if (!targetNote) return;
        if (!window.confirm('Hapus harapan ini?')) return;

        try {
            if (state.isServerMode) {
                await apiRequest(`/api/portfolio/notes/${encodeURIComponent(noteId)}`, { method: 'DELETE' });
            } else if (window.portfolioSupabase && state.supabaseNotesReady) {
                const cfg = getPortfolioSupabaseConfig();
                if (state.supabaseNotesMode === 'storage') {
                    const pathToDel = targetNote.storagePath || `${cfg.hopeFolder}/${targetNote.id}.json`;
                    await window.portfolioSupabase.storage.from(cfg.bucket).remove([pathToDel]);
                } else {
                    const { error } = await window.portfolioSupabase
                        .from(cfg.notesTable)
                        .delete()
                        .eq('id', noteId);
                    if (error) throw new Error(error.message);
                }
            }
            state.data.notes = state.data.notes.filter((n) => String(n.id) !== String(noteId));
            saveLocalPortfolioState();
            renderNotesSection();
            showToast('Harapan dihapus.', 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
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
        populateStudioStudyForm();
        renderStudioLists();
        openModal('owner-studio-modal');
    }

    function switchStudioTab(tabName) {
        state.activeStudioTab = tabName;
        document.querySelectorAll('.studio-tab').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.studioTab === tabName);
        });
        ['projects', 'coursework', 'study', 'profile', 'publish'].forEach((panel) => {
            const el = document.getElementById('studio-panel-' + panel);
            if (el) el.classList.toggle('hidden', panel !== tabName);
        });
    }

    function populateStudioStudyForm() {
        const sp = getStudyPlan();
        const setVal = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.value = val;
        };
        setVal('s2-input-title', sp.journeyTitle || sp.goalTitle || '');
        setVal('s2-input-deadline', sp.deadlineDate || '2028-01-15');
        setVal('s2-input-level', sp.targetLevel || 'B2 (IELTS 6.0+)');
        setVal('s2-input-weekly', sp.weeklyTargetLabel || `Target: ${sp.weeklyTargetHours || 6} jam belajar / minggu`);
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
                            <div class="muted-xs mono">${escapeHtml(c.course || '')}${c.semester ? ' · ' + escapeHtml(c.semester) : ''}${fileRec ? ' · File: ' + escapeHtml(fileRec.name) : ''}</div>
                        </div>
                        <div class="studio-item-actions">
                            <button type="button" class="btn btn-ghost btn-sm" data-studio-edit-cw="${escapeHtml(c.id)}">Edit</button>
                            <button type="button" class="btn btn-danger btn-sm" data-studio-del-cw="${escapeHtml(c.id)}">Hapus</button>
                        </div>
                    </div>
                `;
            })
            .join('') || '<p class="muted-text">Belum ada tugas tersimpan.</p>';

        const s2TasksEl = document.getElementById('studio-s2-tasks-list');
        if (s2TasksEl) {
            const sp = getStudyPlan();
            s2TasksEl.innerHTML = (sp.weeklyTasks || [])
                .map((t) => `
                    <div class="studio-item-row">
                        <div class="studio-item-info">
                            <div class="studio-item-title">${escapeHtml(t.title || t.text || '')}</div>
                            <div class="muted-xs mono">${escapeHtml(t.duration || 'Mingguan')} · ${t.done ? 'Selesai' : 'Aktif'}</div>
                        </div>
                        <div class="studio-item-actions">
                            <button type="button" class="btn btn-danger btn-sm" data-studio-del-s2-task="${escapeHtml(t.id)}">Hapus</button>
                        </div>
                    </div>
                `)
                .join('') || '<p class="muted-text">Belum ada target mingguan.</p>';
        }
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
                course: document.getElementById('cw-course').value.trim() || 'Umum',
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

    async function persistStudyPlan(nextStudyPlan) {
        if (state.isServerMode) {
            const res = await apiRequest('/api/portfolio/study', { method: 'PUT', json: nextStudyPlan });
            state.data.studyPlan = res.studyPlan;
        } else {
            state.data.studyPlan = nextStudyPlan;
            state.data.updatedAt = new Date().toISOString();
            saveLocalPortfolioState();
        }
    }

    async function saveStudyGoalFromStudio(event) {
        event.preventDefault();
        if (!requireOwner()) return;
        const sp = cloneData(getStudyPlan());
        const nextTitle = document.getElementById('s2-input-title').value.trim();
        if (nextTitle) {
            sp.journeyTitle = nextTitle;
            sp.goalTitle = nextTitle;
        }
        sp.deadlineDate = document.getElementById('s2-input-deadline').value.trim() || sp.deadlineDate;
        sp.deadlineLabel = formatDeadlineLabel(sp.deadlineDate, '');
        sp.targetLevel = document.getElementById('s2-input-level').value.trim() || sp.targetLevel;
        const weeklyRaw = document.getElementById('s2-input-weekly').value.trim();
        if (weeklyRaw) {
            const parsedNum = Number(weeklyRaw);
            if (Number.isFinite(parsedNum) && parsedNum > 0) {
                sp.weeklyTargetHours = parsedNum;
                sp.weeklyTargetLabel = `Target: ${parsedNum} jam belajar / minggu`;
            } else {
                sp.weeklyTargetLabel = weeklyRaw;
            }
        }
        try {
            await persistStudyPlan(sp);
            renderAll();
            showToast('Target S2 diperbarui!', 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    async function addStudyTaskFromStudio(event) {
        event.preventDefault();
        if (!requireOwner()) return;
        const title = document.getElementById('s2-task-title').value.trim();
        const duration = document.getElementById('s2-task-duration').value.trim() || '25 menit';
        if (!title) return;
        const sp = cloneData(getStudyPlan());
        sp.weeklyTasks.push({ id: generateId('wt'), title, duration, category: 'Mingguan', done: false });
        try {
            await persistStudyPlan(sp);
            event.target.reset();
            renderAll();
            showToast('Target mingguan ditambahkan!', 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    }

    async function deleteStudyTaskFromStudio(taskId) {
        if (!requireOwner()) return;
        const sp = cloneData(getStudyPlan());
        sp.weeklyTasks = (sp.weeklyTasks || []).filter((t) => t.id !== taskId);
        try {
            await persistStudyPlan(sp);
            renderAll();
            showToast('Target mingguan dihapus.', 'success');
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
        const editS2Inline = document.getElementById('btn-edit-s2-inline');
        if (editS2Inline) editS2Inline.addEventListener('click', () => openOwnerStudio('study'));
        const cohEditBtn = document.getElementById('btn-coh-edit-goal');
        if (cohEditBtn) cohEditBtn.addEventListener('click', () => openOwnerStudio('study'));

        const tasksContainer = document.getElementById('s2-weekly-tasks-list');
        if (tasksContainer) {
            tasksContainer.addEventListener('change', async (e) => {
                const cb = e.target.closest('[data-study-task-id]');
                if (!cb) return;
                const taskId = cb.dataset.studyTaskId;
                const checked = Boolean(cb.checked);
                if (isOwner()) {
                    const sp = cloneData(getStudyPlan());
                    const target = sp.weeklyTasks.find((t) => t.id === taskId);
                    if (target) target.done = checked;
                    await persistStudyPlan(sp).catch(() => {});
                } else {
                    state.visitorChecks[taskId] = checked;
                    try {
                        localStorage.setItem(VISITOR_TASKS_KEY, JSON.stringify(state.visitorChecks));
                    } catch (err) {
                        // abaikan
                    }
                }
                renderStudyPlanSection();
                observeReveals();
            });
        }

        document.querySelectorAll('.accordion-item').forEach((item) => {
            if (item.tagName === 'DETAILS') return;
            const trigger = item.querySelector('button, .accordion-trigger, .accordion-header');
            if (!trigger) return;
            const targetId = trigger.getAttribute('aria-controls');
            const body = targetId ? document.getElementById(targetId) : item.querySelector('.accordion-body, .accordion-content');
            const usesHiddenAttr = body ? body.hasAttribute('hidden') : false;
            const usesHiddenCls = body ? body.classList.contains('hidden') : false;
            trigger.addEventListener('click', () => {
                const nextOpen = !item.classList.contains('open');
                item.classList.toggle('open', nextOpen);
                trigger.setAttribute('aria-expanded', String(nextOpen));
                if (body) {
                    if (usesHiddenAttr) body.hidden = !nextOpen;
                    if (usesHiddenCls) body.classList.toggle('hidden', !nextOpen);
                }
            });
        });

        const noteMsgEl = document.getElementById('note-message');
        const noteCountEl = document.getElementById('note-char-count');
        if (noteMsgEl && noteCountEl) {
            noteMsgEl.addEventListener('input', () => {
                noteCountEl.textContent = `${noteMsgEl.value.length} / 300`;
            });
        }
        const noteSamplesEl = document.getElementById('note-quick-samples');
        if (noteSamplesEl && noteMsgEl) {
            noteSamplesEl.addEventListener('click', (e) => {
                const chip = e.target.closest('[data-note-sample]');
                if (!chip) return;
                noteMsgEl.value = chip.dataset.noteSample || '';
                if (noteCountEl) noteCountEl.textContent = `${noteMsgEl.value.length} / 300`;
                const tagSelect = document.getElementById('note-tag');
                if (tagSelect && chip.dataset.noteTag) {
                    tagSelect.value = chip.dataset.noteTag;
                }
                const authorEl = document.getElementById('note-author');
                if (authorEl && !authorEl.value.trim()) authorEl.focus();
                else noteMsgEl.focus();
            });
        }
        const guestNoteForm = document.getElementById('guest-note-form');
        if (guestNoteForm) {
            guestNoteForm.addEventListener('submit', handleGuestNoteSubmit);
        }
        const notesGridEl = document.getElementById('notes-grid');
        if (notesGridEl) {
            notesGridEl.addEventListener('click', (e) => {
                const delBtn = e.target.closest('[data-del-note]');
                if (delBtn) deleteGuestNote(delBtn.dataset.delNote);
            });
        }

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
                } else if (window.portfolioSupabase && window.portfolioSupabase.auth) {
                    const cfg = getPortfolioSupabaseConfig();
                    let authenticated = false;
                    try {
                        const { data, error } = await window.portfolioSupabase.auth.signInWithPassword({
                            email: cfg.ownerEmail,
                            password
                        });
                        if (!error && data && data.user) {
                            if (cfg.ownerUid && data.user.id !== cfg.ownerUid) {
                                throw new Error('Akun bukan owner terdaftar.');
                            }
                            authenticated = true;
                            state.ownerSession = {
                                username: OWNER_USERNAME,
                                displayName: 'Amar',
                                role: 'owner',
                                via: 'supabase',
                                uid: data.user.id
                            };
                        } else if (error) {
                            const msg = String(error.message || '').toLowerCase();
                            if (!msg.includes('fetch') && !msg.includes('network')) {
                                throw new Error('Password owner salah.');
                            }
                        }
                    } catch (authErr) {
                        if (authErr && authErr.message === 'Password owner salah.') throw authErr;
                        if (authErr && authErr.message === 'Akun bukan owner terdaftar.') throw authErr;
                    }
                    if (!authenticated) {
                        const hash = await sha256Hex(password);
                        if (hash !== OWNER_PASS_SHA256) {
                            throw new Error('Password owner salah.');
                        }
                        state.ownerSession = { username: OWNER_USERNAME, displayName: 'Amar', role: 'owner' };
                    }
                    localStorage.setItem(SESSION_KEY, JSON.stringify(state.ownerSession));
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
            if (window.portfolioSupabase && window.portfolioSupabase.auth) {
                await window.portfolioSupabase.auth.signOut().catch(() => {});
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
        const s2GoalForm = document.getElementById('studio-s2-goal-form');
        if (s2GoalForm) s2GoalForm.addEventListener('submit', saveStudyGoalFromStudio);
        const s2TaskForm = document.getElementById('studio-s2-task-form');
        if (s2TaskForm) s2TaskForm.addEventListener('submit', addStudyTaskFromStudio);
        const s2StudioList = document.getElementById('studio-s2-tasks-list');
        if (s2StudioList) {
            s2StudioList.addEventListener('click', (e) => {
                const delBtn = e.target.closest('[data-studio-del-s2-task]');
                if (delBtn) deleteStudyTaskFromStudio(delBtn.dataset.studioDelS2Task);
            });
        }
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

    async function hydrateSupabaseInBackground() {
        if (state.isServerMode || !window.portfolioSupabase) return;
        const cfg = getPortfolioSupabaseConfig();
        let ownerChanged = false;
        if (!state.ownerSession && window.portfolioSupabase.auth) {
            try {
                const { data } = await window.portfolioSupabase.auth.getSession();
                const user = data && data.session && data.session.user;
                if (user && (!cfg.ownerUid || user.id === cfg.ownerUid)) {
                    state.ownerSession = {
                        username: OWNER_USERNAME,
                        displayName: 'Amar',
                        role: 'owner',
                        via: 'supabase',
                        uid: user.id
                    };
                    ownerChanged = true;
                }
            } catch (err) {
                // abaikan
            }
        }
        await syncNotesFromSupabaseIfAvailable();
        if (ownerChanged) {
            renderAll();
        } else {
            renderNotesSection();
            observeReveals();
        }
    }

    async function init() {
        setupThemeToggle();
        setupMotionAndScroll();
        try {
            const rawChecks = localStorage.getItem(VISITOR_TASKS_KEY);
            if (rawChecks) state.visitorChecks = JSON.parse(rawChecks) || {};
        } catch (err) {
            state.visitorChecks = {};
        }
        wireEvents();
        renderAll();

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

        if (!state.isServerMode) {
            hydrateSupabaseInBackground();
            window.addEventListener('portfolio-supabase-ready', () => {
                hydrateSupabaseInBackground();
            });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();

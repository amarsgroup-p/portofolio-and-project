(function () {
    const SUPABASE_URL = 'https://qgkisdzzsvsaaetzmzyj.supabase.co';
    const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_qm50NlLNarunZ2QIJId2qw_9zsKXdq-';

    window.PORTFOLIO_SUPABASE_CONFIG = {
        ownerEmail: 'naufalamar36@gmail.com',
        ownerUid: '66d2dc80-0930-4770-90e6-2a74f8188a4e',
        bucket: 'marbook-files',
        hopeFolder: 'circle-of-hope',
        notesTable: 'guest_notes'
    };

    window.__initPortfolioSupabase = function initPortfolioSupabase() {
        if (!window.portfolioSupabase && window.supabase && typeof window.supabase.createClient === 'function') {
            window.portfolioSupabase = window.supabase.createClient(
                SUPABASE_URL,
                SUPABASE_PUBLISHABLE_KEY
            );
            window.dispatchEvent(new Event('portfolio-supabase-ready'));
        }
    };

    window.__initPortfolioSupabase();
})();

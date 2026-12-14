const SUPABASE_URL =
    "https://qgkisdzzsvsaaetzmzyj.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_qm50NlLNarunZ2QIJId2qw_9zsKXdq-";

if (window.supabase && typeof window.supabase.createClient === "function") {
    window.marbookSupabase =
        window.supabase.createClient(
            SUPABASE_URL,
            SUPABASE_PUBLISHABLE_KEY
        );

    console.log("Supabase berhasil diinisialisasi!");
} else {
    console.warn("Supabase SDK belum termuat; cek koneksi internet atau CDN script.");
}

window.MARBOOK_CONFIG = {
    ownerUsername: "amar",
    ownerEmail: "naufalamar36@gmail.com",
    ownerUid: "66d2dc80-0930-4770-90e6-2a74f8188a4e",
    bucket: "marbook-files"
};

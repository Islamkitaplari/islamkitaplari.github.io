/* Supabase proje bilgilerini buraya girin.
   Yalnızca Project URL ve anon/publishable key kullanın.
   service_role / secret key'i ASLA tarayıcı koduna koymayın. */
window.SUPABASE_URL = "SUPABASE_PROJECT_URL_BURAYA";
window.SUPABASE_ANON_KEY = "SUPABASE_ANON_PUBLIC_KEY_BURAYA";
window.SUPABASE_CONFIGURED = !window.SUPABASE_URL.includes("BURAYA") && !window.SUPABASE_ANON_KEY.includes("BURAYA");

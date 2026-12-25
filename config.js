// =====================================================
//  GARAGE SETTINGS – fill these in after creating your Supabase project
//  Supabase → Project Settings → API (or "Connect")
// =====================================================
//  The "anon public" key is MEANT to be in the website. It is safe because
//  the database only lets it check free slots and make bookings
//  (see supabase/setup.sql). NEVER put the "service_role" key here.
// =====================================================

window.GARAGE_CONFIG = {
  supabaseUrl: "PASTE_YOUR_SUPABASE_URL",        // e.g. https://abcdefgh.supabase.co
  supabaseAnonKey: "PASTE_YOUR_ANON_PUBLIC_KEY", // the long key starting with "eyJ..." or "sb_publishable_..."
  whatsapp: "9779800000000"                      // garage WhatsApp: 977 + number, no + or spaces
};

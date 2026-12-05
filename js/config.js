/* Verbindung zur Rangliste (Supabase).
   Beide Werte findest du in Supabase unter: Project Settings → API (bzw. "API Keys").
   Der "publishable"/"anon"-Key darf öffentlich im Code stehen – die Datenbank ist per
   Row Level Security so eingestellt, dass man nur Ergebnisse lesen und eintragen kann.
   Bleiben die Felder leer, läuft das Spiel mit einer lokalen Rangliste (nur dieses Gerät). */
window.BC_CONFIG = {
  SUPABASE_URL: 'https://muuxtmfljnzpjjgsxvyi.supabase.co',
  SUPABASE_KEY: 'sb_publishable_bCQhVbnp6b-gyuOECiZDdQ_FP7114Ur'
};

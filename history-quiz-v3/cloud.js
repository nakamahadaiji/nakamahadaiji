// Retired cloud sync entry point. Cached pre-4.42 pages must not initialize Firebase.
// New pages use save-manager.js; old account data remains untouched for explicit migration.
try{sessionStorage.removeItem("anki-tobatsu-v3:cloud-session")}catch{}
window.resumeMaintenanceBattle?.();

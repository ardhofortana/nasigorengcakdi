// Mendaftarkan sw.js supaya game bisa dibuka tanpa internet setelah pertama kali dimuat. Di dalam aplikasi iOS atau Android tidak perlu:
// semua berkasnya sudah ada di aplikasinya.
export function siapkanLuring() { if (!import.meta.env.PROD || !('serviceWorker' in navigator) || globalThis.Capacitor || location.protocol === 'file:') return; navigator.serviceWorker.register('./sw.js').catch(() => {}); }

// Letak bahan di rombong (x ke kanan, z ke arah pemain, permukaan meja y = 0). Dipakai tampilan dan gerakan tangan.
// Meja tengah sengaja kosong untuk membungkus. Di kanan ada rak tegak: papannya lurus bertumpuk, isinya di dalam.
export const RAK = { kiri: 0.765, kanan: 1.325, depan: 0.03, belakang: -0.33, y2: 0.285, y3: 0.48 };
export const LETAK = {
  nasi: [0.99, 0, -0.14], // rak 1: bakul nasi
  sawi: [0.874, RAK.y2, -0.055], kol: [0.96, RAK.y2, -0.055], tauge: [1.046, RAK.y2, -0.055], ayam: [1.132, RAK.y2, -0.055], telur: [1.248, RAK.y2, -0.158], mi: [1.0, RAK.y2, -0.222], // rak 2
  piring: [0.9, RAK.y3, -0.15], piringPutih: [1.235, RAK.y3, -0.14], acar: [1.075, RAK.y3, -0.09], gulungan: [1.06, RAK.y3, -0.245], // rak 3
  bumbu: [0.45, 0, -0.27], minyak: [0.515, 0, -0.395], kaleng: [0.425, 0, -0.4], peti: [0.66, 0, -0.375], kertas: [0.565, 0, 0.12],
};

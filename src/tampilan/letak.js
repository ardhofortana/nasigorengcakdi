// Letak bahan di rombong (x ke kanan, z ke arah pemain, permukaan meja y = 0). Dipakai tampilan dan gerakan tangan.
// Meja tengah sengaja kosong untuk membungkus. Di kanan ada rak tegak: papannya lurus bertumpuk, isinya di dalam.
export const RAK = { kiri: 0.765, kanan: 1.325, depan: 0.03, belakang: -0.33, y2: 0.285, y3: 0.48 };
export const LETAK = {
  nasi: [0.99, 0, -0.14], mi: [1.234, 0, -0.14], // rak 1: bakul nasi, dan wadah mi di sampingnya
  sawi: [0.874, RAK.y2, -0.055], kol: [0.96, RAK.y2, -0.055], tauge: [1.046, RAK.y2, -0.055], ayam: [1.132, RAK.y2, -0.055], telur: [1.248, RAK.y2, -0.158], // rak 2
  minyakan: [0.892, RAK.y3, -0.135], piring: [1.202, RAK.y3, -0.215], piringPutih: [1.202, RAK.y3 + 0.032, -0.215], acar: [1.097, RAK.y3, -0.058], // rak 3: kertas dan kresek di kiri, toples, lalu piring bertumpuk
  bumbu: [0.45, 0, -0.27], minyak: [0.474, 0, -0.395], kaleng: [0.4, 0, -0.4], peti: [0.616, 0, -0.375], kertas: [0.565, 0, 0.12],
  timun: [0.58, 0, -0.198], cabai: [0.436, 0, -0.178], // pelengkap: talenan berisi timun dan pisau, mangkuk cabai rawit. Di antara kertas dan botol
};

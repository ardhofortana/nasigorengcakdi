// Resep, menu, harga, dan ukuran porsi.

// bumbu mana yang membentuk tiap rasa. Satu sentuhan tiap bumbu pas untuk satu bungkus nasi
export const RESEP = { asin: ['asin'], manis: ['kecap', 'tomat'], pedas: ['sambal'], gurih: ['bumbu', 'ikan'] };

export const PORSI = 4; // sutil nasi untuk satu bungkus
export const MUAT = 4; // bungkus untuk satu kresek
export const MEJA_KRESEK = 2; // kresek jadi yang muat di meja

// yang bisa dipesan, dengan harga sementara dalam rupiah. `perlu` = bahan yang harus ada, `tanpa` = yang tidak boleh ada
export const MENU = {
  biasa: { harga: 15000, tanpa: ['mi'] },
  mawut: { harga: 18000, perlu: ['mi'] },
};

// Link resmi dan link percobaan berada di alamat yang sama, jadi simpanan dan berkas luringnya diberi nama berbeda supaya tidak saling menimpa.
const saluran = import.meta.env?.VITE_SALURAN ?? '';
export const COBA = saluran === 'coba', KUNCI = COBA ? 'nasgor-coba' : 'nasgor';

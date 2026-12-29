// Panggung: penggambar WebGL, kamera, pantulan lampu, dan efek kamera. Tidak tahu apa pun tentang permainannya.
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { Efek } from './efek.js';

// Di layar besar, piksel sebanyak ini sudah tajam; lebihnya hanya memperlambat (MacBook Air menggambar 5,1 juta piksel tiap frame)
const PIKSEL = 3.2e6;

export class Panggung {
  constructor(kanvas, ringan) {
    const r = this.r = new THREE.WebGLRenderer({ canvas: kanvas, antialias: ringan, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.02; r.info.autoReset = false;
    this.ringan = ringan; this.adegan = new THREE.Scene(); this.adegan.background = new THREE.Color(0x05060a); this.adegan.fog = new THREE.Fog(0x07080c, 7, 20); this.kamera = new THREE.PerspectiveCamera(60, 1, 0.03, 60);
    this.adegan.add(new THREE.HemisphereLight(0x5a6478, 0x3a2a1a, 0.9)); const isi = new THREE.DirectionalLight(0xffe2c4, 0.42); isi.position.set(-0.3, 1.2, 1.4); this.adegan.add(isi);
    this.rasio = Math.min(devicePixelRatio || 1, ringan ? 1.5 : 1.75, Math.sqrt(PIKSEL / (innerWidth * innerHeight))); this.film = this.bloom = null; this.padaUbah = () => {};
  }
  // pantulan lampu malam dari HDRI Poly Haven. Hasilnya hanya ada di kartu grafis, jadi dibuat ulang kalau grafisnya sempat mati
  pantulan(hdr) {
    this.hdr ??= new HDRLoader().setDataType(THREE.HalfFloatType).parse(Uint8Array.from(atob(hdr), (c) => c.charCodeAt(0)).buffer); const d = this.hdr, { adegan } = this;
    const t = new THREE.DataTexture(d.data, d.width, d.height, THREE.RGBAFormat, d.type); t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.flipY = true; t.colorSpace = THREE.LinearSRGBColorSpace; t.needsUpdate = true;
    const p = new THREE.PMREMGenerator(this.r); adegan.environment = p.fromEquirectangular(t).texture; adegan.environmentIntensity = 0.55; adegan.environmentRotation.y = 0.6; p.dispose(); t.dispose();
  }
  efek() { if (!this.ringan) { this.film = new Efek(this.r); this.bloom = this.film.bloom; } }
  ubah() {
    const w = innerWidth, h = innerHeight, { r, kamera, film } = this, rasio = Math.min(this.rasio, Math.sqrt(PIKSEL / (w * h))); r.setPixelRatio(rasio); r.setSize(w, h, false); film?.ukuran(r.domElement.width, r.domElement.height); kamera.aspect = w / h; kamera.fov = w / h > 1.9 ? 59 : w / h < 1.5 ? 72 : 66;
    const geser = h < 520 ? 0.015 : 0; if (geser) kamera.setViewOffset(w, h, 0, h * geser, w, h); else kamera.clearViewOffset(); this.padaUbah(kamera.fov); kamera.updateProjectionMatrix();
  }
  tajam(rasio) { this.rasio = rasio; this.ubah(); }
  gambar(waktu) { if (this.film) this.film.render(this.adegan, this.kamera, waktu); else this.r.render(this.adegan, this.kamera); }
}

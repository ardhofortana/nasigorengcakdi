// Membuat sw.js saat build: daftar semua berkas game beserta sidiknya, supaya game bisa dibuka tanpa internet.
// Kerjanya dijelaskan di sw.contoh.js.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function luring() {
  let tujuan = 'dist';
  return {
    name: 'luring', apply: 'build', configResolved(c) { tujuan = join(c.root, c.build.outDir); },
    closeBundle() {
      const berkas = readdirSync(tujuan, { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && !e.name.startsWith('.') && e.name !== 'sw.js').map((e) => join(e.parentPath, e.name).slice(tujuan.length + 1).replaceAll('\\', '/')).sort();
      const h = createHash('sha256'); for (const f of berkas) h.update(f).update(readFileSync(join(tujuan, f))); const sidik = h.digest('hex').slice(0, 12), saluran = process.env.VITE_SALURAN || 'resmi';
      const s = readFileSync(new URL('./sw.contoh.js', import.meta.url), 'utf8').replace("'__VERSI__'", JSON.stringify(sidik)).replace("'__SALURAN__'", JSON.stringify(saluran)).replace("'__BERKAS__'", JSON.stringify(berkas)); writeFileSync(join(tujuan, 'sw.js'), s);
    },
  };
}

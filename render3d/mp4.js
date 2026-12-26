// Arma un .mp4 mínimo (H.264, una sola pista, sin audio) con los cuadros que ya comprimió el navegador.
// "moov" (el índice) va adelante, así el video arranca sin esperar a que baje entero.
function armarMp4({ w, h, fps, avcC, color, cuadros }) {
  const u8 = (...n) => new Uint8Array(n);
  const u16 = (...n) => new Uint8Array(n.flatMap((x) => [(x >> 8) & 255, x & 255]));
  const u32 = (...n) => new Uint8Array(n.flatMap((x) => [(x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255]));
  const txt = (t) => new TextEncoder().encode(t);
  const unir = (p) => { const r = new Uint8Array(p.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of p) { r.set(x, i); i += x.length; } return r; };
  const caja = (tipo, ...p) => { const c = unir(p); return unir([u32(c.length + 8), txt(tipo), c]); };
  const matriz = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);
  const n = cuadros.length;
  // Códigos de color de la norma (H.273): sin esto cada navegador adivina y los colores cambian un poco.
  const cod = { bt709: 1, bt470bg: 5, smpte170m: 6, 'iec61966-2-1': 13, rgb: 0 };
  const colr = caja('colr', txt('nclx'), u16(cod[color.primaries] ?? 1, cod[color.transfer] ?? 1, cod[color.matrix] ?? 1), u8(color.fullRange ? 128 : 0));
  const avc1 = caja('avc1', u32(0), u16(0, 1), u32(0, 0, 0, 0), u16(w, h), u32(0x480000, 0x480000, 0), u16(1), new Uint8Array(32), u16(24, 0xffff), caja('avcC', avcC), colr);
  const moov = (inicio) => {
    const stbl = caja('stbl',
      caja('stsd', u32(0, 1), avc1),
      caja('stts', u32(0, 1, n, 1)),
      caja('stss', u32(0, 1, 1)), // solo el primer cuadro es completo
      caja('stsc', u32(0, 1, 1, n, 1)),
      caja('stsz', u32(0, 0, n, ...cuadros.map((c) => c.length))),
      caja('stco', u32(0, 1, inicio)));
    const minf = caja('minf', caja('vmhd', u32(1, 0, 0)), caja('dinf', caja('dref', u32(0, 1), caja('url ', u32(1)))), stbl);
    const mdia = caja('mdia', caja('mdhd', u32(0, 0, 0, fps, n), u16(0x55c4, 0)), caja('hdlr', u32(0, 0), txt('vide'), u32(0, 0, 0), u8(0)), minf);
    const trak = caja('trak', caja('tkhd', u32(3, 0, 0, 1, 0, n, 0, 0), u16(0, 0, 0, 0), matriz, u32(w << 16, h << 16)), mdia);
    return caja('moov', caja('mvhd', u32(0, 0, 0, fps, n, 0x10000), u16(0x100, 0), u32(0, 0), matriz, u32(0, 0, 0, 0, 0, 0, 2)), trak);
  };
  const ftyp = caja('ftyp', txt('isom'), u32(512), txt('isomavc1mp42'));
  const inicio = ftyp.length + moov(0).length + 8;
  return new Blob([ftyp, moov(inicio), caja('mdat', ...cuadros)], { type: 'video/mp4' });
}

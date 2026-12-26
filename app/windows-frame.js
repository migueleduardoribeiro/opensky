function missingMonitor(displays, sources, id) {
  const ids = new Set(displays.map((d) => String(d.id)));
  const known = new Set(sources.map((s) => s.display_id));
  return (
    ids.size === displays.length &&
    ids.has(String(id)) &&
    !known.has(String(id)) &&
    known.size > 0 &&
    known.size === sources.length &&
    [...known].every((k) => ids.has(k))
  );
}
let api;
function bindings() {
  const k = require("koffi"),
    u = k.load("user32.dll"),
    g = k.load("gdi32.dll");
  return {
    get: u.func("void *GetDC(void *)"),
    release: u.func("int ReleaseDC(void *, void *)"),
    create: g.func("void *CreateCompatibleDC(void *)"),
    close: g.func("int DeleteDC(void *)"),
    bitmap: g.func("void *CreateCompatibleBitmap(void *, int, int)"),
    select: g.func("void *SelectObject(void *, void *)"),
    remove: g.func("int DeleteObject(void *)"),
    copy: g.func(
      "int BitBlt(void *, int, int, int, int, void *, int, int, uint32_t)",
    ),
    read: g.func(
      "int GetDIBits(void *, void *, uint32_t, uint32_t, void *, void *, uint32_t)",
    ),
  };
}
// Coordinates are signed physical desktop pixels. A top-down DIB avoids a flip.
function windowsFrame({ x, y, width, height }, nativeImage) {
  const a = (api ??= bindings());
  const check = (v) => {
    if (!v) throw Error("Opensky couldn’t see the screen.");
    return v;
  };
  const dc = check(a.get(null));
  let mem, bmp;
  try {
    mem = check(a.create(dc));
    bmp = check(a.bitmap(dc, width, height));
    const old = check(a.select(mem, bmp));
    try {
      check(a.copy(mem, 0, 0, width, height, dc, x, y, 0x40cc0020));
    } finally {
      a.select(mem, old);
    }
    const info = Buffer.alloc(40);
    info.writeInt32LE(40);
    info.writeInt32LE(width, 4);
    info.writeInt32LE(-height, 8);
    info.writeUInt16LE(1, 12);
    info.writeUInt16LE(32, 14);
    const pixels = Buffer.alloc(width * height * 4);
    check(a.read(mem, bmp, 0, height, pixels, info, 0) === height);
    for (let i = 3; i < pixels.length; i += 4) pixels[i] = 255;
    return nativeImage.createFromBitmap(pixels, { width, height });
  } finally {
    if (bmp) a.remove(bmp);
    if (mem) a.close(mem);
    a.release(null, dc);
  }
}
module.exports = { missingMonitor, windowsFrame };

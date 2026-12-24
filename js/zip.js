'use strict';

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 255] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

// Packs [size in bytes, value] pairs as little-endian numbers.
function packFields(fields) {
  const data = new DataView(new ArrayBuffer(fields.reduce((sum, [size]) => sum + size, 0)));
  let offset = 0;
  for (const [size, value] of fields) {
    if (size === 2) data.setUint16(offset, value, true);
    else data.setUint32(offset, value, true);
    offset += size;
  }
  return new Uint8Array(data.buffer);
}

// A ZIP without compression, because a PNG is already compressed.
// files: [[name, Uint8Array], …]
function makeZip(files) {
  const now = new Date();
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();

  const entries = [];
  const directory = [];
  let offset = 0;
  let directorySize = 0;
  for (const [fileName, bytes] of files) {
    const name = new TextEncoder().encode(fileName);
    const shared = [
      [2, 20], // version needed
      [2, 0x800], // the name is UTF-8
      [2, 0], // stored, no compression
      [2, time],
      [2, date],
      [4, crc32(bytes)],
      [4, bytes.length],
      [4, bytes.length],
      [2, name.length],
      [2, 0],
    ];
    const header = packFields([[4, 0x04034b50], ...shared]);
    const record = packFields([
      [4, 0x02014b50],
      [2, 20],
      ...shared,
      [2, 0],
      [2, 0],
      [2, 0],
      [4, 0],
      [4, offset],
    ]);
    entries.push(header, name, bytes);
    directory.push(record, name);
    offset += header.length + name.length + bytes.length;
    directorySize += record.length + name.length;
  }

  const end = packFields([
    [4, 0x06054b50],
    [2, 0],
    [2, 0],
    [2, files.length],
    [2, files.length],
    [4, directorySize],
    [4, offset],
    [2, 0],
  ]);
  return new Blob([...entries, ...directory, end], { type: 'application/zip' });
}

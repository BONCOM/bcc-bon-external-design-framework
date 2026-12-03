import { inflateRawSync } from 'node:zlib';

const END = 0x06054B50;
const CENTRAL = 0x02014B50;
const LOCAL = 0x04034B50;
const ZIP64_LOCATOR = 0x07064B50;

const crcTable = Uint32Array.from({ length: 256 }, (_, byte) => {
  for (let bit = 0; bit < 8; bit++) {
    byte = (byte >>> 1) ^ (byte & 1 ? 0xEDB88320 : 0);
  }
  return byte;
});

function crc32(data) {
  let crc = 0xFFFFFFFF;
  for (const byte of data) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function corrupt(reason) {
  throw new Error('Corrupt ZIP: ' + reason);
}

function requireClassicZip(usesZip64) {
  if (usesZip64) throw new Error('ZIP64 archives are not supported.');
}

function requireSingleDisk(...disks) {
  if (disks.some(Boolean)) throw new Error('Multi-disk ZIP archives are not supported.');
}

function requireUnencrypted(flags) {
  if (flags & 0x2041) throw new Error('Encrypted ZIP archives are not supported.');
}

function checkExtraFields(data, start, size) {
  const end = start + size;
  for (let at = start; at < end;) {
    if (at + 4 > end) corrupt('incomplete extra field');
    requireClassicZip(data.readUInt16LE(at) === 1);
    at += 4 + data.readUInt16LE(at + 2);
    if (at > end) corrupt('incomplete extra field data');
  }
}

function directoryEnd(data) {
  for (let at = data.length - 22; at >= Math.max(0, data.length - 22 - 65535); at--) {
    if (data.readUInt32LE(at) === END && at + 22 + data.readUInt16LE(at + 20) === data.length) {
      return at;
    }
  }
  corrupt('end of central directory not found');
}

function readEntry(data, entry, directoryStart) {
  const { name, nameBytes, flags, method, offset, packedSize, size, checksum } = entry;
  if (offset + 30 > directoryStart || data.readUInt32LE(offset) !== LOCAL) {
    corrupt('missing local header for ' + name);
  }
  const localFlags = data.readUInt16LE(offset + 6);
  requireUnencrypted(localFlags);
  if (localFlags !== flags || data.readUInt16LE(offset + 8) !== method) {
    corrupt('local header does not match central directory for ' + name);
  }
  const localPackedSize = data.readUInt32LE(offset + 18);
  const localSize = data.readUInt32LE(offset + 22);
  requireClassicZip(localPackedSize === 0xFFFFFFFF || localSize === 0xFFFFFFFF);
  // Bit 3 signals a data descriptor, so sizes and CRC can be absent from the local header.
  if (!(flags & 8) && (localPackedSize !== packedSize || localSize !== size ||
      data.readUInt32LE(offset + 14) !== checksum)) {
    corrupt('local sizes or checksum do not match for ' + name);
  }
  const nameStart = offset + 30;
  const extraStart = nameStart + data.readUInt16LE(offset + 26);
  const extraSize = data.readUInt16LE(offset + 28);
  const start = extraStart + extraSize;
  if (start + packedSize > directoryStart || !data.subarray(nameStart, extraStart).equals(nameBytes)) {
    corrupt('invalid local name or data bounds for ' + name);
  }
  checkExtraFields(data, extraStart, extraSize);
  const compressed = data.subarray(start, start + packedSize);
  let contents = compressed;
  if (method === 8) {
    try {
      contents = inflateRawSync(compressed, { maxOutputLength: Math.max(1, size) });
    } catch (error) {
      corrupt('cannot decompress ' + name + ' (' + error.message + ')');
    }
  }
  if (contents.length !== size || crc32(contents) !== checksum) {
    corrupt('invalid size or checksum for ' + name);
  }
  return contents;
}

export function readZip(data) {
  const end = directoryEnd(data);
  const diskCount = data.readUInt16LE(end + 8);
  const count = data.readUInt16LE(end + 10);
  const directorySize = data.readUInt32LE(end + 12);
  const directoryStart = data.readUInt32LE(end + 16);
  requireClassicZip(count === 0xFFFF || diskCount === 0xFFFF ||
    directorySize === 0xFFFFFFFF || directoryStart === 0xFFFFFFFF ||
    (end >= 20 && data.readUInt32LE(end - 20) === ZIP64_LOCATOR));
  requireSingleDisk(data.readUInt16LE(end + 4), data.readUInt16LE(end + 6), count !== diskCount);
  if (directoryStart + directorySize > end) corrupt('invalid central directory bounds');

  const entries = new Map();
  const directoryLimit = directoryStart + directorySize;
  let at = directoryStart;
  for (let index = 0; index < count; index++) {
    if (at + 46 > directoryLimit || data.readUInt32LE(at) !== CENTRAL) {
      corrupt('invalid central directory entry');
    }
    const flags = data.readUInt16LE(at + 8);
    requireUnencrypted(flags);
    const method = data.readUInt16LE(at + 10);
    if (method !== 0 && method !== 8) throw new Error('Unsupported ZIP compression method ' + method + '.');
    const checksum = data.readUInt32LE(at + 16);
    const packedSize = data.readUInt32LE(at + 20);
    const size = data.readUInt32LE(at + 24);
    const nameStart = at + 46;
    const extraStart = nameStart + data.readUInt16LE(at + 28);
    const extraSize = data.readUInt16LE(at + 30);
    const next = extraStart + extraSize + data.readUInt16LE(at + 32);
    const disk = data.readUInt16LE(at + 34);
    const offset = data.readUInt32LE(at + 42);
    requireClassicZip([packedSize, size, offset].includes(0xFFFFFFFF) || disk === 0xFFFF);
    requireSingleDisk(disk);
    if (extraStart === nameStart || next > directoryLimit) corrupt('invalid entry bounds');
    checkExtraFields(data, extraStart, extraSize);
    const nameBytes = data.subarray(nameStart, extraStart);
    const name = nameBytes.toString('utf8');
    if (entries.has(name)) corrupt('duplicate entry ' + name);
    entries.set(name, readEntry(data, { name, nameBytes, flags, method, offset, packedSize, size, checksum }, directoryStart));
    at = next;
  }
  if (at !== directoryLimit) corrupt('central directory size does not match its entries');
  return entries;
}

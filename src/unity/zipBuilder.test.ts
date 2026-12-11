import test from 'node:test';
import assert from 'node:assert/strict';
import { buildZipArchive, crc32 } from './zipBuilder';

test('crc32 matches standard IEEE 802.3 vector for 123456789', () => {
  const bytes = new TextEncoder().encode('123456789');
  assert.equal(crc32(bytes), 0xcbf43926);
});

test('buildZipArchive produces valid PKZIP local header and EOCD record', () => {
  const archive = buildZipArchive([
    { path: 'ProjectSettings/ProjectVersion.txt', data: 'm_EditorVersion: 2022.3.45f1\n' },
    { path: 'Assets/Scripts/Test.cs', data: 'using UnityEngine;\n' },
  ]);

  const view = new DataView(archive.buffer);
  // Local file header signature PK\x03\x04
  assert.equal(view.getUint32(0, true), 0x04034b50);
  // EOCD signature PK\x05\x06 at end - 22
  const eocdOffset = archive.length - 22;
  assert.equal(view.getUint32(eocdOffset, true), 0x06054b50);
  assert.equal(view.getUint16(eocdOffset + 8, true), 2);
  assert.equal(view.getUint16(eocdOffset + 10, true), 2);
});

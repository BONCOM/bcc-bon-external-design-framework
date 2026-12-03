import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { deflateRawSync } from 'node:zlib';

function crc32(data) {
  let checksum = 0xFFFFFFFF;
  for (const byte of data) {
    checksum ^= byte;
    for (let bit = 0; bit < 8; bit++) {
      checksum = checksum & 1 ? (checksum >>> 1) ^ 0xEDB88320 : checksum >>> 1;
    }
  }
  return (checksum ^ 0xFFFFFFFF) >>> 0;
}

export function zip(entries) {
  const local = [];
  const central = [];
  let offset = 0;
  for (const [index, [path, content]] of Object.entries(entries).entries()) {
    const name = Buffer.from(path);
    const data = Buffer.from(content);
    const method = index % 2 === 0 ? 0 : 8;
    const packed = method === 0 ? data : deflateRawSync(data);
    const checksum = crc32(data);
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034B50);
    header.writeUInt16LE(20, 4);
    header.writeUInt16LE(0x800, 6);
    header.writeUInt16LE(method, 8);
    header.writeUInt32LE(checksum, 14);
    header.writeUInt32LE(packed.length, 18);
    header.writeUInt32LE(data.length, 22);
    header.writeUInt16LE(name.length, 26);
    local.push(header, name, packed);

    const record = Buffer.alloc(46);
    record.writeUInt32LE(0x02014B50);
    header.copy(record, 4, 4, 6);
    header.copy(record, 6, 4, 30);
    record.writeUInt32LE(offset, 42);
    central.push(record, name);
    offset += header.length + name.length + packed.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054B50);
  end.writeUInt16LE(central.length / 2, 8);
  end.writeUInt16LE(central.length / 2, 10);
  end.writeUInt32LE(Buffer.concat(central).length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, ...central, end]);
}

export function themeXml(dark = false) {
  const entries = {
    dk1: dark ? '<x:sysClr val="window" />' : '<x:sysClr val="windowText" />',
    lt1: dark ? '<x:sysClr val="windowText" />' : '<x:sysClr val="window" />',
    dk2: '<x:sysClr val="windowText" lastClr="8c8c8c" />',
    lt2: '<x:srgbClr val="ffeedd" />',
    accent1: '<x:srgbClr val="ffff66" />',
    accent2: '<x:srgbClr val="000040" />',
    accent3: '<x:srgbClr val="ee0055" />',
    accent4: '<x:srgbClr val="ee0056" />',
    accent5: '<x:srgbClr val="91f0c0" />',
    accent6: '<x:srgbClr val="650090" />',
    hlink: `<x:srgbClr val="${dark ? '080820' : 'eeee00'}" />`,
    folHlink: `<x:srgbClr val="${dark ? '251940' : 'ffeeff'}" />`,
  };
  return `<x:theme xmlns:x="urn:test"><x:themeElements>
    <x:clrScheme>${Object.entries(entries).map(([key, val]) => `<x:${key}>${val}</x:${key}>`).join('')}</x:clrScheme>
    <x:fontScheme>
      <x:majorFont><x:latin typeface="Playfair Display" /></x:majorFont>
      <x:minorFont><x:latin typeface="Studio &amp; Sans" /></x:minorFont>
    </x:fontScheme>
  </x:themeElements></x:theme>`;
}

function rel(id, type, target, mode = '') {
  return `<q:Relationship Id="${id}" Type="urn:office/${type}" Target="${target}" ${mode}/>`;
}

function rels(...entries) {
  return `<q:Relationships xmlns:q="urn:test">${entries.join('')}</q:Relationships>`;
}

export function deckEntries(dark = false) {
  return {
    'ppt/presentation.xml': '<s:presentation xmlns:s="urn:test" xmlns:ref="urn:relationships"><s:sldMasterIdLst><s:sldMasterId id="42" ref:id="chosen"/></s:sldMasterIdLst><s:sldSz cy="6858000" cx="12192000"/></s:presentation>',
    'ppt/_rels/presentation.xml.rels': rels(
      rel('other', 'slideMaster', 'slideMasters/slideMaster1.xml'),
      rel('chosen', 'slideMaster', 'slideMasters/slideMaster2.xml'),
    ),
    'ppt/slideMasters/slideMaster2.xml': '<s:sldMaster xmlns:s="urn:test" />',
    'ppt/slideMasters/_rels/slideMaster2.xml.rels': rels(
      rel('theme', 'theme', '/ppt/theme/theme2.xml'),
      rel('layout', 'slideLayout', '../slideLayouts/slideLayout2.xml'),
      rel('picture', 'image', '../media/sample%20logo.svg'),
      rel('web', 'image', 'https://example.org/logo.png', 'TargetMode="External"'),
    ),
    'ppt/slideLayouts/slideLayout2.xml': '<s:sldLayout xmlns:s="urn:test"><s:cSld name="Title &amp; content"/></s:sldLayout>',
    'ppt/slideLayouts/_rels/slideLayout2.xml.rels': rels(rel('picture', 'image', '../media/layout.png')),
    'ppt/theme/theme1.xml': themeXml(!dark),
    'ppt/theme/theme2.xml': themeXml(dark),
    'ppt/media/sample logo.svg': '<svg xmlns="http://www.w3.org/2000/svg"/>',
    'ppt/media/layout.png': 'synthetic image bytes',
    'ppt/media/unreferenced.png': 'unused',
    '../../outside.txt': 'must stay in the archive',
  };
}

export function write(root, file, content) {
  const path = join(root, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
  return path;
}

export const brand = 'North & <South> "Studio"';
export const escapedBrand = 'North &amp; &lt;South&gt; &quot;Studio&quot;';

function html(prefix, assets) {
  return `<!DOCTYPE html>
<title>Report · Studio &amp; Co</title>
<link rel="icon" href="${prefix}logos/source-mark.svg" type="image/svg+xml">
<link href="${prefix}tokens.css?v=1">
<link href='${prefix}fonts/fonts.css'>
<link href=${prefix}base.css>
<style>.hero { background: url('${prefix}logos/logo-on-dark.svg') } .sample { background: url(${assets}photo.txt) }</style>
<script src="${prefix}charts.js"></script>
<script src="${prefix}ui.js" defer></script>
<script>const example = '<img src="${prefix}logos/test.svg">';</script>
<!-- <title>Example</title><span data-brand-name>Example</span> -->
<h1>Old heading</h1><h1>Keep this heading</h1>
<span title="a>b" data-brand-name><strong>Studio &amp; Co</strong></span>
<img data-brand-logo src="${prefix}logos/logo-on-light.svg" alt='Old'>
<img data-brand-logo srcset="other.svg 2x" src="${prefix}logos/logo-on-dark.svg"/>
<img src="${assets}photo.txt">
<a href="../unmapped.html">A link</a>
<a href="${prefix}tokens.css.backup">A different file</a>
<p data-href="${prefix}tokens.css">../just-text</p>
`;
}

export function createFixture(root = mkdtempSync(join(tmpdir(), 'boncom-tools-'))) {
  const deck = write(root, 'fixture.pptx', zip(deckEntries()));
  write(root, 'index.json', JSON.stringify([
    { id: 'other', name: 'Other', path: 'other/' },
    { id: 'boncom', name: 'Boncom', path: 'boncom/' },
  ], null, 2) + '\n');
  write(root, 'package.json', '{"version":"1.2.3"}\n');
  write(root, 'boncom/tokens.css', ':root {\n  /* @theme-slots:start */\n    --theme-dark-1: #123456;\n  /* @theme-slots:end */\n  --text: var(--theme-dark-1);\n}\n');
  for (const file of ['base.css', 'components.css', 'charts.js', 'ui.js']) {
    write(root, `boncom/${file}`, `/* ${file} */\n`);
  }
  for (const file of ['dashboard.html', 'report.html', 'one-pager.html']) {
    write(root, `boncom/templates/${file}`, html('../', 'assets/'));
  }
  for (const file of ['index.html', 'about.html']) {
    write(root, `boncom/templates/site/${file}`, html('../../', '../assets/'));
  }
  write(root, 'boncom/templates/assets/photo.txt', 'placeholder photo');
  write(root, 'boncom/components.html', '<p data-brand-name>Studio &amp; Co</p>');
  for (const file of ['fonts/fonts.css', 'fonts/source.woff2', 'logos/logo-on-light.svg',
    'logos/logo-on-dark.svg', 'logos/source-mark.svg', 'icons/icon.svg', 'GUIDE.md', 'examples/old.html']) {
    write(root, `boncom/${file}`, 'source asset\n');
  }
  return { root, deck };
}

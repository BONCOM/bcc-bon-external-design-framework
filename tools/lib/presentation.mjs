import { posix } from 'node:path';
import { attributes, attributeValue, decodeEntities, tags } from './markup.mjs';

const local = name => name.split(':').at(-1);
const child = (node, name) => node?.children.find(element => element.name === name);
const children = (node, name) => node?.children.filter(element => element.name === name) ?? [];
const relationId = node => Object.entries(node?.attrs ?? {}).find(([key]) => key.endsWith(':id'))?.[1];

function xmlTree(buffer, part) {
  if (!buffer) return undefined;
  const isLittleEndian = buffer[0] === 0xFF && buffer[1] === 0xFE || buffer[0] === 60 && buffer[1] === 0;
  const isBigEndian = buffer[0] === 0xFE && buffer[1] === 0xFF || buffer[0] === 0 && buffer[1] === 60;
  const encoding = isLittleEndian ? 'utf-16le' : isBigEndian ? 'utf-16be' : 'utf-8';
  const source = new TextDecoder(encoding).decode(buffer);
  const root = { children: [] };
  const parents = [root];
  for (const tag of tags(source)) {
    if (tag.closing) {
      if (parents.length === 1 || parents.pop().qualifiedName !== tag.name) {
        throw new Error('Invalid XML in ' + part + '.');
      }
      continue;
    }
    const attrs = Object.fromEntries(attributes(tag, { xml: true })
      .map(attr => [attr.name, decodeEntities(attributeValue(attr))]));
    const node = { name: local(tag.name), qualifiedName: tag.name, attrs, children: [] };
    parents.at(-1).children.push(node);
    if (!tag.raw.endsWith('/>')) parents.push(node);
  }
  if (parents.length !== 1 || root.children.length !== 1) throw new Error('Invalid XML in ' + part + '.');
  return root.children[0];
}

function relationships(archive, part) {
  const path = posix.join(posix.dirname(part), '_rels', posix.basename(part) + '.rels');
  return children(xmlTree(archive.get(path), path), 'Relationship')
    .map(node => node.attrs)
    .filter(attrs => attrs.Target && !/^external$/i.test(attrs.TargetMode ?? ''))
    .map(({ Id, Type, Target }) => {
      let target;
      try {
        target = decodeURIComponent(Target);
      } catch {
        target = Target;
      }
      if (/^(?:[a-z][a-z\d+.-]*:|\/\/)|[\\\0]/i.test(target)) return undefined;
      const resolved = target.startsWith('/')
        ? posix.normalize(target).slice(1)
        : posix.join(posix.dirname(part), target);
      if (!resolved || /^(?:\.\.\/|\.{1,2}$)/.test(resolved)) return undefined;
      return { id: Id, type: Type?.split('/').at(-1), target: resolved };
    })
    .filter(Boolean);
}

function orderRelationships(rels, nodes, type) {
  const relevant = rels.filter(rel => rel.type === type);
  if (nodes.length === 0) return relevant;
  return nodes.map(node => relevant.find(rel => rel.id === relationId(node))).filter(Boolean);
}

const colorNames = ['dk1', 'lt1', 'dk2', 'lt2', 'accent1', 'accent2', 'accent3',
  'accent4', 'accent5', 'accent6', 'hlink', 'folHlink'];

function parseTheme(archive, part) {
  const theme = xmlTree(archive.get(part), part);
  const elements = child(theme, 'themeElements');
  const scheme = child(elements, 'clrScheme');
  const colors = Object.fromEntries(colorNames.map(name => {
    const entry = child(scheme, name);
    const srgb = child(entry, 'srgbClr');
    const sys = child(entry, 'sysClr');
    const systemColors = { windowText: '000000', window: 'FFFFFF' };
    const systemDefault = Object.hasOwn(systemColors, sys?.attrs.val) ? systemColors[sys.attrs.val] : '';
    const value = srgb?.attrs.val ?? (sys?.attrs.lastClr || systemDefault);
    if (!/^[\da-f]{6}$/i.test(value ?? '')) {
      throw new Error('Theme ' + part + ' is missing a supported colour for ' + name + '.');
    }
    return [name, '#' + value.toUpperCase()];
  }));
  const fontScheme = child(elements, 'fontScheme');
  const font = name => child(child(fontScheme, name), 'latin')?.attrs.typeface?.trim() || null;
  return { colors, fonts: { heading: font('majorFont'), body: font('minorFont') } };
}

export function readPresentation(archive) {
  const presentationPart = 'ppt/presentation.xml';
  const presentation = xmlTree(archive.get(presentationPart), presentationPart);
  const presentationRels = relationships(archive, presentationPart);
  const masters = orderRelationships(presentationRels, children(child(presentation, 'sldMasterIdLst'), 'sldMasterId'), 'slideMaster');
  const masterPart = masters[0]?.target;
  const masterRels = masterPart ? relationships(archive, masterPart) : [];
  const relatedTheme = masterRels.find(rel => rel.type === 'theme')?.target;
  const themePart = archive.has(relatedTheme) ? relatedTheme : 'ppt/theme/theme1.xml';
  if (!archive.has(themePart)) throw new Error('No PowerPoint theme found through the slide master or at ' + themePart + '.');
  const theme = parseTheme(archive, themePart);

  const size = child(presentation, 'sldSz')?.attrs;
  const cx = Number(size?.cx);
  const cy = Number(size?.cy);
  const slideSize = Number.isSafeInteger(cx) && Number.isSafeInteger(cy) && cx > 0 && cy > 0 ? { cx, cy } : null;

  const master = xmlTree(archive.get(masterPart), masterPart);
  const layoutRels = orderRelationships(masterRels, children(child(master, 'sldLayoutIdLst'), 'sldLayoutId'), 'slideLayout');
  const layouts = [];
  const allRels = [...masterRels];
  for (const { target } of layoutRels) {
    const layout = xmlTree(archive.get(target), target);
    if (!layout) continue;
    layouts.push(child(layout, 'cSld')?.attrs.name || posix.basename(target, '.xml'));
    allRels.push(...relationships(archive, target));
  }
  const images = [...new Set(allRels.filter(rel => rel.type === 'image' && archive.has(rel.target))
    .map(rel => rel.target))];
  return { themePart, ...theme, slideSize, layouts, images };
}

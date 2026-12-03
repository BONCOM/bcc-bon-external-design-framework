import { applyEdits, attributes, attributeValue, decodeEntities, escapeText, tags } from './markup.mjs';

const htmlTags = html => [...tags(html, { html: true })];
const htmlAttributes = tag => attributes(tag).map(attr => ({ ...attr, name: attr.name.toLowerCase() }));

function contentsOf(tokens, index) {
  const open = tokens[index];
  let depth = 1;
  for (let next = index + 1; next < tokens.length; next++) {
    const tag = tokens[next];
    if (tag.name !== open.name) continue;
    depth += tag.closing ? -1 : 1;
    if (depth === 0) return { start: open.end, end: tag.start };
  }
  return undefined;
}

export function firstBrandName(html) {
  const tokens = htmlTags(html);
  for (const [index, tag] of tokens.entries()) {
    if (tag.closing || !htmlAttributes(tag).some(attr => attr.name === 'data-brand-name')) continue;
    const content = contentsOf(tokens, index);
    if (!content) continue;
    const raw = html.slice(content.start, content.end).replace(/<!--[\s\S]*?-->/g, '');
    const removedTags = htmlTags(raw).map(({ start, end }) => ({ start, end, value: '' }));
    const name = decodeEntities(applyEdits(raw, removedTags)).trim();
    if (name) return name;
  }
  return undefined;
}

function replaceTitleBrand(raw, sourceBrand, escapedName) {
  const offsets = [];
  let decoded = '';
  for (const match of raw.matchAll(/&(?:#[xX][0-9a-fA-F]+|#\d+|[a-zA-Z]+);|[\s\S]/g)) {
    const text = decodeEntities(match[0]);
    for (let index = 0; index < text.length; index++) offsets.push(match.index);
    decoded += text;
  }
  offsets.push(raw.length);
  const edits = [];
  for (let at = decoded.indexOf(sourceBrand); at >= 0; at = decoded.indexOf(sourceBrand, at + sourceBrand.length)) {
    edits.push({ start: offsets[at], end: offsets[at + sourceBrand.length], value: escapedName });
  }
  return applyEdits(raw, edits);
}

export function brandHtml(html, sourceBrand, name) {
  const tokens = htmlTags(html);
  const escapedName = escapeText(name);
  const edits = [];
  for (const [index, tag] of tokens.entries()) {
    if (tag.closing) continue;
    const attrs = htmlAttributes(tag);
    if (attrs.some(attr => attr.name === 'data-brand-name')) {
      const content = contentsOf(tokens, index);
      if (content) edits.push({ ...content, value: escapedName });
    }
    if (tag.name === 'img' && attrs.some(attr => attr.name === 'data-brand-logo')) {
      const alt = attrs.filter(attr => attr.name === 'alt');
      const value = 'alt="' + escapedName + '"';
      if (alt.length) {
        for (const { start, end } of alt) edits.push({ start, end, value });
      } else {
        const insert = tag.start + tag.raw.search(/\/?>$/);
        edits.push({ start: insert, end: insert, value: ' ' + value });
      }
    }
    if (tag.name === 'link' && attrs.some(attr => attr.name === 'rel' &&
      attributeValue(attr)?.toLowerCase().split(/\s+/).includes('icon'))) {
      const href = attrs.find(attr => attr.name === 'href');
      const path = href && attributeValue(href)?.trim().match(/^((?:\.\.?\/)*logos\/)\S+$/);
      if (path) {
        edits.push({ start: href.start, end: href.end, value: 'href="' + path[1] + 'logo-on-light.svg"' });
        const type = attrs.find(attr => attr.name === 'type');
        if (type) edits.push({ start: type.start, end: type.end, value: 'type="image/svg+xml"' });
      }
    }
    if (tag.name === 'title' && sourceBrand) {
      const content = contentsOf(tokens, index);
      if (!content) continue;
      const raw = html.slice(content.start, content.end);
      edits.push({ ...content, value: replaceTitleBrand(raw, sourceBrand, escapedName) });
    }
  }
  return applyEdits(html, edits);
}

const lookResources = /^(?:tokens\.css|base\.css|components\.css|charts\.js|ui\.js)(?:[?#]|$)|^(?:fonts|logos|icons)\//;

export function preparePageHtml(html, { site = false, title } = {}) {
  const warnings = new Set();
  const edits = [];
  const tokens = htmlTags(html);
  const relativePrefix = site ? '../../' : '../';
  const styledTitle = title === undefined ? undefined : escapeText(title);
  const titleTargets = new Set(['title', 'h1']);

  function rewriteReference(reference) {
    const trimmed = reference.trim();
    const decoded = decodeEntities(trimmed);
    if (trimmed.startsWith(relativePrefix) && lookResources.test(trimmed.slice(relativePrefix.length))) {
      const at = reference.indexOf(trimmed);
      return reference.slice(0, at) + 'look/' + reference.slice(at + relativePrefix.length);
    }
    if (site && trimmed.startsWith('../assets/')) {
      const at = reference.indexOf(trimmed);
      return reference.slice(0, at) + reference.slice(at + 3);
    }
    if (decoded.startsWith('../')) warnings.add(decoded);
    return reference;
  }

  function rewriteCss(css) {
    return css.replace(/\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\burl\((\s*)("([^"]*)"|'([^']*)'|([^"'()\s]*))(\s*)\)/gi,
      (match, before, full, double, single, bare, after) => {
        if (full === undefined) return match;
        const reference = double ?? single ?? bare;
        const quote = bare === undefined ? full[0] : '';
        return match.slice(0, 4) + before + quote + rewriteReference(reference) + quote + after + ')';
      });
  }

  for (const [index, tag] of tokens.entries()) {
    if (tag.closing) continue;
    if (styledTitle !== undefined && titleTargets.has(tag.name)) {
      const content = contentsOf(tokens, index);
      if (content) {
        edits.push({ ...content, value: styledTitle });
        titleTargets.delete(tag.name);
      }
    }
    if (tag.name === 'style') {
      const content = contentsOf(tokens, index);
      if (content) edits.push({ ...content, value: rewriteCss(html.slice(content.start, content.end)) });
    }
    for (const attr of htmlAttributes(tag)) {
      if (attr.rawValue === undefined) continue;
      const value = attributeValue(attr);
      if (attr.name === 'srcset' || attr.name === 'imagesrcset') {
        for (const match of value.matchAll(/(?:^|,)\s*(\.\.\/[^,\s]+)/g)) warnings.add(decodeEntities(match[1]));
      }
      if (!['href', 'src', 'style'].includes(attr.name)) continue;
      const rewritten = attr.name === 'style' ? rewriteCss(value) : rewriteReference(value);
      if (rewritten === value) continue;
      const offset = /^[\"']/.test(attr.rawValue) ? 1 : 0;
      const start = attr.end - attr.rawValue.length + offset;
      edits.push({ start, end: start + value.length, value: rewritten });
    }
  }
  return { html: applyEdits(html, edits), warnings: [...warnings] };
}

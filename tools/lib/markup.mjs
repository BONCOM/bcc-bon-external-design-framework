const entities = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00A0',
  copy: '\u00A9', reg: '\u00AE', trade: '\u2122', middot: '\u00B7', ndash: '\u2013', mdash: '\u2014',
};

export function decodeEntities(text) {
  return text.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (entity, name) => {
    if (name[0] !== '#') return Object.hasOwn(entities, name) ? entities[name] : entity;
    const hex = name[1].toLowerCase() === 'x';
    const code = Number.parseInt(name.slice(hex ? 2 : 1), hex ? 16 : 10);
    return code <= 0x10FFFF && !(code >= 0xD800 && code <= 0xDFFF)
      ? String.fromCodePoint(code)
      : entity;
  });
}

const escape = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeText(text) {
  return text.replace(/[&<>"']/g, char => escape[char]);
}

// Tokenize tags without treating > inside quotes, comments, or CDATA as a tag boundary.
export function* tags(markup, { html = false } = {}) {
  const pattern = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<![^>]*>|<(\/?)([a-zA-Z][\w:.-]*)(?=[\s/>])(?:[^"'>]|"[^"]*"|'[^']*')*>/g;
  let match;
  while ((match = pattern.exec(markup))) {
    if (!match[2]) continue;
    const start = match.index;
    const end = pattern.lastIndex;
    const name = html ? match[2].toLowerCase() : match[2];
    const closing = match[1] === '/';
    const attrStart = start + 1 + match[1].length + match[2].length;
    yield { name, closing, start, end, attrStart, raw: match[0] };
    if (html && !closing && /^(?:script|style|title|textarea|xmp|iframe|noembed|noframes)$/.test(name)) {
      const close = new RegExp('</' + name + '\\s*>', 'ig');
      close.lastIndex = end;
      const found = close.exec(markup);
      if (!found) return;
      pattern.lastIndex = found.index;
    }
  }
}

export function attributes(tag, { xml = false } = {}) {
  const start = tag.attrStart - tag.start;
  const source = tag.raw.slice(start, xml ? tag.raw.search(/\/?>$/) : -1);
  const pattern = /([^\s=/<>"']+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s<>"'=]+))?/g;
  return [...source.matchAll(pattern)].map(match => ({
    name: match[1],
    rawValue: match[2],
    start: tag.attrStart + match.index,
    end: tag.attrStart + match.index + match[0].length,
  }));
}

export function attributeValue({ rawValue }) {
  if (rawValue == null) return '';
  return /^["']/.test(rawValue) ? rawValue.slice(1, -1) : rawValue;
}

export function applyEdits(source, edits) {
  let result = '';
  let at = 0;
  for (const { start, end, value } of edits.sort((a, b) => a.start - b.start || b.end - a.end)) {
    if (start < at) continue;
    result += source.slice(at, start) + value;
    at = end;
  }
  return result + source.slice(at);
}

const rgb = hex => hex.slice(1).match(/../g).map(channel => Number.parseInt(channel, 16) / 255);

function luminance(hex) {
  const [r, g, b] = rgb(hex).map(value => value <= 0.04045
    ? value / 12.92
    : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(first, second) {
  const a = luminance(first) + 0.05;
  const b = luminance(second) + 0.05;
  return Math.max(a, b) / Math.min(a, b);
}

function toHsl(hex) {
  const [r, g, b] = rgb(hex);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const l = (max + min) / 2;
  if (!delta) return { h: 0, s: 0, l };

  let turn;
  if (max === r) turn = (g - b) / delta;
  else if (max === g) turn = (b - r) / delta + 2;
  else turn = (r - g) / delta + 4;
  return { h: ((turn + 6) % 6) * 60, s: delta / (1 - Math.abs(2 * l - 1)), l };
}

function toHex({ h, s, l }) {
  const amplitude = s * Math.min(l, 1 - l);
  const channels = [0, 8, 4].map(offset => {
    const phase = (offset + h / 30) % 12;
    return l - amplitude * Math.max(-1, Math.min(phase - 3, 9 - phase, 1));
  });
  return hexFromRgb(channels);
}

function hexFromRgb(channels) {
  return '#' + channels.map(channel => Math.round(channel * 255).toString(16).padStart(2, '0'))
    .join('').toUpperCase();
}

function accessibleColor(from, background, target) {
  if (contrast(from, background) >= target) return from;
  const hsl = toHsl(from);
  // Move toward the endpoint with greater contrast on this background.
  const direction = contrast('#000000', background) >= contrast('#FFFFFF', background) ? -1 : 1;
  for (let delta = 0.005; delta <= 1.005; delta += 0.005) {
    const l = Math.min(1, Math.max(0, hsl.l + direction * delta));
    const candidate = toHex({ ...hsl, l });
    if (contrast(candidate, background) >= target) return candidate;
  }
  throw new Error('Could not reach the requested contrast ratio.');
}

function cssString(value) {
  return '"' + value.replace(/["\\\u0000-\u001F\u007F]/g, char => '\\' + char.codePointAt(0).toString(16) + ' ') + '"';
}

function fontSlot(name, family) {
  const serif = family && (/Georgia|Times|Garamond|Playfair|Merriweather|Lora|Baskerville|Caslon|Didot|Bodoni/i.test(family)
    || /Serif/i.test(family) && !/Sans/i.test(family));
  const fallback = serif
    ? 'Georgia, "Times New Roman", serif'
    : 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
  return {
    name, original: family, fallback,
    value: family ? cssString(family) + ', ' + fallback : fallback,
    ratio: null, adjusted: false,
  };
}

export function deriveSlots({ colors, fonts }) {
  const slots = [];
  const adjustments = [];
  const warnings = [];
  const background = colors.lt1;

  function addColor(name, from, against, target) {
    const ratioBefore = contrast(from, against);
    const value = target ? accessibleColor(from, against, target) : from;
    const ratioAfter = contrast(value, against);
    const adjusted = from !== value;
    slots.push({ name, original: from, value, ratio: ratioAfter, adjusted });
    if (adjusted) adjustments.push({ slot: name, from, to: value, ratioBefore, ratioAfter });
  }

  const accents = Array.from({ length: 6 }, (_, index) => colors['accent' + (index + 1)]);
  for (const [name, color] of [['dark-1', colors.dk1], ['light-1', background],
    ['dark-2', colors.dk2], ['light-2', colors.lt2]]) {
    addColor(name, color, name === 'light-1' ? colors.dk1 : background);
  }
  accents.forEach((accent, index) => addColor('accent-' + (index + 1), accent, background));
  addColor('link', colors.hlink, background, 4.5);
  addColor('link-visited', colors.folHlink, background, 4.5);

  for (const [index, accent] of accents.entries()) {
    const name = 'on-accent-' + (index + 1);
    const whiteRatio = contrast('#FFFFFF', accent);
    const darkRatio = contrast(colors.dk1, accent);
    const selected = whiteRatio >= darkRatio ? '#FFFFFF' : colors.dk1;
    addColor(name, selected, accent);
    if (Math.max(whiteRatio, darkRatio) < 4.5) warnings.push(name + ' is below 4.5:1 against its accent fill.');
  }

  const lightChannels = rgb(background);
  const midpoint = hexFromRgb(rgb(colors.dk1).map((channel, index) => (channel + lightChannels[index]) / 2));
  const firstChart = slots.length;
  const chartColors = [...accents, colors.dk2, midpoint];
  chartColors.forEach((color, index) => addColor('chart-' + (index + 1), color, background, 3));
  const charts = slots.slice(firstChart).map(slot => ({ name: slot.name, ...toHsl(slot.value) }));
  for (const [index, first] of charts.entries()) {
    for (const second of charts.slice(index + 1)) {
      const hueDiff = Math.abs(first.h - second.h);
      if (Math.min(hueDiff, 360 - hueDiff) <= 12 && Math.abs(first.l - second.l) <= 0.06
          && Math.abs(first.s - second.s) <= 0.15) {
        warnings.push(first.name + ' and ' + second.name + ' are similar. Check that the series are distinguishable.');
      }
    }
  }

  if (contrast(colors.dk1, background) < 4.5) warnings.push('dark-1 is below 4.5:1 against light-1.');
  for (const [name, family] of Object.entries(fonts)) {
    if (!family) warnings.push('The theme does not specify a Latin ' + name + ' font. Using the fallback stack.');
    slots.push(fontSlot('font-' + name, family));
  }
  return { slots, adjustments, warnings };
}

export function replaceThemeSlots(css, slots) {
  const pattern = /^([ \t]*\/\* @theme-slots:start \*\/[ \t]*)(\r?\n)([\s\S]*?)^([ \t]*\/\* @theme-slots:end \*\/[ \t]*\r?)$/gm;
  const matches = [...css.matchAll(pattern)];
  if (matches.length !== 1) throw new Error('tokens.css must have one @theme-slots block.');
  const match = matches[0];
  const [original, start, newline, previous, end] = match;
  const indentation = previous.match(/^([ \t]*)--theme-/m)?.[1] ?? start.match(/^[ \t]*/)[0];
  const declarations = slots.map(slot => indentation + '--theme-' + slot.name + ': ' + slot.value + ';');
  const block = [start, ...declarations, end].join(newline);
  return css.slice(0, match.index) + block + css.slice(match.index + original.length);
}

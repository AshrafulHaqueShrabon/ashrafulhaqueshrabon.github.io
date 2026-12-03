// A small, safe Markdown renderer for text written in /content.
//
// Supports what people actually use in a bio or a project description:
//   **bold**  *italic*  ~~strike~~  `code`  [link](https://...)  bare https://links
//   - bullet lists   1. numbered lists   > quotes   ### small headings
//   :emoji_shortcodes: like :rocket: (or paste a real emoji)
//   Single line breaks are kept (like in a chat message).
//
// All text is HTML-escaped first, so nothing in a content file can break the page.

import { escapeHtml, safeUrl } from './html.js';

const EMOJI = {
  smile: '😄', grin: '😁', joy: '😂', wink: '😉', blush: '😊', heart_eyes: '😍', sunglasses: '😎',
  thinking: '🤔', nerd: '🤓', nerd_face: '🤓', star_struck: '🤩', partying_face: '🥳', sweat_smile: '😅',
  wave: '👋', clap: '👏', pray: '🙏', muscle: '💪', point_right: '👉', point_down: '👇', handshake: '🤝',
  thumbsup: '👍', '+1': '👍', ok_hand: '👌', raised_hands: '🙌', v: '✌️', eyes: '👀', brain: '🧠',
  heart: '❤️', purple_heart: '💜', blue_heart: '💙', green_heart: '💚', sparkles: '✨', star: '⭐',
  fire: '🔥', rocket: '🚀', zap: '⚡', boom: '💥', tada: '🎉', trophy: '🏆', medal: '🏅', crown: '👑',
  dart: '🎯', bulb: '💡', books: '📚', book: '📖', memo: '📝', pencil: '✏️', mortar_board: '🎓',
  graduation_cap: '🎓', school: '🏫', microscope: '🔬', telescope: '🔭', test_tube: '🧪', dna: '🧬',
  computer: '💻', laptop: '💻', keyboard: '⌨️', robot: '🤖', gear: '⚙️', wrench: '🔧', hammer: '🔨',
  tools: '🛠️', hammer_and_wrench: '🛠️', chart: '📈', chart_with_upwards_trend: '📈', bar_chart: '📊',
  coffee: '☕', tea: '🍵', pizza: '🍕', video_game: '🎮', game: '🎮', art: '🎨', music: '🎵',
  headphones: '🎧', camera: '📷', earth: '🌍', globe: '🌐', world: '🌍',
  seedling: '🌱', sun: '☀️', moon: '🌙', rainbow: '🌈', mailbox: '📫', email: '📧', phone: '📱',
  link: '🔗', pushpin: '📌', round_pushpin: '📍', calendar: '📅', hourglass: '⏳', lock: '🔒',
  key: '🔑', shield: '🛡️', crossed_swords: '⚔️', ninja: '🥷', dragon: '🐉', cat: '🐱', dog: '🐶',
  snake: '🐍', crab: '🦀', penguin: '🐧', coffee_cup: '☕', check: '✅', white_check_mark: '✅',
  x: '❌', warning: '⚠️', question: '❓', exclamation: '❗', hundred: '💯', '100': '💯',
  speech_balloon: '💬', thought_balloon: '💭', handshake_: '🤝', running: '🏃',
};

const LIST_RE = /^(\s*)([-*\u2022+]|\d+[.)])\s+(.*)$/; // \u2022 is a typed bullet

/** Inline formatting on a single chunk of raw (unescaped) text. */
export function renderInline(text) {
  const tokens = [];
  const stash = (htmlChunk) => `\u0000${tokens.push(htmlChunk) - 1}\u0000`;

  let s = String(text ?? '');

  // `code`
  s = s.replace(/`([^`\n]+)`/g, (_, code) => stash(`<code>${escapeHtml(code)}</code>`));

  // [label](url)
  s = s.replace(/\[([^\]\n]+)\]\(\s*([^)\s]+)(?:\s+"[^"]*")?\s*\)/g, (_, label, url) => {
    const href = safeUrl(url);
    const ext = /^https?:/i.test(href);
    return stash(
      `<a href="${escapeHtml(href)}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ''}>${renderInline(label)}</a>`
    );
  });

  // bare links: https://example.com  www.example.com
  s = s.replace(/\b((?:https?:\/\/|www\.)[^\s<>()]+[^\s<>().,;:!?'"])/gi, (url) => {
    const href = safeUrl(url);
    return stash(`<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(url.replace(/^https?:\/\//i, ''))}</a>`);
  });

  s = escapeHtml(s);

  // **bold** / __bold__
  s = s.replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^\w])__(?=\S)([\s\S]*?\S)__(?!\w)/g, '$1<strong>$2</strong>');
  // *italic* / _italic_
  s = s.replace(/(^|[^*\w])\*(?=\S)([^*\n]*?\S)\*(?!\*)/g, '$1<em>$2</em>');
  s = s.replace(/(^|[^\w])_(?=\S)([^_\n]*?\S)_(?!\w)/g, '$1<em>$2</em>');
  // ~~strike~~
  s = s.replace(/~~(?=\S)([\s\S]*?\S)~~/g, '<del>$1</del>');
  // :emoji:
  s = s.replace(/:([a-z0-9_+-]{1,30}):/gi, (m, name) => EMOJI[name.toLowerCase()] || m);

  // restore stashed chunks (links, code)
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => tokens[Number(i)]);
}

function renderList(lines) {
  // lines: [{ indent, ordered, text }]
  const ordered = lines[0].ordered;
  const items = [];
  for (const l of lines) {
    if (items.length && l.indent > lines[0].indent && !l.isItem) items[items.length - 1] += `<br>${renderInline(l.text)}`;
    else items.push(renderInline(l.text));
  }
  const tag = ordered ? 'ol' : 'ul';
  return `<${tag}>${items.map((i) => `<li>${i}</li>`).join('')}</${tag}>`;
}

/**
 * Render a block of Markdown to HTML.
 * @param {string} src
 */
export function renderMarkdown(src) {
  const text = String(src ?? '').replace(/\r\n?/g, '\n').trim();
  if (!text) return '';

  const out = [];
  const blocks = text.split(/\n\s*\n/);

  for (const block of blocks) {
    const lines = block.split('\n');
    let para = [];
    let list = [];
    let quote = [];

    const flushPara = () => {
      if (para.length) out.push(`<p>${para.map(renderInline).join('<br>')}</p>`);
      para = [];
    };
    const flushList = () => {
      if (list.length) out.push(renderList(list));
      list = [];
    };
    const flushQuote = () => {
      if (quote.length) out.push(`<blockquote>${renderMarkdown(quote.join('\n'))}</blockquote>`);
      quote = [];
    };

    for (const line of lines) {
      const li = line.match(LIST_RE);
      const h = line.match(/^\s{0,3}(#{3,6})\s+(.+?)\s*#*\s*$/);
      const q = line.match(/^\s{0,3}>\s?(.*)$/);

      if (h) {
        flushPara(); flushList(); flushQuote();
        out.push(`<h4 class="md-heading">${renderInline(h[2])}</h4>`);
      } else if (q) {
        flushPara(); flushList();
        quote.push(q[1]);
      } else if (li) {
        flushPara(); flushQuote();
        list.push({ indent: li[1].length, ordered: /\d/.test(li[2]), text: li[3], isItem: true });
      } else if (list.length && /^\s+\S/.test(line)) {
        // indented continuation of the previous list item
        list.push({ indent: 99, text: line.trim(), isItem: false });
      } else {
        flushList(); flushQuote();
        if (line.trim()) para.push(line.trim());
      }
    }
    flushPara(); flushList(); flushQuote();
  }

  return out.join('\n');
}

/** Plain text version (for meta tags, alt text, etc.). */
export function stripMarkdown(src) {
  return String(src ?? '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_~`>#]/g, '')
    .replace(/:([a-z0-9_+-]{1,30}):/gi, (m, n) => EMOJI[n.toLowerCase()] || m)
    .replace(/\s+/g, ' ')
    .trim();
}

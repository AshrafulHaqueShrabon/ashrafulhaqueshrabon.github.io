// -----------------------------------------------------------------------------
//  The "simple blocks" content format
// -----------------------------------------------------------------------------
//
//  Every file in /content uses the same forgiving, plain-text format:
//
//    # Section title              (optional) the big heading of the section
//    A sentence or two.           (optional) intro text under the heading
//
//    ## Item title                starts a new item (a project, a job, ...)
//    Key: value                   a field, e.g. "Image: robot.png"
//    Any other text...            the item's description (Markdown allowed)
//
//  Rules that keep it forgiving:
//    - <!-- comments --> are ignored completely (that's where instructions live)
//    - Field names are case-insensitive and have aliases ("Company" = "Organization")
//    - A line only counts as a field if its name is known for that file, OR its
//      value is a web link, then it becomes a link button with that label
//      ("Paper: https://..." becomes a "Paper" button).
//    - Everything else is description text, rendered as Markdown.
//
//  This module has no DOM code, so the GitHub Action (Node.js) uses it too.
// -----------------------------------------------------------------------------

const COMMENT_RE = /<!--[\s\S]*?(?:-->|$)/g;
const FIELD_RE = /^\s{0,3}(?:[-*\u2022+]\s+)?([A-Za-z][\w &/.'()+-]{0,40}?)\s*:(?:\s+(.*?))?\s*$/;
const HEADING_RE = /^\s{0,3}(#{1,2})\s+(.+?)\s*#*\s*$/;
const RULE_RE = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/;

export const URL_RE = /^(https?:\/\/|mailto:|tel:|www\.)\S+$/i;
const BARE_DOMAIN_RE = /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(\/\S*)?$/i;

export function normalizeKey(key) {
  return String(key || '')
    .toLowerCase()
    .replace(/[_\-.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Build a lookup "alias -> canonical" from { canonical: [aliases...] }. */
function buildAliasMap(schema = {}) {
  const map = new Map();
  for (const [canonical, aliases] of Object.entries(schema)) {
    map.set(normalizeKey(canonical), canonical);
    for (const alias of aliases || []) map.set(normalizeKey(alias), canonical);
  }
  return map;
}

/** Clean a field value: strip quotes, <angle brackets>, and [text](url) wrappers. */
export function cleanValue(value) {
  let v = String(value ?? '').trim();
  const md = v.match(/^\[([^\]]*)\]\(([^)\s]+)\)$/);
  if (md) v = md[2];
  if (/^<[^>]+>$/.test(v)) v = v.slice(1, -1);
  const last = v[v.length - 1];
  if (v.length >= 2 && ((v[0] === '"' && last === '"') || (v[0] === "'" && last === "'"))) {
    v = v.slice(1, -1);
  }
  return v.trim();
}

export function looksLikeUrl(value) {
  const v = cleanValue(value);
  return URL_RE.test(v) || (BARE_DOMAIN_RE.test(v) && !/\.(png|jpe?g|gif|webp|svg|avif|pdf)$/i.test(v));
}

export function toUrl(value) {
  const v = cleanValue(value);
  if (!v) return '';
  if (/^(https?:|mailto:|tel:)/i.test(v)) return v;
  if (/^www\./i.test(v) || BARE_DOMAIN_RE.test(v)) return `https://${v}`;
  return v;
}

export function toBool(value) {
  return /^(y|yes|true|1|on|draft|hidden|hide)$/i.test(cleanValue(value));
}

/** "Python, C++ · Git | Docker" -> ["Python", "C++", "Git", "Docker"] */
export function toList(value) {
  return cleanValue(value)
    .split(/\s*[,;·|]\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function newItem(title, line) {
  return { title: title.trim(), fields: {}, links: [], bodyLines: [], line };
}

/**
 * Parse a content file.
 * @param {string} text  file contents
 * @param {object} opts
 * @param {object} opts.fields      top-level field schema { canonical: [aliases] }
 * @param {object} opts.itemFields  item field schema (defaults to opts.fields)
 */
export function parseBlocks(text, { fields = {}, itemFields } = {}) {
  const topAliases = buildAliasMap(fields);
  const itemAliases = buildAliasMap(itemFields || fields);

  const src = String(text || '')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    // drop comments but keep their line breaks, so line numbers stay correct
    .replace(COMMENT_RE, (comment) => comment.replace(/[^\n]/g, ''));

  const doc = { title: null, fields: {}, links: [], bodyLines: [], items: [] };
  let current = doc; // either the document (before the first item) or an item
  let inFence = false;

  const lines = src.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (/^\s*```/.test(line)) inFence = !inFence;
    if (inFence) {
      current.bodyLines.push(line);
      continue;
    }

    const heading = line.match(HEADING_RE);
    if (heading) {
      const level = heading[1].length;
      if (level === 1 && doc.title === null && doc.items.length === 0) {
        doc.title = heading[2];
        continue;
      }
      current = newItem(heading[2], i + 1);
      doc.items.push(current);
      continue;
    }

    // Horizontal rules (---) are just visual separators in the file.
    if (RULE_RE.test(line)) continue;

    const field = line.match(FIELD_RE);
    if (field) {
      const label = field[1].trim();
      const value = cleanValue(field[2] || '');
      const aliases = current === doc ? topAliases : itemAliases;
      const canonical = aliases.get(normalizeKey(label));
      if (canonical) {
        current.fields[canonical] = value;
        continue;
      }
      if (value && looksLikeUrl(value)) {
        current.links.push({ label, url: toUrl(value) });
        continue;
      }
    }

    current.bodyLines.push(line);
  }

  const finish = (node) => {
    node.body = node.bodyLines.join('\n').replace(/^\s*\n+|\n+\s*$/g, '').trim();
    delete node.bodyLines;
    return node;
  };
  doc.items.forEach(finish);
  return finish(doc);
}

// --- Field schemas for each content file ------------------------------------
// canonical name: [aliases people might naturally type]

export const SCHEMAS = {
  site: {
    fields: {
      title: ['site title', 'tab title', 'page title', 'browser title'],
      description: ['site description', 'search description', 'meta description', 'summary'],
      icon: ['tab icon', 'site icon', 'favicon'],
    },
  },
  about: {
    fields: {
      name: ['full name', 'my name'],
      logo: ['logo text', 'short name', 'nickname', 'nick'],
      greeting: ['title', 'heading', 'hero title'],
      headline: ['tagline', 'subtitle', 'role', 'position', 'bio line', 'one liner', 'one-liner'],
      photo: ['picture', 'image', 'avatar', 'profile picture', 'profile photo', 'pic'],
      cv: ['resume', 'résumé', 'cv file', 'resume file', 'curriculum vitae'],
      'cv label': ['cv button', 'resume button', 'cv text'],
      status: ['available', 'availability', 'open to'],
      // the map above your photo
      map: ['coordinates', 'map link', 'google maps', 'location link', 'gps', 'gps coordinates', 'map location', 'location coordinates', 'lat long', 'latitude longitude', 'position', 'coords'],
      place: ['location', 'location name', 'place name', 'based in', 'city', 'from'],
      zoom: ['map zoom', 'zoom level'],
      'time zone': ['timezone', 'tz'],
    },
  },
  skills: {
    fields: {},
    itemFields: { icon: ['logo', 'emoji'] },
  },
  problemSolving: {
    fields: {},
    itemFields: {
      handle: ['username', 'user name', 'user', 'id', 'user id', 'profile id', 'account', 'profile name'],
      'peak rating': ['max rating', 'highest rating', 'best rating', 'peak', 'max', 'highest'],
      rating: ['current rating', 'current'],
      rank: ['title', 'max rank', 'level', 'stars', 'badge', 'tier', 'division'],
      solved: ['problems solved', 'solve count', 'solves', 'accepted', 'ac', 'total solved'],
      contests: ['contests attended', 'contest count', 'contests participated', 'rated contests'],
      'global rank': ['ranking', 'world rank', 'position'],
      link: ['profile', 'profile link', 'url', 'website', 'page'],
      hidden: ['hide', 'draft', 'disabled', 'off'],
    },
  },
  projects: {
    fields: {
      // "view more" next to the Projects heading
      more: ['view more', 'view all', 'see more', 'see all', 'all projects', 'more projects', 'more link'],
    },
    itemFields: {
      image: ['thumbnail', 'picture', 'cover', 'screenshot', 'photo', 'preview', 'img'],
      link: ['url', 'main link', 'open', 'visit'],
      tags: ['tech', 'stack', 'tech stack', 'built with', 'tools', 'technologies', 'skills', 'topics', 'languages'],
      date: ['when', 'year', 'dates', 'time', 'period'],
      badge: ['highlight', 'award', 'featured'],
      kind: ['category', 'project type', 'type'],
      draft: ['hidden', 'hide', 'private'],
    },
  },
  experience: {
    fields: {},
    itemFields: {
      organization: ['company', 'org', 'organisation', 'at', 'institution', 'employer', 'lab', 'university', 'club', 'team'],
      type: ['employment type', 'kind', 'job type', 'employment'],
      from: ['start', 'started', 'start date', 'from date', 'since', 'begin', 'joined'],
      to: ['end', 'ended', 'end date', 'to date', 'until', 'till', 'finish', 'left'],
      date: ['dates', 'duration', 'period', 'when', 'time', 'date range'],
      location: ['place', 'where', 'city', 'based in'],
      mode: ['work mode', 'workplace', 'workplace type', 'setting', 'location type'],
      logo: ['image', 'icon', 'company logo', 'org logo', 'picture'],
      link: ['website', 'url', 'company link', 'org link', 'homepage'],
      skills: ['tags', 'tech', 'tools', 'stack', 'technologies'],
      draft: ['hidden', 'hide', 'private'],
    },
  },
  contact: {
    fields: {
      email: ['mail', 'e-mail', 'gmail', 'email address'],
      linkedin: ['linked in', 'linkedin profile'],
      github: ['git hub', 'github profile'],
    },
    // the "## Business card" block at the bottom of 6-contact.md
    itemFields: {
      pdf: ['pdf file', 'card pdf', 'card file', 'file', 'design'],
      name: ['full name', 'my name'],
      title: ['role', 'position', 'job title', 'headline', 'subtitle'],
      organization: ['organisation', 'org', 'company', 'university', 'institution', 'school', 'lab', 'at'],
      website: ['site', 'web site', 'web', 'url', 'portfolio', 'homepage', 'link'],
      front: ['front image', 'front side', 'front picture', 'front photo'],
      back: ['back image', 'back side', 'back picture', 'back photo'],
      draft: ['hidden', 'hide', 'private'],
    },
  },
};

/** The "## Business card" block of the contact file (its title mentions "card"), or null. */
export function findCardBlock(contactDoc) {
  return (contactDoc?.items || []).find((item) => /\bcard\b/i.test(item.title)) || null;
}

/**
 * Pull skill entries out of a skills group's body.
 *   "- Python"                     -> { name: "Python" }
 *   "- Rust (icon: rust.svg)"      -> { name: "Rust", icon: "rust.svg" }
 *   "C, C++, Python"               -> three entries
 */
export function parseSkillList(body) {
  const out = [];
  for (let line of String(body || '').split('\n')) {
    line = line.replace(/^\s*(?:[-*\u2022+]|\d+[.)])\s+/, '').trim();
    if (!line) continue;
    const parts = /\(\s*(icon|logo)\s*:/i.test(line) ? [line] : line.split(/\s*[,;·|]\s*/);
    for (const part of parts) {
      const m = part.match(/^(.*?)\s*\(\s*(?:icon|logo)\s*:\s*([^)]+)\)\s*$/i);
      const name = (m ? m[1] : part).replace(/[*_`]/g, '').trim();
      if (name) out.push({ name, icon: m ? m[2].trim() : '' });
    }
  }
  return out;
}

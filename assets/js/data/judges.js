// Everything the site knows about online judges.
// Used by the browser (to draw the Problem Solving section) and by
// scripts/fetch-cp-stats.mjs (to know which judges can be fetched automatically).
//
// To support a brand-new judge you don't have to touch this file: just add a
// "## Judge name" block in content/3-problem-solving.md with a Link and your
// numbers. Entries here only add a logo, colours and automatic stats.

const tier = (min, title, light, dark) => ({ min, title, light, dark: dark || light });

// Official Codeforces rank colours (dark-mode variants are lightened for contrast)
const CF_TIERS = [
  tier(3000, 'Legendary Grandmaster', '#ff0000', '#ff5c5c'),
  tier(2600, 'International Grandmaster', '#ff0000', '#ff5c5c'),
  tier(2400, 'Grandmaster', '#ff0000', '#ff5c5c'),
  tier(2300, 'International Master', '#ff8c00', '#ffa940'),
  tier(2100, 'Master', '#ff8c00', '#ffa940'),
  tier(1900, 'Candidate Master', '#aa00aa', '#d966d9'),
  tier(1600, 'Expert', '#0000ff', '#7b8cff'),
  tier(1400, 'Specialist', '#03a89e', '#2fd4c8'),
  tier(1200, 'Pupil', '#008000', '#45c045'),
  tier(-Infinity, 'Newbie', '#808080', '#a3a3a3'),
];

// CodeChef stars
const CC_TIERS = [
  tier(2500, '7★', '#d0011b', '#ff5266'),
  tier(2200, '6★', '#ff7f00', '#ff9f40'),
  tier(2000, '5★', '#ffbf00', '#ffcf40'),
  tier(1800, '4★', '#684273', '#b98ac7'),
  tier(1600, '3★', '#3366cc', '#7aa2f0'),
  tier(1400, '2★', '#1e7d22', '#4fbf55'),
  tier(-Infinity, '1★', '#666666', '#a3a3a3'),
];

// AtCoder colours
const AC_TIERS = [
  tier(2800, 'Red', '#ff0000', '#ff5c5c'),
  tier(2400, 'Orange', '#ff8000', '#ffa040'),
  tier(2000, 'Yellow', '#c0c000', '#dede3c'),
  tier(1600, 'Blue', '#0000ff', '#7b8cff'),
  tier(1200, 'Cyan', '#00c0c0', '#3fdede'),
  tier(800, 'Green', '#008000', '#45c045'),
  tier(400, 'Brown', '#804000', '#c48348'),
  tier(-Infinity, 'Gray', '#808080', '#a3a3a3'),
];

const LC_TIERS = [
  tier(2150, 'Guardian', '#ffa116', '#ffb84d'),
  tier(1850, 'Knight', '#ffa116', '#ffb84d'),
  tier(-Infinity, '', '#ffa116', '#ffb84d'),
];

function pickTier(tiers, rating) {
  const r = Number(rating);
  if (!Number.isFinite(r)) return null;
  return tiers.find((t) => r >= t.min) || tiers[tiers.length - 1];
}

/** AtCoder kyū / dan from rating (200-point bands). */
function atcoderGrade(rating) {
  const r = Number(rating);
  if (!Number.isFinite(r) || r <= 0) return '';
  if (r < 2000) return `${Math.max(1, 10 - Math.floor(r / 200))} Kyu`;
  return `${Math.min(10, Math.floor((r - 2000) / 200) + 1)} Dan`;
}

const enc = encodeURIComponent;

export const JUDGES = {
  codeforces: {
    name: 'Codeforces',
    aliases: ['cf', 'code forces'],
    logo: 'assets/icons/judges/codeforces.svg',
    brand: '#1f8acb',
    profile: (h) => `https://codeforces.com/profile/${enc(h)}`,
    auto: true,
    rated: true,
    tier: (r) => pickTier(CF_TIERS, r),
    tiers: CF_TIERS,
  },
  codechef: {
    name: 'CodeChef',
    aliases: ['cc', 'code chef'],
    logo: 'assets/icons/judges/codechef.svg',
    brand: '#5b4638',
    profile: (h) => `https://www.codechef.com/users/${enc(h)}`,
    auto: true,
    rated: true,
    tier: (r) => pickTier(CC_TIERS, r),
    tiers: CC_TIERS,
  },
  atcoder: {
    name: 'AtCoder',
    aliases: ['ac', 'at coder'],
    logo: 'assets/icons/judges/atcoder.png',
    brand: '#222222',
    profile: (h) => `https://atcoder.jp/users/${enc(h)}`,
    auto: true,
    rated: true,
    tier: (r) => {
      const t = pickTier(AC_TIERS, r);
      return t && { ...t, title: atcoderGrade(r) || t.title, colour: t.title };
    },
    tiers: AC_TIERS,
  },
  leetcode: {
    name: 'LeetCode',
    aliases: ['lc', 'leet code'],
    logo: 'assets/icons/judges/leetcode.svg',
    brand: '#ffa116',
    profile: (h) => `https://leetcode.com/u/${enc(h)}/`,
    auto: true,
    rated: true,
    tier: (r) => pickTier(LC_TIERS, r),
    tiers: LC_TIERS,
  },
  hackerrank: {
    name: 'HackerRank',
    aliases: ['hr', 'hacker rank'],
    logo: 'assets/icons/judges/hackerrank.svg',
    brand: '#00ea64',
    profile: (h) => `https://www.hackerrank.com/profile/${enc(h)}`,
    auto: true,
    rated: false,
  },
  beecrowd: {
    name: 'Beecrowd',
    aliases: ['bee crowd', 'uri', 'uri online judge', 'urionlinejudge'],
    logo: 'assets/icons/judges/beecrowd.svg',
    brand: '#662483',
    profile: (h) => (/^\d+$/.test(h) ? `https://judge.beecrowd.com/en/profile/${enc(h)}` : ''),
    auto: false, // protected by a bot wall, type your numbers in the content file
    rated: false,
    handleHint: 'your numeric profile ID',
  },
  cses: {
    name: 'CSES',
    aliases: ['cses problem set', 'cses problemset', 'cses.fi'],
    logo: 'assets/icons/judges/cses.svg',
    brand: '#9a7b2f',
    profile: (h) => (/^\d+$/.test(h) ? `https://cses.fi/user/${enc(h)}` : ''),
    auto: false, // statistics are only visible when logged in
    rated: false,
    total: 400, // tasks in the CSES Problem Set (used for the progress bar)
    handleHint: 'your numeric user ID',
  },
  vjudge: {
    name: 'VJudge',
    aliases: ['virtual judge', 'virtualjudge', 'vj', 'v judge'],
    logo: 'assets/icons/judges/vjudge.png',
    brand: '#3d6cb9',
    profile: (h) => `https://vjudge.net/user/${enc(h)}`,
    auto: true,
    rated: false,
  },

  // A few more judges you might add later (manual numbers only):
  toph: { name: 'Toph', aliases: ['toph.co'], brand: '#3b82f6', profile: (h) => `https://toph.co/u/${enc(h)}`, rated: true },
  lightoj: { name: 'LightOJ', aliases: ['light oj', 'loj'], brand: '#0ea5e9', profile: (h) => `https://lightoj.com/user/${enc(h)}`, rated: false },
  spoj: { name: 'SPOJ', aliases: [], brand: '#2f4f4f', profile: (h) => `https://www.spoj.com/users/${enc(h)}/`, rated: false },
  kattis: { name: 'Kattis', aliases: ['open kattis'], brand: '#f5b400', profile: (h) => `https://open.kattis.com/users/${enc(h)}`, rated: false },
  uva: { name: 'UVa', aliases: ['uva online judge', 'onlinejudge', 'uhunt'], brand: '#b91c1c', profile: () => '', rated: false },
  topcoder: { name: 'TopCoder', aliases: ['top coder'], brand: '#1e3a8a', profile: (h) => `https://profiles.topcoder.com/${enc(h)}`, rated: true },
  hackerearth: { name: 'HackerEarth', aliases: ['hacker earth'], brand: '#323754', profile: (h) => `https://www.hackerearth.com/@${enc(h)}`, rated: true },
  geeksforgeeks: { name: 'GeeksforGeeks', aliases: ['gfg', 'geeks for geeks'], brand: '#2f8d46', profile: (h) => `https://www.geeksforgeeks.org/user/${enc(h)}/`, rated: false },
};

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');

/** "Code Forces", "CF", "codeforces" -> "codeforces". Unknown -> null. */
export function resolveJudgeId(name) {
  const n = norm(name);
  if (!n) return null;
  for (const [id, judge] of Object.entries(JUDGES)) {
    if (norm(id) === n || norm(judge.name) === n || (judge.aliases || []).some((a) => norm(a) === n)) return id;
  }
  return null;
}

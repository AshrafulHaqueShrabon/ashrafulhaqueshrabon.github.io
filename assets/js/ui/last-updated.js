// "Last updated: <date>" in the footer.
//
// On the live site the date comes from GitHub: the newest change you pushed to the
// repository (the daily robot that refreshes the problem-solving stats is skipped).
// On your own computer, or if GitHub can't be reached, the newest content file is used.
// The answer is remembered for an hour so GitHub isn't asked on every visit.

const CACHE_KEY = 'lastUpdated';
const CACHE_MS = 60 * 60 * 1000;

/** owner/repo for a GitHub Pages address such as https://name.github.io/portfolio/ */
function githubRepo() {
  const host = location.hostname.toLowerCase();
  if (!host.endsWith('.github.io')) return null;
  const owner = host.slice(0, -'.github.io'.length);
  const first = location.pathname.split('/').filter(Boolean)[0];
  return `${owner}/${first && !first.includes('.') ? first : host}`;
}

const isRobot = (c) => c?.author?.type === 'Bot' || /\[bot\]/i.test(c?.commit?.author?.name || '');

async function fromGitHub(repo) {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    const cached = raw ? JSON.parse(raw) : null;
    if (cached?.repo === repo && Date.now() - cached.savedAt < CACHE_MS) return cached.date;
  } catch {
    /* no storage: just ask GitHub */
  }
  const res = await fetch(`https://api.github.com/repos/${repo}/commits?per_page=100`, {
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
  const commits = await res.json();
  const latest = commits.find((c) => !isRobot(c)) || commits[0];
  const date = latest?.commit?.committer?.date || latest?.commit?.author?.date || null;
  if (date) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ repo, date, savedAt: Date.now() }));
    } catch {
      /* fine */
    }
  }
  return date;
}

function show(el, date) {
  const d = new Date(date);
  if (!el || Number.isNaN(d.getTime())) return;
  const text = d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  el.innerHTML = '';
  el.append('Last updated: ');
  const time = document.createElement('time');
  time.dateTime = d.toISOString();
  time.textContent = text;
  el.append(time);
  el.hidden = false;
}

/**
 * @param {Element} el          the footer element to fill in
 * @param {Date|null} fallback  newest "last modified" time of the content files
 */
export async function showLastUpdated(el, fallback) {
  if (!el) return;
  const repo = githubRepo();
  if (repo) {
    try {
      const date = await fromGitHub(repo);
      if (date) return show(el, date);
    } catch {
      /* offline or rate-limited: use the fallback below */
    }
  }
  if (fallback) show(el, fallback);
}

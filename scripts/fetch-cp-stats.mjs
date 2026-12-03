#!/usr/bin/env node
// -----------------------------------------------------------------------------
//  Fetch competitive-programming stats into content/cp-stats.json
// -----------------------------------------------------------------------------
//  Reads your handles from content/3-problem-solving.md, asks each online
//  judge for your numbers, and saves them for the website to display.
//
//  It runs by itself every day on GitHub (.github/workflows/update-cp-stats.yml).
//  You can also run it on your computer:   node scripts/fetch-cp-stats.mjs
//
//  - Codeforces, CodeChef, AtCoder, LeetCode, HackerRank, VJudge -> automatic
//  - Beecrowd, CSES -> can't be read by robots; type the numbers in the content file
//  - If a judge is down, its last good numbers are kept.
//  - The file is only rewritten when something actually changed.
// -----------------------------------------------------------------------------

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseBlocks, SCHEMAS, toBool } from '../assets/js/core/parse.js';
import { resolveJudgeId, JUDGES } from '../assets/js/data/judges.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = process.env.CP_CONTENT || path.join(ROOT, 'content/3-problem-solving.md');
const OUT = process.env.CP_OUT || path.join(ROOT, 'content/cp-stats.json');
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 portfolio-cp-stats/1.0';

const enc = encodeURIComponent;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clip = (s, n = 70) => (s && s.length > n ? `${s.slice(0, n - 1)}...` : s || '');

async function get(url, { json = false, method = 'GET', body, headers = {}, timeout = 25000, retries = 2 } = {}) {
  for (let attempt = 0; ; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);
    try {
      const res = await fetch(url, {
        method,
        body,
        redirect: 'follow',
        signal: ctrl.signal,
        headers: {
          'User-Agent': UA,
          Accept: json ? 'application/json' : 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          ...headers,
        },
      });
      if (res.status === 404) throw Object.assign(new Error('profile not found (404)'), { fatal: true });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      if (!json) return text;
      try {
        return JSON.parse(text);
      } catch {
        throw Object.assign(new Error('unexpected response (not JSON). Is the handle right?'), { fatal: true });
      }
    } catch (err) {
      const msg = err.name === 'AbortError' ? 'timed out' : err.message;
      if (err.fatal || attempt >= retries) throw new Error(msg);
      await sleep(2000 * (attempt + 1));
    } finally {
      clearTimeout(timer);
    }
  }
}

// --- One function per judge. Each returns plain numbers (null = unknown). ----

const FETCHERS = {
  async codeforces(handle) {
    const info = await get(`https://codeforces.com/api/user.info?handles=${enc(handle)}`, { json: true });
    if (info.status !== 'OK' || !info.result?.length) throw new Error(info.comment || 'profile not found');
    const u = info.result[0];
    await sleep(2100); // Codeforces allows one request every 2 seconds
    const rating = await get(`https://codeforces.com/api/user.rating?handle=${enc(handle)}`, { json: true });
    const history = (rating.result || []).map((c) => [c.ratingUpdateTimeSeconds, c.newRating, clip(c.contestName)]);
    await sleep(2100);
    const status = await get(`https://codeforces.com/api/user.status?handle=${enc(handle)}`, { json: true, timeout: 60000 });
    const solved = new Set();
    for (const s of status.result || []) {
      if (s.verdict === 'OK') solved.add(`${s.problem.contestId ?? s.problem.problemsetName}/${s.problem.index}`);
    }
    return {
      handle: u.handle,
      rating: u.rating ?? null,
      maxRating: u.maxRating ?? null,
      rank: u.rank ?? null,
      maxRank: u.maxRank ?? null,
      solved: solved.size,
      contests: history.length,
      history,
    };
  },

  async codechef(handle) {
    const page = await get(`https://www.codechef.com/users/${enc(handle)}`);
    const pick = (re) => page.match(re)?.[1] ?? null;
    const maxRating = pick(/\(Highest Rating\s*(\d+)\)/);
    const solved = pick(/Total Problems Solved:\s*(\d+)/);
    if (maxRating == null && solved == null) throw new Error('profile not found (or the page layout changed)');
    let history = [];
    const raw = page.match(/var all_rating\s*=\s*(\[[\s\S]*?\]);/);
    if (raw) {
      try {
        history = JSON.parse(raw[1])
          .map((c) => [Math.floor(Date.parse(`${c.end_date.replace(' ', 'T')}+05:30`) / 1000), Number(c.rating), clip(c.name)])
          .filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]))
          .sort((a, b) => a[0] - b[0]);
      } catch {
        history = [];
      }
    }
    const current = pick(/<div class="rating-number">\s*(\d+)/);
    return {
      handle,
      rating: current != null ? Number(current) : null,
      maxRating: maxRating != null && Number(maxRating) > 0 ? Number(maxRating) : null,
      solved: solved != null ? Number(solved) : null,
      contests: Number(pick(/No\.? of Contests Participated:\s*(?:<[^>]+>\s*)*(\d+)/)) || history.length || null,
      globalRank: Number(pick(/<a href="\/ratings\/all">\s*<strong>\s*(\d+)\s*<\/strong>/)) || null,
      history,
    };
  },

  async atcoder(handle) {
    const all = await get(`https://atcoder.jp/users/${enc(handle)}/history/json`, { json: true });
    const rated = (Array.isArray(all) ? all : []).filter((h) => h.IsRated);
    const history = rated.map((h) => [Math.floor(Date.parse(h.EndTime) / 1000), h.NewRating, clip(h.ContestNameEn || h.ContestName)]);
    let solved = null;
    try {
      const ac = await get(`https://kenkoooo.com/atcoder/atcoder-api/v3/user/ac_rank?user=${enc(handle)}`, { json: true });
      solved = ac?.count ?? null;
    } catch {
      /* AtCoder Problems is optional */
    }
    return {
      handle,
      rating: rated.length ? rated[rated.length - 1].NewRating : null,
      maxRating: rated.length ? Math.max(...rated.map((h) => h.NewRating)) : null,
      solved,
      contests: rated.length,
      history,
    };
  },

  async leetcode(handle) {
    const query = `query ($u: String!) {
      matchedUser(username: $u) { username submitStatsGlobal { acSubmissionNum { difficulty count } } }
      userContestRanking(username: $u) { rating attendedContestsCount globalRanking topPercentage badge { name } }
      userContestRankingHistory(username: $u) { attended rating contest { title startTime } }
    }`;
    const res = await get('https://leetcode.com/graphql', {
      json: true,
      method: 'POST',
      body: JSON.stringify({ query, variables: { u: handle } }),
      headers: { 'Content-Type': 'application/json', Referer: 'https://leetcode.com/' },
    });
    const d = res.data || {};
    if (!d.matchedUser) throw new Error('profile not found');
    const ac = Object.fromEntries((d.matchedUser.submitStatsGlobal?.acSubmissionNum || []).map((x) => [x.difficulty, x.count]));
    const r = d.userContestRanking;
    const history = (d.userContestRankingHistory || [])
      .filter((h) => h.attended)
      .map((h) => [h.contest.startTime, Math.round(h.rating), clip(h.contest.title)]);
    const ratings = history.map((h) => h[1]);
    return {
      handle: d.matchedUser.username,
      rating: r ? Math.round(r.rating) : null,
      maxRating: ratings.length ? Math.max(...ratings) : r ? Math.round(r.rating) : null,
      solved: ac.All ?? null,
      contests: r?.attendedContestsCount ?? null,
      globalRank: r?.globalRanking ?? null,
      badge: r?.badge?.name ?? null,
      history,
      extra: { easy: ac.Easy ?? null, medium: ac.Medium ?? null, hard: ac.Hard ?? null, topPercentage: r?.topPercentage ?? null },
    };
  },

  async hackerrank(handle) {
    const data = await get(`https://www.hackerrank.com/rest/hackers/${enc(handle)}/badges`, { json: true });
    const models = data.models || [];
    const badges = models
      .filter((b) => b.stars > 0)
      .map((b) => ({ name: b.badge_name, stars: b.stars }))
      .sort((a, b) => b.stars - a.stars);
    const ps = models.find((b) => b.badge_type === 'problem-solving');
    return {
      handle,
      solved: models.reduce((sum, b) => sum + (b.solved || 0), 0),
      extra: { badges, problemSolvingStars: ps?.stars ?? null },
    };
  },

  async vjudge(handle) {
    const data = await get(`https://vjudge.net/user/solveDetail/${enc(handle)}`, { json: true });
    if (!data || typeof data !== 'object' || !('acRecords' in data)) throw new Error('profile not found');
    const byOj = Object.entries(data.acRecords || {})
      .map(([oj, list]) => [oj, Array.isArray(list) ? list.length : 0])
      .filter(([, n]) => n > 0)
      .sort((a, b) => b[1] - a[1]);
    return { handle, solved: byOj.reduce((sum, [, n]) => sum + n, 0), extra: { byOj } };
  },
};

// --- Main --------------------------------------------------------------------

const strip = (entry) => {
  if (!entry) return entry;
  const { fetchedAt, failedAt, ...rest } = entry;
  return rest;
};
const same = (a, b) => JSON.stringify(strip(a)) === JSON.stringify(strip(b));

async function main() {
  const text = await fs.readFile(CONTENT, 'utf8');
  const doc = parseBlocks(text, SCHEMAS.problemSolving);

  let previous = { updatedAt: null, judges: {} };
  try {
    previous = JSON.parse(await fs.readFile(OUT, 'utf8'));
  } catch {
    /* first run */
  }

  const now = new Date().toISOString();
  const judges = {};
  const report = [];

  for (const item of doc.items) {
    const id = resolveJudgeId(item.title);
    const handle = (item.fields.handle || '').trim();
    const name = JUDGES[id]?.name || item.title;
    if (!handle) {
      report.push([name, '-', 'skipped (no handle)']);
      continue;
    }
    if (!id || !FETCHERS[id]) {
      report.push([name, handle, 'manual (numbers come from the content file)']);
      continue;
    }
    if (toBool(item.fields.hidden)) {
      report.push([name, handle, 'skipped (Hidden: yes)']);
      continue;
    }

    const prev = previous.judges?.[id];
    const sameHandle = prev && String(prev.handle || '').toLowerCase() === handle.toLowerCase();
    try {
      const data = await FETCHERS[id](handle);
      const entry = { ...data, handle: data.handle || handle };
      // Unchanged numbers keep their old timestamp, so the file doesn't change for nothing.
      judges[id] = sameHandle && same(entry, prev) && !prev.error ? prev : { ...entry, fetchedAt: now };
      const peak = entry.maxRating != null ? `peak ${entry.maxRating}` : '';
      const solved = entry.solved != null ? `${entry.solved} solved` : '';
      report.push([name, handle, `ok  ${[peak, solved].filter(Boolean).join(', ')}`]);
    } catch (err) {
      // Keep the last good numbers (if the handle didn't change) and note the error.
      judges[id] = sameHandle
        ? { ...prev, error: err.message, failedAt: prev.failedAt && prev.error === err.message ? prev.failedAt : now }
        : { handle, error: err.message, failedAt: now };
      report.push([name, handle, `FAILED: ${err.message}${sameHandle ? ' (kept previous numbers)' : ''}`]);
    }
  }

  const changed = JSON.stringify(judges) !== JSON.stringify(previous.judges || {});
  const w = Math.max(...report.map((r) => r[0].length), 6);
  console.log('\nProblem-solving stats');
  for (const [name, handle, status] of report) console.log(`  ${name.padEnd(w)}  ${String(handle).padEnd(18)}  ${status}`);

  if (!changed) {
    console.log('\nNothing changed, so content/cp-stats.json was left as it is.');
    return;
  }
  const out = { updatedAt: now, judges };
  await fs.mkdir(path.dirname(OUT), { recursive: true });
  await fs.writeFile(OUT, `${JSON.stringify(out, null, 2)}\n`);
  console.log(`\nSaved ${path.relative(ROOT, OUT) || OUT}`);
}

main().catch((err) => {
  console.error(`Couldn't update stats: ${err.message}`);
  process.exitCode = 1;
});

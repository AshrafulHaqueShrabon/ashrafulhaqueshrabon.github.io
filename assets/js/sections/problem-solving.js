// PROBLEM SOLVING: judge toggle, peak ratings, rating history (content/3-problem-solving.md)
//
// Numbers come from two places:
//   1. content/cp-stats.json, filled in automatically every day by a GitHub Action
//   2. the content file: anything you type there ("Solved: 120") wins
// A judge without a handle (and without numbers) is hidden.

import { html, raw, icon, visibleItems, isDraft, logoTile, wireImageFallbacks, emptyState } from './shared.js';
import { toBool } from '../core/parse.js';
import { slugify, formatNumber, linkAttrs, escapeHtml } from '../core/html.js';
import { renderInline } from '../core/markdown.js';
import { JUDGES, resolveJudgeId } from '../data/judges.js';
import { readableOn } from '../core/color.js';
import { isLocalPreview } from '../core/env.js';
import { countUp } from '../ui/effects.js';
import { MONTH_SHORT } from '../core/dates.js';

const PANEL_BG = { light: '#fdfdfc', dark: '#1e2332' };
const num = (v) => {
  if (v == null || v === '') return null;
  const n = Number(String(v).replace(/[,\s+]/g, ''));
  return Number.isFinite(n) ? n : null;
};
const titleCase = (s) => String(s || '').replace(/\b\w/g, (c) => c.toUpperCase());

function monthYear(ts) {
  const d = new Date(ts * 1000);
  return `${MONTH_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}
function niceDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/** Light & dark colours for a rating tier, plus text versions that stay readable. */
function tierStyle(tier) {
  if (!tier) return '';
  const tl = readableOn(tier.light, PANEL_BG.light, 4.5);
  const td = readableOn(tier.dark, PANEL_BG.dark, 4.5);
  return `--tier-l:${tier.light};--tier-d:${tier.dark};--tier-text-l:${tl};--tier-text-d:${td}`;
}

// ---------- Merge the content file with the auto-fetched stats ----------

function buildJudge(item, stats) {
  const f = item.fields;
  const id = resolveJudgeId(item.title);
  const meta = JUDGES[id] || { name: item.title, aliases: [], profile: () => '', rated: false };
  const handle = (f.handle || '').trim();
  const auto = id && stats?.judges?.[id];
  const A = auto && handle && String(auto.handle || '').toLowerCase() === handle.toLowerCase() ? auto : {};

  const peak = num(f['peak rating']) ?? num(A.maxRating);
  const tier = peak != null && meta.tier ? meta.tier(peak) : null;
  let rankTitle = f.rank || '';
  if (!rankTitle && tier) rankTitle = tier.title;
  if (id === 'codeforces' && !f.rank && A.maxRank) rankTitle = titleCase(A.maxRank);
  if (id === 'atcoder' && tier?.colour && !f.rank) rankTitle = `${tier.colour} · ${tier.title}`;
  if (id === 'leetcode' && !f.rank && A.badge) rankTitle = A.badge;

  return {
    id,
    key: id || slugify(item.title),
    name: meta.name,
    logo: meta.logo || '',
    wideLogo: id === 'cses',
    meta,
    handle,
    link: f.link || (handle && meta.profile ? meta.profile(handle) : ''),
    peak,
    rating: num(f.rating) ?? num(A.rating),
    tier,
    rankTitle,
    solved: num(f.solved) ?? num(A.solved),
    contests: num(f.contests) ?? num(A.contests),
    globalRank: num(f['global rank']) ?? num(A.globalRank),
    history: Array.isArray(A.history) ? A.history.filter((p) => Array.isArray(p) && p.length >= 2) : [],
    extra: A.extra || {},
    updatedAt: A.fetchedAt || null,
    autoError: auto && auto.error && String(auto.handle || '').toLowerCase() === handle.toLowerCase() ? auto.error : null,
    draft: isDraft(item) || toBool(f.hidden),
    note: item.body,
  };
}

// ---------- Rendering ----------

export function renderProblemSolving(el, doc, stats) {
  const judges = visibleItems(doc.items)
    .filter((item) => !toBool(item.fields.hidden) || isLocalPreview)
    .map((item) => buildJudge(item, stats))
    .filter((j) => j.handle || j.peak != null || j.solved != null);

  if (!judges.length) {
    el.innerHTML = emptyState(
      'Problem-solving profiles coming soon.',
      ' Add your handles in <code>content/3-problem-solving.md</code> and your ratings and solve counts will appear here automatically.'
    ).__html;
    return;
  }

  const totalSolved = judges.reduce((sum, j) => sum + (j.solved || 0), 0);
  const counted = judges.filter((j) => j.solved != null).length || judges.length;
  const rated = judges.filter((j) => j.peak != null).slice(0, 4);
  const updated = stats?.updatedAt || judges.map((j) => j.updatedAt).filter(Boolean).sort().pop();

  el.innerHTML = html`
    <div class="ps">
      <aside class="card ps-summary" data-reveal aria-label="Summary">
        <span class="eyebrow">Total solved</span>
        <div class="ps-total" data-total>${formatNumber(totalSolved)}</div>
        <div class="ps-total-label">Problems solved</div>
        <p class="ps-total-meta">Across ${counted} online judge${counted === 1 ? '' : 's'}.</p>
        ${rated.length
          ? html`<dl class="ps-best">${rated.map(
              (j) => html`<div><dt>${j.name}</dt><dd><span class="sd-rating" data-tier style="${tierStyle(j.tier)}">${formatNumber(j.peak)}</span></dd></div>`
            )}</dl>`
          : ''}
        <div class="ps-summary-actions">
          <button class="link-button" type="button" data-open-stats aria-haspopup="dialog">View all stats ${raw(icon('arrowUpRight'))}</button>
          ${updated ? html`<span class="ps-updated">Updated ${niceDate(updated)}</span>` : ''}
        </div>
      </aside>

      <div class="card ps-main" data-reveal style="--d:1">
        <div class="ps-tabs" role="tablist" aria-label="Online judges">
          ${judges.map(
            (j, i) => html`<button class="ps-tab" type="button" role="tab" id="ps-tab-${j.key}" data-judge="${j.key}"
                aria-selected="${i === 0 ? 'true' : 'false'}" aria-controls="ps-panel" tabindex="${i === 0 ? 0 : -1}" title="${j.name}">
                ${logoTile({ src: j.logo, name: j.name, wide: j.wideLogo })}<span class="ps-tab-name">${j.name}</span>
              </button>`
          )}
        </div>
        <div class="ps-panel" id="ps-panel" role="tabpanel" data-panel></div>
      </div>
    </div>`.__html;

  wireImageFallbacks(el);
  countUp(el.querySelector('[data-total]'), totalSolved);

  const panel = el.querySelector('[data-panel]');
  const strip = el.querySelector('[role="tablist"]');
  const tabs = [...el.querySelectorAll('[data-judge]')];
  const byKey = Object.fromEntries(judges.map((j) => [j.key, j]));

  const select = (key, { focus = false, animate = true } = {}) => {
    tabs.forEach((t) => {
      const on = t.dataset.judge === key;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus({ preventScroll: true });
      // Keep the chosen tab visible inside the sideways-scrolling strip,
      // without ever scrolling the page itself.
      if (on && animate && strip.scrollWidth > strip.clientWidth) {
        const left = t.offsetLeft - (strip.clientWidth - t.offsetWidth) / 2;
        strip.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
      }
    });
    panel.setAttribute('aria-labelledby', `ps-tab-${key}`);
    renderPanel(panel, byKey[key], { animate });
  };

  tabs.forEach((tab) => tab.addEventListener('click', () => select(tab.dataset.judge)));
  strip.addEventListener('keydown', (e) => {
    const i = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
    let next = -1;
    if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    if (next < 0) return;
    e.preventDefault();
    select(tabs[next].dataset.judge, { focus: true });
  });

  select(judges[0].key, { animate: false });
  wireDialog(el, judges, totalSolved);
}

function statsList(j, ratedView) {
  const s = [];
  const e = j.extra || {};
  if (ratedView) {
    if (j.rating != null) s.push(['Current rating', formatNumber(j.rating)]);
    if (j.contests != null) s.push(['Contests', formatNumber(j.contests)]);
    if (j.solved != null) s.push(['Problems solved', formatNumber(j.solved)]);
    if (e.topPercentage != null) s.push(['Global standing', `Top ${e.topPercentage}%`]);
    else if (j.globalRank != null) s.push(['Global rank', `#${formatNumber(j.globalRank)}`]);
    else if (j.rankTitle) s.push(['Max title', j.rankTitle]);
  } else {
    if (j.rating != null) s.push(['Rating', formatNumber(j.rating)]);
    if (j.rankTitle) s.push(['Rank', j.rankTitle]);
    if (j.globalRank != null) s.push(['Global rank', `#${formatNumber(j.globalRank)}`]);
    if (j.contests != null) s.push(['Contests', formatNumber(j.contests)]);
    if (j.id === 'hackerrank' && e.badges?.length) s.push(['Badges earned', formatNumber(e.badges.length)]);
    if (j.id === 'vjudge' && e.byOj?.length) s.push(['Judges covered', formatNumber(e.byOj.length)]);
  }
  return s.slice(0, 4);
}

function visualHtml(j, ratedView) {
  const e = j.extra || {};
  if (ratedView && j.history.length >= 2) {
    return html`<div class="chart" data-chart tabindex="0" role="img" aria-label="${j.name} rating history over ${j.history.length} contests, peak ${j.peak}"></div>`;
  }
  if (j.id === 'hackerrank' && e.badges?.length) {
    return html`<div class="ps-bars">${e.badges.slice(0, 4).map(
      (b) => html`<div class="ps-bar"><span class="ps-bar-name">${b.name}</span>
        <span class="ps-stars" aria-label="${b.stars} stars">${Array.from({ length: Math.max(5, b.stars) }, (_, n) =>
          n < b.stars ? html`<span>★</span>` : html`<span class="off">★</span>`
        )}</span><span></span></div>`
    )}</div>`;
  }
  if (j.id === 'vjudge' && e.byOj?.length) {
    const top = e.byOj.slice(0, 5);
    const max = Math.max(...top.map((x) => x[1]));
    return html`<div class="ps-bars" role="list" aria-label="Solved per judge">${top.map(
      ([oj, count]) => html`<div class="ps-bar" role="listitem"><span class="ps-bar-name">${oj}</span>
        <span class="ps-bar-track"><span class="ps-bar-fill" style="width:${Math.max(3, (count / max) * 100).toFixed(1)}%"></span></span>
        <span class="ps-bar-value">${formatNumber(count)}</span></div>`
    )}</div>`;
  }
  if (j.id === 'cses' && j.solved != null) {
    const pct = Math.min(100, (j.solved / j.meta.total) * 100);
    return html`<div class="ps-progress"><div class="ps-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="${j.meta.total}" aria-valuenow="${j.solved}">
        <div class="ps-progress-fill" style="width:${pct.toFixed(1)}%"></div></div>
        <div class="ps-progress-label"><span>${formatNumber(j.solved)} of ${formatNumber(j.meta.total)} tasks</span><span>${pct.toFixed(0)}%</span></div></div>`;
  }
  return '';
}

function renderPanel(panel, j, { animate }) {
  const ratedView = j.peak != null;
  const bigValue = ratedView ? j.peak : j.solved;
  const stats = statsList(j, ratedView);

  let subline = '';
  if (ratedView && j.rankTitle) subline = `Highest title: ${j.rankTitle}`;
  else if (!ratedView && j.id === 'cses') subline = `Out of ${j.meta.total} tasks in the CSES Problem Set`;
  else if (!ratedView && j.id === 'vjudge') subline = 'Accepted across the judges VJudge connects to';
  else if (!ratedView && j.id === 'hackerrank' && j.extra?.problemSolvingStars != null)
    subline = `Problem Solving badge: ${j.extra.problemSolvingStars} stars`;

  const hints = [];
  if (isLocalPreview) {
    if (!j.handle) hints.push('Add your handle in <code>content/3-problem-solving.md</code>.');
    else if (j.meta.auto === false && bigValue == null)
      hints.push(`${escapeHtml(j.name)} can't be read automatically, so type your numbers under it, e.g. <code>Solved: 120</code>.`);
    else if (j.meta.auto && !j.updatedAt && bigValue == null)
      hints.push(`Stats for <code>${escapeHtml(j.handle)}</code> appear after the daily update runs (or run <code>node scripts/fetch-cp-stats.mjs</code>).`);
    if (j.autoError) hints.push(`Last automatic update failed: ${escapeHtml(j.autoError)}`);
    if (j.draft) hints.push('Hidden on the live site (Hidden: yes).');
  }

  panel.innerHTML = html`
    <div class="ps-panel-head">
      ${logoTile({ src: j.logo, name: j.name, wide: j.wideLogo })}
      <div class="ps-judge">
        <h3>${j.name}</h3>
        ${j.handle
          ? j.link
            ? html`<a class="ps-handle" href="${j.link}" ${linkAttrs(j.link)}>@${j.handle} ${raw(icon('arrowUpRight'))}</a>`
            : html`<span class="ps-handle">@${j.handle}</span>`
          : ''}
      </div>
      ${j.rankTitle && ratedView ? html`<span class="tier-chip" data-tier style="${tierStyle(j.tier)}">${j.rankTitle}</span>` : ''}
    </div>

    <div class="ps-hero">
      <div>
        <span class="eyebrow">${ratedView ? 'Peak rating' : 'Problems solved'}</span>
        <div class="ps-big" data-tier style="${tierStyle(ratedView ? j.tier : null)}" data-big>${bigValue != null ? formatNumber(bigValue) : '-'}</div>
        ${subline ? html`<div class="ps-big-sub">${subline}</div>` : ''}
      </div>
      ${visualHtml(j, ratedView)}
    </div>

    ${stats.length ? html`<dl class="ps-stats">${stats.map(([k, v]) => html`<div class="ps-stat"><dt>${k}</dt><dd title="${v}">${v}</dd></div>`)}</dl>` : ''}
    ${j.note ? html`<div class="ps-big-sub prose">${raw(renderInline(j.note))}</div>` : ''}
    ${hints.length ? html`<div class="ps-note">${raw(hints.join('<br>'))}</div>` : ''}

    <div class="ps-panel-foot">
      <span>${j.updatedAt ? `Synced ${niceDate(j.updatedAt)}` : j.meta.auto === false ? 'Updated by hand' : ''}</span>
      ${j.link ? html`<a class="link-button" href="${j.link}" ${linkAttrs(j.link)}>View profile ${raw(icon('arrowUpRight'))}</a>` : ''}
    </div>`.__html;

  panel.setAttribute('data-tier', '');
  panel.setAttribute('style', tierStyle(ratedView ? j.tier : null));
  wireImageFallbacks(panel);

  if (animate) {
    panel.classList.remove('is-entering');
    void panel.offsetWidth; // restart the animation
    panel.classList.add('is-entering');
    if (bigValue != null) countUp(panel.querySelector('[data-big]'), bigValue, { duration: 900 });
  }

  const chartEl = panel.querySelector('[data-chart]');
  if (chartEl) renderChart(chartEl, j, { animate });
}

// ---------- Rating history chart ----------

const H = 124; // px, matches .chart height in style.css
const PAD_T = 22;
const PAD_B = 10;

function renderChart(el, j, { animate }) {
  const pts = [...j.history].sort((a, b) => a[0] - b[0]);
  const ratings = pts.map((p) => p[1]);
  let lo = Math.min(...ratings);
  let hi = Math.max(...ratings);
  const span = Math.max(100, hi - lo);
  lo = Math.floor((lo - span * 0.08) / 10) * 10;
  hi = Math.ceil((hi + span * 0.12) / 10) * 10;
  const t0 = pts[0][0];
  const t1 = pts[pts.length - 1][0];
  const X = (t) => (t1 === t0 ? 500 : ((t - t0) / (t1 - t0)) * 1000);
  const Y = (r) => PAD_T + (1 - (r - lo) / (hi - lo)) * (H - PAD_T - PAD_B);

  const coords = pts.map(([t, r]) => [X(t), Y(r)]);
  const line = coords.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const area = `${line} L${coords[coords.length - 1][0].toFixed(1)} ${H} L${coords[0][0].toFixed(1)} ${H} Z`;

  // Tier bands + boundary gridlines (the judge's official colours)
  const tiers = j.meta.tiers || [];
  const bands = [];
  const ticks = [];
  for (let i = 0; i < tiers.length; i++) {
    const top = i === 0 ? Infinity : tiers[i - 1].min;
    const bottom = tiers[i].min;
    const yTop = Y(Math.min(top, hi));
    const yBottom = Y(Math.max(bottom, lo));
    if (yBottom - yTop > 0.5 && top > lo && bottom < hi) {
      bands.push(`<rect class="band" x="0" width="1000" y="${yTop.toFixed(1)}" height="${(yBottom - yTop).toFixed(1)}" style="--c-l:${tiers[i].light};--c-d:${tiers[i].dark}"/>`);
    }
    if (Number.isFinite(bottom) && bottom > lo && bottom < hi) ticks.push(bottom);
  }
  const gridlines = ticks.map((t) => `<line class="grid" x1="0" x2="1000" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}"/>`).join('');
  // Label tier boundaries, skipping any that would overlap the one above
  const labelled = [];
  for (const t of [...ticks].sort((a, b) => b - a)) {
    if (labelled.every((u) => Math.abs(Y(u) - Y(t)) >= 13)) labelled.push(t);
  }

  const peakIdx = ratings.indexOf(Math.max(...ratings));
  const lastIdx = pts.length - 1;
  const pos = (i) => `left:${(coords[i][0] / 10).toFixed(2)}%;top:${coords[i][1].toFixed(1)}px`;
  const peakPct = coords[peakIdx][0] / 10;
  const shift = peakPct < 8 ? 'transform:translate(-10%, calc(-100% - 12px))' : peakPct > 92 ? 'transform:translate(-90%, calc(-100% - 12px))' : '';

  el.innerHTML = `
    <svg viewBox="0 0 1000 ${H}" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      ${bands.join('')}${gridlines}
      <path class="area" d="${area}" style="fill:var(--tier)"/>
      <path class="line" d="${line}" style="stroke:var(--tier)"/>
    </svg>
    ${labelled.map((t) => `<span class="chart-tick" style="top:${Y(t).toFixed(1)}px">${t}</span>`).join('')}
    ${lastIdx !== peakIdx ? `<span class="chart-dot" style="${pos(lastIdx)}"></span>` : ''}
    <span class="chart-dot is-peak" style="${pos(peakIdx)}"></span>
    <span class="chart-callout" style="${pos(peakIdx)};${shift}">${formatNumber(ratings[peakIdx])} <small>peak</small></span>
    <span class="chart-crosshair" data-cross></span>
    <span class="chart-hover" data-hover-dot></span>
    <div class="chart-tip" data-tip><strong></strong><span></span></div>`;

  if (animate) {
    el.classList.remove('is-drawn');
    void el.offsetWidth;
    el.classList.add('is-drawn');
  }

  // Hover / tap / keyboard: the crosshair snaps to the nearest contest.
  const cross = el.querySelector('[data-cross]');
  const dot = el.querySelector('[data-hover-dot]');
  const tip = el.querySelector('[data-tip]');
  let idx = lastIdx;
  const show = (i) => {
    idx = Math.max(0, Math.min(lastIdx, i));
    const [x, y] = coords[idx];
    const leftPct = x / 10;
    cross.style.left = `${leftPct}%`;
    dot.style.left = `${leftPct}%`;
    dot.style.top = `${y}px`;
    tip.style.left = `${Math.min(86, Math.max(14, leftPct))}%`;
    const [t, r, name] = pts[idx];
    tip.querySelector('strong').textContent = formatNumber(r);
    tip.querySelector('span').textContent = name ? `${monthYear(t)} · ${name}` : monthYear(t);
    el.classList.add('is-hovering');
  };
  const hide = () => el.classList.remove('is-hovering');
  const nearest = (clientX) => {
    const box = el.getBoundingClientRect();
    const x = ((clientX - box.left) / box.width) * 1000;
    let best = 0;
    for (let i = 1; i < coords.length; i++) if (Math.abs(coords[i][0] - x) < Math.abs(coords[best][0] - x)) best = i;
    return best;
  };
  el.addEventListener('pointermove', (e) => show(nearest(e.clientX)));
  el.addEventListener('pointerdown', (e) => show(nearest(e.clientX)));
  el.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && hide());
  el.addEventListener('focus', () => show(idx));
  el.addEventListener('blur', hide);
  el.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') show(idx + 1);
    else if (e.key === 'ArrowLeft') show(idx - 1);
    else if (e.key === 'Home') show(0);
    else if (e.key === 'End') show(lastIdx);
    else if (e.key === 'Escape') hide();
    else return;
    e.preventDefault();
  });
  document.addEventListener('pointerdown', (e) => {
    if (!el.contains(e.target)) hide();
  });
}

// ---------- "View all stats" dialog ----------

function wireDialog(el, judges, total) {
  const dialog = document.querySelector('[data-stats-dialog]');
  const opener = el.querySelector('[data-open-stats]');
  if (!dialog || !opener) return;

  dialog.innerHTML = html`
    <div class="sd-head">
      <div>
        <span class="eyebrow">Problem solving</span>
        <h2 id="stats-dialog-title">Online judge statistics</h2>
        <p>Profiles, peak ratings and solve counts across ${judges.length} platform${judges.length === 1 ? '' : 's'}.</p>
      </div>
      <div class="sd-total"><strong>${formatNumber(total)}</strong><span>Total solved</span></div>
      <button class="sd-close" type="button" aria-label="Close" data-close>${raw(icon('x'))}</button>
    </div>
    <div class="sd-table-wrap">
      <table class="sd-table">
        <thead><tr><th scope="col">Online judge</th><th scope="col">Handle</th><th scope="col" class="num">Peak rating</th><th scope="col" class="num">Solved</th></tr></thead>
        <tbody>
          ${judges.map(
            (j) => html`<tr>
              <td><span class="sd-judge">${logoTile({ src: j.logo, name: j.name, wide: j.wideLogo })}${j.name}</span></td>
              <td>${j.handle
                ? j.link
                  ? html`<a class="sd-handle" href="${j.link}" ${linkAttrs(j.link)}>@${j.handle}</a>`
                  : html`<span class="sd-handle">@${j.handle}</span>`
                : html`<span class="sd-muted">-</span>`}</td>
              <td class="num">${j.peak != null ? html`<span class="sd-rating" data-tier style="${tierStyle(j.tier)}">${formatNumber(j.peak)}</span>` : html`<span class="sd-muted">-</span>`}</td>
              <td class="num">${j.solved != null ? formatNumber(j.solved) : html`<span class="sd-muted">-</span>`}</td>
            </tr>`
          )}
        </tbody>
      </table>
    </div>`.__html;
  wireImageFallbacks(dialog);

  opener.addEventListener('click', () => {
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  });
  const close = () => (typeof dialog.close === 'function' ? dialog.close() : dialog.removeAttribute('open'));
  dialog.querySelector('[data-close]').addEventListener('click', close);
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) close(); // click on the backdrop
  });
}

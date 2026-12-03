// Fill cue: tells the brand how likely their campaign is to fill, without ever showing a minimum to stop at.
// One model drives all three cues (Meter, Outcome, Range), so they always agree.
// Used by the Invite Creators modal (app.js) and the comparison board (cues.html).

const FillCue = (() => {
  // Share of invited creators who usually join. The range cue shows the low and high ends.
  const RATE = { low: 0.358, mid: 0.38, high: 0.41 };
  const join = (a, rate) => Math.floor(a * rate + 1e-9);
  // Fewest approvals at which this rate still fills every spot. With 25 spots: 61, 66 and 70.
  const reach = (spots, rate) => Math.ceil(spots / rate - 1e-9);

  const ZONES = ['none', 'low', 'short', 'good', 'best'];

  // a = approved, pool = creators we found, spots = campaign spots
  function model(a, pool, spots) {
    const floor = reach(spots, RATE.high);   // below this, even a great response rate falls short
    const need = reach(spots, RATE.mid);     // the usual response rate just fills
    const ideal = reach(spots, RATE.low);    // even a weak response rate fills
    const zone = a === 0 ? 'none' : a >= ideal ? 'best' : a >= need ? 'good' : a >= floor ? 'short' : 'low';
    // Kept everyone, but the pool is too small to reach the top: not the brand's doing, so don't scold
    const maxed = a > 0 && a === pool && pool < ideal;
    const top = Math.max(pool, ideal);
    // The meter gives each zone an equal quarter, so a few removals near the top are clearly visible.
    // Past "ideal" it keeps growing up to the whole pool: the bar is only full when everyone is kept.
    const xs = [0, floor, need, ideal, top], ys = [0, .25, .5, .75, 1];
    let fill = 1;
    for (let i = 1; i < xs.length; i++) {
      if (a <= xs[i]) { fill = ys[i - 1] + (ys[i] - ys[i - 1]) * (xs[i] === xs[i - 1] ? 1 : (a - xs[i - 1]) / (xs[i] - xs[i - 1])); break; }
    }
    if (a === 0) fill = 0;
    const lo = join(a, RATE.low), hi = join(a, RATE.high);
    const scale = Math.max(Math.ceil(spots * 1.4), join(pool, RATE.high) + 2);   // range track: 0 … scale creators
    return { a, pool, spots, zone, rank: ZONES.indexOf(zone), maxed, all: a > 0 && a === pool, fill, lo, hi, scale, floor, need, ideal };
  }

  const key = m => (m.maxed ? 'maxed' : m.zone);

  // ---------- Copy ----------
  const METER = {
    best: 'Excellent', good: 'Good', short: 'At risk', low: 'Low', none: 'None yet', maxed: 'Best possible',
  };
  const OUTCOME = {
    best: m => [`Set to fill all ${m.spots} spots`,
      m.all ? "You're keeping every creator we found, which gives you the best odds." : 'Every creator you keep helps your spots fill faster.'],
    good: m => [`Likely to fill your ${m.spots} spots`, 'Keeping a few more gives you a safety net.'],
    short: m => [`You may not fill all ${m.spots} spots`, 'Add back a few creators to stay on track.'],
    low: m => [`Likely to fall short of ${m.spots} spots`, 'Add back creators to fill your campaign.'],
    none: m => ['No creators approved yet', `Approve creators to start filling your ${m.spots} spots.`],
    maxed: () => ["You're keeping everyone", "That's your best shot. If spots stay open, we'll find more creators."],
  };
  const RANGE = {
    best: m => `Enough for your ${m.spots} spots`,
    good: m => `Just enough for ${m.spots} spots`,
    short: m => `May come up short of ${m.spots} spots`,
    low: m => `Fewer than your ${m.spots} spots`,
    none: () => 'Approve creators to see who joins',
    maxed: () => "Your best shot. We'll find more if needed",
  };

  const ICON = {
    ok: '<svg viewBox="0 0 16 16" width="10" height="10"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    warn: '<svg viewBox="0 0 16 16" width="10" height="10"><path d="M8 3.5v5.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="8" cy="12.5" r="1.3" fill="currentColor"/></svg>',
    dot: '<svg viewBox="0 0 16 16" width="10" height="10"><circle cx="8" cy="8" r="2.5" fill="currentColor"/></svg>',
  };
  const iconFor = k => (k === 'best' || k === 'good' || k === 'maxed' ? ICON.ok : k === 'none' ? ICON.dot : ICON.warn);

  // ---------- DOM ----------
  const TEMPLATES = {
    meter: `
      <div class="cm-head"><span class="cm-title">Chance of filling your <span class="js-spots"></span> spots</span><span class="cm-label"></span></div>
      <div class="cm-bar">${'<span class="cm-seg"><i></i></span>'.repeat(4)}</div>`,
    outcome: `
      <span class="co-ico"></span>
      <div class="co-text"><p class="co-title"></p><p class="co-sub"></p></div>`,
    range: `
      <p class="cr-title"><span class="cr-has">About <b class="cr-nums"></b> creators likely to join</span><span class="cr-none">No creators to invite yet</span></p>
      <div class="cr-row">
        <span class="cr-track"><span class="cr-band"></span><span class="cr-mark"></span></span>
        <span class="cr-note"></span>
      </div>`,
  };

  function mount(el, kind) {
    el.className = `cue cue-${kind}`;
    el.dataset.cue = kind;
    el.innerHTML = TEMPLATES[kind];
    el._m = null;
  }

  // Count the range numbers to their new values
  function tickNums(el, from, to, animate) {
    const out = el.querySelector('.cr-nums');
    cancelAnimationFrame(el._raf);
    const show = (lo, hi) => { out.textContent = lo === hi ? `${lo}` : `${lo}–${hi}`; };
    if (!animate || !from || matchMedia('(prefers-reduced-motion: reduce)').matches) return show(to.lo, to.hi);
    const t0 = performance.now(), dur = 320;
    const step = t => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - (1 - p) ** 3;
      show(Math.round(from.lo + (to.lo - from.lo) * e), Math.round(from.hi + (to.hi - from.hi) * e));
      if (p < 1) el._raf = requestAnimationFrame(step);
    };
    el._raf = requestAnimationFrame(step);
  }

  // Re-runs a one-shot CSS animation by toggling its class
  function replay(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function update(el, m, { animate = true } = {}) {
    const prev = el._m;
    el._m = m;
    const k = key(m);
    const moved = prev && (key(prev) !== k);
    if (!animate || !prev) el.classList.add('cue-still');
    el.dataset.zone = m.zone;
    el.classList.toggle('maxed', m.maxed);

    const kind = el.dataset.cue;
    if (kind === 'meter') {
      el.querySelector('.js-spots').textContent = m.spots;
      el.querySelector('.cm-label').textContent = METER[k];
      el.querySelectorAll('.cm-seg i').forEach((seg, i) => { seg.style.width = `${Math.max(0, Math.min(1, m.fill * 4 - i)) * 100}%`; });
    } else if (kind === 'outcome') {
      const [title, sub] = OUTCOME[k](m);
      const t = el.querySelector('.co-title'), s = el.querySelector('.co-sub');
      if (t.textContent !== title || s.textContent !== sub) {
        t.textContent = title;
        s.textContent = sub;
        if (prev && animate) replay(el.querySelector('.co-text'), 'cue-in');
      }
      el.querySelector('.co-ico').innerHTML = iconFor(k);
    } else if (kind === 'range') {
      tickNums(el, prev, m, animate);
      // The track starts at 40% of the spots, not 0, so a few removals move the band visibly
      const min = Math.floor(m.spots * 0.4);
      const pos = v => Math.max(0, Math.min(1, (v - min) / (m.scale - min))) * 100;
      const band = el.querySelector('.cr-band');
      band.style.left = `${pos(m.lo)}%`;
      band.style.width = `${m.a ? Math.max(2, pos(m.hi) - pos(m.lo)) : 0}%`;
      el.querySelector('.cr-mark').style.left = `${pos(m.spots)}%`;
      el.querySelector('.cr-note').textContent = RANGE[k](m);
      el.querySelector('.cr-title').classList.toggle('empty', m.a === 0);
    }

    // Crossing into another zone gets a small beat, so the change is noticed. Down feels like a loss, up like a win.
    if (moved && animate) {
      el.dataset.shift = m.rank < prev.rank || (prev.maxed && !m.maxed) ? 'down' : 'up';
      replay(el, 'cue-shift');
    }
    if (!animate || !prev) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('cue-still')));
  }

  return { model, mount, update, RATE };
})();

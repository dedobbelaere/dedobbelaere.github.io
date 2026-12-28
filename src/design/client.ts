import { Stage, Sequence, Wire, settle, clamp, mix, calm, wide, on, travel, hand, Track, type Paint } from './stage';
import { Mark, toneOf, TONES, PACE } from './ink';
import { GREAT, FULL } from './strokes';
const all = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];

/** Now, or once the name has landed from the page before (flight.js). */
const settled = (f: () => void) => { const l = (window as { landed?: Promise<unknown> }).landed; l && !calm.matches ? l.then(f, f) : f(); };

/* ---- Home: claims, and what they rest on ---- */
const homeSurface = (host: HTMLElement) => {
	const s = new Stage(host), notes = host.querySelector<HTMLElement>('[data-notes]')!, text = host.querySelector<HTMLElement>('.statement')!, room = text.parentElement!;
	const name = s.add(host.querySelector('[data-great]')!, { ...GREAT, seed: 5 });
	const claims = all<HTMLAnchorElement>('[data-claim]', host).map((el, i) => ({ el, tone: toneOf(el.dataset.tone), n: +el.dataset.claim!, cites: el.dataset.cites!.split(' ').map((n) => +n - 1), rule: [] as { x: number; w: number; y: number; t: number }[], paint: s.add(el, { ...FULL, tone: toneOf(el.dataset.tone), seed: i * 5 + 13 }) }));
	const sources = all('.src', notes).map((el) => ({ el, a: el.querySelector('a')!, brief: 0, full: [] as number[], y: 0, from: 0, to: 0 }));
	const wire = new Wire(), fork = new Wire(), lay = s.track(), lift = s.track(), move = s.track(1), seq = new Sequence();
	// At rest one claim stands with its sources: the area of specialization.
	let at = Math.max(0, claims.findIndex((c) => c.el.textContent === 'metaphysics')), wired = -1, listed = -1, pointed = -1, until = 0, began = false, noteX = 0, noteY = 0, right = 0, height = 0, thick = 2.7, moved = false, due = 0, low = false, spots: number[] = [];
	const GAP = 0, AIR = 5, TURN = 12;

	/** Where every source stands when claim i is chosen: one under another, those it cites open. */
	const plan = (i: number) => { let run = 0; const y = sources.map((q, j) => { const v = run; run += (claims[i].cites.includes(j) ? q.full[i] + AIR : q.brief) + GAP; return v; }); return { y, end: run - GAP }; };
	/** The list moves up, or down, just as far as it must for what lies between a and b to be on the screen; if that is too long, its beginning. */
	const fit = (p: { y: number[]; end: number }, a: number, b: number) => {
		const top = notes.getBoundingClientRect().top;
		const low = Math.min(height, innerHeight - top - 14), high = Math.max(0, 14 - top); let by = 0;
		if (b > low) by = Math.min(b - low, Math.max(0, a - high - 27)); else if (a < high) by = -Math.min(high - a, Math.max(0, height - p.end));
		return p.y.map((y) => y - by);
	};
	const view = (i: number, p = plan(i)) => { const { cites } = claims[i], z = cites[cites.length - 1]; return fit(p, p.y[cites[0]], p.y[z] + sources[z].full[i]); };
	const mark = (i: number) => {
		listed = i; const { cites, n } = claims[i];
		notes.classList.toggle('few', cites.length < 3); notes.style.setProperty('--tone', TONES[claims[i].tone].deep);
		all('[data-for]', notes).forEach((e) => { e.hidden = +e.dataset.for! !== n; });
		sources.forEach((q, j) => { q.el.classList.toggle('on', cites.includes(j)); q.el.classList.remove('off'); });
	};
	const put = () => sources.forEach((q) => { q.y = mix(q.from, q.to, move.v); q.el.style.transform = `translateY(${q.y.toFixed(2)}px)`; });
	const arrange = (i: number) => {
		if (!wide.matches) { mark(i); return; }
		// Where the brace was drawn to, even if the page has moved a little since.
		const y = wired === i ? spots : view(i); mark(i); shift(y);
	};
	const shift = (y: number[]) => {
		sources.forEach((q, j) => { q.from = q.y; q.to = y[j]; }); notes.classList.toggle('cut', Math.min(y[0], sources[0].y) < -1);
		notes.classList.add('live'); moved = true; move.set(0); move.go(1, 250, travel);
	};
	/** For a color of the key every source is a single entry again, so that all of its own can be seen at once. */
	const fold = () => {
		listed = -1; sources.forEach((q) => q.el.classList.contains('on') && q.el.classList.add('off'));
		seq.at(100, () => {
			sources.forEach((q) => q.el.classList.remove('on', 'off')); const own = sources.flatMap((q, j) => q.el.classList.contains('at') ? [j] : []), tall = sources.map((q) => q.el.offsetHeight); let run = 0;
			const p = { y: tall.map((h) => (run += h + GAP) - h - GAP), end: 0 }, z = own[own.length - 1]; p.end = run - GAP; shift(fit(p, p.y[own[0]], p.y[z] + tall[z]));
		});
	};
	const aim = (i: number) => {
		const c = claims[i], e = c.paint.end, { y: from, t } = c.rule[c.rule.length - 1]; wired = i; thick = t;
		// Where the line of text goes on after the claim, the thread steps down and passes between the lines, so that it never underlines words that are not its own.
		const rest = document.createRange(); rest.setStartAfter(c.el.nextElementSibling ?? c.el); rest.setEndAfter(c.el.parentElement!.lastChild!);
		const past = [...rest.getClientRects()].some((r) => { const q = s.box(r); return q.w > 6 && q.y < e.y && q.y + q.h > e.y && q.x + q.w > e.x + 12; }), type = getComputedStyle(c.el), size = parseFloat(type.fontSize);
		const y = past ? s.my(e.y + (parseFloat(type.lineHeight) - size * .48) / 2, t) : from, down = s.mx(e.x + size * .2, t), start = past ? [{ x: e.x - 1, y: from }, { x: down, y: from }, { x: down, y }] : [{ x: e.x - 1, y }];
		if (!wide.matches) { notes.style.setProperty('--line', `${t}px`); const card = s.box(notes.getBoundingClientRect()), x = s.mx(s.w - 9, t), rule = Math.max(y + 16, card.y + card.h - cardHeight(i) + t / 2);
			// It turns into the rule along the top of the card and is lost in it.
			wire.set([...start, { x, y }, { x, y: rule }, { x: x - 26, y: rule }]); fork.fork([]); return; }
		const Y = spots = i === listed && move.v === 1 ? sources.map((q) => q.to) : view(i), first = c.cites[0], last = c.cites[c.cites.length - 1], run = last - first === c.cites.length - 1;
		// The bracket: a branch to the first and the last source, or to every one where others lie between. All of it is as thick as the thread.
		const ends = (run ? [noteY + Y[first] + 6, noteY + Y[last] + sources[last].full[i] - 1] : c.cites.map((j) => noteY + Y[j] + 12)).map((v) => s.my(v, t)), top = ends[0], foot = ends[ends.length - 1], inset = Math.min(TURN * 2, (foot - top) / 2);
		// Level with the bracket the thread runs straight on to it. Otherwise it first turns towards it, far enough in for a branch to either side.
		const level = y >= top && y <= foot ? y : s.my(clamp(y, top + inset, foot - inset), t), x = s.mx(noteX - clamp(noteX - right - TURN * 2 - 6, 20, 32), t), mid = s.mx(x - TURN * 2, t), meet = s.px(x - TURN), tip = s.px(x + TURN + 1);
		wire.set([...start, { x: mid, y }, { x: mid, y: level }, { x: meet, y: level }], TURN);
		// The branches part like tracks: those to one side share their first turn, which leaves room for the nearest of them. Near the thread there is no room for two turns, only for one sweep; and a branch that would all but touch it is the thread itself, running on.
		const room = (up: boolean) => Math.min(TURN, ...ends.filter((v) => (up ? level - v : v - level) >= 16).map((v) => Math.abs(v - level) / 2)), r = { up: room(true), down: room(false) };
		fork.fork(ends.map((v) => Math.abs(v - level) < 5 ? [{ x: meet, y: level }, { x: tip, y: level }] : Math.abs(v - level) < 16 ? [{ x: meet, y: level }, { x: tip, y: v }] : [{ x: meet, y: level }, { x, y: level, r: v < level ? r.up : r.down }, { x, y: v }, { x: tip, y: v }]), TURN);
	};
	/** The line under every claim. The thread is the same line running on, so both are drawn with one brush at one height. */
	const rules = () => claims.forEach((c) => { c.rule = s.lines(c.el).map((l) => { const t = Math.max(2, Math.round(l.xh * .16 * s.k) / s.k), top = s.py(l.base + l.xh * .15), x = s.px(l.x); return { x, w: s.px(l.x + l.w) - x, y: top + t / 2, t }; }); });
	const cards = new Map<number, number>(), cardHeight = (i: number) => cards.get(i) ?? 0;

	/* In low windows a claim can stand where its card would be. Then the card, and the line to it, wait until the claim is clear of it. */
	const foot = (i: number) => Math.max(...[...claims[i].el.getClientRects()].map((r) => r.bottom)), over = (i: number) => foot(i) - (innerHeight - cardHeight(i));
	const look = () => {
		const was = low; low = !wide.matches && over(at) > 2; notes.classList.toggle('low', low); if (was && !low && listed !== at) mark(at);
		if (was && !low && wired === at) { aim(at); lift.set(0); lay.set(0); lay.go(1, 200, on); } s.wake();
	};
	/** Brings what has been chosen by key or finger out from under its card. */
	const clearOf = (i: number, soft: boolean) => { const by = wide.matches ? 0 : foot(i) + 12 - innerHeight + Math.max(cardHeight(i), low ? 0 : cardHeight(listed)); if (by > 0) scrollBy({ top: by, behavior: soft && !calm.matches ? 'smooth' : 'instant' }); return Math.max(0, by); };

	const inkOf = (i: number) => TONES[claims[i]?.tone ?? 'sea'].deep, LEAD = Math.round(PACE.claim * .62);
	const retreat = () => { lay.go(lay.v, 0); lift.go(1, 170, hand, 20); };
	const advance = (i: number, wait: number) => {
		// The mark; before it has quite arrived, the line; before that has, the sources. Nothing waits for anything to be over.
		claims[i].paint.on(PACE.claim, wait);
		seq.at(wait + LEAD, () => { if (wired !== i || lay.v < 1 || lift.v > 0) { if (wired === i && lay.v > 0 && lift.v < 1) lift.go(0, 150, on); else { lift.set(0); lay.set(0); } aim(i); lay.go(1, wide.matches ? 340 : 200, on); } });
		seq.at(wait + LEAD + 90, () => { if (listed !== i) sources.forEach((q) => q.el.classList.contains('on') && q.el.classList.add('off')); });
		// What was open closes before anything moves.
		if (listed !== i) seq.at(wait + LEAD + 150, () => arrange(i));
		until = calm.matches ? 0 : performance.now() + wait + LEAD + 430;
	};
	const choose = (i: number) => {
		clearTimeout(due); began = true; if (part) { ungather(); pointed = 0; } if (pointed >= 0) { notes.classList.remove('asked'); sources[pointed].el.classList.remove('at'); pointed = -1; } else if (i === at && claims[i].paint.lay.to === 1) { look(); return; }
		at = i; look(); seq.clear(); let wait = 0;
		claims.forEach((c, k) => { c.el.classList.toggle('on', k === i); if (k !== i && c.paint.lay.v > 0) { c.paint.off(PACE.off); wait = 70; } else if (k !== i) c.paint.off(0); });
		if (wired !== i && lay.v > 0) { retreat(); wait = 90; }
		advance(i, wait);
	};

	/* The other way round: a source, and every claim that rests on it. The list holds still under the hand. */
	const point = (j: number) => {
		// Only the last thing asked for is waiting; it lets what is under way come to its end.
		clearTimeout(due); const wait = until - performance.now(); if (wait > 0) { due = window.setTimeout(() => point(j), wait); return; }
		if (j === pointed) return; ungather();
		if (pointed >= 0) sources[pointed].el.classList.remove('at');
		pointed = j; notes.classList.add('asked'); sources[j].el.classList.add('at'); seq.clear(); let lead = 0;
		claims.forEach((c) => { if (!c.cites.includes(j) && c.paint.lay.v > 0) { c.paint.off(PACE.off); lead = 80; } });
		if (!claims[at].cites.includes(j)) { retreat(); }
		claims.filter((c) => c.cites.includes(j)).forEach((c) => { if (c.paint.lay.to < 1 || c.paint.lift.to > 0) { c.paint.on(PACE.claim, lead); lead += 120; } });
	};
	/* The key to the colors: a part of the work, and every claim about it. */
	let part = ''; const keys = all<HTMLButtonElement>('[data-key] button', host), said = host.querySelector<HTMLElement>('[data-said]');
	const gather = (t: string) => {
		clearTimeout(due); const wait = until - performance.now(); if (wait > 0) { due = window.setTimeout(() => gather(t), wait); return; }
		if (t === part) return; if (pointed >= 0) { sources[pointed].el.classList.remove('at'); pointed = -1; }
		part = t; notes.classList.add('asked', 'part'); notes.style.setProperty('--tone', TONES[t].deep); seq.clear(); let lead = 0;
		if (said) said.textContent = `${keys.find((k) => k.dataset.tone === t)!.textContent}: ${sources.filter((q) => q.el.dataset.tone === t).length} entries`;
		keys.forEach((k) => k.setAttribute('aria-pressed', String(k.dataset.tone === t))); sources.forEach((q) => q.el.classList.toggle('at', q.el.dataset.tone === t));
		claims.forEach((c) => { if (c.tone !== t && c.paint.lay.v > 0) { c.paint.off(PACE.off); lead = 60; } });
		if (wide.matches) fold();
		retreat(); claims.filter((c) => c.tone === t).forEach((c) => { if (c.paint.lay.to < 1 || c.paint.lift.to > 0) { c.paint.on(PACE.claim, lead); lead += 80; } });
	};
	const ungather = () => { if (!part) return; part = ''; if (said) said.textContent = ''; notes.classList.remove('part'); notes.style.setProperty('--tone', TONES[claims[listed < 0 ? at : listed].tone].deep); keys.forEach((k) => k.setAttribute('aria-pressed', 'false')); sources.forEach((q) => q.el.classList.remove('at')); };
	const unpoint = () => {
		clearTimeout(due);
		if (part) { ungather(); pointed = 0; }
		if (pointed < 0) return;
		notes.classList.remove('asked'); sources[pointed].el.classList.remove('at'); pointed = -1; seq.clear(); let wait = 0;
		claims.forEach((c, k) => { if (k !== at && c.paint.lay.v > 0) { c.paint.off(PACE.off); wait = 80; } });
		if (claims[at].paint.lay.to < 1 || claims[at].paint.lift.to > 0 || lift.to > 0) advance(at, wait);
	};

	s.layout = () => {
		rules(); const w = wide.matches; notes.classList.toggle('laid', w); room.style.minHeight = ''; notes.style.height = '';
		right = s.box(text.getBoundingClientRect()).x + text.offsetWidth; seq.clear(); cards.clear();
		// The window has changed while the name was being underlined: the first claim is still to come.
		if (!began && name.lay.to === 1) seq.at(PACE.great * .72, () => { if (!began) choose(at); });
		if (w) {
			sources.forEach((q) => { q.el.classList.remove('on'); q.brief = q.el.offsetHeight; });
			claims.forEach((c, i) => { mark(i); c.cites.forEach((j) => { sources[j].full[i] = sources[j].el.offsetHeight; }); });
			// Room for the longest list, so that a choice never moves the page.
			height = Math.ceil(Math.max(text.offsetHeight, ...claims.map((_, i) => plan(i).end))); room.style.minHeight = `${height}px`; notes.style.height = `${height}px`;
			const b = s.box(notes.getBoundingClientRect()); noteX = b.x; noteY = b.y;
			const y = plan(at).y; sources.forEach((q, j) => { q.from = q.to = q.y = y[j]; }); mark(at); notes.classList.remove('cut'); move.set(1); put();
		} else {
			sources.forEach((q) => { q.el.style.transform = ''; });
			claims.forEach((_, i) => { mark(i); cards.set(i, notes.firstElementChild!.getBoundingClientRect().height); });
			// Below the last line stands just enough room that no claim is ever under its own card, and no more.
			const foot = text.getBoundingClientRect().bottom, under = claims.map((c) => foot - Math.max(...[...c.el.getClientRects()].map((r) => r.bottom)));
			// Where the whole statement fits on one screen the page need not move, so any claim may be chosen there: then the longest list counts.
			const least = Math.max(...claims.map((_, i) => cards.get(i)! - under[i])), still = foot + scrollY + least - innerHeight < 140;
			notes.style.height = `${Math.ceil(still ? Math.max(...cards.values()) : least)}px`; mark(at);
		}
		if (began) { clearTimeout(due); ungather(); if (pointed >= 0) sources[pointed].el.classList.remove('at'); pointed = -1; notes.classList.remove('asked'); until = 0; claims.forEach((c, k) => { c.paint.lift.set(0); c.paint.lay.set(k === at ? 1 : 0); }); aim(at); lay.set(1); lift.set(0); look(); }
	};
	s.opening = () => {
		if (calm.matches) { name.lay.set(1); began = false; choose(at); return; }
		settled(() => { name.on(PACE.great, 60); seq.at(60 + PACE.great * .72, () => { if (!began) choose(at); }); });
		// The other strokes are mixed while nobody is waiting for them.
		const rest = claims.filter((c) => c.paint).map((c) => c.paint), idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 60)), next = () => { const p = rest.shift(); if (p) { p.ready(); idle(next); } }; setTimeout(() => idle(next), 1500);
	};
	s.draw = (g) => {
		// What stands above the top stays cut off until the list has come down, or it would pass over the key and take the pointer from it.
		if (moved && wide.matches) { put(); moved = move.v < 1; if (!moved) notes.classList.toggle('cut', sources[0].to < -1); }
		claims.forEach((c, i) => { g.fillStyle = inkOf(i); c.rule.forEach((r) => g.fillRect(r.x, r.y - r.t / 2, r.w, r.t)); });
		// Thread and branches are one stroke: the pen reaches the parting before it goes on, and what is withdrawn follows in the same order.
		const all = wire.len + fork.len, part = (w: Wire, from: number) => w.len && !low && w.draw(g, clamp((lay.v * all - from) / w.len), clamp((lift.v * all - from) / w.len), thick, inkOf(wired)); part(wire, 0); part(fork, wire.len);
	};

	const claimOf = (t: Element) => { const e = t.closest<HTMLElement>('[data-claim]'); return e ? claims.findIndex((c) => c.el === e) : null; };
	settle(text, claimOf, choose);
	settle(notes, (t) => { const e = t.closest('.src'); return e && wide.matches ? sources.findIndex((q) => q.el === e) : null; }, point, unpoint);
	const keyed = host.querySelector<HTMLElement>('[data-key]');
	if (keyed) settle(keyed, (t) => t.closest<HTMLElement>('button')?.dataset.tone ?? null, gather, unpoint);
	keys.forEach((k) => { k.addEventListener('click', () => { if (press !== 'mouse' && part === k.dataset.tone) unpoint(); else gather(k.dataset.tone!); }); k.addEventListener('focus', () => { if (k.matches(':focus-visible')) gather(k.dataset.tone!); }); k.addEventListener('blur', (e) => { if (part && press !== 'touch' && !keys.includes(e.relatedTarget as HTMLButtonElement)) unpoint(); }); });
	let press = '', pinned = -1, pinAt = 0;
	host.addEventListener('pointerdown', (e) => { press = e.pointerType; }, { passive: true }); host.addEventListener('keydown', () => { press = ''; });
	claims.forEach((c, i) => {
		c.el.addEventListener('focus', () => { if (c.el.matches(':focus-visible')) { choose(i); requestAnimationFrame(() => { if (document.activeElement === c.el) clearOf(i, false); }); } });
		c.el.addEventListener('keydown', (e) => {
			// Leaving by the keyboard: the card shows this claim's sources by now, so that the focus never lands on one about to go.
			if (e.key === 'Tab' && !wide.matches && listed !== at) arrange(at);
			const d = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[e.key]; if (!d) return; e.preventDefault(); claims[(i + d + claims.length) % claims.length].el.focus(); });
		// A finger cannot rest without pressing: the first touch chooses, a second follows the source to the CV.
		c.el.addEventListener('click', (e) => { if (press !== 'touch' || (pinned === i && at === i)) return; e.preventDefault(); pinned = i; pinAt = scrollY + clearOf(i, true); choose(i); });
	});
	sources.forEach((q, j) => { q.a.addEventListener('focus', () => { if (wide.matches && q.a.matches(':focus-visible')) point(j); }); q.a.addEventListener('blur', () => { if (pointed === j) setTimeout(() => { if (!notes.contains(document.activeElement)) unpoint(); }); }); });

	/* Where the sources are a card at the foot of the screen, the claim level with the eye is chosen once the page comes to rest. */
	const hovers = matchMedia('(hover: hover)'); let rest = 0;
	addEventListener('scroll', () => {
		if (wide.matches && hovers.matches) return;
		if (!wide.matches && wired >= 0 && lay.v > 0 && lift.v < 1 && host.getBoundingClientRect().bottom > 0) { aim(wired); s.wake(); }
		clearTimeout(rest); rest = window.setTimeout(() => {
			if (pinned >= 0) { if (Math.abs(scrollY - pinAt) < 70) return; pinned = -1; }
			if (scrollY < 8 && !began) return;
			// Scrolled by the keyboard: what has the focus stays chosen, and its card open.
			const f = document.activeElement, held = f?.matches(':focus-visible') ? claims.findIndex((c) => c.el === f) : -1; if (held >= 0) { choose(held); return; } if (notes.contains(f) && f!.matches(':focus-visible')) return;
			// Claims in reading order, spread along the scroll by where they stand; those on one line take turns.
			const ys = claims.map((c) => { const l = s.lines(c.el)[0]; return l.base + 30 * clamp(l.x / s.w); }), top = host.getBoundingClientRect().top + scrollY;
			const span = Math.max(280, top + ys[ys.length - 1] + 140 - (innerHeight - (wide.matches ? 0 : notes.offsetHeight))), eye = mix(ys[0], ys[ys.length - 1], clamp(scrollY / span));
			let best = 0; ys.forEach((y, i) => { if (Math.abs(y - eye) < Math.abs(ys[best] - eye)) best = i; }); while (!wide.matches && best > 0 && over(best) > 2) best--; choose(best);
		}, 130);
	}, { passive: true });
	s.start();
};

/* ---- A painting: in blue ink until it is reached, then uncovered in its own colors by one pass of the pen, as the covers on the Reads page are ---- */
const seen = new IntersectionObserver((es) => es.forEach(({ isIntersecting, target: t }) => { if (!isIntersecting) return; seen.unobserve(t); const own = t.querySelector<HTMLImageElement>('.own')!, go = () => requestAnimationFrame(() => t.classList.add('seen')); own.decode().then(go, go); }), { threshold: .4 });
// A picture that is wholly covered is never fetched while it is lazy, so it is asked for once the reader comes near.
const near = new IntersectionObserver((es) => es.forEach(({ isIntersecting, target: t }) => { if (!isIntersecting) return; near.unobserve(t); t.querySelector<HTMLImageElement>('.own')!.loading = 'eager'; seen.observe(t); }), { rootMargin: '1200px' });
all('.bay').forEach((b) => near.observe(b));

/* ---- Large links, and those on the CV: a line at rest; the pen takes the line up as it goes, and leaves it as it was ---- */
const waysSurface = (host: HTMLElement) => {
	const s = new Stage(host), links = all<HTMLAnchorElement>('[data-way]', host).map((el, i) => { const tone = toneOf(el.closest<HTMLElement>('[data-tone]')?.dataset.tone); return { el, tone, line: [] as { x: number; y: number; w: number; t: number }[], paint: s.add(el, { ...FULL, tone, seed: i * 3 + 41 }) }; });
	s.layout = () => links.forEach((l) => { l.line = s.lines(l.el).map((q) => { const small = q.xh < 20, t = small ? Math.max(1, Math.round(Math.max(1.5, q.xh * .15) * s.k)) / s.k : Math.max(2, Math.round(q.xh * .07 * s.k) / s.k), x = s.px(q.x); return { x, y: s.py(q.base + q.xh * (small ? .4 : .2)), w: s.px(q.x + q.w) - x, t }; }); });
	s.draw = (g) => links.forEach(({ line, tone, paint: { lay, lift } }) => line.forEach((q) => { const x = q.w * lay.v; g.fillStyle = TONES[tone].deep; g.fillRect(q.x + x, q.y, q.w - x, q.t); if (lift.v > 0 && lay.v > 0) { g.globalAlpha = clamp(lift.v / lay.v); g.fillRect(q.x, q.y, x, q.t); g.globalAlpha = 1; } }));
	if (host.classList.contains('ways')) links[0]?.el.addEventListener('click', () => { links[0].el.style.viewTransitionName = 'vitae'; });
	const choose = (p: Paint | null) => { let wait = 0; links.forEach((l) => { l.el.classList.toggle('on', l.paint === p); if (l.paint !== p && l.paint.lay.v > 0) { l.paint.off(PACE.off); wait = 40; } }); p?.on(PACE.claim * 1.25, wait); };
	settle(host, (t) => { const e = t.closest('[data-way]'); return links.find((l) => l.el === e)?.paint ?? null; }, choose, () => choose(null), 40);
	links.forEach((l) => { l.el.addEventListener('focus', () => { if (l.el.matches(':focus-visible')) choose(l.paint); }); l.el.addEventListener('blur', () => choose(null)); });
	s.start();
};
/* ---- A title: one great stroke, laid when the page opens. The one in the foot is dry already. ---- */
const titleSurface = (host: HTMLElement) => {
	const s = new Stage(host), dry = !!host.closest('.foot'), p = s.add(host.querySelector('[data-great]')!, { ...GREAT, seed: dry ? 9 : 16 }, dry ? 1 : 0);
	if (!dry) s.opening = () => settled(() => p.on(PACE.great, 60));
	else {
		// The address: pointed at, the stroke at its feet is gone over at the full height of the letters.
		// It leans more than the stroke it lies over, and goes a little further, so that the other's end does not look out from under it.
		const el = p.el, q = s.add(el, { ...FULL, seed: 23, past: .055 }), over = () => q.on(PACE.great * .8), out = () => { if (!el.matches(':focus-visible')) q.off(PACE.off * 1.4); };
		el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') over(); }); el.addEventListener('pointerleave', out);
		el.addEventListener('focus', () => { if (el.matches(':focus-visible')) over(); }); el.addEventListener('blur', () => { if (!el.matches(':hover')) q.off(PACE.off); });
	}
	s.start();
};
all('.wet-host:not([data-books])').forEach((h) => (h.hasAttribute('data-home') ? homeSurface : h.hasAttribute('data-ways') ? waysSurface : titleSurface)(h));

/* ---- CV: the section being read is marked in the margin, from its rule down to its last line, with the tool that marks the claims ---- */
if (document.documentElement.classList.contains('cv')) {
	const PAD = 6, dots = () => Math.min(2, devicePixelRatio || 1); let k = dots(), asked = 0;
	const stage = { wake() { asked ||= requestAnimationFrame(frame); } };
	const rows = all('.row').map((el, i) => { const c = document.createElement('canvas'); c.className = 'side'; c.setAttribute('aria-hidden', 'true'); el.append(c); return { el, i, c, g: c.getContext('2d')!, w: 0, h: 0, ink: null as Mark | null, lay: new Track(stage), lift: new Track(stage) }; });
	type Row = typeof rows[0]; let now: Row | null = null;
	const draw = (r: Row) => {
		const { g, c } = r; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); if (r.lay.v <= 0 || !r.h) return;
		// The tool knows only strokes that run to the right, so the sheet is turned: its right is down.
		r.ink ??= new Mark({ x: PAD, y: PAD, w: r.h, h: r.w }, k, { seed: r.i * 5 + 4, tone: toneOf(r.el.dataset.tone) });
		g.setTransform(0, k, -k, 0, c.width, 0); r.ink.draw(g, r.lay.v, r.lift.v);
	};
	const frame = () => { asked = 0; const t = performance.now(); let busy = false; for (const r of rows) { const a = r.lay.tick(t), b = r.lift.tick(t); if (r.lift.v >= Math.max(.001, r.lay.v) && r.lift.to === 1) { r.lay.set(0); r.lift.set(0); } if (a || b) { draw(r); busy = true; } } if (busy) stage.wake(); };
	const size = () => { if (k !== dots()) { k = dots(); rows.forEach((r) => { r.h = 0; }); } rows.forEach((r) => { const m = parseFloat(getComputedStyle(document.querySelector('.cvtop')!).paddingLeft), w = Math.round(clamp(m * .42, 9, 20)), h = r.el.clientHeight - parseFloat(getComputedStyle(r.el).paddingBottom); if (Math.abs(w - r.w) < .5 && Math.abs(h - r.h) < .5) return; r.w = w; r.h = h; r.ink = null; r.c.width = Math.round((w + PAD * 2) * k); r.c.height = Math.round((h + PAD * 2 + 18) * k); r.c.style.left = `${Math.round(-(m + w) / 2) - PAD}px`; r.c.style.width = `${r.c.width / k}px`; r.c.style.height = `${r.c.height / k}px`; draw(r); }); };
	const read = () => {
		// Nothing is marked until the page is first scrolled, or if it opens further down.
		if (!now && scrollY <= 0) return;
		// The line that a section has to pass sinks towards the end of the page, so that the last ones are reached too, however tall the window.
		const left = document.documentElement.scrollHeight - innerHeight - scrollY, line = innerHeight * mix(.8, .34, clamp(left / (innerHeight * .6)));
		let next = rows[0]; for (const r of rows) if (r.el.getBoundingClientRect().top < line) next = r; if (next === now) return;
		// Without motion the marks are simply there or not.
		if (calm.matches) { if (now) { now.lay.set(0); draw(now); } now = next; now.lift.set(0); now.lay.set(1); draw(now); return; }
		if (now) { now.lay.go(now.lay.v, 0); now.lift.go(1, PACE.off); } now = next; if (now.lay.v > 0 && now.lift.v < 1) now.lift.go(0, 160); else { now.lift.set(0); now.lay.set(0); } now.lay.go(1, PACE.down, on);
	};
	Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]).then(() => { size(); addEventListener('resize', size); setTimeout(() => { read(); addEventListener('scroll', read, { passive: true }); }, calm.matches ? 0 : PACE.great * .8); rows.forEach((r) => new ResizeObserver(size).observe(r.el)); });
}

/* ---- Reasons for the copyright line ---- */
const line = document.querySelector<HTMLElement>('[data-regress]');
if (line) {
	const reasons = ['Because the text is Adam’s.', 'Because Adam wrote it.', '“This is simply what I do.” Wittgenstein, <i>Investigations</i> §217'];
	const ask = document.createElement('button');
	ask.type = 'button'; ask.textContent = 'Why?';
	const said = document.createElement('span'); said.setAttribute('aria-live', 'polite');
	line.append(' ', said, ask);
	ask.addEventListener('click', () => { said.innerHTML += `${reasons.shift()} `; if (!reasons.length) { said.tabIndex = -1; ask.remove(); said.focus({ preventScroll: true }); } });
}

document.documentElement.dataset.ready = '';

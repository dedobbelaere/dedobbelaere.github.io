import { place, sweep, thread } from './geometry';
import { print, type Print } from './print';
interface N { k: string; u: string; p: string; g: string; t: string; c: string[] }
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
const NS = 'http://www.w3.org/2000/svg';
const graph: N[] = JSON.parse($('#graph')!.textContent!);
const G = new Map(graph.map((n) => [n.k, n]));
const back = new Map<string, string[]>(graph.map((n) => [n.k, []]));
graph.forEach((n) => n.c.forEach((c) => back.get(c)!.push(n.k)));
const idx = new Map(graph.map((n, i) => [n.k, i]));
const near = (k: string) => new Set([...G.get(k)!.c, ...back.get(k)!]);
/** Long runs of neighbours are named by their ends: B1–B29. */
const runs = (ks: string[]) => { const out: string[][] = []; for (const k of [...ks].sort((a, b) => idx.get(a)! - idx.get(b)!)) { const l = out.at(-1); if (l && idx.get(k) === idx.get(l.at(-1)!)! + 1) l.push(k); else out.push([k]); } return out.flatMap((r) => (r.length > 3 ? [[r[0], r.at(-1)!]] : r.map((k) => [k]))); };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const wide = matchMedia('(min-width: 1181px)');
const fine = matchMedia('(hover: hover)');
/** Runs `step` every frame with the time gone by; a late frame delays the drawing rather than skipping part of it. Ends when `step` returns false. */
const run = (step: (t: number) => boolean) => { let t = 0, last = 0, id = 0; const f = (now: number) => { t += last ? Math.min(34, now - last) : 0; last = now; if (step(t)) id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); };
const out = (t: number) => 1 - (1 - t) ** 3, inout = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;
/** The construction. A line is ruled from left to right in RULE ms; from each point it reaches, a compass draws to everything that rests on it. */
const RULE = 1500;
const construct = (arcs: { el: SVGPathElement; x0: number; x1: number }[], pace: number, ruled: (head: number, t: number) => void) => {
	const line = arcs.map((a) => ({ ...a, ms: (420 + 30 * Math.sqrt(Math.abs(a.x1 - a.x0))) / pace, t0: -1, done: false })), ms = RULE / pace;
	line.forEach((l) => l.el.setAttribute('d', ''));
	run((t) => {
		const head = inout(Math.min(1, t / ms)) * 1000;
		ruled(head, t);
		let left = 0;
		line.forEach((l) => {
			if (l.done) return;
			if (l.t0 < 0 && l.x0 <= head + 0.5) l.t0 = t;
			const f = l.t0 < 0 ? 0 : Math.min(1, (t - l.t0) / l.ms);
			if (f) l.el.setAttribute('d', sweep(l.x0, l.x1, inout(f)));
			if (f < 1) left++; else l.done = true;
		});
		return left > 0 || t < ms;
	});
};
/** Resolves when the page has arrived: at once, or after the cover has moved here from the last page (then true). */
const landed: Promise<boolean> = (window as any).landed ?? Promise.resolve(false);
/** Draws a line along its length, from its beginning or (`back`) from its end. */
const trace = (el: SVGPathElement, o: KeyframeAnimationOptions, back = false) => {
	const l = el.getTotalLength();
	const a = el.animate([{ strokeDasharray: `${l} ${l}`, strokeDashoffset: back ? -l : l }, { strokeDasharray: `${l} ${l}`, strokeDashoffset: 0 }], { fill: 'backwards', ...o });
	return a;
};
/** Leaves for another page of this edition once the words on the cover have gone. */
const inside = new Set(graph.map((n) => new URL(n.u, location.href).pathname));
const leave = (url: string) => {
	const to = new URL(url, location.href), c = document.documentElement.classList;
	if (calm.matches || to.pathname === location.pathname || c.contains('going')) { location.href = url; return; }
	c.add('going');
	setTimeout(() => (location.href = url), 130);
	setTimeout(() => c.remove('going'), 4000); // if the journey was called off
};

/* ---------- Title page ---------- */
const device = $('.device');
if (device) {
	const pts = $$('.fp', device);
	const arcs = $$<SVGPathElement>('.arc', device);
	const lk = $('.legend-k')!, lt = $('.legend-t')!, lc = $('.legend-c')!;
	const texts = new Map($$('.item').map((el) => [el.dataset.key!, $('.st', el)!.textContent!.trim()]));
	let cur = $('.legend-k')!.textContent!;
	const at0 = new Map(pts.map((p) => [p.dataset.k!, parseFloat(p.style.left) * 10]));
	const layers = $$('.fig-arcs', device);
	/* The picked-out threads are drawn over the others, outward from the item pointed at. The last ones fade as the next are drawn; those that had hardly begun just go. */
	let sheaf: { gs: Element[]; t: number; stop: () => void } | null = null;
	const cast = (k: string, ms: number) => {
		const old = sheaf, x = at0.get(k)!, to = [...near(k)].map((q) => at0.get(q)!);
		old?.stop();
		old?.gs.forEach((g) => { if (calm.matches || old.t < 0.35) g.remove(); else g.animate({ opacity: [1, 0] }, { duration: 260, easing: 'ease-out', fill: 'forwards' }).finished.then(() => g.remove(), () => g.remove()); });
		const paths: { el: SVGPathElement; to: number }[] = [];
		const gs = layers.map((l) => {
			const g = document.createElementNS(NS, 'g');
			to.forEach((q) => { const el = document.createElementNS(NS, 'path'); el.setAttribute('class', 'arc lit'); el.setAttribute('vector-effect', 'non-scaling-stroke'); paths.push({ el, to: q }); g.append(el); });
			l.append(g);
			return g;
		});
		const me = { gs, t: 0, stop: () => {} };
		const put = (t: number) => { me.t = t; paths.forEach((p) => p.el.setAttribute('d', sweep(x, p.to, t))); };
		sheaf = me;
		if (calm.matches || !ms) put(1);
		else me.stop = run((t) => { const f = Math.min(1, t / ms); put(out(f)); return f < 1; });
	};
	const join = (a: string[]) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1));
	const show = (k: string) => {
		if (k === cur) return;
		cur = k;
		const n = G.get(k)!, set = near(k);
		const named = new Set([k, ...runs([...set]).flat()]);
		pts.forEach((p) => { const q = p.dataset.k!; p.classList.toggle('me', q === k); p.classList.toggle('on', q === k || set.has(q)); p.classList.toggle('mute', !named.has(q)); });
		rows();
		cast(k, 520);
		lk.textContent = k;
		lt.textContent = (n.p === 'home' && texts.get(k)) || n.t + (/[.”]$/.test(n.t) ? '' : '.');
		const b = back.get(k)!;
		const say = (a: string[]) => join(runs(a).map((r) => r.join('–')));
		lc.textContent = [n.c.length ? `Rests on ${say(n.c)}.` : 'Rests on nothing.', b.length ? `Cited by ${say(b)}.` : ''].join(' ');
		device.setAttribute('aria-valuenow', String(idx.get(k)! + 1));
		device.setAttribute('aria-valuetext', `${k}. ${lt.textContent} ${lc.textContent}`);
		fit();
	};
	/** The legend has a fixed place, so that nothing under it moves. A statement too long for it is broken off; it stands in full further down. */
	const fit = () => {
		const box = lt.parentElement!, high = () => { const r = document.createRange(); r.selectNodeContents(box); return r.getBoundingClientRect().height > box.clientHeight + 4; };
		if (!high()) return;
		const words = lt.textContent!.split(' ');
		let lo = 1, hi = words.length - 1;
		while (lo < hi) { const m = (lo + hi + 1) >> 1; lt.textContent = words.slice(0, m).join(' ').replace(/[,.;:]$/, '') + ' …'; if (high()) hi = m - 1; else lo = m; }
		lt.textContent = words.slice(0, lo).join(' ').replace(/[,.;:]$/, '') + ' …';
	};
	// labels under the rule push one another aside rather than overlap
	const rows = () => {
		const on = pts.filter((p) => p.classList.contains('on') && !p.classList.contains('mute')), b = on.map((p) => $('b', p)!);
		const w = b.map((e) => e.offsetWidth + 9), x0 = on.map((p) => p.offsetLeft + p.offsetWidth / 2), x = [...x0], W = device.clientWidth;
		for (let n = 0; n < 60; n++) {
			for (let i = 1; i < x.length; i++) { const o = (w[i] + w[i - 1]) / 2 - (x[i] - x[i - 1]); if (o > 0) { x[i] += o / 2; x[i - 1] -= o / 2; } }
			for (let i = 0; i < x.length; i++) x[i] = Math.max(w[i] / 2, Math.min(W - w[i] / 2, x[i]));
		}
		b.forEach((e, i) => e.style.setProperty('--dx', `${(x[i] - x0[i]).toFixed(1)}px`));
	};
	document.fonts.ready.then(rows);
	addEventListener('resize', rows);
	/* On arrival the figure is constructed; its points are set as the rule reaches them, and the picked-out threads come last. */
	const arrive = (pace: number) => {
		pts.forEach((p) => (p.style.opacity = '0'));
		const rule = $('.fig-rule', device)!;
		let red = false, set = 0;
		construct(arcs.map((el) => ({ el, x0: at0.get(el.dataset.b!)!, x1: at0.get(el.dataset.a!)! })), pace, (head, t) => {
			rule.style.setProperty('--drawn', (head / 1000).toFixed(4));
			for (; set < pts.length && at0.get(pts[set].dataset.k!)! <= head + 0.5; set++) { const p = pts[set]; p.style.opacity = ''; p.animate({ opacity: [0, 1] }, 220 / pace); }
			if (!red && t > (RULE * 0.9) / pace) { red = true; if (!sheaf) cast(cur, 1000 / pace); }
		});
	};
	arcs.forEach((a) => a.classList.remove('lit'));
	if (calm.matches || scrollY > innerHeight * 0.6 || location.hash) { cast(cur, 0); device.classList.add('made'); }
	else Promise.all([landed, document.fonts.ready]).then(() => {
		// in full once a visit; after that it is a reminder, and quick
		let again = false;
		try { again = !!sessionStorage.getItem('constructed'); sessionStorage.setItem('constructed', '1'); } catch { /* storage may be off */ }
		arrive(again ? 2.4 : 1); device.classList.add('made');
	});
	const at = (x: number) => { const r = device.getBoundingClientRect(); const f = ((x - r.left) / r.width) * 100; let best = pts[0], d = 1e9; for (const p of pts) { const e = Math.abs(parseFloat(p.style.left) - f); if (e < d) { d = e; best = p; } } return best.dataset.k!; };
	device.addEventListener('pointermove', (e) => show(at(e.clientX)));
	device.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') show(at(e.clientX)); });
	device.addEventListener('click', (e) => { const k = at(e.clientX); if (fine.matches) leave(G.get(k)!.u); else show(k); });
	device.addEventListener('keydown', (e) => {
		const i = idx.get(cur)!;
		const to = { ArrowRight: i + 1, ArrowUp: i + 1, ArrowLeft: i - 1, ArrowDown: i - 1, Home: 0, End: graph.length - 1 }[e.key];
		if (to !== undefined) { e.preventDefault(); show(graph[Math.max(0, Math.min(graph.length - 1, to))].k); }
		if (e.key === 'Enter') leave(G.get(cur)!.u);
	});
}

/* ---------- The text, its threads and the rail ---------- */
const main = $('.page')!;
const items = $$('.item, .row');
if (items.length) {
	const here = new Map(items.map((el) => [el.dataset.key!, el]));
	const page = document.body.dataset.page!;
	const idle = $<SVGSVGElement>('.idle')!;
	const [up, down] = $$('.wipe');
	const rail = $('.rail')!, railSvg = $<SVGSVGElement>('.rail-svg')!, notes = $('.rail-notes')!;
	const Y = new Map<string, number>();
	let X = 0, cur = '', hard = false, locked = false;
	let railY = new Map<string, number>(), railTop = 0, axis = 0;
	const dots = new Map<string, SVGCircleElement>();
	const railArcs: { a: string; b: string; el: SVGPathElement }[] = [];
	const mk = <T extends SVGElement>(tag: string, a: Record<string, string | number>) => { const e = document.createElementNS(NS, tag) as T; for (const k in a) e.setAttribute(k, String(a[k])); return e; };

	const OFF = ' '; // marks a thread that runs off the edge
	const K = () => (innerWidth < 760 ? 2400 : 900); // how quickly lanes fan out as spans grow
	const measure = () => {
		const top = main.getBoundingClientRect().top;
		items.forEach((el) => {
			const a = $('.lab a', el)!;
			const r = document.createRange(); r.selectNodeContents(a);
			const b = r.getBoundingClientRect();
			const fs = parseFloat(getComputedStyle(a).fontSize);
			// centre of the figures' x-height, so a thread meets the label the way a rule would
			Y.set(el.dataset.key!, b.top + b.height / 2 - top + fs * 0.09);
			X = a.getBoundingClientRect().left - main.getBoundingClientRect().left;
		});
		idle.replaceChildren(...items.flatMap((el) => {
			const k = el.dataset.key!, y = Y.get(k)!;
			// an item whose relations are all on other pages still shows one, running off the edge
			if (![...near(k)].some((c) => here.has(c))) return [...near(k)].slice(0, 1).map((c) => { const d = idx.get(c)! < idx.get(k)! ? -70 : 70; return mk('path', { d: `M${X} ${y}C${X * 0.4} ${y} ${X * 0.55} ${y + d} -8 ${y + d}` }); });
			return G.get(k)!.c.filter((c) => here.has(c)).map((c) => mk('path', { d: thread(X, y, Y.get(c)!, X - 10, -1, K()) }));
		}));
		drawRail();
		if (cur) { const k = cur; cur = ''; set(k, hard, false); }
	};

	const drawRail = () => {
		const h = innerHeight, w = rail.clientWidth;
		railTop = wide.matches ? 40 : 28;
		railY = new Map([...place(graph, h - railTop * 2)].map(([k, v]) => [k, v + railTop]));
		const bulge = wide.matches ? Math.min(125, w * 0.36) : w - 22;
		axis = w - bulge - (wide.matches ? 6 : 4);
		railArcs.length = 0; dots.clear();
		const a = document.createDocumentFragment(), b = document.createDocumentFragment();
		graph.forEach((n) => {
			n.c.forEach((c) => { const el = mk<SVGPathElement>('path', { d: thread(axis, railY.get(n.k)!, railY.get(c)!, bulge, 1, 130) }); railArcs.push({ a: n.k, b: c, el }); a.append(el); });
			const d = mk<SVGCircleElement>('circle', { cx: axis, cy: railY.get(n.k)!, r: 2 }); dots.set(n.k, d); b.append(d);
		});
		railSvg.replaceChildren(a, b);
		$$('.rail-pages li').forEach((li) => { const first = graph.find((n) => n.p === li.dataset.p)!; ($('a', li)! as HTMLElement).style.top = railY.get(first.k)! + 'px'; });
		inView();
	};

	const seen = new Set<string>();
	const inView = () => dots.forEach((d, k) => { d.classList.toggle('in', seen.has(k)); if (!d.classList.contains('r')) d.setAttribute('r', seen.has(k) ? '3' : '2'); });

	/** Threads run out from the item being read, along their own length, and set a point where they arrive. The last ones fade meanwhile. */
	const wipe = (box: HTMLElement, y0: number, y1: number, ds: string[], ends: number[], from: 1 | -1, anim: boolean) => {
		const svg = $<SVGSVGElement>('svg', box)!, move = anim && !calm.matches;
		if (move && box.style.visibility === 'visible') {
			const g = box.cloneNode(true) as HTMLElement;
			g.className = 'wipe'; box.before(g);
			g.animate({ opacity: [1, 0] }, { duration: 240, easing: 'ease-out', fill: 'forwards' }).finished.then(() => g.remove(), () => g.remove());
		}
		if (!ds.length) { box.style.visibility = 'hidden'; return; }
		const p = 6, h = y1 - y0 + p * 2;
		box.style.cssText = `visibility:visible;top:${y0 - p}px;height:${h}px`;
		svg.setAttribute('viewBox', `0 ${y0 - p} ${box.clientWidth} ${h}`);
		svg.style.height = h + 'px';
		const lines = ds.map((d) => mk<SVGPathElement>('path', { d })), stops = ends.map((y) => mk<SVGCircleElement>('circle', { cx: X, cy: y, r: 4 }));
		svg.replaceChildren(...lines, ...stops);
		if (!move) return;
		// a thread between two items is written from the upper one down; one that runs off the edge, from the item
		lines.forEach((l, i) => trace(l, { duration: 520, easing: 'cubic-bezier(.35,0,.2,1)' }, from === 1 && !ds[i].endsWith(OFF)));
		stops.slice(0, -1).forEach((c) => c.animate({ opacity: [0, 1] }, { duration: 140, delay: 380, fill: 'backwards' }));
	};

	const set = (k: string, h: boolean, anim = true) => {
		if (!G.has(k)) return;
		hard = h;
		document.body.classList.toggle('focus-hard', h);
		const rel = near(k);
		if (k !== cur) {
			items.forEach((el) => { el.classList.toggle('me', el.dataset.key === k); el.classList.toggle('on', el.dataset.key === k || rel.has(el.dataset.key!)); });
			$$('.cite').forEach((c) => c.classList.toggle('on', c.dataset.ref === k && h));
			const U: string[] = [], D: string[] = [], ue: number[] = [], de: number[] = [];
			let u0 = 1e9, d1 = -1e9;
			const stub = (y: number, dir: number, n: number) => { const i = Math.min(n, 7), d = dir * (70 + i * 16); return `M${X} ${y}C${X * 0.4} ${y} ${X * 0.55} ${y + d} -8 ${y + d}${OFF}`; };
			const mine = Y.get(k);
			if (mine !== undefined) {
				let i = 0, j = 0;
				[...rel].forEach((r) => {
					const y = Y.get(r);
					if (y !== undefined) { const d = thread(X, mine, y, X - 10, -1, K()); if (y < mine) { U.push(d); ue.push(y); u0 = Math.min(u0, y); } else { D.push(d); de.push(y); d1 = Math.max(d1, y); } }
					else if (idx.get(r)! < idx.get(k)!) { U.push(stub(mine, -1, i)); u0 = Math.min(u0, mine - 74 - Math.min(i++, 7) * 16); }
					else { D.push(stub(mine, 1, j)); d1 = Math.max(d1, mine + 74 + Math.min(j++, 7) * 16); }
				});
				wipe(up, u0, mine, U, U.length ? [...ue, mine] : [], 1, anim);
				wipe(down, mine, d1, D, D.length ? [...de, mine] : [], -1, anim);
			} else {
				// the cited thing is on another page: threads run off the edge from everything here that touches it
				const ys = [...rel].map((r) => Y.get(r)).filter((y): y is number => y !== undefined);
				wipe(up, 0, 0, [], [], 1, false);
				const dir = idx.get(k)! < graph.findIndex((n) => n.p === page) ? -1 : 1;
				if (ys.length) wipe(down, Math.min(...ys) - 80, Math.max(...ys) + 80, ys.map((y) => stub(y, dir, 0)), ys, -1, false);
				else wipe(down, 0, 0, [], [], 1, false);
			}
			railArcs.forEach((a) => a.el.classList.toggle('r', a.a === k || a.b === k));
			railArcs.filter((a) => a.a === k || a.b === k).forEach((a) => a.el.parentNode!.insertBefore(a.el, dots.values().next().value!));
			dots.forEach((d, q) => { const r = q === k || rel.has(q); d.classList.toggle('r', r); d.setAttribute('r', r ? '4' : seen.has(q) ? '3' : '2'); });
		}
		cur = k;
		annotate(h ? [k, ...rel] : []);
	};

	const annotate = (ks: string[]) => {
		rail.classList.toggle('has-notes', ks.length > 0 && wide.matches);
		if (!wide.matches) return;
		// a run too long to list is counted instead
		const groups = ks.length > 14 ? runs(ks.filter((k) => k !== cur)).concat([[cur]]).sort((a, b) => idx.get(a[0])! - idx.get(b[0])!) : ks.sort((a, b) => idx.get(a)! - idx.get(b)!).map((k) => [k]);
		ks = groups.map((g) => g[0]);
		const ps = groups.map(([k, z]) => { const p = document.createElement('p'); const b = document.createElement('b'); b.textContent = z ? `${k}–${z}` : k; p.append((z ? `${idx.get(z)! - idx.get(k)! + 1} ${G.get(k)!.p === 'books' ? 'books' : 'items'}` : G.get(k)!.t) + ' ', b); if (k === cur) p.className = 'me'; return p; });
		notes.replaceChildren(...ps);
		const rt = rail.getBoundingClientRect().top, lo = Math.max(0, -rt) + 12, hi = Math.min(innerHeight - rt, rail.clientHeight) - 12;
		const hs = ps.map((p) => p.offsetHeight), gap = 7;
		const ys = ks.map((k, i) => railY.get(k)! - hs[i] / 2);
		for (let i = 0; i < ys.length; i++) ys[i] = Math.max(ys[i], i ? ys[i - 1] + hs[i - 1] + gap : lo);
		for (let i = ys.length - 1; i >= 0; i--) ys[i] = Math.min(ys[i], i === ys.length - 1 ? hi - hs[i] : ys[i + 1] - hs[i] - gap);
		ps.forEach((p, i) => (p.style.top = ys[i] + 'px'));
	};

	/* Reading: whatever is at reading height shows its threads, quietly. */
	let reading = '', over = false;
	const read = () => {
		const top = main.getBoundingClientRect().top, line = innerHeight * 0.36 - top;
		let best = items[0].dataset.key!, d = 1e9;
		seen.clear();
		Y.forEach((y, k) => { const e = Math.abs(y - line); if (e < d) { d = e; best = k; } if (y + top > 0 && y + top < innerHeight) seen.add(k); });
		inView();
		reading = best;
		if (!hard && !over) set(best, false);
	};
	let raf = 0;
	addEventListener('scroll', () => { raf ||= requestAnimationFrame(() => { raf = 0; last = null; if (!hard) over = false; read(); }); }, { passive: true });

	/* Hover picks out; a click or tap holds it. */
	const release = () => { locked = false; hard = false; over = false; document.body.classList.remove('focus-hard'); closeSheet(); set(reading, false); };
	let t = 0;
	const later = (f: () => void, ms: number) => { clearTimeout(t); t = window.setTimeout(f, ms); };
	const keyOf = (el: Element | null) => { const c = el?.closest<HTMLElement>('.cite'); if (c) return { k: c.dataset.ref!, h: true }; const l = el?.closest('.lab'); const it = el?.closest<HTMLElement>('.item, .row'); return it ? { k: it.dataset.key!, h: !!l } : null; };
	// Scrolling under a resting mouse is reading, not pointing: only a mouse that has actually moved counts.
	let mx = -1, my = -1, last: EventTarget | null = null;
	document.addEventListener('pointermove', (e) => {
		if (e.pointerType !== 'mouse' || (e.clientX === mx && e.clientY === my)) return;
		mx = e.clientX; my = e.clientY;
		if (locked || e.target === last) return;
		last = e.target;
		const r = keyOf(e.target as Element);
		if (r) { over = true; later(() => set(r.k, r.h), r.h ? 40 : 110); }
		else if (!(e.target as Element).closest('.rail')) { later(() => { over = false; if (hard) release(); }, 90); }
	});
	document.addEventListener('focusin', (e) => { const el = e.target as Element; if (!el.matches(':focus-visible')) return; const r = keyOf(el); if (r) { over = true; set(r.k, r.h); } else if (hard) release(); });
	document.addEventListener('keydown', (e) => { if (e.key === 'Escape') release(); });

	const go = (k: string) => {
		const el = here.get(k);
		if (!el) return false;
		scrollTo({ top: scrollY + el.getBoundingClientRect().top - innerHeight * 0.32, behavior: calm.matches ? 'auto' : 'smooth' });
		history.replaceState(null, '', '#' + el.id);
		return true;
	};
	document.addEventListener('click', (e) => {
		const el = e.target as Element;
		const c = el.closest<HTMLElement>('.cite'), l = el.closest('.lab a');
		if (c && !c.closest('.sheet')) {
			if (!wide.matches) { e.preventDefault(); locked = true; set(c.dataset.ref!, true); openSheet(c.dataset.ref!); return; }
			if (here.has(c.dataset.ref!)) { e.preventDefault(); locked = true; go(c.dataset.ref!); set(c.dataset.ref!, true); }
			return;
		}
		if (l) { e.preventDefault(); const k = l.closest<HTMLElement>('.item, .row')!.dataset.key!; if (locked && cur === k) return release(); locked = true; set(k, true); if (!wide.matches) openSheet(k); else history.replaceState(null, '', '#' + here.get(k)!.id); return; }
		if (el.closest('.sheet')) return;
		if (locked) release();
	});

	/* Rail: nearest point to the pointer. */
	const nearest = (y: number) => { let b = '', d = 1e9; railY.forEach((v, k) => { if (Math.abs(v - y) < d) { d = Math.abs(v - y); b = k; } }); return b; };
	railSvg.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || locked || e.clientX < rail.getBoundingClientRect().left + axis - 24) return; clearTimeout(t); over = true; set(nearest(e.clientY - rail.getBoundingClientRect().top), true); });
	rail.addEventListener('pointerleave', () => { if (!locked) release(); });
	railSvg.addEventListener('click', (e) => { if (e.clientX < rail.getBoundingClientRect().left + axis - 24) return; e.stopPropagation(); const k = nearest(e.clientY - rail.getBoundingClientRect().top); if (!go(k)) leave(G.get(k)!.u); else { locked = false; } });

	/* On small screens the citation comes to you. */
	const sheet = $('.sheet')!;
	const line = (k: string) => `<li><a class="cite" href="${G.get(k)!.u}" data-ref="${k}">${k}</a> <span>${G.get(k)!.t}</span></li>`;
	const openSheet = (k: string) => {
		const n = G.get(k)!, b = back.get(k)!;
		sheet.innerHTML = `<button type="button" class="shut">Close</button><p class="sheet-t"><i>${k}</i> ${n.t}</p>` + (n.c.length ? `<p class="sheet-h">Rests on</p><ul>${n.c.map(line).join('')}</ul>` : '') + (b.length ? `<p class="sheet-h">Cited by</p><ul>${b.map(line).join('')}</ul>` : '') + `<p><a class="sheet-go" href="${n.u}">Go to ${k}</a></p>`;
		sheet.hidden = false;
		sheet.scrollTop = 0;
	};
	function closeSheet() { $('.sheet')!.hidden = true; }
	sheet.addEventListener('click', (e) => {
		const el = e.target as Element;
		if (el.closest('.shut')) return release();
		const c = el.closest<HTMLElement>('.cite');
		if (c) { e.preventDefault(); set(c.dataset.ref!, true); openSheet(c.dataset.ref!); return; }
		if (el.closest('.sheet-go') && here.has(cur)) { e.preventDefault(); const k = cur; closeSheet(); go(k); setTimeout(() => release(), calm.matches ? 0 : 900); }
	});

	document.fonts.ready.then(() => {
		measure(); read();
		const k = items.find((el) => '#' + el.id === location.hash)?.dataset.key;
		if (k) { requestAnimationFrame(() => { scrollTo({ top: scrollY + here.get(k)!.getBoundingClientRect().top - innerHeight * 0.32, behavior: 'auto' }); locked = true; set(k, true); const off = () => { removeEventListener('wheel', off); removeEventListener('touchmove', off); if (cur === k) release(); }; addEventListener('wheel', off, { passive: true }); addEventListener('touchmove', off, { passive: true }); }); }
	});
	let w = innerWidth, ro = 0;
	new ResizeObserver(() => { cancelAnimationFrame(ro); ro = requestAnimationFrame(() => { measure(); read(); }); }).observe(main);
	addEventListener('resize', () => { if (innerWidth !== w || wide.matches) { w = innerWidth; measure(); read(); } });
}

/* ---------- Books ---------- */
const cat = $('.cat');
if (cat) {
	const svg = $<SVGSVGElement>('.cat-threads')!;
	const rows = $$('.cat-list li'), plates = $$('.plates li'), tags = $$('.subjects button');
	const open = $('.open')!, dlg = $<HTMLDialogElement>('.plate-dialog')!;
	let paths: { tag: string; k: string; el: SVGPathElement }[] = [];
	let held: { type: 'tag' | 'book'; v: string } | null = null, from: HTMLElement | null = null;
	let born = -1; // when the threads were first drawn: once, from subjects to titles
	const draw = () => {
		if (born < 0) born = performance.now();
		const gone = performance.now() - born;
		paths = [];
		const o = cat.getBoundingClientRect();
		if (!wide.matches && innerWidth < 760) { svg.replaceChildren(); return; }
		const f = document.createDocumentFragment();
		rows.forEach((li) => {
			const b = $('.bt', li)!.getBoundingClientRect(), y2 = b.top + b.height * 0.56 - o.top, x2 = b.left - o.left - 8;
			li.dataset.tags!.split(' ').filter(Boolean).forEach((tag) => {
				const t = tags.find((x) => x.dataset.tag === tag)!.getBoundingClientRect();
				const x1 = t.right - o.left + 8, y1 = t.top + t.height * 0.56 - o.top, m = (x2 - x1) * 0.55;
				const el = document.createElementNS(NS, 'path');
				el.setAttribute('d', `M${x1} ${y1}C${x1 + m} ${y1} ${x2 - m} ${y2} ${x2} ${y2}`);
				paths.push({ tag, k: li.dataset.key!, el }); f.append(el);
			});
		});
		svg.replaceChildren(f);
		if (gone < 1300 && !calm.matches) paths.forEach((p) => { trace(p.el, { duration: 800, delay: 22 * tags.findIndex((t) => t.dataset.tag === p.tag), easing: 'cubic-bezier(.45,0,.2,1)' }).currentTime = gone; });
	};
	/* The stage holds one cover, always in the same place. The shelf beside it holds a slice of every book, in rows.
	   Nothing under the pointer is ever moved by a change of cover, and covers change only when the pointer comes to rest. */
	const calm = matchMedia('(prefers-reduced-motion: reduce)');
	const shelf = $('.plates')!, stage = $('.stage')!, stand = $('.stand')!, cap = $('.cap')!;
	const DRAW = 900; // ms for one cover to be drawn across; the same as in style.css
	const prints = new Map<string, Print>();
	/** Lays the printing over a cover's own color. */
	const ink = (a: HTMLElement, { canvas, at }: Print, copy = false) => {
		let c = canvas;
		if (copy) { c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; c.getContext('2d')!.drawImage(canvas, 0, 0); }
		$('canvas', a)?.remove(); a.append(c); a.classList.add('inked'); a.style.setProperty('--at', at.toFixed(3));
	};
	(async () => { for (const li of plates) {
		const k = li.dataset.key!, a = $('a', li)!, im = $<HTMLImageElement>('img', a)!;
		try { await im.decode(); const p = print(im); prints.set(k, p); ink(a, p); $$(`.stage [data-open="${k}"]:not(.inked)`).forEach((s) => ink(s, p, true)); } catch { /* the stylesheet's own gray stands in */ }
		await new Promise((r) => setTimeout(r));
	} })();

	/* Pointing at the open cover lifts the printing. */
	const dull = () => $('.stage .live')?.classList.remove('live');
	stage.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const a = (e.target as Element).closest('.stage a'); if (a?.classList.contains('live')) return; dull(); if (a && stage.lastElementChild!.contains(a)) a.classList.add('live'); });
	stage.addEventListener('pointerleave', dull);

	/* So does pointing at a title in the list or a slice on the shelf, once its book is the one on the stage. */
	let hot = '', warming = 0;
	const glow = () => {
		clearTimeout(warming);
		if (landing) return; // a cover on its way back keeps its look until it has landed
		const a = shown.type === 'book' && shown.v === hot ? $('a', stage.lastElementChild!) : null;
		if (a?.classList.contains('live')) return;
		dull(); a?.classList.add('live');
	};
	const title = (e: Event) => (e.target as Element).closest<HTMLElement>('.cat-list [data-open]')?.dataset.open ?? '';
	cat.addEventListener('pointerleave', () => { hot = ''; glow(); });
	cat.addEventListener('focusin', (e) => { if ((e.target as Element).matches(':focus-visible')) { hot = title(e); glow(); } });
	cat.addEventListener('focusout', () => { if (sent) return; hot = ''; glow(); });

	/* The lens: the slices swell around the pointer and thin out away from it. Each row fills its width at all times and the slice pointed at never leaves the pointer. */
	const lens = [] as { d: number; p: number }[];
	let aimRow = -1, aimP = 0, frame = 0, last = 0;
	const bulge = (t: number, p: number, d: number) => { const g = (u: number) => ((d + 1) * u) / (d * u + 1); return t >= p ? p + (1 - p) * g((t - p) / (1 - p || 1)) : p - p * g((p - t) / p); };
	const shape = () => { const per = Number(getComputedStyle(shelf).getPropertyValue('--per')), r = Math.ceil(plates.length / per); while (lens.length < r) lens.push({ d: 0, p: 0.5 }); lens.length = r; return { per, r, w: shelf.clientWidth }; };
	const lay = () => {
		const { per, r, w } = shape();
		for (let y = 0; y < r; y++) {
			const row = plates.slice(y * per, (y + 1) * per), { d, p } = lens[y];
			let x = 0;
			row.forEach((li, i) => { const e = bulge((i + 1) / row.length, p, d) * w; li.style.left = `${(x - (i * w) / per).toFixed(2)}px`; li.style.setProperty('--wd', `${(e - x).toFixed(2)}px`); x = e; });
		}
	};
	const breathe = (now: number) => {
		const dt = Math.min(50, now - last); last = now;
		let moving = false;
		lens.forEach((l, y) => {
			const to = y === aimRow ? 4 : 0;
			if (y === aimRow) l.p = l.d < 0.05 ? aimP : l.p + (aimP - l.p) * (1 - Math.exp(-dt / 65));
			l.d += (to - l.d) * (1 - Math.exp(-dt / 170));
			if (Math.abs(to - l.d) < 0.01) l.d = to; else moving = true;
			if (y === aimRow && Math.abs(aimP - l.p) > 0.0005) moving = true;
		});
		lay();
		frame = moving ? requestAnimationFrame(breathe) : 0;
	};
	const swell = (row: number, p: number) => { aimRow = row; aimP = p; if (calm.matches) return; if (!frame) { last = performance.now(); frame = requestAnimationFrame(breathe); } };
	/** Which book is at this point of the shelf. */
	const at = (e: MouseEvent) => {
		const { per, r } = shape(), b = shelf.getBoundingClientRect(), un = (v: number) => Math.max(0, Math.min(0.9999, v));
		const y = Math.floor(un((e.clientY - b.top) / b.height) * r), p = un((e.clientX - b.left) / b.width), m = Math.min(per, plates.length - y * per);
		return { y, p, k: plates[y * per + Math.floor(p * m)].dataset.key! };
	};

	/** Whether the summary has taken the shelf's place. */
	const away = () => cat.classList.contains('away');
	let hush = 0; // until then the shelf is still fading, and is not to be changed
	/** Where the window leaves room under the shelf, the summary begins there. */
	const begin = (src: Element) => {
		$('.cap-s', cap)?.remove();
		const s = $('.sp', src), room = stand.getBoundingClientRect().bottom - cap.getBoundingClientRect().bottom - 30;
		if (!s) return;
		const p = document.createElement('p'); p.className = 'cap-s'; p.innerHTML = s.innerHTML; cap.append(p);
		const n = Math.floor((room - parseFloat(getComputedStyle(p).marginTop)) / parseFloat(getComputedStyle(p).lineHeight));
		if (n < 2) p.remove(); else p.style.setProperty('-webkit-line-clamp', String(n));
	};
	/* A citation of the CV or the title page says what it refers to, so that no one has to leave a book to find out. Shown on pointing or focus; a finger's first tap shows it, with the way there. */
	const gloss = document.createElement('div');
	gloss.className = 'gloss'; gloss.hidden = true;
	let glossed: HTMLElement | null = null, glossing = 0;
	const source = (c: Element | null | undefined) => (c ? $(`[data-gloss="${(c as HTMLElement).dataset.ref}"]`) : null);
	const glossable = (e: Element) => { const c = e.closest<HTMLElement>('.cite'); return source(c) ? c : null; };
	$$('.scholia .cite').forEach((c) => { const s = source(c); if (s) c.setAttribute('aria-describedby', s.id); });
	const unglose = () => { clearTimeout(glossing); glossed = null; gloss.hidden = true; };
	const seat = () => {
		if (!glossed) return;
		gloss.style.left = '0'; // measured where the window's edge cannot narrow it
		const r = glossed.getBoundingClientRect(), w = gloss.offsetWidth, h = gloss.offsetHeight, W = document.documentElement.clientWidth;
		if (!glossed.isConnected || r.bottom < 0 || r.top > innerHeight) { unglose(); return; }
		const x = Math.max(16, Math.min(r.left - 16, W - w - 16));
		// below the citation, unless it would run out of the window or lie over the next one
		const hides = $$('.cite', glossed.parentElement!).some((c) => { const b = c.getBoundingClientRect(); return c !== glossed && b.top > r.top + 4 && b.top < r.bottom + 6 + h && b.right > x && b.left < x + w; });
		const up = (hides || r.bottom + 6 + h > innerHeight - 8) && r.top - 6 - h > 8;
		gloss.classList.toggle('up', up);
		gloss.style.left = `${x}px`; gloss.style.top = `${up ? r.top - 6 - h : r.bottom + 6}px`;
		gloss.style.setProperty('--x', `${r.left + r.width / 2 - x}px`);
	};
	const glose = (c: HTMLElement, held = false) => {
		clearTimeout(glossing);
		if (!c.isConnected) return;
		glossed = c; gloss.innerHTML = source(c)!.innerHTML; gloss.classList.toggle('held', held);
		gloss.hidden = true; (dlg.open ? dlg : cat).append(gloss); gloss.hidden = false; seat();
	};
	const consult = (e: PointerEvent) => {
		if (e.pointerType !== 'mouse' || idle(e)) return;
		const t = e.target as Element, c = glossable(t);
		clearTimeout(glossing);
		if (gloss.contains(t) || (c && c === glossed)) return;
		if (c) glossing = window.setTimeout(() => glose(c), glossed ? 60 : 140);
		else if (glossed) glossing = window.setTimeout(unglose, 180);
	};
	for (const b of [cat, dlg]) {
		b.addEventListener('pointerover', consult);
		b.addEventListener('pointerleave', () => { clearTimeout(glossing); if (glossed && !gloss.classList.contains('held')) glossing = window.setTimeout(unglose, 180); });
		b.addEventListener('focusin', (e) => { const t = e.target as Element, c = t.matches(':focus-visible') ? glossable(t) : null; if (c) glose(c); });
		b.addEventListener('focusout', (e) => { if (glossed && e.target === glossed && !gloss.classList.contains('held')) unglose(); });
	}
	document.addEventListener('scroll', seat, { capture: true, passive: true });
	addEventListener('resize', seat);
	addEventListener('pagehide', unglose);
	document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && glossed) { e.preventDefault(); e.stopImmediatePropagation(); unglose(); } }, { capture: true });
	document.addEventListener('click', (e) => {
		const t = e.target as Element, c = glossable(t);
		if (c && ['touch', 'pen'].includes((e as PointerEvent).pointerType) && c !== glossed) { e.preventDefault(); e.stopPropagation(); glose(c, true); }
		else if (glossed && !gloss.contains(t) && !c) unglose();
	}, { capture: true });
	/** `ref`: a book pointed at by way of a citation. It is marked in the list, and the stage stays as it is. */
	type Pick = { type: 'tag' | 'book'; v: string; ref?: boolean };
	const name = (p: Pick) => p.type + p.v + (p.ref ? '?' : '');
	/* A book reached through a citation counts as pointed at until something else is. `parked` is where the pointer was then: what turns up under it does not count until it moves. */
	let sent: Pick | null = null, parked: { x: number; y: number } | null = null;
	const idle = (e: MouseEvent) => { if (parked && (e.clientX !== parked.x || e.clientY !== parked.y)) parked = null; return !!parked; };
	const members = (p: Pick) => plates.filter((li) => (p.type === 'tag' ? li.dataset.tags!.split(' ').includes(p.v) : li.dataset.key === p.v));
	const first: Pick = { type: 'book', v: $('.stage a')!.dataset.open! };
	let shown = first, told = '', telling = 0, turning = 0, free = 0, dwell = 0;
	const write = (p: Pick) => {
		if (cap.contains(glossed)) unglose();
		if (p.type === 'tag') {
			const n = members(p).length;
			cap.innerHTML = `<p class="cap-t">${tags.find((x) => x.dataset.tag === p.v)!.innerHTML}</p><p class="cap-a">${n} ${n === 1 ? 'book' : 'books'}</p>`;
			return;
		}
		const src = $(`[data-schol="${p.v}"]`)!, c = $('.sc', src)!.cloneNode(true) as HTMLElement;
		$('span', c)!.remove();
		cap.innerHTML = `<p class="cap-t"><i>${p.v}</i> ${$('h3', src)!.innerHTML}</p><p class="cap-a">${$('.sa', src)!.innerHTML}</p><p class="cap-c">${c.innerHTML}</p>`;
		begin(src);
	};
	const tell = (p: Pick) => {
		if (told === name(p)) return;
		const now = !told || calm.matches || away();
		told = name(p); clearTimeout(telling);
		if (now) { write(p); return; }
		cap.classList.add('off');
		telling = window.setTimeout(() => { write(p); cap.classList.remove('off'); }, 240);
	};
	/** Draws a new face across the stage, from the shelf's side, over the one that is there. */
	const turn = (p: Pick) => {
		clearTimeout(turning);
		if (name(p) === name(shown)) { tell(p); return; }
		const wait = (away() ? hush : free) - performance.now();
		if (wait > 0) { turning = window.setTimeout(() => turn(p), wait); return; }
		const still = calm.matches || away(), books = members(p);
		free = performance.now() + (still ? 0 : DRAW * 0.6);
		shown = p; tell(p); dull();
		if (p.type === 'book') try { sessionStorage.setItem('reading', p.v); } catch { /* storage may be off */ }
		plates.forEach((li) => li.classList.toggle('out', books.includes(li)));
		const f = document.createElement('div'); f.className = still ? 'face' : 'face new'; f.style.setProperty('--k', String(books.length));
		const roll = document.createElement('div'); roll.className = 'roll'; f.append(roll);
		books.forEach((li) => { const a = $('a', li)!.cloneNode(false) as HTMLElement, im = new Image(), k = li.dataset.key!, pr = prints.get(k); a.className = 'cut'; im.src = $<HTMLImageElement>('img', li)!.src; im.alt = ''; a.append(im); if (pr) ink(a, pr, true); roll.append(a); });
		stage.append(f);
		if (hot) { clearTimeout(warming); if (still) glow(); else warming = window.setTimeout(glow, DRAW * 0.4); }
		clearTimeout(dwell);
		// Only what is covered is taken away. The new face itself is left exactly as it is: changing it here let the old cover flash through for a frame.
		window.setTimeout(() => { while (f.parentNode && f.previousSibling) f.previousSibling.remove(); }, still ? 0 : DRAW + 60);
		if (books.length === 1) dwell = window.setTimeout(() => enlarge(f), (still ? 0 : DRAW) + 250);
	};
	/** The small file is enough for a slice; a cover that stays on the stage gets the large one. */
	const enlarge = async (f: Element) => {
		const a = $<HTMLAnchorElement>('a', f), im = a && $<HTMLImageElement>('img', a), big = new Image();
		if (!a || !im || im.clientWidth * devicePixelRatio <= im.naturalWidth) return;
		big.src = a.dataset.full!;
		try { await big.decode(); } catch { return; }
		if (!f.isConnected || f !== stage.lastChild) return;
		// the sharp printing goes over the soft one, in the same tones, and the soft one leaves once it is hidden
		const soft = $('canvas', a), sharp = print(big, prints.get(a.dataset.open!)).canvas;
		a.append(sharp); a.classList.add('inked');
		window.setTimeout(() => { soft?.remove(); im.src = big.src; }, 120);
	};
	/** A red thread is drawn over the plain one, from what is pointed at to what it is tied to. */
	const tie = (el: SVGPathElement, back: boolean) => {
		const plain = el.cloneNode() as SVGPathElement; plain.removeAttribute('class'); el.before(plain);
		trace(el, { duration: 460, easing: 'cubic-bezier(.35,0,.2,1)' }, back).finished.then(() => plain.remove(), () => plain.remove());
	};
	/** `staged`: a book pointed at on the stage is already there, so only its words change. */
	const pick = (p: Pick | null, staged = false, quiet = false) => {
		clearTimeout(rest); wish = p ? name(p) : '';
		if (p && !p.ref && p.v !== sent?.v) sent = null;
		near(null);
		cat.classList.toggle('picking', !quiet && !!p && !(held?.type === 'book' && p.v === held.v));
		const okBook = (li: HTMLElement) => !!p && (p.type === 'book' ? li.dataset.key === p.v : li.dataset.tags!.split(' ').includes(p.v));
		rows.forEach((li) => { li.classList.toggle('on', okBook(li)); li.classList.toggle('me', p?.type === 'book' && li.dataset.key === p.v); });
		if (p?.ref) clearTimeout(turning); else if (p && !staged) turn(p); else { clearTimeout(turning); tell(p ?? shown); }
		const mine = p?.type === 'book' ? rows.find((r) => r.dataset.key === p.v)!.dataset.tags!.split(' ') : p ? [p.v] : [];
		tags.forEach((t) => { t.parentElement!.classList.toggle('on', mine.includes(t.dataset.tag!)); t.setAttribute('aria-pressed', String(held?.type === 'tag' && held.v === t.dataset.tag)); });
		paths.forEach((q) => { const r = !!p && (p.type === 'book' ? q.k === p.v : q.tag === p.v); const fresh = r && !q.el.classList.contains('r'); q.el.classList.toggle('r', r); if (fresh) { svg.append(q.el); if (!calm.matches) tie(q.el, p!.type === 'book'); } });
	};
	/* Coming to rest. The title pointed at answers at once; everything larger waits until the pointer has stopped or nearly stopped, so crossing the page disturbs nothing. */
	let rest = 0, wish = '', pace = 0, moved = 0, mx = 0, my = 0;
	const near = (k: string | null) => rows.forEach((li) => li.classList.toggle('near', li.dataset.key === k));
	cat.addEventListener('pointermove', (e) => { const dt = Math.max(1, e.timeStamp - moved); pace += (Math.hypot(e.clientX - mx, e.clientY - my) / dt - pace) * Math.min(1, dt / 60); moved = e.timeStamp; mx = e.clientX; my = e.clientY; }, { capture: true });
	const aim = (p: Pick | null, staged = false, quiet = false) => {
		const n = p ? name(p) : '';
		if (n === wish) return;
		wish = n; near(p?.type === 'book' ? p.v : null); clearTimeout(rest);
		const land = () => { if (performance.now() - moved < 80 && pace > 0.25) rest = window.setTimeout(land, 60); else pick(p, staged, quiet); };
		rest = window.setTimeout(land, p ? 200 : 320);
	};
	const read = (e: Element | null): Pick | null => { const c = e?.closest<HTMLElement>('.cite'); if (c) return rows.some((li) => li.dataset.key === c.dataset.ref) ? { type: 'book', v: c.dataset.ref!, ref: true } : null; const t = e?.closest<HTMLElement>('.subjects button'); if (t) return { type: 'tag' as const, v: t.dataset.tag! }; const b = e?.closest<HTMLElement>('[data-open]'); return b ? { type: 'book' as const, v: b.dataset.open! } : null; };
	const point = (e: PointerEvent) => {
		const t = e.target as Element;
		if (e.pointerType !== 'mouse' || idle(e) || shelf.contains(t)) return;
		hot = title(e) || (sent?.v ?? '');
		if (!stage.contains(t)) glow();
		aim(read(t) ?? held ?? sent, !!t.closest('.stage a'));
	};
	cat.addEventListener('pointerover', point);
	cat.addEventListener('pointermove', (e) => { if (parked && !idle(e)) { point(e); consult(e); } });
	cat.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !idle(e)) { sent = null; aim(held); } });
	// The pointer, or a finger, browses the shelf; lifting the finger brings out the book it was on.
	const browse = (e: PointerEvent) => { const { y, p, k } = at(e); swell(y, p); aim({ type: 'book', v: k }, false, e.pointerType !== 'mouse'); if (e.pointerType === 'mouse' && hot !== k) { hot = k; glow(); } };
	shelf.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') browse(e); });
	shelf.addEventListener('pointermove', browse);
	shelf.addEventListener('pointerleave', () => swell(-1, 0));
	shelf.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') { pick({ type: 'book', v: at(e).k }, false, true); swell(-1, 0); } });
	shelf.addEventListener('pointercancel', () => { aim(held); swell(-1, 0); });
	cat.addEventListener('focusin', (e) => { if ((e.target as Element).matches(':focus-visible')) pick(read(e.target as Element) ?? held ?? sent); });
	/* The cover travels between its place among the covers and its place in the summary. */
	const FLY = 760, ease = 'cubic-bezier(0.6, 0, 0.2, 1)';
	type Spot = { x: number; y: number; w: number; h: number; win: number[]; whole: boolean; live: boolean };
	/** Where a cover stands now: its picture, and the part of it that can be seen. None if it is out of the window. */
	const spot = (a: Element | null | undefined): Spot | null => {
		if (!a || calm.matches) return null;
		const im = $('img', a)!.getBoundingClientRect(), on = stage.contains(a), all = stage.getBoundingClientRect();
		const seen = [a, ...(on ? [stage, a.closest('.face')!] : [shelf])].map((e) => e.getBoundingClientRect());
		const win = [Math.max(...seen.map((r) => r.left)), Math.max(...seen.map((r) => r.top)), Math.min(...seen.map((r) => r.right)), Math.min(...seen.map((r) => r.bottom))];
		if (win[2] - win[0] < 2 || win[3] <= 0 || win[1] >= innerHeight) return null;
		return { x: im.left + im.width / 2, y: im.top + im.height / 2, w: im.width, h: im.height, win, whole: on && win[2] - win[0] > all.width - 2, live: a.classList.contains('live') };
	};
	/** The plate in the summary, moved and cut so that it covers `s` exactly. */
	const over = (plate: Element, s: Spot) => {
		const b = plate.getBoundingClientRect(), z = Math.max(s.w / b.width, s.h / b.height), l = s.x - (b.width * z) / 2, t = s.y - (b.height * z) / 2;
		const cut = [s.win[1] - t, l + b.width * z - s.win[2], t + b.height * z - s.win[3], s.win[0] - l].map((v) => `${Math.max(0, v / z).toFixed(2)}px`);
		return { transform: `translate(${(s.x - b.left - b.width / 2).toFixed(2)}px, ${(s.y - b.top - b.height / 2).toFixed(2)}px) scale(${z.toFixed(4)})`, clipPath: `inset(${cut.join(' ')})` };
	};
	const home = { transform: 'none', clipPath: 'inset(0px 0px 0px 0px)' };
	let landing: (() => void) | null = null; // finishes a closing that is still on its way
	/** `to`: the book to leave on the stage, if it is not the one being closed. */
	const close = (to = '') => {
		sent = null; unglose();
		if (!held || held.type !== 'book') { held = null; pick(null); return; }
		const box = dlg.open ? dlg : open, plate = $('.plate', box), k = to || held.v, back = from || to ? $('a', rows.find((r) => r.dataset.key === k)!) : null;
		from = null;
		history.replaceState(null, '', location.pathname + location.search); // so that coming back does not open it again
		hush = 0; turn({ type: 'book', v: k }); // the stage has the book ready, out of sight
		held = null; cat.classList.remove('away'); if (!to) pick(null, false);
		const end = to ? null : spot($(`[data-open="${k}"]`, stage.lastElementChild!)), quick = !end || !plate || calm.matches;
		if (to && !calm.matches) plate?.animate({ opacity: [1, 0] }, { duration: 450, delay: 150, easing: 'ease', fill: 'forwards' });
		const done = () => {
			landing = null; stage.style.visibility = ''; glow();
			// the stage shows the same cover underneath before the traveling one goes
			requestAnimationFrame(() => requestAnimationFrame(() => { if (landing || held?.type === 'book') return; box.classList.remove('leaving'); if (dlg.open) { dlg.close(); back?.focus({ preventScroll: true }); } open.hidden = true; box.replaceChildren(); }));
		};
		landing = done;
		box.classList.add('leaving');
		if (box === open) back?.focus({ preventScroll: true });
		if (quick) { stage.style.visibility = ''; const f = done; window.setTimeout(() => { if (landing === f) f(); }, calm.matches ? 0 : to ? 600 : 280); return; }
		stage.style.visibility = 'hidden';
		if (!end.live) $('canvas', plate)?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FLY * 0.7, easing: 'ease', fill: 'forwards' });
		plate.animate([home, over(plate, end)], { duration: FLY, easing: ease, fill: 'forwards' }).finished.then(() => { if (landing === done) done(); }, () => {});
	};
	/** Brings a cited book to the stage, as if its title were being pointed at. */
	const shift = (k: string, e: MouseEvent) => {
		const p: Pick = { type: 'book', v: k }, touch = ['touch', 'pen'].includes((e as PointerEvent).pointerType), was = held?.type === 'book';
		e.preventDefault();
		if (e.detail && !touch) parked = { x: e.clientX, y: e.clientY };
		if (was) close(k); else held = null;
		sent = touch ? null : p; hot = touch ? '' : k;
		pick(p, false, touch);
		if (!was) $('a', rows.find((r) => r.dataset.key === k)!)!.focus({ preventScroll: true });
		const b = stage.getBoundingClientRect();
		if (!wide.matches && (b.top < 0 || b.bottom > innerHeight)) stand.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' });
	};
	const cited = (e: MouseEvent) => { const r = read(e.target as Element); if (!r?.ref) return false; if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) shift(r.v, e); return true; };
	dlg.addEventListener('click', cited);
	const show = (k: string, start?: Element | null) => {
		sent = parked = null; unglose();
		if (landing) { landing = null; for (const b of [open, dlg]) b.classList.remove('leaving'); stage.style.visibility = ''; }
		const next = held?.type === 'book', s = next ? null : spot(start);
		const src = $(`[data-schol="${k}"]`)!;
		const art = src.cloneNode(true) as HTMLElement; art.removeAttribute('id');
		const im = $<HTMLImageElement>('img', art)!, plate = document.createElement('span'), pr = prints.get(k);
		im.loading = 'eager'; im.decoding = 'sync'; plate.className = 'plate'; im.replaceWith(plate); plate.append(im);
		if (pr) { const c = document.createElement('canvas'); c.width = pr.canvas.width; c.height = pr.canvas.height; c.getContext('2d')!.drawImage(pr.canvas, 0, 0); plate.append(c); }
		const i = rows.findIndex((r) => r.dataset.key === k);
		const btn = (t: string, f: () => void) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'shut'; b.textContent = t; b.addEventListener('click', f); return b; };
		const kids = [btn(wide.matches ? 'All covers' : 'Close', () => close()), btn('Previous', () => show(rows[(i + rows.length - 1) % rows.length].dataset.key!)), btn('Next', () => show(rows[(i + 1) % rows.length].dataset.key!)), art];
		held = { type: 'book', v: k };
		const box = wide.matches ? open : dlg;
		box.classList.toggle('next', next); box.replaceChildren(...kids);
		if (!next) hush = performance.now() + (calm.matches ? 0 : 450);
		if (wide.matches) { open.hidden = false; cat.classList.add('away'); } else if (!dlg.open) dlg.showModal();
		box.scrollTop = 0;
		if (s) {
			if (s.whole) stage.style.visibility = 'hidden';
			plate.animate([over(plate, s), home], { duration: FLY, easing: ease });
			if (!s.live) $('canvas', plate)?.animate([{ opacity: 1 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], { duration: FLY, easing: 'linear' });
		} else if (!calm.matches) plate.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: 'ease' });
		$('h3', art)!.focus({ preventScroll: true });
		history.replaceState(null, '', '#' + src.id);
		pick(held);
	};
	dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
	dlg.addEventListener('close', () => { if (held?.type === 'book' && !wide.matches) { held = null; pick(null); } stage.style.visibility = ''; });
	document.addEventListener('keydown', (e) => {
		if (e.key === 'Escape' && !dlg.open) close();
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { const i = rows.findIndex((r) => r.contains(document.activeElement)); if (i >= 0) { e.preventDefault(); $('a', rows[Math.max(0, Math.min(rows.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))])!.focus(); } }
	});
	cat.addEventListener('click', (e) => {
		if (cited(e)) return;
		const el = e.target as Element, slice = !!el.closest('.plates'), r: Pick | null = slice && e.detail ? { type: 'book', v: at(e).k } : read(el);
		if (!r) return;
		if (slice && ['touch', 'pen'].includes((e as PointerEvent).pointerType)) { e.preventDefault(); return; }
		if (r.type === 'book') { e.preventDefault(); from = rows.find((x) => x.dataset.key === r.v)!.querySelector('a'); show(r.v, slice ? $(`[data-open="${r.v}"]`, shelf) : $(`[data-open="${r.v}"]`, stage.lastElementChild!) ?? $(`[data-open="${r.v}"]`, shelf)); }
		else { const to = held?.type === 'tag' && held.v === r.v ? null : r; if (held?.type === 'book') close(); held = to; pick(held); }
	});
	tell(shown); lay(); dwell = window.setTimeout(() => enlarge($('.face', stage)!), 600);
	Promise.all([landed, document.fonts.ready]).then(() => { draw(); const b = graph.find((n) => n.p === 'books' && n.u.endsWith(location.hash) && location.hash); if (b) show(b.k); });
	new ResizeObserver(() => { if (born >= 0) draw(); pick(held ?? sent); }).observe(cat);
	new ResizeObserver(() => { lay(); if (told === name(shown) && shown.type === 'book' && $('.cap-c', cap)) begin($(`[data-schol="${shown.v}"]`)!); }).observe(stand);
}

/* ---------- Q.E.D. ---------- */
/* The figure of the title page once more, cut into the last three letters as they come into view. */
const qed = $('.foot-qed');
if (qed) {
	const svg = document.createElementNS(NS, 'svg'), at = place(graph, 1000);
	svg.setAttribute('viewBox', '0 0 1000 1000'); svg.setAttribute('class', 'fig fig-cut');
	const arcs = graph.flatMap((n) => n.c.map((c) => { const el = document.createElementNS(NS, 'path'); el.setAttribute('class', 'arc'); el.setAttribute('vector-effect', 'non-scaling-stroke'); svg.append(el); return { el, x0: at.get(c)!, x1: at.get(n.k)! }; }));
	qed.append(svg);
	if (calm.matches) arcs.forEach((a) => a.el.setAttribute('d', sweep(a.x0, a.x1, 1)));
	else { const io = new IntersectionObserver((es) => { if (!es.some((e) => e.isIntersecting)) return; io.disconnect(); construct(arcs, 0.9, () => {}); }, { threshold: 0.55 }); io.observe(qed); }
}

/* ---------- Leaving ---------- */
document.addEventListener('click', (e) => {
	if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
	const a = (e.target as Element).closest<HTMLAnchorElement>('a[href]');
	if (!a || a.target || a.origin !== location.origin || a.pathname === location.pathname || !inside.has(a.pathname)) return;
	e.preventDefault();
	leave(a.href);
});

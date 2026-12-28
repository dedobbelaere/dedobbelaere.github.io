/* The name between pages. The browser would stretch two pictures of it over one another, which blurs and doubles the letters.
   Here each letter is drawn from its outline (letters.js), at its own place and size, in every frame: it leaves exactly where the old page had it and lands exactly where the new page has it.
   The names and titles at both ends are drawn from the same outlines, so that nothing changes when they land. The text itself stays in the page, for reading aloud, searching and copying.
   On phones, where the name stands on two lines, and where a browser cannot do this, one page simply fades into the other. */
(() => {
	const d = document.documentElement, KEY = 'ev-flight', LAST = 460, wide = matchMedia('(min-width:761px)'), dpr = () => devicePixelRatio || 1, snap = (v) => Math.round(v * dpr()) / dpr();
	const PLACES = { name: '.poster h1, .nm a', vitae: '.ways a:first-of-type, .cvtop h1' }, find = (k) => document.querySelector(PLACES[k]);
	const shapes = {}, shape = (k, c) => (shapes[k + c] ??= new Path2D(letters[k].glyphs[c]));
	const seen = (e) => { const r = e.getBoundingClientRect(); return r.bottom > 4 && r.top < innerHeight - 4; }, sizeOf = (e) => parseFloat(getComputedStyle(e).fontSize);
	const rgb = (e) => getComputedStyle(e).color.match(/[\d.]+/g).slice(0, 3).map(Number);

	/** Where every letter stands: its left edge, and its baseline on a whole pixel, where browsers put it. */
	const read = (k, e) => {
		const F = letters[k], size = sizeOf(e), rise = Math.round(F.ascent * size), w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), at = [];
		for (let t; (t = w.nextNode()); ) for (let i = 0; i < t.length; i++) {
			if (!F.glyphs[t.data[i]]) continue;
			const r = document.createRange(); r.setStart(t, i); r.setEnd(t, i + 1); const b = r.getBoundingClientRect(); at.push([t.data[i], b.left, snap(b.top + rise)]);
		}
		return { size, at, ink: rgb(e) };
	};

	/* ---- At rest ---- */
	const NS = 'http://www.w3.org/2000/svg';
	/** Every how many pixels of the page a pixel of the screen begins at the same place. With the screen at 125 % that is every fourth. */
	const grid = () => { const q = dpr(); return [...Array(20).keys()].find((v) => Math.abs((v + 1) * q - Math.round((v + 1) * q)) < .002) + 1 || 1; };
	const align = () => {
		const nav = document.querySelector('.top nav'); if (!nav) return;
		// The browser carries the links across as a picture, which stays sharp only if its edges fall between pixels. The links themselves do not move.
		nav.style.margin = nav.style.padding = ''; if (wide.matches) { const r = nav.getBoundingClientRect(), n = grid(), X = scrollX, Y = scrollY, low = (v) => v - Math.floor(v / n) * n, high = (v) => Math.ceil(v / n) * n - v, [t, a, b, l] = [low(r.top + Y), high(r.right + X), high(r.bottom + Y), low(r.left + X)].map((v) => v + Math.ceil(8 / n) * n); nav.style.padding = `${t}px ${a}px ${b}px ${l}px`; nav.style.margin = `${-t}px ${-a}px ${-b}px auto`; nav.style.overflow = 'clip'; } else nav.style.overflow = '';
	};
	const engrave = () => {
		align();
		if (!window.letters || !wide.matches) return;
		for (const k in PLACES) for (const e of document.querySelectorAll(PLACES[k])) {
			// The corners of the drawing stand where pixels of the page and of the screen meet, or the browser would shift or stretch it until they do.
			const box = e.getBoundingClientRect(), { size, at } = read(k, e), z = size / 1000, n = grid(), X = scrollX, Y = scrollY;
			const x = Math.floor((box.left + X) / n) * n - X, y = Math.floor((box.top + Y) / n) * n - Y, whole = (v) => Math.ceil(v / n) * n, svg = document.createElementNS(NS, 'svg');
			svg.setAttribute('aria-hidden', 'true'); svg.style.cssText = `left:${x - box.left}px;top:${y - box.top}px;width:${whole(box.width)}px;height:${whole(box.height)}px`;
			for (const [c, l, b] of at) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', letters[k].glyphs[c]); p.setAttribute('transform', `matrix(${z} 0 0 ${-z} ${l - x} ${b - y})`); svg.append(p); }
			e.querySelector(':scope>svg')?.remove(); e.append(svg); e.classList.add('drawn');
		}
	};
	addEventListener('DOMContentLoaded', () => document.fonts.ready.then(engrave)); let late = 0; addEventListener('resize', () => { cancelAnimationFrame(late); late = requestAnimationFrame(engrave); });

	/* ---- Leaving ---- */
	let end = () => {};
	// What is out of sight on either page has no journey to make: it goes and comes with its page.
	const FIXED = { name: '.poster h1, .nm', nav: '.top nav' }, moves = (test) => { for (const k in FIXED) { const e = document.querySelector(FIXED[k]); if (!e) continue; const v = test(k, e) ? '' : 'none'; e.style.viewTransitionName = v; if (k === 'nav') e.querySelectorAll('.hm, .here').forEach((p) => { p.style.viewTransitionName = v; }); } };
	addEventListener('pageswap', (e) => {
		end(); if (!e.viewTransition || !window.letters || !wide.matches) return; const out = {};
		for (const k in PLACES) { const el = find(k); if (el && seen(el) && (k === 'name' || el.style.viewTransitionName === k)) out[k] = read(k, el); }
		out.shown = []; moves((k, e) => seen(e) && out.shown.push(k)); try { sessionStorage.setItem(KEY, JSON.stringify(out)); } catch {}
	});

	/* ---- Arriving ---- */
	// The pens on the new page wait for this.
	let arrived = () => {}; if ('onpagereveal' in window) window.landed = new Promise((ok) => { arrived = ok; });
	const curve = (x1, y1, x2, y2) => { const f = (a, b, t) => ((1 - 3 * b + 3 * a) * t + 3 * b - 6 * a) * t * t + 3 * a * t; return (x) => { let lo = 0, hi = 1, t = x; for (let i = 0; i < 24; i++) { if (f(x1, x2, t) < x) lo = t; else hi = t; t = (lo + hi) / 2; } return f(y1, y2, t); }; }, ease = curve(.45, 0, .15, 1);
	addEventListener('pagereveal', (e) => {
		// Set on the way out; a page that comes back from memory still has it.
		document.querySelectorAll('.ways a').forEach((a) => { a.style.viewTransitionName = ''; });
		let was = {}; try { was = JSON.parse(sessionStorage.getItem(KEY)) ?? {}; sessionStorage.removeItem(KEY); } catch {}
		moves(() => true); if (!e.viewTransition) return arrived(); align(); const soon = (ms) => new Promise((ok) => setTimeout(ok, ms)); d.dataset.waiting = ''; Promise.race([document.fonts.ready, soon(160)]).then(() => { delete d.dataset.waiting; });
		if (was.shown) { moves((k, el) => was.shown.includes(k) && seen(el)); e.viewTransition.finished.then(() => moves(() => true)); } if (!window.letters || !wide.matches) return void e.viewTransition.finished.then(arrived);
		const flights = Object.keys(PLACES).flatMap((k) => { const el = find(k), from = was[k]; if (!el || !from?.at.length || !seen(el)) return []; const z = sizeOf(el); return Math.abs(z - from.size) < 1 || (k === 'vitae' && Math.min(z, from.size) < 72) ? [] : [{ k, el, from, host: el.closest('.nm') ?? el }]; });
		if (!flights.length) return void e.viewTransition.finished.then(arrived);

		const c = document.createElement('canvas'), g = c.getContext('2d'), q = dpr(), n = grid(), [W, H] = [d.clientWidth, innerHeight].map((v) => Math.ceil(v / n) * n); c.className = 'flight'; c.width = Math.round(W * q); c.height = Math.round(H * q); c.style.width = `${W}px`; c.style.height = `${H}px`;
		d.dataset.flying = flights.map((f) => f.k).join(' '); flights.forEach((f) => { f.host.style.viewTransitionName = 'none'; f.el.style.opacity = '0'; }); document.body.append(c);
		const draw = (p) => {
			g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
			for (const { k, from: a, to: b = a } of flights) {
				// The size changes by equal steps to the eye, and every letter keeps to a straight line.
				const t = ease(p), s = a.size * (b.size / a.size) ** t, u = b === a ? 0 : (s - a.size) / (b.size - a.size), mix = (m, n) => m + (n - m) * u, [, ax, ay] = a.at[0], [, bx, by] = b.at[0], z = s / 1000;
				g.fillStyle = `rgb(${a.ink.map((v, i) => Math.round(mix(v, b.ink[i]))).join()})`;
				a.at.forEach(([l, x, y], i) => { const [, m, n] = b.at[i], left = mix(ax, bx) + s * mix((x - ax) / a.size, (m - bx) / b.size), base = mix(ay, by) + s * mix((y - ay) / a.size, (n - by) / b.size); g.setTransform(z * q, 0, 0, -z * q, left * q, base * q); g.fill(shape(k, l)); });
			}
		};
		let over = false, id = 0; const finish = () => { if (over) return; over = true; cancelAnimationFrame(id); flights.forEach((f) => { f.el.style.opacity = ''; f.host.style.viewTransitionName = ''; }); c.remove(); delete d.dataset.flying; arrived(); }; end = finish;
		draw(0);
		// It sets off when the page has its letters, its first work is done and frames come evenly, but never waits long: the first page change of a visit costs the graphics card a tenth of a second, which would show as a halt just after the start.
		// Until then the fading waits too. After that a slow frame delays the name instead of making it jump.
		const fades = () => document.getAnimations().filter((a) => a.effect?.pseudoElement?.startsWith('::view-transition')), even = () => new Promise((ok) => { let was = 0, good = 0, n = 0; const look = (now) => { good = was && now - was < 25 ? good + 1 : 0; was = now; good > 1 || ++n > 14 ? ok() : requestAnimationFrame(look); }; requestAnimationFrame(look); });
		const set = Promise.race([Promise.all([document.fonts.ready, new Promise((ok) => { const look = () => ('ready' in d.dataset ? ok() : requestAnimationFrame(look)); look(); })]), soon(160)]);
		e.viewTransition.ready.then(() => { fades().forEach((a) => a.pause()); return Promise.all([set, even()]); }).then(() => {
			fades().forEach((a) => a.play()); if (over) return; flights.forEach((f) => { f.to = read(f.k, f.el); }); if (flights.some((f) => f.to.at.length !== f.from.at.length)) return finish();
			let p = 0, last = 0; const step = (now) => { p = Math.min(1, p + (last ? Math.min(now - last, 34) : 0) / LAST); last = now; draw(p); id = requestAnimationFrame(p < 1 ? step : finish); }; id = requestAnimationFrame(step);
		}, finish);
	});
})();

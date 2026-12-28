import { Stage, Sequence, Wire, settle, clamp, mix, calm, wide, on, travel, hand } from './stage';
import { GREAT, FULL } from './strokes';
import { lean, PACE, TONES } from './ink';
const all = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];

/** Redraws a cover in one ink: dark blue on pale, whatever its own colors were. */
const ink = (cov: HTMLElement, img: HTMLImageElement) => {
	const w = 320, h = Math.round(w * img.naturalHeight / img.naturalWidth), c = document.createElement('canvas'); c.width = w; c.height = h;
	const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, w, h);
	const im = g.getImageData(0, 0, w, h), d = im.data, L = new Uint8Array(w * h), hist = new Uint32Array(256);
	for (let i = 0; i < L.length; i++) { L[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11; hist[L[i]]++; }
	let lo = 0, hi = 255; for (let n = 0; n < L.length * .01; n += hist[lo++]); for (let n = 0; n < L.length * .01; n += hist[hi--]);
	const A = [11, 50, 88], M = [66, 143, 190], B = [221, 236, 244];
	for (let i = 0; i < L.length; i++) { const t = clamp((L[i] - lo) / Math.max(60, hi - lo)); for (let k = 0; k < 3; k++) d[i * 4 + k] = t < .5 ? mix(A[k], M[k], t * 2) : mix(M[k], B[k], t * 2 - 1); }
	g.putImageData(im, 0, 0); c.setAttribute('aria-hidden', 'true'); img.after(c); cov.classList.add('inked');
	return c;
};

const host = document.querySelector<HTMLElement>('[data-books]')!, wall = host.querySelector<HTMLElement>('.wall')!;
const s = new Stage(host), heading = s.add(host.querySelector('[data-great]')!, { ...GREAT, seed: 8 });
/** How much larger the chosen cover stands than the rest. */
const BIG = 1.62, GAP = 12;
const books = all('.cov', host).map((el, i) => {
	const img = el.querySelector('img')!, row = host.querySelector<HTMLElement>(`[data-row="${i}"]`)!;
	const b = { el, i, a: el.querySelector('a')!, img, row, title: s.add(row.querySelector('a')!, { ...FULL, seed: i * 3 + 2 }), x: 0, y: 0, w: 0, h: 0, foot: 0, dx: 0, dy: 0, lay: s.track(), lift: s.track(), big: s.track(), was: '', sheet: null as HTMLCanvasElement | null, paint: null as HTMLCanvasElement | null, k: 1 };
	const go = () => ink(el, img); if (img.complete && img.naturalWidth) setTimeout(go); else img.addEventListener('load', go, { once: true });
	return b;
});
type Book = typeof books[0];
const wire = new Wire(), lay = s.track(), lift = s.track(), seq = new Sequence();
let at = 0, chosen: number[] = [], ready = false;

/** The cover in its own colors, at the size it will have, waiting to be uncovered. */
const whole = (b: Book) => { const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = Math.round(b.w * b.k); c.height = Math.round(b.h * b.k); g.imageSmoothingQuality = 'high'; g.drawImage(b.img, 0, 0, c.width, c.height); return c; };
/** Uncovers it with the slanted edge of the pen, from the left. On phones the same edge lays the blue over it again; on wide screens, where the cover also draws back, the color fades. */
const uncover = (c: CanvasRenderingContext2D, b: Book) => {
	const W = b.paint!.width, H = b.paint!.height, v = b.lay.v, s = lean(b.h) * b.k * 1.4, x = (W + s) * v, y = wide.matches ? 0 : (W + s) * b.lift.v; c.save(); if (wide.matches) c.globalAlpha = 1 - clamp(b.lift.v / v); c.beginPath();
	c.moveTo(y, 0); c.lineTo(x, 0); c.lineTo(x - s, H); c.lineTo(y && y - s, H); c.clip(); c.drawImage(b.paint!, 0, 0); c.restore();
};
/** The book's own colors, mixed for its cover at the size it will have. */
const mixPaint = (b: Book) => {
	if (b.paint || !b.img.complete || !b.img.naturalWidth) return;
	const z = wide.matches ? BIG : 1; b.k = s.k * z; const p = b.paint = whole(b);
	const c = b.sheet = document.createElement('canvas'); c.width = p.width; c.height = p.height; c.className = 'paint-on'; c.setAttribute('aria-hidden', 'true');
	c.style.cssText = `width:${p.width / b.k}px;height:${p.height / b.k}px`; b.a.append(c); b.was = '';
};
const color = (b: Book, ms: number, delay: number, ease = hand) => { b.lift.go(0, 160); seq.at(Math.max(1, delay), () => { // A cover that comes late is colored only if it is still the one.
	const go = () => { if (!chosen.includes(b.i)) return; mixPaint(b); b.lay.go(1, ms, ease); }; if (b.img.complete) go(); else b.img.addEventListener('load', go, { once: true }); }); };
const blue = (b: Book) => { b.lay.go(b.lay.v, 0); if (b.lay.v > 0) b.lift.go(1, PACE.off); b.title.off(PACE.off); b.big.go(0, 200, travel, b.lay.v > 0 ? 60 : 0); };

const thread = () => Math.round(2.6 * s.k) / s.k;
const aim = (b: Book, back: boolean) => {
	const l = s.lines(b.row.querySelector('a')!)[0]; if (!l) return;
	// Down behind the cover, along the gap under its row, and in the margin to its line in the list; or the other way, from the list.
	const t = thread(), y = s.my(l.base + l.xh * .1, t), x = l.x - 3, mid = s.mx(x - 24, t), gap = s.my(b.foot + GAP / 2, t), X = s.mx(b.x + b.w / 2 + b.dx, t), p = [{ x: X, y: gap - 40 }, { x: X, y: gap }, { x: mid, y: gap }, { x: mid, y }, { x, y }];
	wire.set(back ? p.reverse() : p);
};
const choose = (i: number, from: 'wall' | 'list' = 'wall') => {
	if (chosen[0] === i && chosen.length === 1) return;
	const b = books[i]; at = i; chosen = [i]; seq.clear(); let wait = 0;
	books.forEach((o) => { o.row.classList.toggle('on', o === b); if (o !== b && (o.lay.v > 0 || o.big.to > 0)) { blue(o); wait = 30; } else if (o !== b) o.title.off(PACE.off); });
	if (lay.v > 0) { lay.go(lay.v, 0); lift.go(1, 120, on); }
	const line = (t: number, back: boolean) => seq.at(wait + t, () => { lay.set(0); lift.set(0); aim(b, back); lay.go(1, 210, on); });
	// Chosen on the wall: the cover comes forward, its color is brushed on, the line runs on to its title. Chosen in the list: from the title to the cover.
	if (from === 'wall') { b.big.go(1, 220, travel, wait); color(b, PACE.cover, wait + 90); line(90 + PACE.cover * .6, false); b.title.on(PACE.claim, wait + 230 + PACE.cover * .6); }
	else { b.title.on(PACE.claim, wait); line(PACE.claim * .5, true); b.big.go(1, 220, travel, wait + 60); color(b, PACE.cover, wait + PACE.claim * .5 + 100); }
};
/** Nothing pointed at: every cover blue, no title marked, no line. */
const clear = () => {
	if (!chosen.length) return;
	chosen = []; seq.clear(); books.forEach((o) => { o.row.classList.remove('on'); if (o.lay.v > 0 || o.big.to > 0) blue(o); else o.title.off(PACE.off); });
	if (lay.v > 0) { lay.go(lay.v, 0); lift.go(1, 160, on); } else lay.set(0);
};
/** The pointer or the keyboard has gone from a book: back to the one that has the focus, if there is one, or to none. */
const leave = () => {
	if (!wide.matches || dialog.open || host.querySelector('.cov:hover,[data-row]:hover')) return;
	const b = books.find((o) => o.a.matches(':focus-visible')); b ? choose(b.i) : clear();
};
/** Without a pointer, the row level with the eye is brushed over in one pass, and the row before it goes back to blue the same way. */
const PASS = { on: PACE.cover / 2, off: PACE.off * .85 }, before = (b: Book) => books.filter((o) => o.i < b.i && Math.abs(o.foot - b.foot) < 4).length;
const across = (row: Book[]) => {
	if (row.every((b) => chosen.includes(b.i)) && row.length === chosen.length) return;
	chosen = row.map((b) => b.i); at = chosen[0]; seq.clear(); let wait = 0;
	books.forEach((o) => { if (!row.includes(o) && o.lay.v > 0) { o.lay.go(o.lay.v, 0); o.lift.go(1, PASS.off, on, before(o) * PASS.off * .55); wait = 70; } });
	row.forEach((b, k) => color(b, PASS.on, wait + k * PASS.on * .55, on));
	// The colors of the rows next to it are mixed while nobody is waiting for them.
	const near = books.filter((b) => !b.paint && b.i >= row[0].i - row.length && b.i <= row[row.length - 1].i + row.length * 2), idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 60)), next = () => { const b = near.shift(); if (b && !wide.matches) { mixPaint(b); idle(next); } }; seq.at(500, () => idle(next));
};
s.layout = () => {
	const o = s.box(wall.getBoundingClientRect()), top = parseFloat(getComputedStyle(wall).paddingTop);
	books.forEach((b) => { b.el.style.transform = ''; b.was = ''; b.sheet?.remove(); b.sheet = b.paint = null; });
	books.forEach((b) => { const r = s.box(b.img.getBoundingClientRect()); b.x = r.x; b.y = r.y; b.w = r.w; b.h = r.h; });
	books.forEach((b) => {
		b.foot = Math.max(...books.filter((q) => Math.abs(q.y + q.h / 2 - b.y - b.h / 2) < 40).map((q) => q.y + q.h));
		// It grows about its middle, but not past the edges of the wall.
		const gx = b.w * (BIG - 1) / 2, gy = b.h * (BIG - 1) / 2, keep = (a: number, z: number, lo: number, hi: number) => a < lo ? lo - a : z > hi ? hi - z : 0;
		b.dx = keep(b.x - gx, b.x + b.w + gx, o.x, o.x + o.w); b.dy = keep(b.y - gy, b.y + b.h + gy, o.y + top, o.y + o.h);
	});
	books.forEach((b) => { if (b.lay.v > 0) mixPaint(b); if (!wide.matches) b.big.set(0); });
	if (wide.matches && chosen.length > 1) { seq.clear(); books.forEach((b) => { b.lay.set(0); b.lift.set(0); }); chosen = []; }
	else if (!wide.matches && ready && !chosen.length) level();
	if (!wide.matches || !chosen.length) { lay.set(0); lift.set(0); }
	else if (lay.v > 0) { aim(books[at], false); lay.set(1); lift.set(0); }
};
s.draw = (g) => {
	for (const b of books) {
		if (b.lift.v >= Math.max(.001, b.lay.v) && b.lift.to === 1) { b.lay.set(0); b.lift.set(0); }
		const key = `${b.lay.v.toFixed(4)} ${b.lift.v.toFixed(4)} ${b.big.v.toFixed(4)}`; if (key === b.was) continue; b.was = key;
		const v = +b.big.v.toFixed(4); b.el.style.transform = v ? `translate(${(b.dx * v).toFixed(2)}px,${(b.dy * v).toFixed(2)}px) scale(${mix(1, BIG, v).toFixed(4)})` : ''; b.el.style.zIndex = v ? (b.i === at ? '3' : '2') : '';
		if (b.sheet && b.paint) { const c = b.sheet.getContext('2d')!; c.clearRect(0, 0, b.sheet.width, b.sheet.height); if (b.lay.v > 0) uncover(c, b); }
	}
	if (wide.matches) wire.draw(g, lay.v, lift.v, thread(), TONES.sea.deep);
};
const level = () => {
	const top = host.getBoundingClientRect().top + scrollY, first = books[0].y, end = books[books.length - 1].y, y = mix(first, end, clamp(scrollY / Math.max(200, top + end - innerHeight * .5)));
	const near = books.reduce((a, b) => Math.abs(b.y - y) < Math.abs(a.y - y) ? b : a); across(books.filter((b) => Math.abs(b.foot - near.foot) < 4));
};
s.opening = () => { const go = () => { heading.on(PACE.great * .85, 60); seq.at(60 + PACE.great * .6, () => { ready = true; if (!chosen.length && !wide.matches) level(); }); }, l = (window as { landed?: Promise<unknown> }).landed; l ? l.then(go, go) : go(); };
settle(host, (t) => { if (!wide.matches) return null; const r = t.closest<HTMLElement>('[data-row]'); if (r) return `l${r.dataset.row}`; const c = t.closest('.cov'); return c ? `w${books.findIndex((b) => b.el === c)}` : null; }, (k) => choose(+k.slice(1), k[0] === 'l' ? 'list' : 'wall'), leave);
s.start();
let rest = 0; addEventListener('scroll', () => { if (wide.matches) return; clearTimeout(rest); rest = window.setTimeout(level, 130); }, { passive: true });

/* ---- One book, opened: the cover itself comes out of the wall, then the page is there to read ---- */
const dialog = document.querySelector<HTMLDialogElement>('dialog')!, slot = dialog.querySelector<HTMLElement>('[data-slot]')!, shelf = document.querySelector<HTMLElement>('.summaries')!, tools = dialog.querySelector<HTMLElement>('.bar')!;
let open = -1, closing = false;
const put = (i: number) => {
	if (open >= 0) shelf.append(slot.firstElementChild!);
	open = i; if (i < 0) return;
	const sum = document.getElementById(`s${books[i].el.id.slice(1)}`)!; slot.append(sum); dialog.setAttribute('aria-labelledby', sum.querySelector('h2')!.id); dialog.scrollTop = 0;
	// The covers on either side are fetched now, so that paging does not wait for them.
	for (const d of [1, -1]) { const m = document.querySelector<HTMLImageElement>(`#s${books[(i + d + books.length) % books.length].el.id.slice(1)} img`)!; m.loading = 'eager'; m.decode().catch(() => {}); }
};
/** The book that has been paged away from, over the new one until it has faded. */
let ghost: HTMLElement | null = null;
const shelve = () => { if (!ghost) return; const sum = ghost.firstElementChild as HTMLElement; sum.style.top = ''; shelf.append(sum); ghost.remove(); ghost = null; };
const EASE = 'cubic-bezier(.6,0,.25,1)', GROUND = '#fbfcfd';
const fade = (els: Element[], a: number, b: number, duration: number, delay = 0) => els.map((e) => e.animate([{ opacity: a }, { opacity: b }], { duration, delay, fill: 'both', easing: 'ease-out' }));
/** The cover's way between the wall and the page, at either end of it. */
const flight = (i: number, back: boolean) => {
	const img = slot.querySelector('img')!, from = books[i].img.getBoundingClientRect(), to = img.getBoundingClientRect(), d = back ? 340 : 460; img.style.transformOrigin = '0 0'; dialog.style.overflow = 'visible';
	const far = `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${from.width / to.width})`, run = [img.animate([{ transform: far }, { transform: 'none' }], { duration: d, easing: EASE, direction: back ? 'reverse' : 'normal', fill: 'both' }), dialog.animate([{ backgroundColor: 'transparent' }, { backgroundColor: GROUND }], { duration: d * .55, delay: back ? 0 : d * .3, direction: back ? 'reverse' : 'normal', fill: 'both' })];
	try { run.push(dialog.animate([{ opacity: 0 }, { opacity: .92 }], { duration: d * .6, delay: back ? d * .3 : 0, direction: back ? 'reverse' : 'normal', fill: 'both', pseudoElement: '::backdrop' })); } catch { /* The backdrop is then simply there. */ }
	return run;
};
let runs: Animation[] = [];
let opening = false;
/** While a cover is under way its place on the wall is empty; its caption stays. */
const away = (b: Book, gone: boolean) => b.el.classList.toggle('away', gone);
const stop = () => { runs.forEach((r) => r.cancel()); runs = []; shelve(); opening = false; dialog.style.overflow = ''; slot.querySelectorAll('.veil').forEach((e) => e.remove()); books.forEach((b) => away(b, false)); };
/** Previous and Next: one cover dissolves into the other, and the old text is all but gone before the new one comes, so that two texts are never read through each other. */
const turn = (d: number) => {
	if (closing) return;
	const old = slot.firstElementChild!, parts = [...old.querySelectorAll('img:not(.veil),.tx')], seen = parts.map((e) => +getComputedStyle(e).opacity), y = dialog.scrollTop, i = (open + d + books.length) % books.length;
	stop(); put(i); if (wide.matches) choose(i); if (calm.matches) return;
	ghost = document.createElement('div'); ghost.className = 'ghost'; ghost.inert = true; ghost.append(old); slot.append(ghost);
	ghost.style.height = `${dialog.clientHeight - tools.offsetHeight}px`; (old as HTMLElement).style.top = `${-y}px`;
	const [cover, text] = parts, fresh = slot.firstElementChild!, out = fade([cover], seen[0], 0, 300);
	out[0].onfinish = shelve; runs = [...out, ...fade([text], seen[1], 0, 130), ...fade([fresh.querySelector('img')!], 0, 1, 220), ...fade([fresh.querySelector('.tx')!], 0, 1, 260, 100)];
};
/** A cover that sets out blue is wiped into its colors on the way: over the picture lies a blue one, drawn off with the slanted edge. */
const veil = (b: Book, way: Animation) => {
	const ink = b.el.querySelector<HTMLCanvasElement>('canvas:not(.paint-on)'), img = slot.querySelector('img')!; if (!ink || b.lay.v > .5) return [];
	const c = document.createElement('canvas'), o = img.parentElement!.getBoundingClientRect(); c.width = ink.width; c.height = ink.height; c.getContext('2d')!.drawImage(ink, 0, 0); c.className = 'veil'; c.setAttribute('aria-hidden', 'true');
	const t = way.currentTime; way.currentTime = 1e6; const to = img.getBoundingClientRect(); way.currentTime = t;
	c.style.cssText = `left:${to.left - o.left}px;top:${to.top - o.top}px;width:${to.width}px;height:${to.height}px`; img.after(c);
	return [c.animate((way.effect as KeyframeEffect).getKeyframes().map((k) => ({ transform: k.transform as string })), { duration: 460, easing: EASE, fill: 'both' }), c.animate([{ clipPath: 'polygon(0 0,122% 0,122% 100%,-22% 100%)' }, { clipPath: 'polygon(122% 0,122% 0,122% 100%,100% 100%)' }], { duration: 230, delay: 40, easing: 'ease-out', fill: 'both' })];
};
const show = (i: number) => {
	stop(); const b = books[i], was = b.lay.v; put(i); if (wide.matches) choose(i); dialog.showModal(); if (calm.matches) return;
	const way = flight(i, false); runs = [...way, ...(was > .5 ? [] : veil(b, way[0])), ...fade([slot.querySelector('.tx')!, tools], 0, 1, 200, 380)]; away(b, true); opening = true;
	runs[0].onfinish = () => { dialog.style.overflow = ''; }; runs[runs.length - 1].onfinish = () => { opening = false; };
};
const shut = () => {
	if (closing || open < 0) return; if (calm.matches) { dialog.close(); return; }
	closing = true; const i = open, b = books[i], text = slot.querySelector('.tx')!, img = slot.querySelector('img')!;
	// The place on the wall is filled before the page is taken away, or it would be empty for a moment.
	const land = (blue: boolean) => { away(b, false); if (blue && !chosen.includes(i)) b.lift.go(1, PASS.off, on); dialog.close(); };
	// Still opening: the same way back, from wherever it is.
	if (opening) { opening = false; dialog.style.overflow = 'visible'; runs.forEach((r) => { r.onfinish = null; r.reverse(); }); runs[0].onfinish = () => land(false); return; }
	const from = [text, tools, img].map((e) => +getComputedStyle(e).opacity); stop(); dialog.scrollTop = 0;
	// After paging, the book may hang where the wall is not on the screen: it is brought there while the page still covers it.
	const r = b.img.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) scrollTo({ top: scrollY + r.top + r.height / 2 - innerHeight / 2, behavior: 'instant' });
	const pale = !wide.matches && !chosen.includes(i); if (pale) { mixPaint(b); b.lift.set(0); b.lay.set(1); s.wake(); }
	const back = flight(i, true); runs = [...back, ...fade([text], from[0], 0, 140), ...fade([tools], from[1], 0, 140), ...fade([img], from[2], 1, 140)]; away(b, true); back[0].onfinish = () => land(pale);
};
books.forEach((b) => {
	b.row.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); show(b.i); });
	b.a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); show(b.i); });
	b.a.addEventListener('focus', () => { if (wide.matches && b.a.matches(':focus-visible')) choose(b.i); });
	b.a.addEventListener('blur', () => setTimeout(leave));
	b.a.addEventListener('keydown', (e) => {
		const n = books.filter((o) => Math.abs(o.foot - books[0].foot) < 4).length, d = ({ ArrowRight: 1, ArrowLeft: -1, ArrowDown: n, ArrowUp: -n } as Record<string, number>)[e.key]; if (!d) return;
		e.preventDefault(); books[clamp(b.i + d, 0, books.length - 1)].a.focus();
	});
});
// Outside is outside the frame, both when pressed and when let go: its own white, and a selection drawn past its edge, do not close it.
const outside = (e: MouseEvent) => { const r = dialog.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
let pressed = false; dialog.addEventListener('pointerdown', (e) => { pressed = outside(e); });
dialog.addEventListener('click', (e) => { const t = e.target as Element; if ((t === dialog && pressed && outside(e) && e.detail < 2) || t.closest('[data-close]')) shut(); else if (t.closest('[data-prev]')) turn(-1); else if (t.closest('[data-next]')) turn(1); });
dialog.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') turn(1); if (e.key === 'ArrowLeft') turn(-1); });
dialog.addEventListener('cancel', (e) => { e.preventDefault(); shut(); });
dialog.addEventListener('close', () => { const i = open; closing = false; stop(); put(-1); books[i]?.a.focus({ preventScroll: true }); setTimeout(leave, 120); });
/* The address of a book, as when its cover is opened in a new tab. */
const asked = books.findIndex((b) => `#s${b.el.id.slice(1)}` === location.hash);
if (asked >= 0) { history.replaceState(history.state, '', location.pathname + location.search); document.fonts.ready.then(() => books[asked].img.decode().catch(() => {})).then(() => { books[asked].el.scrollIntoView({ block: 'center', behavior: 'instant' }); show(asked); }); }

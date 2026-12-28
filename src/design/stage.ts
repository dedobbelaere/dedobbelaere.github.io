// The sheet the strokes are painted on, and time. One canvas lies behind the text of a section. It is drawn again only while
// a stroke is being laid or lifted; when the last one has arrived the loop ends, and no frame is drawn until the next choice.
import { Mark, clamp, lean, type Box, type Look } from './ink';
export { clamp, mix } from './ink';
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const wide = matchMedia('(min-width: 1080px)');
export interface P { x: number; y: number }
export interface Turn extends P { r?: number }

/** Ways of moving. `hand` is the pace of a brush, under way at once and slowing to its end, `on` continues a movement already under way, `travel` is for things that change place. */
export const hand = (t: number) => .6 * (.5 - .5 * Math.cos(Math.PI * t)) + .4 * t * (2 - t);
export const on = (t: number) => 1 - (1 - t) ** 2.4;
export const travel = (t: number) => t < .5 ? 4 * t ** 3 : 1 - 4 * (1 - t) ** 3;

/** A quantity between two rests. Sent somewhere else on its way, it goes there from where it is. */
export class Track {
	v: number; to: number; private from = 0; private t0 = 0; private ms = 0; private ease = hand;
	constructor(private stage: { wake(): void }, v = 0) { this.v = this.to = v; }
	go(to: number, ms: number, ease = hand, delay = 0) {
		if (to === this.to && (this.ms || this.v === to)) return;
		if (calm.matches || ms <= 0) { this.set(to); this.stage.wake(); return; }
		this.from = this.v; this.to = to; this.ms = ms * Math.max(.35, Math.min(1, Math.abs(to - this.v))); this.ease = ease; this.t0 = performance.now() + delay; this.stage.wake();
	}
	set(v: number) { this.v = this.to = v; this.ms = 0; }
	/** True while there is still something to come. */
	tick(now: number) {
		if (!this.ms) return false;
		const u = clamp((now - this.t0) / this.ms); if (u < 1) { if (now >= this.t0) this.v = this.from + (this.to - this.from) * this.ease(u); return true; }
		this.v = this.to; this.ms = 0; return true;
	}
}

/** Paint on one phrase: a stroke to each of its lines, laid one after another, and lifted from the end it was begun at. */
export class Paint {
	lay: Track; lift: Track; strokes: Mark[] = []; private lens: number[] = [];
	constructor(stage: Stage, public el: HTMLElement, public look: Look & { top: number; foot: number; past?: number }, laid = 0) { this.lay = new Track(stage, laid); this.lift = new Track(stage); this.stage = stage; }
	private stage: Stage; private boxes: (Box & { base: number; look: Look })[] = [];
	measure() {
		this.strokes = []; const { look, stage: s } = this;
		// The slanted tip starts a little before the first letter, and its foot ends where the line under the words does.
		this.boxes = s.lines(this.el).map((l) => { const o = .11 * l.xh, h = l.xh * (look.top + look.foot), t = lean(h); return { x: l.x - o - t / 2, y: l.base - l.xh * look.top, w: l.w + o + t * 1.5 + 1.5 + l.xh * (look.past ?? 0), h, base: l.base, look }; });
	}
	/** Where the stroke ends, on the line the words stand on. */
	get end() { const b = this.stage.lines(this.el).pop()!; return { x: b.x + b.w, y: b.base }; }
	on(ms: number, delay = 0) { this.lift.go(0, 160); this.lay.go(1, ms, hand, delay); }
	off(ms: number, delay = 0) { if (this.lay.v <= 0) this.lay.set(0); else { this.lay.go(this.lay.v, 0); this.lift.go(1, ms, hand, delay); } }
	tick(now: number) { const a = this.lay.tick(now), b = this.lift.tick(now); if (this.lift.v >= Math.max(.001, this.lay.v) && this.lift.to === 1) { this.lay.set(0); this.lift.set(0); } return a || b; }
	private make() { if (this.strokes.length || !this.boxes.length) return; this.strokes = this.boxes.map((b, i) => new Mark(b, this.stage.k, { ...b.look, seed: b.look.seed + i * 7 })); this.lens = this.boxes.map((b) => b.w); }
	/** Mixes the paint before it is wanted. */
	ready() { this.make(); }
	draw(g: CanvasRenderingContext2D) {
		if (this.lay.v <= 0) return; this.make();
		const all = this.lens.reduce((a, b) => a + b, 0); let at = 0;
		this.strokes.forEach((s, i) => { const l = this.lens[i], part = (v: number) => clamp((v * all - at) / l); s.draw(g, part(this.lay.v), this.lift.v); at += l; });
	}
}

/** A line that runs on from a stroke, or several that set out together and part: paths whose turns are quarter circles, shown from `lift` to `lay` of the longest. A turn may have a radius of its own. */
export class Wire {
	path = new Path2D(); len = 0;
	set(pts: Turn[], r = 12) { this.fork([pts], r); }
	fork(ways: Turn[][], r = 12) {
		const p = new Path2D(); this.len = 0;
		for (const pts of ways) {
			// Only the turns count: a point the line runs straight through would be taken for a corner.
			const q = pts.filter((a, i) => !i || Math.hypot(a.x - pts[i - 1].x, a.y - pts[i - 1].y) > .01).filter((b, i, l) => { const a = l[i - 1], c = l[i + 1]; return !a || !c || Math.abs((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x)) > .01; });
			const far = (i: number) => Math.hypot(q[i].x - q[i - 1].x, q[i].y - q[i - 1].y), end = q.length - 1; let len = 0;
			p.moveTo(q[0].x, q[0].y);
			// Two points at different heights: one sweep from level to level.
			if (end === 1 && Math.abs(q[0].y - q[1].y) > .01 && Math.abs(q[0].x - q[1].x) > .01) { const [a, b] = q, m = (a.x + b.x) / 2; p.bezierCurveTo(m, a.y, m, b.y, b.x, b.y); this.len = Math.max(this.len, far(1) * 1.08); continue; }
			for (let i = 1; i <= end; i++) {
				len += far(i); if (i === end) { p.lineTo(q[i].x, q[i].y); break; }
				// Two turns share the piece between them; the first and the last piece have one turn each.
				const k = Math.min(q[i].r ?? r, far(i) / (i > 1 ? 2 : 1), far(i + 1) / (i + 1 < end ? 2 : 1)); p.arcTo(q[i].x, q[i].y, q[i + 1].x, q[i + 1].y, k); len -= k * (2 - Math.PI / 2);
			}
			this.len = Math.max(this.len, len);
		}
		this.path = p;
	}
	draw(g: CanvasRenderingContext2D, lay: number, lift: number, width: number, color: string) {
		const a = this.len * lift, b = this.len * lay; if (b - a < .5) return;
		// Laid from end to end it is drawn whole; a length worked out by hand never cuts it short.
		g.save(); if (lay < 1 || lift > 0) { g.setLineDash([b - a, this.len * 2 + 99]); g.lineDashOffset = -a; } g.lineWidth = width; g.strokeStyle = color; g.stroke(this.path); g.restore();
	}
}

/** Every how many pixels of the page a pixel of the screen begins at the same place: with the screen at 125 %, every fourth. */
const grid = () => { const q = devicePixelRatio || 1; if (q > 2) return 1; for (let n = 1; n < 20; n++) if (Math.abs(n * q - Math.round(n * q)) < .002) return n; return 1; };
export interface Line { x: number; w: number; base: number; xh: number }
const BLEED = 36, probe = document.createElement('canvas').getContext('2d')!;
export class Stage {
	canvas = document.createElement('canvas'); g = this.canvas.getContext('2d')!; k = 1; w = 0; h = 0; private x = 0; private y = -BLEED;
	paints: Paint[] = []; tracks: Track[] = []; private asked = 0; private up = false;
	layout = () => {}; draw = (_g: CanvasRenderingContext2D) => {}; opening = () => {};
	constructor(public host: HTMLElement) { this.canvas.className = 'paint'; this.canvas.setAttribute('aria-hidden', 'true'); host.append(this.canvas); }
	track(v = 0) { const t = new Track(this, v); this.tracks.push(t); return t; }
	add(el: HTMLElement, look: Paint['look'], laid = 0) { const p = new Paint(this, el, look, laid); this.paints.push(p); return p; }
	/** A rectangle of the window in the coordinates of the sheet. */
	box(r: { left: number; top: number; width: number; height: number }) { const o = this.host.getBoundingClientRect(); return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height }; }
	/** The lines of an inline element: where each stands, and how tall its small letters are. The brush is measured by these. */
	lines(el: HTMLElement): Line[] {
		const s = getComputedStyle(el); probe.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
		const up = probe.measureText('x'), xh = up.actualBoundingBoxAscent || parseFloat(s.fontSize) * .46, asc = up.fontBoundingBoxAscent, out: Line[] = [];
		for (const r of el.getClientRects()) { if (r.width < 2) continue; const b = this.box(r), l = out[out.length - 1], base = b.y + asc; if (l && Math.abs(l.base - base) < 4) l.w = b.x + b.w - l.x; else out.push({ x: b.x, w: b.w, base, xh }); }
		return out;
	}
	/** The sheet lies on whole pixels of the page and of the screen, so that a line drawn along them is sharp and as thick everywhere. */
	private sheet() {
		const n = grid(), o = this.host.getBoundingClientRect(), l = o.left + scrollX, t = o.top + scrollY, c = this.canvas, w = Math.floor((o.right + scrollX) / n) * n - Math.floor(l / n) * n, h = Math.ceil((this.h + BLEED * 2) / n) * n;
		this.x = Math.floor(l / n) * n - l; this.y = Math.floor((t - BLEED) / n) * n - t;
		c.width = Math.round(w * this.k); c.height = Math.round(h * this.k); c.style.cssText = `left:${this.x}px;top:${this.y}px;width:${w}px;height:${h}px`;
	}
	/** The nearest whole pixel of the sheet, across and down; and the middle of a line `t` thick whose edges fall on whole pixels. */
	px = (v: number) => Math.round((v - this.x) * this.k) / this.k + this.x;
	py = (v: number) => Math.round((v - this.y) * this.k) / this.k + this.y;
	mx = (v: number, t: number) => this.px(v - t / 2) + t / 2;
	my = (v: number, t: number) => this.py(v - t / 2) + t / 2;
	private size() {
		const r = this.host.getBoundingClientRect(); this.w = r.width; this.h = r.height; this.k = Math.min(2, devicePixelRatio || 1);
		this.sheet();
		this.paints.forEach((p) => p.measure()); this.layout();
		// The layout may have changed the height of the section.
		const h = this.host.getBoundingClientRect().height; if (Math.abs(h - this.h) > .5) { this.h = h; this.sheet(); }
		this.frame();
	}
	private frame = () => {
		this.asked = 0; if (!this.up) return;
		const now = performance.now(), g = this.g; let busy = false;
		for (const p of this.paints) busy = p.tick(now) || busy;
		for (const t of this.tracks) busy = t.tick(now) || busy;
		g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.canvas.width, this.canvas.height); g.setTransform(this.k, 0, 0, this.k, -this.x * this.k, -this.y * this.k);
		for (const p of this.paints) p.draw(g);
		this.draw(g);
		if (busy) this.wake();
	};
	wake() { if (!this.asked && this.up) this.asked = requestAnimationFrame(this.frame); }
	async start() {
		// The type is waited for, but not for ever; if it comes later everything is measured again.
		let late = true; const type = document.fonts.ready.then(() => { late = false; }); await Promise.race([type, new Promise((r) => setTimeout(r, 2500))]); if (late) type.then(() => this.size());
		this.up = true; this.host.classList.add('wet'); this.size(); this.opening(); this.wake();
		let w = this.w, h = this.h; const again = () => { const r = this.host.getBoundingClientRect(); if (Math.abs(r.width - w) < 1 && Math.abs(r.height - this.h) < 1 && Math.abs(h - this.h) < 1 && this.k === Math.min(2, devicePixelRatio || 1)) return; w = r.width; h = this.h; this.size(); h = this.h; };
		new ResizeObserver(again).observe(this.host); addEventListener('resize', again); matchMedia('print').addEventListener?.('change', again);
	}
}

/** Passing is not choosing. Calls `choose` once the pointer has been slow on one thing for a moment; `find` says what it is on. */
export const settle = <T,>(host: HTMLElement, find: (t: Element) => T | null, choose: (t: T) => void, leave?: () => void, wait = 60) => {
	let on: T | null = null, timer = 0, owed = false, last = { x: 0, y: 0, t: 0 };
	const stop = () => { clearTimeout(timer); timer = 0; };
	// Owed until it has happened: out through a gap and off the page at once still counts as leaving.
	const quit = () => { if (!leave) return; owed = true; timer = window.setTimeout(() => { owed = false; leave(); }, wait * 1.6); };
	const move = (e: PointerEvent) => {
		if (e.pointerType === 'touch') return;
		const now = performance.now(), v = Math.hypot(e.clientX - last.x, e.clientY - last.y) / Math.max(1, now - last.t); last = { x: e.clientX, y: e.clientY, t: now };
		const t = find(e.target as Element);
		if (t !== on) { stop(); const was = on; on = t; if (t === null && (was !== null || owed)) quit(); }
		else if (v > .45 && t !== null) stop();
		if (t !== null && !timer) timer = window.setTimeout(() => { if (on === t) { owed = false; choose(t); } }, wait);
	};
	host.addEventListener('pointerover', move, { passive: true }); host.addEventListener('pointermove', move, { passive: true });
	host.addEventListener('pointerleave', (e) => { if (e.pointerType === 'touch') return; stop(); if (on !== null || owed) quit(); on = null; });
};

/** Steps that follow one another, until something else is chosen. */
export class Sequence {
	private ts: number[] = [];
	clear() { this.ts.forEach(clearTimeout); this.ts = []; }
	at(ms: number, f: () => void) { if (calm.matches || ms <= 0) f(); else this.ts.push(window.setTimeout(f, ms)); }
}

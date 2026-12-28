// The pen: one flat, even pass of a highlighter's chisel tip, a little darker where it was set down and where it stopped.
// There is a color for each part of the work; see `toneOf` in data.ts for which is which.
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export interface Box { x: number; y: number; w: number; h: number }
export interface Look { seed: number; tone?: Tone }
export type Tone = 'sea' | 'grass' | 'sand' | 'rose';

/** `fill` lies behind words, `deep` is for lines, `pool` is ink that has gathered. All are taken from Monet's Low Tide at Pourville: sea, meadow, sunlit water, cliff. style.css has the same four. */
export const TONES: Record<Tone, { fill: string; deep: string; pool: string }> = {
	sea: { fill: '#a3d3ea', deep: '#3a96c8', pool: '34,122,176' },
	grass: { fill: '#b4dcb9', deep: '#4f9e6c', pool: '48,130,84' },
	sand: { fill: '#f4dc92', deep: '#d09f2c', pool: '196,138,20' },
	rose: { fill: '#f7c3ab', deep: '#dc7f5c', pool: '208,98,62' },
};
export const toneOf = (t?: string): Tone => (t && t in TONES ? t as Tone : 'sea');

/** How long a pass takes, in ms: over a claim, a title, a cover, down a margin; and how fast the ink fades. */
export const PACE = { claim: 270, great: 520, cover: 320, down: 380, off: 130 };

const hash = (n: number) => { const s = Math.sin(n * 91.7 + 4.1) * 43758.5453; return s - Math.floor(s); };
const noise = (x: number) => { const i = Math.floor(x), f = x - i, t = f * f * (3 - 2 * f); return hash(i) + (hash(i + 1) - hash(i)) * t; };

/** The lean of the chisel tip, for a mark h high. */
export const lean = (h: number) => clamp(h * .18, 3, 13);

export class Mark {
	private c = document.createElement('canvas'); private s: number; private P = 2;
	constructor(private b: Box, private k: number, look: Look) {
		const { w, h } = b, s = this.s = lean(h), P = this.P, c = this.c, t = TONES[look.tone ?? 'sea'], seed = look.seed * 3.7;
		c.width = Math.ceil((w + P * 2) * k); c.height = Math.ceil((h + P * 2) * k); const g = c.getContext('2d')!; g.scale(k, k); g.translate(P, P);
		// The two long edges waver by less than a pixel, as a steady hand does along a line of type.
		const sway = Math.min(.9, .3 + h * .008), edge = (x: number, n: number) => (noise(x / 130 + seed + n) - .5) * 2 * sway, r = Math.min(2.2, h * .07);
		const outline = (a = 0, z = w) => { const p = new Path2D(), N = Math.max(2, Math.ceil((z - a) / 24)); for (let i = 0; i <= N; i++) { const x = a + s + (z - a - s) * i / N; p[i ? 'lineTo' : 'moveTo'](x - (i === N ? r : i ? 0 : -r), r + edge(x, 0)); } for (let i = N; i >= 0; i--) { const x = a + (z - a - s) * i / N; p.lineTo(x + (i === 0 ? r : i === N ? -r : 0), h - r + edge(x, 9)); } p.closePath(); return p; };
		const body = outline(); g.fillStyle = g.strokeStyle = t.fill; g.lineJoin = 'round'; g.lineWidth = r * 2; g.fill(body); g.stroke(body);
		g.globalCompositeOperation = 'source-atop';
		// Ink gathers where the pen lands and where it stops, and thinly along both edges.
		const len = clamp(h * .55, 8, 46), q = s / h, pool = (x: number, dir: number, v: number) => { const n = 1 + q * q, G = g.createLinearGradient(x, h / 2, x + dir * len / n, h / 2 + dir * len * q / n); G.addColorStop(0, `rgba(${t.pool},${v})`); G.addColorStop(.35, `rgba(${t.pool},${v * .42})`); G.addColorStop(1, `rgba(${t.pool},0)`); g.fillStyle = G; g.fillRect(-4, -4, w + 8, h + 8); };
		pool(s / 2, 1, .13); pool(w - s / 2, -1, .2);
		g.strokeStyle = `rgba(${t.pool},.13)`; g.lineWidth = Math.max(1, Math.min(2.4, h * .05)) * 2;
		for (const n of [0, 9]) { g.beginPath(); for (let x = -4; x <= w + 4; x += 24) g.lineTo(x, (n ? h : 0) + edge(x, n)); g.stroke(); }
	}
	draw(g: CanvasRenderingContext2D, lay: number, lift: number) {
		if (lay <= 0) return; const { b, s, P, c, k } = this, x = Math.round((b.x - P) * k) / k, y = Math.round((b.y - P) * k) / k, W = c.width / k, H = c.height / k;
		g.save(); g.globalAlpha *= clamp(1 - lift / lay); // a pen cannot be taken back; the ink fades
		if (lay < 1) { const X = x - s + (W + s) * lay; g.beginPath(); g.moveTo(x - s, y); g.lineTo(X + s, y); g.lineTo(X, y + H); g.lineTo(x - s, y + H); g.closePath(); g.clip(); }
		g.drawImage(c, x, y, W, H); g.restore();
	}
}

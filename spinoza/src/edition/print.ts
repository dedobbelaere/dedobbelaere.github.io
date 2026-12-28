/* Reprints a cover in the page's two inks: black becomes ink, white becomes paper.
   Each is leveled first (its darkest and lightest 2.5% trimmed, its middle tone brought near a common one),
   or a black cover would be a slab and a white one would vanish. Done once per cover, from the ordinary files, so new books need nothing. */
const rgb = (v: string) => { const h = getComputedStyle(document.documentElement).getPropertyValue(v).trim(); return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); };
export interface Print { canvas: HTMLCanvasElement; at: number; lut: Uint8ClampedArray }
/** `like`: an earlier print of the same cover, whose tones to keep. */
export function print(im: HTMLImageElement, like?: Print, max = 1000): Print {
	const w = Math.min(max, im.naturalWidth), h = Math.round((w * im.naturalHeight) / im.naturalWidth);
	const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
	const x = canvas.getContext('2d', { willReadFrequently: true })!;
	x.drawImage(im, 0, 0, w, h);
	const img = x.getImageData(0, 0, w, h), d = img.data, n = w * h, hist = new Uint32Array(256), g = new Uint8Array(n);
	for (let i = 0, j = 0; i < n; i++, j += 4) hist[(g[i] = (d[j] * 54 + d[j + 1] * 183 + d[j + 2] * 19) >> 8)]++;
	let lo = 0, hi = 255;
	for (let c = 0; lo < 255 && (c += hist[lo]) < n * 0.025; lo++);
	for (let c = 0; hi > 0 && (c += hist[hi]) < n * 0.025; hi--);
	if (hi - lo < 24) { lo = 0; hi = 255; }
	else if (lo < 40) lo += 8; // compression noise in a black cover stays black
	const lev = (v: number) => Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
	let mean = 0; for (let v = 0; v < 256; v++) mean += hist[v] * lev(v); mean /= n;
	const gamma = Math.max(0.55, Math.min(1.5, Math.log(0.52) / Math.log(Math.max(0.02, Math.min(0.98, mean)))));
	const ink = rgb('--ink'), paper = rgb('--blue');
	const lut = like?.lut ?? new Uint8ClampedArray(768);
	if (!like) for (let v = 0; v < 256; v++) { const t = lev(v) ** gamma; for (let k = 0; k < 3; k++) lut[v * 3 + k] = ink[k] + (paper[k] - ink[k]) * t; }
	for (let i = 0, j = 0; i < n; i++, j += 4) { const v = g[i] * 3; d[j] = lut[v]; d[j + 1] = lut[v + 1]; d[j + 2] = lut[v + 2]; d[j + 3] = 255; }
	x.putImageData(img, 0, 0);
	// the liveliest upright strip, away from the edges: what the book shows of itself while closed
	const strip = Math.max(4, Math.round(w * 0.03));
	let at = 0.5, best = -1;
	for (let s = Math.round(w * 0.12); s < w * 0.88; s += strip) {
		let sum = 0; const m = s + (strip >> 1);
		for (let r = 4; r < h; r += 4) sum += Math.abs(g[r * w + m] - g[(r - 4) * w + m]);
		if (sum > best) { best = sum; at = (m + 0.5) / w; }
	}
	return { canvas, at, lut };
}

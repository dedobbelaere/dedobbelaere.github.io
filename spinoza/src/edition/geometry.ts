// One construction, used at three scales: on the title page, in the thread margin and in the rail.
export interface Placed { k: string; at: number }
/** Position every node on a line of length `len`, leaving air between groups and more between pages. */
export function place(nodes: { k: string; g: string; p: string }[], len: number): Map<string, number> {
	const steps: number[] = [];
	let u = 0;
	nodes.forEach((n, i) => {
		// the argument itself gets the most room, the catalogue the least
		if (i) u += n.p !== nodes[i - 1].p ? 4 : (n.g !== nodes[i - 1].g ? 1.7 : 1) * (n.p === 'home' ? 1.7 : n.p === 'books' ? 0.65 : 1);
		steps.push(u);
	});
	return new Map(nodes.map((n, i) => [n.k, (steps[i] / u) * len]));
}
/** The part of a semicircle on the title-page rule that a compass has drawn by `t` (0 to 1), from `x0` to `x1`. */
export function sweep(x0: number, x1: number, t: number): string {
	const r = Math.abs(x1 - x0) / 2, s = Math.sign(x1 - x0), a = Math.PI * t;
	return `M${x0.toFixed(2)} 1000A${r.toFixed(2)} ${r.toFixed(2)} 0 0 ${s > 0 ? 1 : 0} ${((x0 + x1) / 2 - s * r * Math.cos(a)).toFixed(2)} ${(1000 - r * Math.sin(a)).toFixed(2)}`;
}
/** A thread leaves the baseline level, turns, runs, and arrives level. Short spans are true half-ellipses. dir -1 bulges left. */
export function thread(x: number, y1: number, y2: number, max: number, dir: 1 | -1, k = 480): string {
	const [a, b] = y1 < y2 ? [y1, y2] : [y2, y1];
	const d = b - a;
	const w = max * (d / (d + k)) + Math.min(max * 0.12, d * 0.2);
	const r = Math.min(d / 2, w * 1.25);
	const X = x + dir * Math.min(w, max);
	const c = 0.5523;
	const rx = Math.abs(X - x);
	const f = (n: number) => n.toFixed(1);
	return `M${f(x)} ${f(a)}C${f(x + dir * rx * c)} ${f(a)} ${f(X)} ${f(a + r * (1 - c))} ${f(X)} ${f(a + r)}V${f(b - r)}C${f(X)} ${f(b - r * (1 - c))} ${f(x + dir * rx * c)} ${f(b)} ${f(x)} ${f(b)}`;
}

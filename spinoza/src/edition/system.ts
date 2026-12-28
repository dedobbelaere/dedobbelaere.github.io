// The whole site as one deduction. Every item has a key (D1, A1, P7, S1, IV.2, B12) and may cite others.
// Citations are written inline as {KEY}; the graph is read back out of the text, so what is printed and what is drawn cannot disagree.
import { person, links, bioSentences, cvSections, skills, coursework, type Entry } from '../../../src/data/site';
import rawBooks from '../../../src/data/books.json';

const BASE = '/';

/** Straight to typographic quotes and dashes, outside of tags only. Wording is untouched. */
export function smart(html: string): string {
	return html
		.split(/(<[^>]+>)/)
		.map((part, i) =>
			i % 2
				? part
				: part
						.replace(/--/g, '—')
						.replace(/ - /g, ' – ')
						.replace(/(\d)-(\d)/g, '$1–$2')
						.replace(/(^|[\s(\[—“])'(?=[A-Za-z])/g, '$1‘')
						.replace(/'/g, '’')
						.replace(/(^|[\s(\[—‘])"/g, '$1“')
						.replace(/"/g, '”'),
		)
		.join('');
}
export const strip = (html: string) => html.replace(/<[^>]+>/g, '');

export type PageId = 'home' | 'cv' | 'books';
export interface Node {
	key: string;
	id: string; // element id
	page: PageId;
	group: string; // rail segment
	short: string; // plain text, for the margin
	html: string; // statement
	dem?: string; // citation text or demonstration, with {KEY} tokens
	cites: string[];
}

const s = bioSentences;
const tokens = (t = '') => [...new Set([...t.matchAll(/\{([A-Z0-9.]+)\}/g)].map((m) => m[1]))];

type Seed = Omit<Node, 'cites' | 'id' | 'page'> & { extra?: string[] };
const node = (page: PageId, x: Seed): Node => {
	const { extra, ...rest } = x;
	return { ...rest, page, id: x.key.toLowerCase().replace(/\./g, '-'), cites: [...new Set([...tokens(x.dem), ...(extra ?? [])])] };
};

/* ---------- Home ---------- */

const ext = (href: string, label: string) => `<a href="${href}">${label}</a>`;
const thesis = '“Contingency in Spinoza’s <em>Ethics</em>: A Defense of the Strict Necessitarian Interpretation.”';

export const definitions: (Node & { term: string })[] = (
	[
		{ key: 'D1', term: person.name, html: person.intro, short: person.name, dem: 'Is in itself, and is conceived through itself. Whatever else is here follows from it.' },
		{ key: 'D2', term: 'Area of specialization', html: `${person.aos.join(', ')}.`, short: person.aos.join(', '), dem: 'The first of the three in {D1}.' },
		{ key: 'D3', term: 'Areas of competence', html: `${person.aoc.join(', ')}.`, short: person.aoc.join(', '), dem: 'The other two in {D1}.' },
		{ key: 'D4', term: 'Correspondence', html: ext(links.email, person.email), short: person.email, dem: 'For writing to {D1}.' },
		{
			key: 'D5',
			term: 'Also found at',
			html: `${ext(links.philpeople, 'PhilPeople')}, ${ext(links.orcid, 'ORCID')}, ${ext(links.linkedin, 'LinkedIn')}.`,
			short: 'PhilPeople, ORCID, LinkedIn',
			dem: 'Three attributes of {D1}, each expressing the same essence. Spinoza allows infinitely many.',
		},
	] as const
).map((d) => ({ ...node('home', { ...d, html: smart(d.html), group: 'Definitions' }), term: d.term }));

export const axioms: Node[] = [
	node('home', { key: 'A1', html: smart(s[0]), short: 'Born in Chicago, Illinois', dem: 'For “I,” see {D1}.', group: 'Axioms' }),
	node('home', { key: 'A2', html: 'Everything which exists, exists either in itself or in something else.', short: 'In itself or in something else', dem: '<i>Ethics</i> I, Ax. 1. On this site only {D1} is of the first kind.', group: 'Axioms' }),
];

const elsewhere = 'Elsewhere on this site you can find my CV and a collection of recommended books.';
const demos: [string, string, string][] = [
	[s[1], 'B.A. in philosophy, Comprehensive Honors', 'Comprehensive Honors are awarded “to students who receive both Honors in the Major and Honors in the Liberal Arts” ({V.3}). For the degree itself, see {I.2}. <i class="qed">Q.E.D.</i>'],
	[s[2], 'Undergraduate thesis on Spinoza', `By {I.2}, where the thesis is entered under its full title: ${thesis} <i class="qed">Q.E.D.</i>`],
	[s[3], 'Two years at Epic Systems', '“After undergrad,” by {P1}. “For two years,” by {VI.4}. <i class="qed">Q.E.D.</i>'],
	[s[4], 'Project manager, population health', 'From {P3}.'],
	[s[5], 'Ethics consultant, AI and machine learning', 'From {P3}, and set out in full at {VI.4}. Compare {D3}.'],
	[s[6], 'Left Epic for graduate school', 'Philosophy is at {P1}, the consulting at {P5}. <i class="qed">Q.E.D.</i>'],
	[s[7], 'Accepted to the University of Rochester', 'From {P6}, and by {I.1}. On the word “lucky,” see {P2}.'],
	[s[8], 'Advisor: Paul Audi', 'From {P7} and {D2}. Two of the courses at {X.1} were also Audi’s.'],
	[s[9], 'Bioethics with Jonathan Herington', 'From {P7} and {D3}. <i class="qed">Q.E.D.</i>'],
];
export const propositions: Node[] = [
	...demos.map(([html, short, dem], i) => node('home', { key: `P${i + 1}`, html: smart(html), short, dem, group: 'Propositions' })),
	node('home', {
		key: 'P10',
		html: elsewhere.replace('my CV', `my <a href="${BASE}cv">CV</a>`).replace('recommended books', `<a href="${BASE}books">recommended books</a>`),
		short: 'CV and recommended books',
		dem: 'By inspection. The CV begins at {I.1}, and is that of {D1}. The books follow from this proposition, all of them. <i class="qed">Q.E.D.</i>',
		group: 'Propositions',
	}),
	node('home', {
		key: 'P11',
		html: 'Nothing on this site is contingent.',
		short: 'Nothing on this site is contingent',
		dem: 'Whatever is here is either in itself or in something else ({A2}). Only {D1} is in itself, and every other item can be traced back to it. The thesis at {P2} finds the same in Spinoza, of everything (<i>Ethics</i> I, Prop. 29). <i class="qed">Q.E.D.</i>',
		group: 'Propositions',
	}),
];

/* ---------- CV ---------- */

export const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
export const pars = ['Prima', 'Secunda', 'Tertia', 'Quarta', 'Quinta', 'Sexta', 'Septima', 'Octava', 'Nona', 'Decima', 'Undecima'];

const order = cvSections.filter((x) => x.id !== 'pizza').map((x) => x.id).concat('skills', 'coursework', 'pizza');
/** Languages and skills are cited by name, since their numbers shift as others are added. */
const skill = (label: string) => {
	const i = skills.findIndex((x) => x.label === label);
	if (i < 0) throw new Error(`No such skill: ${label}`);
	return `{${roman[order.indexOf('skills')]}.${i + 1}}`;
};

// What each entry rests on, or stands beside.
const by: Record<string, string> = {
	phd: 'by {I.2}',
	ba: 'by {D1}',
	chalmers: 'on Chicagoans, see {A1}',
	'ai-safety': 'by {D3}',
	benardete: 'by {D2}; in Illinois, {A1}',
	mereology: 'by {D2}',
	dealwis: 'by {I.1}',
	intro: 'by {D2}',
	daj: 'by {D3}',
	envjustice: 'by {I.1}',
	earlymodern: 'by {I.2}',
	internphd: 'by {I.1}',
	travel: 'by {I.1}',
	comphonors: 'by {I.2}',
	urmc26: 'by {D3}',
	cpaw: 'the same summer as {VI.1}',
	urmc25: 'compare {IV.3}',
	epic: 'by {D3}',
	gradrep: 'by {I.1}',
	epistconf: 'compare {III.4}',
	cny3: 'by {VII.4}',
	cny1: 'by {I.1}',
	sifting: 'compare {I.2}',
	podcast: 'by {D3}; compare {VI.1}',
	pontillos: 'the same summer as {VI.3}',
	parkway: 'after {VI.4}, before {I.1}',
	foxs: 'in Illinois, {A1}',
};

export interface CvItem extends Node { entry?: Entry; label?: string; value?: string; courses?: string[] }
export interface Part { n: number; roman: string; pars: string; id: string; title: string; note?: string; items: CvItem[] }

const shortOf = (e: Entry) =>
	strip(smart(e.kind === 'talk' || e.kind === 'presentation' ? (e.id === 'ai-safety' ? e.occurrences![0].venue : e.title.split(':')[0]) : e.kind === 'education' ? e.title : e.kind === 'public' ? e.title : e.kind === 'teaching' || e.kind === 'grant' ? e.title : `${e.title}, ${e.dates}`)).replace(/’s “Complexity.*/, '');

export const parts: Part[] = order.map((id, i) => {
	const r = roman[i];
	const base = { n: i + 1, roman: r, pars: pars[i], id };
	const mk = (k: number, x: { short: string; html: string; dem?: string }) => node('cv', { key: `${r}.${k + 1}`, group: r, ...x });
	if (id === 'skills')
		return { ...base, title: 'Languages and Skills', items: skills.map((k, j) => ({ ...mk(j, { short: `${k.label}: ${k.value}`, html: k.label, dem: ({ English: 'by {A1}', 'Proof assistants': 'by {X.5}' } as Record<string, string>)[k.label] ?? 'by {D1}' }), label: k.label, value: k.value })) };
	if (id === 'coursework') {
		const dem = ['by {D2}; at Madison, {I.2}', 'by {I.1}', 'by {D3}', 'by {I.1}', 'by {I.1}'];
		return { ...base, title: 'Graduate Coursework', note: coursework.note, items: coursework.groups.map((g, j) => ({ ...mk(j, { short: `Coursework: ${g.area}`, html: g.area, dem: dem[j] }), label: g.area, courses: g.courses.map(smart) })) };
	}
	const sec = cvSections.find((x) => x.id === id)!;
	return { ...base, title: sec.title, items: sec.entries.map((e, j) => ({ ...mk(j, { short: shortOf(e), html: smart(e.title), dem: by[e.id] }), entry: e })) };
});
export const cvItems = parts.flatMap((p) => p.items);

const pizzaPart = parts.at(-1)!;
export const scholium = node('home', {
	key: 'S1',
	group: 'Scholium',
	short: 'Pizza Experience',
	html: 'Pizza Experience.',
	dem: pizzaPart.items.map((i) => `${smart(i.entry!.title)}, ${smart(i.entry!.org!)}, ${smart(i.entry!.place!)} ({${i.key}}).`).join(' ') + '<br>Like everything else here, it could not have been otherwise ({P11}).',
});

/* ---------- Books ---------- */

// Every book follows from P10, "a collection of recommended books". After that, each has a relation of its own, however slight.
// {@Title} finds a book by title, since numbering shifts as books are added; if that book has gone, the whole remark goes with it.
const cf: Record<string, string> = {
	'Collected Fictions': 'Spinoza is named in “Borges and I”; compare {P2}.',
	'Invisible Cities': 'For a visible one, see {@The City}.',
	'The Stranger': 'Camus also wrote a student thesis on metaphysics; compare {P2}.',
	"Childhood's End": 'For visitors who do not stay, see {@Roadside Picnic}.',
	'The Last Samurai': `On the learning of languages, compare ${skill('Russian')}.`,
	'Lightning Rods': 'By the author of {@The Last Samurai}.',
	'The Other Name': 'On sentences that do not end, compare {@Satantango}.',
	'Human Acts': 'On what a state may do to its people, compare {@One Day in the Life of Ivan Denisovich}.',
	'Say Nothing': 'On killings and the neighborhoods they happen in, compare {@Unforgiving Places}.',
	Satantango: 'Its chapters count up to VI and then back down to I, an order not permitted here ({P11}).',
	'When We Cease to Understand the World': `One chapter concerns a proof that almost no one can follow; compare ${skill('Proof assistants')}.`,
	'Paul Takes the Form of a Mortal Girl': 'On what persists through a change of form, see {D2}.',
	'The Topeka School': 'On the name of its hero, compare {D1}.',
	'Unforgiving Places': 'On Chicago, compare {A1}.',
	"Layman's Report": 'On the limits of an expert’s competence, compare {D3}.',
	Atonement: 'On believing a witness, compare the coursework at {X.1}.',
	'Confessions of a Mask': 'For another narrator who does not feel what is expected of him, see {@The Stranger}.',
	'Our Lady of the Nile': 'A girls’ school; for a boys’ school, see {@Decline and Fall}.',
	'The City': 'Its hero, too, leaves for another city to study; compare {P7}.',
	'Complete Works': 'Compare the coursework at {X.4}.',
	'Bleeding Edge': 'On software and its consequences, compare {VI.4}.',
	'Skunk Works': 'On the management of projects, compare {P4}.',
	'One Day in the Life of Ivan Denisovich': `On Russian, compare ${skill('Russian')}.`,
	'Day of the Oprichnik': `On Russian, compare ${skill('Russian')}; on single days, {@One Day in the Life of Ivan Denisovich}.`,
	'Roadside Picnic': `On Russian, compare ${skill('Russian')}; on what is left behind after a meal, {XI.3}.`,
	'Women Talking': 'Told as the minutes of a meeting; compare {VII.1}.',
	'Decline and Fall': 'Its hero, too, takes up teaching; compare {IV.1}.',
	'Stone Yard Devotional': 'For another religious community of women, see {@Women Talking}.',
	We: `On Russian, compare ${skill('Russian')}. In numbered entries, by one D-503; compare {D5}.`,
};
const tagsOf = (d: string) => (d.match(/TAGS:(.*)/)?.[1] ?? '').split(',').map((x) => x.trim()).filter(Boolean);
const at = new Map(rawBooks.map((b, i) => [b.title, `B${i + 1}`]));
const known = rawBooks.filter((b) => cf[b.title]);
/** A book added later is filed beside the one already here that it shares most with, so nothing arrives unconnected. */
const beside = (b: (typeof rawBooks)[number]) => {
	const mine = tagsOf(b.description);
	const best = known.map((x) => ({ x, n: tagsOf(x.description).filter((t) => mine.includes(t)).length })).sort((p, q) => q.n - p.n)[0];
	return best?.n ? `Compare {@${best.x.title}}.` : '';
};
const relation = (b: (typeof rawBooks)[number]) => {
	const t = cf[b.title] ?? beside(b);
	const lost = [...t.matchAll(/\{@([^}]+)\}/g)].some((m) => !at.has(m[1]));
	return `By {P10}. ${lost ? '' : t.replace(/\{@([^}]+)\}/g, (_, x) => `{${at.get(x)}}`)}`.trim();
};
export interface Book extends Node { title: string; authors: string; tags: string[]; series?: string; paras: string[]; thumb: string; cover: string; w: number; h: number; color: string }
export const books: Book[] = rawBooks.map((b, i) => {
	const lines = b.description.split('\n').map((x) => x.trim()).filter(Boolean);
	const tags = (lines.find((l) => l.startsWith('TAGS:')) ?? '').replace('TAGS:', '').split(',').map((x) => x.trim()).filter(Boolean);
	const series = lines.find((l) => l.startsWith('SERIES:'))?.replace('SERIES:', '').trim();
	const paras = lines.filter((l) => !/^(TAGS|SERIES):/.test(l)).map(smart);
	const title = smart(b.title);
	return { ...node('books', { key: `B${i + 1}`, group: 'Books', short: title, html: title, dem: relation(b) }), title, authors: b.authors.join(' and '), tags, series, paras, thumb: b.thumb, cover: b.cover, w: b.w, h: b.h, color: b.color };
});
export const subjects = [...new Set(books.flatMap((b) => b.tags))].sort((a, b) => a.localeCompare(b)).map((name) => ({ name, slug: name.toLowerCase().replace(/[^a-z]+/g, '-'), count: books.filter((b) => b.tags.includes(name)).length }));

/* ---------- The graph ---------- */

export const nodes: Node[] = [...definitions, ...axioms, ...propositions, scholium, ...cvItems, ...books];
export const byKey = new Map(nodes.map((n) => [n.key, n]));
for (const n of nodes) for (const c of n.cites) if (!byKey.has(c)) throw new Error(`${n.key} cites missing ${c}`);
// A deduction may not run in a circle.
const seen = new Map<string, 1 | 2>();
const walk = (k: string, path: string[]) => {
	if (seen.get(k) === 2) return;
	if (seen.get(k) === 1) throw new Error(`Circular demonstration: ${[...path, k].join(' > ')}`);
	seen.set(k, 1);
	byKey.get(k)!.cites.forEach((c) => walk(c, [...path, k]));
	seen.set(k, 2);
};
nodes.forEach((n) => walk(n.key, []));
// P11 is checked, not merely asserted: the build fails unless every item leads back to D1, which alone rests on nothing.
const reaches = (k: string): boolean => k === 'D1' || byKey.get(k)!.cites.some(reaches);
export const loose = nodes.filter((n) => !reaches(n.key)).map((n) => n.key);
if (loose.join() !== '') throw new Error(`Contingent: ${loose.join(', ')}`);
if (byKey.get('D1')!.cites.length) throw new Error('D1 must be conceived through itself');

export const url = (n: Node) => `${BASE}${n.page === 'home' ? '' : n.page}#${n.id}`;
/** What an item elsewhere on the site says, for reading beside a citation of it. */
export const gloss = (k: string) => {
	const n = byKey.get(k)!, it = n as CvItem, e = it.entry, part = parts.find((p) => p.roman === n.group);
	const plain = (t: string) => smart(t.replace(/<\/?a\b[^>]*>/g, ''));
	const def = definitions.find((d) => d.key === k);
	return {
		key: k, id: n.id, url: url(n),
		head: part ? `CV, ${part.title}` : def ? def.term : n.group.replace(/s$/, ''),
		text: plain(it.label ?? n.html),
		more: e ? [e.role, ...(e.occurrences ? e.occurrences.map((o) => `${o.venue}, ${o.dates}`) : [[e.org, e.place].filter(Boolean).join(', '), e.dates])].filter(Boolean).map((t) => plain(t!)) : it.courses ?? (it.value ? [it.value] : []),
	};
};
/** {KEY} tokens to live citations. */
export const cite = (t = '') => t.replace(/\{([A-Z0-9.]+)\}/g, (_, k) => { const n = byKey.get(k)!; return `<a class="cite" data-ref="${k}" href="${url(n)}">${k}</a>`; });

/** "B1, B2 … B29" is read as "B1–B29". Runs follow the order of the whole system. */
export const runs = (keys: string[]): string[] => {
	const at = new Map(nodes.map((n, i) => [n.key, i]));
	const out: string[][] = [];
	for (const k of [...keys].sort((a, b) => at.get(a)! - at.get(b)!)) { const l = out.at(-1); if (l && at.get(k) === at.get(l.at(-1)!)! + 1) l.push(k); else out.push([k]); }
	return out.flatMap((r) => (r.length > 3 ? [`${r[0]}–${r.at(-1)}`] : r));
};
export const graph = nodes.map((n) => ({ k: n.key, u: url(n), p: n.page, g: n.group, t: n.short, c: n.cites }));
export const paths = { main: 'https://dedobb.xyz/', home: BASE, cv: `${BASE}cv`, books: `${BASE}books` };
export { links, person };

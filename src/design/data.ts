import * as site from '../data/site';
import raw from '../data/books.json';
import { shortSummaries, corrections, LONGEST } from '../data/short-summaries';
import type { Entry } from '../data/site';

export const { person, links, cvSections, skills, coursework, bio, booksIntro, spinoza } = site;
export type { Entry };
/** With the slash at the end, or GitHub Pages answers with a redirect first. */
export const paths = { home: '/', cv: '/cv/', reads: '/reads/' };

/** Pages elsewhere open beside this one, not in its place; `newtab`, in Layout.astro, says so to screen readers. The Spinoza edition is part of the site and does not. */
export const beside = (href: string) => /^https?:/.test(href) ? { href, target: '_blank', rel: 'noopener', 'aria-describedby': 'newtab' } : { href };

/** Curly quotes, en dashes and a few no-break spaces, outside tags only. */
export const smart = (s = '') => s.split(/(<[^>]+>)/).map((t) => t.startsWith('<') ? t : t
	.replace(/(^|[\s([\u2014\u2013/-])"/g, '$1“').replace(/"/g, '”')
	.replace(/(^|[\s([“\u2014])'(?=\p{L})/gu, '$1‘').replace(/'/g, '’')
	.replace(/(\d)-(\d)/g, '$1–$2').replace(/(Wisconsin|UW)-Madison/g, '$1–\u2060Madison')
	.replace(/\s-\s/g, ' – ').replace(/\.\.\./g, '…')
	.replace(/\b(Dr|Mr|Ms)\. /g, '$1.\u00a0')).join('');

export const entries = new Map<string, Entry>(cvSections.flatMap((s) => s.entries).map((e) => [e.id, e]));
export const get = (id: string) => entries.get(id)!;
const isPaper = (e: Entry) => e.kind === 'talk' || (e.kind === 'presentation' && !/^(Commenter|Selected)/.test(e.title));
/** Titles of papers take quotation marks; the opening one is wrapped so it can hang. */
export const title = (e: Entry) => {
	const t = smart(e.title);
	if (isPaper(e)) return `<span class="q">“</span>${t}”`;
	return t.replace(/^“/, '<span class="q">“</span>');
};
export const venues = (e: Entry) => e.occurrences ?? [];
/** The line under a title: role, organisation, place. */
export const under = (e: Entry) => [e.role, e.org, e.place].filter(Boolean).map((x) => smart(x)).join(', ');


/** The sources: entries of the CV as they stand in the margin, one line each until a claim calls on them. */
export interface Source { id: string; n: number; href: string; name: string; more: string; end: string; meta: string[]; why: string; year: string; tone: string }
const COURSES = 'coursework';
const courseTitles = coursework.groups.flatMap((g) => g.courses.map((c) => c.replace(/\s*\([^)]*\)$/, '')));
const source = (id: string) => {
	if (id === COURSES) return { href: `${paths.cv}#h-coursework`, name: 'Graduate Coursework', more: '', meta: [] as string[], why: '' };
	const e = get(id), join = (...x: (string | undefined)[]) => x.filter(Boolean).map((y) => smart(y)).join(', '), d = e.dates;
	const href = e.href ?? `${paths.cv}#${id}`, why = e.detail && !e.detail.startsWith('$') ? smart(e.detail) : '';
	if (e.kind === 'experience') return { href, name: smart(e.org), more: '', meta: [join(e.title, d)], why };
	if (e.kind === 'service') return { href, name: smart(e.org), more: '', meta: [join(e.title, d)], why };
	if (e.kind === 'pizza') return { href, name: smart(e.org), more: '', meta: [join(e.title, e.place, d)], why };
	if (e.kind === 'public') return { href, name: title(e), more: '', meta: [join(e.role, e.org)], why };
	if (isPaper(e)) { const [, head, tail = ''] = smart(e.title).match(/^([^:]*)(:.*)?$/)!; return { href, name: `<span class="q">“</span>${head}`, more: tail, end: '”', meta: e.occurrences!.map((o) => join(o.venue, o.dates)), why }; }
	if (e.occurrences) return { href, name: smart(e.occurrences[0].venue), more: '', meta: [join(e.title, d)], why };
	return { href, name: smart(e.title), more: '', meta: [e.kind === 'teaching' ? join(e.role, d) : join(e.org, d)], why };
};

/** Phrases of the statement, and the entries of the CV that support each. A phrase that is edited away simply stops being a claim.
 *  Sources are numbered in the order they are first cited, so the order here decides how neat the ranges are. */
const support: [string, string[]][] = [
	['University of Rochester', ['phd']],
	['metaphysics', ['benardete', 'mereology', 'chalmers', 'ba', 'earlymodern', 'intro', COURSES]],
	['bioethics', ['cpaw', 'urmc25', 'urmc26', 'epic', 'podcast']],
	['the philosophy of AI', [COURSES, 'urmc26', 'epic', 'podcast', 'ai-safety', 'daj']],
	['given talks', ['chalmers', 'benardete', 'mereology']],
	['how AI in healthcare is regulated', ['urmc26']],
	['AI Ethics Analyst', ['epic']],
	['AI safety workshop', ['ai-safety']],
	['three courses', ['intro', 'daj', 'envjustice']],
	['policy analyst', ['cpaw']],
	['a conference and two workshops', ['epistconf', 'cny3', 'cny1']],
	['three pizzerias', ['pontillos', 'parkway', 'foxs']],
];
/** What the coursework shows depends on what it is called on to support. */
const courses: Record<string, string[]> = {
	metaphysics: ['Properties', 'Metaphysics', 'Grounding'],
	'the philosophy of AI': ['Philosophy of AI', 'Topics in AI Ethics', 'Logic Foundations and Machine-Checked Proofs'],
};
export interface Claim { text: string; after: string; ids: string[]; n: number; cites: number[]; range: string; courses: string; tone: string }
const known = (id: string) => id === COURSES || entries.has(id);
const numbers = new Map<string, number>(), text = smart(site.statement);
for (const [phrase, ids] of support) if (text.includes(phrase)) for (const id of ids) if (known(id) && !numbers.has(id)) numbers.set(id, numbers.size + 1);
/** 2, 3, 4, 8 becomes “2–4, 8”. */
const ranges = (ns: number[]) => ns.reduce<number[][]>((a, n) => { const l = a[a.length - 1]; if (l && l[l.length - 1] === n - 1) l.push(n); else a.push([n]); return a; }, []).map((r) => r.length < 3 ? r.join(', ') : `${r[0]}–${r[r.length - 1]}`).join(', ');
/** Four colors, one for each part of the work: the three that universities themselves divide it into, research, teaching and service, and, last, paid work.
 *  Every entry of the CV falls into one of them by its section, so the CV and the claims of the statement always agree, and a new entry needs no decision. */
export const toneOf = (section: string) => ({ teaching: 'sand', service: 'grass', public: 'grass', experience: 'rose', pizza: 'rose' } as Record<string, string>)[section] ?? 'sea';
export const parts = [{ tone: 'sea', name: 'Research & Education', at: 'areas' }, { tone: 'sand', name: 'Teaching', at: 'teaching' }, { tone: 'grass', name: 'Service', at: 'service' }, { tone: 'rose', name: 'Work', at: 'experience' }];
/** Splits text at its claims; punctuation after a claim stays with it, so that the citation numbers follow both. */
const split = (part: string, from: number) => {
	const out: (string | Claim)[] = [];
	let at = 0, n = from;
	for (const [phrase, all] of support) {
		const i = part.indexOf(phrase, at), cites = all.filter(known).map((id) => numbers.get(id)!).sort((a, b) => a - b);
		if (i < 0 || !cites.length) continue;
		const after = part.slice(i + phrase.length).match(/^[,.]?/)![0], ids = [...numbers].filter(([, k]) => cites.includes(k)).map(([id]) => id);
		out.push(part.slice(at, i), { text: phrase, after, ids, n: ++n, cites, range: ranges(cites), tone: from === 0 || !entries.has(ids[0]) ? 'sea' : toneOf(get(ids[0]).kind), courses: (courses[phrase] ?? []).filter((c) => courseTitles.includes(c)).join(', ') });
		at = i + phrase.length + after.length;
	}
	return { parts: [...out, part.slice(at)], n };
};
const lead = smart(person.intro);
const first = split(lead, 0), second = split(text.slice(lead.length), first.n);
export const statement = { lead: first.parts, body: second.parts };
export const claims = [...first.parts, ...second.parts].filter((p): p is Claim => typeof p !== 'string');
/** Two posts at one place are told apart by their dates. */
const same = (id: string) => entries.has(id) && [...numbers.keys()].filter((o) => o !== id && entries.has(o) && get(o).org === get(id).org && get(o).kind === 'experience').length > 0 && get(id).kind === 'experience';
export const sources: Source[] = [...numbers].map(([id, n]) => ({ id, n, end: '', ...source(id), tone: entries.has(id) ? toneOf(get(id).kind) : 'sea', year: same(id) ? get(id).dates.match(/\d{4}$/)![0] : '' }));

export interface Book { key: string; title: string; authors: string[]; tags: string; series: string; text: string[]; cover: string; thumb: string; w: number; h: number; color: string }
export const books: Book[] = (raw as any[]).map((b) => {
	// Slips in the publishers' texts are put right, and every dash is the same dash.
	const d = (corrections[b.title] ?? []).reduce((t, [a, z]) => t.replace(a, z), String(b.description ?? '')).replace(/\u00a0/g, ' ').replace(/[ \t]*(?:--|––)[ \t]*|[ \t]+[-–—][ \t]+/g, '—').replace(/\b([IVX]+)-([IVX]+)\b/g, '$1–$2');
	const text = (shortSummaries[b.title] ?? d.replace(/^\s*(TAGS|SERIES):.*$/gm, '').split(/\n\s*\n|\n(?=\s*\S)/)).map((p) => smart(p.trim())).filter(Boolean), long = text.join('').length;
	if (long > LONGEST) console.warn(`[Reads] The summary of “${b.title}” has ${long} characters and may scroll in its pop-up: give it a shorter one in src/data/short-summaries.ts.`);
	const line = (k: string) => smart(d.match(new RegExp(`^\\s*${k}:\\s*(.+)$`, 'm'))?.[1].trim() ?? '');
	return {
		key: String(b.cover).split('/').pop()!.replace(/\.\w+$/, ''),
		title: smart(b.title), authors: b.authors ?? [], cover: b.cover, thumb: b.thumb ?? b.cover, w: b.w ?? 480, h: b.h ?? 720, color: b.color ?? '#888',
		tags: line('TAGS'), series: line('SERIES').replace(/\s*\[(\d+)\]$/, ', book $1'),
		text,
	};
});

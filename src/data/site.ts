// The words and facts of both sites, dedobb.xyz and spinoza.dedobb.xyz. The PDF is the CV of record; the CV page may leave out what it does not need, such as course numbers.

export const person = {
	name: 'Adam DeDobbelaere',
	first: 'Adam',
	last: 'DeDobbelaere',
	summary: "I'm a philosopher at the University of Rochester, where I research metaphysics and bioethics.",
	/** The opening sentence. */
	intro: "I'm a philosopher at the University of Rochester, working primarily in metaphysics, bioethics, and the philosophy of AI.",
	email: 'contact@dedobb.xyz',
	aos: ['Metaphysics'],
	aoc: ['Philosophy of AI', 'Bioethics'],
};

/** The statement on the home page. Its underlined phrases, and the entries of the CV they rest on, are listed in src/design/data.ts. */
export const statement = `${person.intro} I've given talks on consciousness, Benardete paradoxes and composite objects. I've worked on how AI in healthcare is regulated and how AI affects informed consent. Before graduate school I was an AI Ethics Analyst at Epic Systems, evaluating large language models for bias and patient safety risks. I've been a selected participant in an AI safety workshop and a teaching assistant for three courses, worked as a policy analyst, helped organize a conference and two workshops, and worked in three pizzerias.`;

/** The link in the footer to the second edition. */
export const spinoza = { label: 'For Spinozists', href: 'https://spinoza.dedobb.xyz/' };

export const links = {
	email: 'mailto:contact@dedobb.xyz',
	pdf: '/DeDobbelaere_CV.pdf',
	philpeople: 'https://philpeople.org/profiles/adam-dedobbelaere',
	orcid: 'https://orcid.org/0009-0008-7681-6440',
	linkedin: 'https://www.linkedin.com/in/dedobbelaere/',
	messina: 'https://sites.google.com/a/wisc.edu/james-messina',
	audi: 'https://www.sas.rochester.edu/phl/people/faculty/audi_paul/index.html',
	herington: 'https://www.urmc.rochester.edu/people/112363425-jonathan-c-herington',
	pourville: 'https://www.clevelandart.org/art/1947.196',
	waterLilies: 'https://commons.wikimedia.org/w/index.php?title=File:Claude_Monet_-_The_Water_Lilies_-_The_Clouds_-_Google_Art_Project.jpg&oldid=1206036018',
	podcast: 'https://open.spotify.com/episode/7KBSNOnbv5C2CsOe0bjZnI',
	podcastEmbed: 'https://open.spotify.com/embed/episode/7KBSNOnbv5C2CsOe0bjZnI?utm_source=generator',
};

// The bio as HTML strings (render with set:html). `bioSentences` is the same text split for designs that need units.
export const bio = [
	`I was born in Chicago, Illinois and raised in the suburbs. I did my undergraduate degree at the University of Wisconsin-Madison, where I majored in philosophy and graduated with Comprehensive Honors, earning both Honors in the Major and Honors in the Liberal Arts. I wrote my undergraduate thesis on Spinoza's modal metaphysics in the <em>Ethics</em> under the supervision of <a href="${links.messina}">James Messina</a>.`,
	`After undergrad I worked at Epic Systems in Verona, Wisconsin for two years. I was a project manager on the population health team, where most of my projects were related to value-based care programs and Medicare Advantage contracts. During this time I also served as an ethics consultant for the artificial intelligence and machine learning team. Working as an ethics consultant reminded me how much I missed philosophy, so I left Epic and applied to graduate school. I was lucky to be accepted to the University of Rochester, where I am now a student. My advisor is <a href="${links.audi}">Paul Audi</a>. I also work with <a href="${links.herington}">Jonathan Herington</a> on bioethics.`,
];

export const bioSentences = bio.flatMap((p) => p.split(/(?<=\.(?:<\/a>)?)\s+(?=[A-Z])/));

// `start` / `end` are decimal-friendly {y, m} (month 1-12). `end: null` means ongoing.
// Terms are given conventional month spans: Spring = Jan-May, Summer = Jun-Aug, Fall = Sep-Dec.
// `approx: true` marks a span where only a year (or term) is known from the CV.
export type When = { y: number; m: number };
export interface Entry {
	id: string;
	kind: 'education' | 'talk' | 'presentation' | 'teaching' | 'grant' | 'experience' | 'service' | 'public' | 'pizza';
	title: string; // may contain <em>
	role?: string;
	org?: string;
	place?: string;
	dates: string; // as printed on the CV
	detail?: string; // may contain <em>
	start?: When;
	end?: When | null;
	approx?: boolean;
	occurrences?: { venue: string; dates: string; start: When }[];
	href?: string;
}

export const education: Entry[] = [
	{ id: 'phd', kind: 'education', title: 'Ph.D. Philosophy', org: 'University of Rochester', place: 'Rochester, NY', role: 'School of Arts & Sciences', dates: 'expected 2029', start: { y: 2024, m: 9 }, end: { y: 2029, m: 5 }, approx: true },
	{ id: 'ba', kind: 'education', title: 'B.A. Philosophy with Comprehensive Honors', org: 'University of Wisconsin-Madison', place: 'Madison, WI', role: 'College of Letters & Science Honors', dates: '2022', detail: 'Thesis: “Contingency in Spinoza’s <em>Ethics</em>: A Defense of the Strict Necessitarian Interpretation”', end: { y: 2022, m: 5 }, approx: true },
];

export const talks: Entry[] = [
	{ id: 'chalmers', kind: 'talk', title: 'Chalmers for Chicagoans: An Introduction to the Hard Problem of Consciousness', dates: 'October 2026', occurrences: [{ venue: 'Kasthuri Lab, University of Chicago', dates: 'October 2026', start: { y: 2026, m: 10 } }], start: { y: 2026, m: 10 } },
];

export const presentations: Entry[] = [
	{ id: 'ai-safety', kind: 'presentation', title: 'Selected Participant', dates: 'November 2026', occurrences: [{ venue: 'Upstate New York AI Safety Workshop', dates: 'November 2026', start: { y: 2026, m: 11 } }], start: { y: 2026, m: 11 } },
	{ id: 'benardete', kind: 'presentation', title: 'Dodging the Question: Non-Solutions to Benardete Paradoxes', dates: 'October–November 2025', occurrences: [
		{ venue: 'Illinois Philosophical Association Annual Conference', dates: 'November 2025', start: { y: 2025, m: 11 } },
		{ venue: 'Dr. Michael Gelven Graduate Philosophy Conference', dates: 'October 2025', start: { y: 2025, m: 10 } },
	], start: { y: 2025, m: 10 } },
	{ id: 'mereology', kind: 'presentation', title: 'A Mereological Middle-Ground: Mind-Dependence and Composite ‘Objects’', dates: 'March 2025', occurrences: [{ venue: '18th Annual Western Michigan University Graduate Conference', dates: 'March 2025', start: { y: 2025, m: 3 } }], start: { y: 2025, m: 3 } },
	{ id: 'dealwis', kind: 'presentation', title: 'Commenter on Akshan DeAlwis’s “Complexity and Knowledge with an Inferential Etiology”', dates: 'October 2024', occurrences: [{ venue: 'University of Rochester Graduate Epistemology Conference', dates: 'October 2024', start: { y: 2024, m: 10 } }], start: { y: 2024, m: 10 } },
];

export const teaching: Entry[] = [
	{ id: 'intro', kind: 'teaching', title: 'Introduction to Philosophy', org: 'University of Rochester', dates: 'Fall 2026', role: 'Teaching Assistant; guest lecture on the metaphysics of time', start: { y: 2026, m: 9 }, end: { y: 2026, m: 12 } },
	{ id: 'daj', kind: 'teaching', title: 'Data, Algorithms, and Justice', org: 'University of Rochester', dates: 'Spring 2026', role: 'Teaching Assistant', start: { y: 2026, m: 1 }, end: { y: 2026, m: 5 } },
	{ id: 'envjustice', kind: 'teaching', title: 'Environmental Justice', org: 'University of Rochester', dates: 'Fall 2025', role: 'Teaching Assistant', start: { y: 2025, m: 9 }, end: { y: 2025, m: 12 } },
	{ id: 'earlymodern', kind: 'teaching', title: 'Early Modern Philosophy', org: 'University of Rochester', dates: 'Fall 2025', role: "Guest lecture on Spinoza's metaphysics", start: { y: 2025, m: 9 }, end: { y: 2025, m: 12 } },
];

export const grants: Entry[] = [
	{ id: 'internphd', kind: 'grant', title: 'InternPhD Summer Stipend', org: 'University of Rochester GEPA', dates: '2026', detail: '$3,000', start: { y: 2026, m: 6 }, end: { y: 2026, m: 8 }, approx: true },
	{ id: 'travel', kind: 'grant', title: 'Graduate Travel Award', org: 'University of Rochester Department of Philosophy', dates: '2025', detail: '$500', start: { y: 2025, m: 1 }, end: { y: 2025, m: 12 }, approx: true },
	{ id: 'comphonors', kind: 'grant', title: 'Comprehensive Honors', org: 'University of Wisconsin-Madison', dates: '2022', detail: 'Awarded to students who receive both Honors in the Major and Honors in the Liberal Arts.', start: { y: 2022, m: 5 }, approx: true },
];

export const experience: Entry[] = [
	{ id: 'urmc26', kind: 'experience', title: 'Research Assistant', org: 'University of Rochester Medical Center', dates: 'Summer 2026', detail: 'Worked on projects related to regulation of AI in healthcare and how medical AI affects informed consent.', start: { y: 2026, m: 6 }, end: { y: 2026, m: 8 } },
	{ id: 'cpaw', kind: 'experience', title: 'Policy Analyst', org: 'Center for Policy and Animal Welfare', dates: 'Summer 2026', detail: 'Assisted with public comments on proposed rule changes that bear on issues of animal welfare.', start: { y: 2026, m: 6 }, end: { y: 2026, m: 8 } },
	{ id: 'urmc25', kind: 'experience', title: 'Research Assistant', org: 'University of Rochester Medical Center', dates: 'Summer 2025', detail: 'Performed qualitative coding on interviews with environmental health researchers, with the goal of identifying common ethical issues in environmental health research.', start: { y: 2025, m: 6 }, end: { y: 2025, m: 8 } },
	{ id: 'epic', kind: 'experience', title: 'AI Ethics Analyst', org: 'Epic Systems Corporation', dates: '2022-2023', detail: 'Worked with programmers and quality assurance analysts to investigate ethical issues in artificial intelligence and machine learning projects. Evaluated large language models, risk scores, and predictive models for cohort bias, automation bias, and patient safety risks, and proposed changes to remove or mitigate ethical issues in product design, implementation, and user training.', start: { y: 2022, m: 6 }, end: { y: 2023, m: 12 }, approx: true },
];

export const service: Entry[] = [
	{ id: 'gradrep', kind: 'service', title: 'Graduate Student Representative', org: 'University of Rochester, Department of Philosophy', dates: '2026-2027', start: { y: 2026, m: 9 }, end: { y: 2027, m: 5 }, approx: true },
	{ id: 'epistconf', kind: 'service', title: 'Organizer', org: 'University of Rochester Graduate Epistemology Conference', dates: '2026', start: { y: 2026, m: 1 }, end: { y: 2026, m: 12 }, approx: true },
	{ id: 'cny3', kind: 'service', title: 'Assistant Organizer', org: '3rd Central New York Philosophy of Language Workshop', dates: '2026', start: { y: 2026, m: 1 }, end: { y: 2026, m: 12 }, approx: true },
	{ id: 'cny1', kind: 'service', title: 'Assistant Organizer', org: 'Inaugural Central New York Philosophy of Language Workshop', dates: '2024', start: { y: 2024, m: 1 }, end: { y: 2024, m: 12 }, approx: true },
	{ id: 'sifting', kind: 'service', title: 'Board Member & Public Relations Director', org: 'Sifting & Winnowing Foundation', dates: '2019-2022', start: { y: 2019, m: 9 }, end: { y: 2022, m: 5 }, approx: true },
];

export const publicPhilosophy: Entry[] = [
	{ id: 'podcast', kind: 'public', title: 'Episode 6: “On AI in Medicine with Erika Ramsdale, MD”', role: 'Guest Host', org: '<em>In the Same Vein</em> (podcast)', dates: '', href: links.podcast },
];

export const skills = [
	{ label: 'English', value: 'native proficiency' },
	{ label: 'Russian', value: 'limited working proficiency' },
	{ label: 'Proof assistants', value: 'Rocq, Lean' },
];

export const coursework = {
	note: 'All courses taken at the University of Rochester unless otherwise noted.',
	groups: [
		{ area: 'Metaphysics, Epistemology, & Language', courses: ['Philosophy of Language (Jens Kipper)', 'Properties (Paul Audi)', 'Skepticism & Evidentialism (Earl Conee)', 'The A Priori (Alison Peterman & Zeynep Soysal)', 'Topics in Metaethics (Earl Conee)', 'Metaphysics (Paul Audi)', 'Intermediate Logic (Zeynep Soysal)', 'Grounding (Bruno Whittle, UW-Madison)'] },
		{ area: 'Ethics & Political', courses: ['Topics in Metaethics (Bill Fitzpatrick)', 'Eudaimonic Justice (Randall Curren)'] },
		{ area: 'AI', courses: ['Topics in AI Ethics (Rush Stewart)', 'Philosophy of AI (Jens Kipper)'] },
		{ area: 'History', courses: ["Plato's Political Philosophy (Randall Curren)", 'Kant (Dante Dauksz)'] },
		{ area: 'Other', courses: ['Logic Foundations and Machine-Checked Proofs (Chen Ding)'] },
	],
};

export const pizza: Entry[] = [
	{ id: 'pontillos', kind: 'pizza', title: 'Pizza Cook', org: "Pontillo's Pizza", place: "Bushnell's Basin, NY", dates: 'Summer 2025', start: { y: 2025, m: 6 }, end: { y: 2025, m: 8 } },
	{ id: 'parkway', kind: 'pizza', title: 'Pizza Cook', org: 'Parkway Pizza', place: 'Minneapolis, MN', dates: 'Spring 2024', start: { y: 2024, m: 1 }, end: { y: 2024, m: 5 } },
	{ id: 'foxs', kind: 'pizza', title: 'Host', org: "Fox's Pizza", place: 'Hinsdale, IL', dates: 'Fall 2016', start: { y: 2016, m: 9 }, end: { y: 2016, m: 12 } },
];

// CV order, as on the live site.
export const cvSections = [
	{ id: 'education', title: 'Education', entries: education },
	{ id: 'talks', title: 'Invited Talks', entries: talks },
	{ id: 'presentations', title: 'Conference Presentations and Workshops', entries: presentations },
	{ id: 'teaching', title: 'Teaching', entries: teaching },
	{ id: 'grants', title: 'Grants and Honors', entries: grants },
	{ id: 'experience', title: 'Experience', entries: experience },
	{ id: 'service', title: 'Service', entries: service },
	{ id: 'public', title: 'Public Philosophy', entries: publicPhilosophy },
	// then: skills ('Languages and Skills'), coursework ('Graduate Coursework'), and finally:
	{ id: 'pizza', title: 'Pizza', entries: pizza },
];

export const booksIntro = "Below is a periodically updated, non-exhaustive list of books I've thoroughly enjoyed. You can click on any cover to see a summary of the book, mostly plundered from publisher descriptions, and lightly edited for concision where appropriate.";

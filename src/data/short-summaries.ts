/**
 * Shorter summaries, for books whose own is too long for the pop-up on Reads. By title, a paragraph to a line.
 * They live here because src/data/books.json is written anew from the library at every build.
 */
export const LONGEST = 1250;
export const shortSummaries: Record<string, string[]> = {
	'Say Nothing': [
		'One night in December 1972, Jean McConville, a mother of ten, was abducted from her home in Belfast and never seen alive again. Her disappearance would haunt her orphaned children, the perpetrators of this terrible crime and a whole society in Northern Ireland for decades. In this powerful, scrupulously reported book, Patrick Radden Keefe offers not just a forensic account of a brutal crime but a vivid portrait of the world in which it happened.',
		'Say Nothing deftly weaves the stories of Jean McConville and her family with those of Dolours Price, the first woman to join the IRA as a front-line soldier, who bombed the Old Bailey when barely out of her teens; Gerry Adams, who helped bring an end to the fighting, but denied his own IRA past; Brendan Hughes, a fearsome IRA commander who turned on Adams after the peace process and broke the IRA’s code of silence; and other indelible figures.',
	],
	'Bleeding Edge': [
		'It is 2001 in New York City, in the lull between the collapse of the dotcom boom and the terrible events of September 11th. Silicon Alley is a ghost town, Web 1.0 is having adolescent angst, Google has yet to IPO, Microsoft is still considered the Evil Empire.',
		'Maxine Tarnow is running a nice little fraud investigation business on the Upper West Side, chasing down different kinds of small-scale con artists, till she starts looking into the finances of a computer-security firm and its billionaire geek CEO, whereupon things begin rapidly to jam onto the subway and head downtown.',
		'With occasional excursions into the Deep Web and out to Long Island, Thomas Pynchon, channelling his inner Jewish mother, brings us a historical romance of New York in the early days of the Internet, not that distant in calendar time but galactically remote from where we’ve journeyed to since.',
		'Will perpetrators be revealed, forget about brought to justice? Hey. Who wants to know?',
	],
};
/** Slips in the texts as they come from the library, by title: what stands there, and what should. */
export const corrections: Record<string, [string, string][]> = {
	'Childhood\'s End': [['development-and', 'development—and'], ['beneficial-end', 'beneficial—end'], ['age-or', 'age—or'], ['race-that', 'race—that']],
	'Women Talking': [['violated-by', 'violated—by'], ['demons-as', 'demons—as']],
	'Unforgiving Places': [['city.Disproving', 'city. Disproving']],
	'The Other Name': [[',The', ', The']],
	'Lightning Rods': [['Dewitt continues', 'DeWitt continues']],
};

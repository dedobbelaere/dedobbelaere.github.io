// The web files of the Fell types carry no kerning at all, so the headings are kerned here, in French Canon roman and italic.
// In thousandths of an em; _ is a word space. Pairs with a capital are set by eye; the lowercase ones (kern-low.json) even out the distances between letters of like shape.
import low from './kern-low.json';

const caps = {
	// ADAM DeDOBBELAERE METAPHYSICS
	roman: `AD+24 DA-92 AM+24 De-16 eD-18 DO-6 OB-30 BE-4 EL+8 LA+40 AE+22 ER+4 RE+40
		ME+4 ET-6 TA-58 AP+22 PH-14 HY+38 YS-26 SI-14 IC-28 CS-16 S,-20
		Ta-74 Te-80 To-82 Th+18 Wo-72 We-68 Wh-8 Ya-64 Yo-70 Va-60 Ve-60 Vo-60 Fa-32 Fe-28 Fo-28 Fi-12 Pa-28 Pe-22 Po-22 Ph+4 Pu+14
		Re-10 Ro-12 Ed-6 In-4 Iv-26 Ho-22 Hu-24 Ci-18 Ch+4 Gr-6 Gi-4 Sk-14 St-20 Sa-6 At-22 Ar+14 Ac-14 Na-32 No-32 Ni-14 Mo-20 Op+10 Ot+4 De-14 Da-10 Bl-8
		f_+44 d’-8 n’-30 r’-30 ’s-52`,
	// with the swash capitals of Swash.astro
	italic: `Vi-62 Cu-26 Re-18 Sc-8 \uE016e-8 \uE018r-18 \uE00Cx+0 Q.+12 .E+20 E.-14 .D+22 D.-24 Se-6 Ro-14 I’-10 ’m-40`,
};
const table = (t: string) => new Map([...t.matchAll(/(\S\S)([+-]\d+)/gu)].map((m) => [m[1], +m[2]] as const));
const faces = { roman: table(`${low.roman} ${caps.roman}`), italic: table(`${low.italic} ${caps.italic}`) };

/** Plain text to HTML, each letter that needs it moved toward or away from the one before. An element of its own name, so that no rule for spans touches it. */
export const kern = (text: string, face: keyof typeof faces = 'roman'): string => {
	let before = '';
	return [...text].map((c) => {
		const k = faces[face].get(before + (c === ' ' ? '_' : c)), t = c === '&' ? '&amp;' : c === '<' ? '&lt;' : c;
		before = c;
		return k ? `<k-n style="margin-left:${(k / 1000).toFixed(3)}em">${t}</k-n>` : t;
	}).join('');
};

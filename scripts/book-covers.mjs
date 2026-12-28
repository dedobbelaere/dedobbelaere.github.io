// Makes the small cover and records its size and average color for each book.
// A book whose cover cannot be read is left out, as sync-books.js already does when a cover fails to download.
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const PUBLIC = path.join(import.meta.dirname, '..', 'public');
const hex = (n) => n.toString(16).padStart(2, '0');

export async function addSmallCovers(books) {
	await fs.mkdir(path.join(PUBLIC, 'covers', 'sm'), { recursive: true });
	const done = await Promise.all(books.map(async (b) => {
		const src = path.join(PUBLIC, b.cover);
		const thumb = b.cover.replace('/covers/', '/covers/sm/').replace(/\.jpg$/, '.webp');
		try {
			const { width: w, height: h } = await sharp(src).resize({ width: 480 }).webp({ quality: 80 }).toFile(path.join(PUBLIC, thumb));
			const { dominant: { r, g, b: blue } } = await sharp(src).stats();
			return { ...b, thumb, w, h, color: `#${hex(r)}${hex(g)}${hex(blue)}` };
		} catch (err) {
			console.warn(`Could not read the cover of "${b.title}", leaving the book out: ${err.message}`);
			return null;
		}
	}));
	return done.filter(Boolean);
}

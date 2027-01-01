# dedobb.xyz

Two sites from one repository, built with [Astro](https://astro.build) by one job (`.github/workflows/deploy.yml`) on every push to `main` and every night, when new books are fetched.

| Site | Build | Output | Host |
|---|---|---|---|
| [dedobb.xyz](https://dedobb.xyz) | `npm run build` | `dist/` | GitHub Pages |
| [spinoza.dedobb.xyz](https://spinoza.dedobb.xyz) | `npm run build:spinoza`, after the other | `dist-spinoza/` | Cloudflare |

- `src/data/site.ts`: the words and facts of both sites.
- `public/DeDobbelaere_CV.pdf`: the CV as a PDF, replaced by hand.
- `src/pages/`, `src/design/`: the main site. `spinoza/`: the other one.
- `scripts/sync-books.js`: fetches the books from Calibre-Web, with the `CALIBRE_*` secrets or a local `calibre-web_info.txt`. Without either, it keeps the books that are there.
- `src/data/short-summaries.ts`: shorter summaries for books whose own would not fit.
- `scripts/check-build.mjs`: runs after each build and stops a broken one from being published.
- `scripts/letters.mjs`: run again if the name, "Curriculum Vitae" or their typefaces change.

The Cloudflare step runs when the repository variable `SPINOZA_LIVE` is `true`. It needs the secrets `CLOUDFLARE_API_TOKEN` (a token with the Editor role on the `dedobb-spinoza` Worker only) and `CLOUDFLARE_ACCOUNT_ID`. The address itself is connected in Cloudflare, not by the deploy.

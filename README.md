# التقييمات الأسبوعية

Installable web app (PWA) that lists the weekly assessments and their answers for two students,
served from GitHub Pages: <https://waleed-hifz-66.github.io/assessments/>

## Layout

```
index.html            app shell
app.js  styles.css    UI (Arabic, RTL, phone-first)
sw.js                 service worker: content.json is network-first, PDFs cache-first
manifest.webmanifest  PWA manifest (name, icons, standalone)
content.json          generated index the app reads on every open
mkcontent.py          regenerates content.json from the PDFs present
prep1/  prim3/        the PDFs, one file per subject per kind
icons/
```

File naming inside a student folder:

- `<subject>-q.pdf` questions
- `<subject>-a.pdf` answers
- `<subject>-b.pdf` one combined book (questions and answers together)

Student folders are named by stage only (`prep1`, `prim3`) on purpose: no names anywhere in the
repository, the URL or the page.

## Adding or replacing a PDF

1. Put the file in the right folder using the naming above (replace the old one if it is a correction).
2. Run `python3 mkcontent.py` — it rewrites `content.json` with the new file list, page counts and a
   fresh `version` stamp.
3. Commit and push to `main`.

The app fetches `content.json` with `cache: no-store` on every open, so a new file appears the next
time the app is opened, with no reinstall. The installed app's shell updates on the second open
(service worker, cache-first with background refresh).

## Publishing a revised file

Overwrite the file at the same path. The service worker fetches PDFs network-first (falling back to
the cache only when offline), so a corrected file shows up the next time the app opens it. GitHub
Pages caches assets for about ten minutes, so allow that before the correction reaches the phone.

To add a whole new week as a new subject, drop `<subject>-q.pdf` / `<subject>-a.pdf` in the folder,
run `mkcontent.py`, commit and push. The app picks it up on the next open, no reinstall.

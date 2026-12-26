# The Department of Consequences

A family museum of one woman's sayings, housing a solemn government office. Each saying is a regulation in two halves: the deed, and a consequence that has nothing to do with it. Read `private/brief.md` for who she is, what has been decided and **whether it has been published yet**.

It will live at https://noelthomas28.github.io/consequences/, from the public repo `noelthomas28/consequences`. **Never publish for the first time without a clear yes from the owner.**

## Adding a saying when told one
1. Once published, `git pull` first. Sayings also arrive from the staff desk on a phone.
2. `node tools/register.mjs add '{"saying":"...","original":"...","reason":"...","caught":"..."}'`
   Only `saying` is required, word for word, both halves. It prints where it split the two; if that's wrong, pass `"turn"`: the position of the word where the consequence starts, counting from 0, or `null` if she doesn't say what happens. `original` is her own wording, with `"originalTurn"` to split it the same way.
3. `sh tools/publish.sh "Add a regulation"`

To edit or remove: `node tools/register.mjs open`, change `private/register.json`, `node tools/register.mjs seal`, publish.

**Never invent** a saying, a reason, a consequence, a translation into her language, or a fact about her. What isn't known is shown as "not yet disclosed" or "not yet on file".

## How it works
| File | What it does |
|---|---|
| `js/rules.js` | Finds the two halves of a saying, numbers them, matches words |
| `js/posters.js` | About 60 pictures and the words that choose them, the inks, the poster and its flap |
| `js/office.js` | The door, the rooms, the noticeboard |
| `js/incident.js`, `js/exam.js` | The incident desk with its lizard; the examination |
| `js/notice.js`, `js/report.js` | The picture sent to the family chat; sayings sent in by the family |
| `js/desk.js`, `desk.html` | The staff desk: the form that saves to GitHub |
| `js/vault.js`, `js/visit.js` | The lock; remembering a device, sharing, fonts |

- `data/register.json` is the one true copy; `private/` is a working copy. If `private/key.txt` is missing, run `open` with `ANSWER` set to the end of the sentence on the door.
- The examination appears by itself at four different known consequences. Search appears at ten sayings.
- A regulation's number and colours come from its place in the list, so removing one renumbers the rest.
- `pictures` holds the picture names for the two halves; empty means chosen from the words, `letters` means words only.
- One rule has `door: true` (it's the question at the entrance) and `witness: true` (the lizard's stamp depends on it).
- **To change the door:** move `door: true` to another rule, rewrite `private/answers.json`, change the sentence and "then" in `index.html` and the picture name in `js/office.js`, then `node tools/register.mjs relock`. Everyone has to answer again, and old invitation links stop working. Remake `assets/preview.png`, which shows the question.

## Portraits
Three pictures: `director` (4:5, over the noticeboard), `desk` (5:4, transparent, behind the counter) and `seal` (square, stamped on notices). The owner makes them with an image tool from real photos, using `private/portrait-prompts.md`, and saves them in `private/portraits/new/`. Never draw or retouch her yourself: give the owner a correction to paste in.
1. Crop and compress each to WebP (`cwebp` and `sips` are installed), about 400 KB for all three. If "transparent" came back with a background, remove it.
2. Save them as `private/portraits/<name>.webp` and run `node tools/register.mjs seal`. Placeholders disappear by themselves.
3. Check that the descriptions (`data-alt`) in `js/office.js` still match the pictures.

## Testing
- `node tools/test.mjs` takes under a minute: 1, 5 and 100 sayings and the real ones, five sizes, keyboard, no motion, no connection, no Google, and the staff desk. `quick` uses the real sayings only. `live` checks the published site.
- Then look at the pictures it saves. Cut-off hints and a stamp below the fold both passed every check.
- iPhone Safari, the real share menu and saving to the real GitHub can't be tested on this Mac. Ask the owner to look.

## Rules
- This repo is public. Her name, the sayings, the portraits and the answer to the door may only appear inside `data/` (encrypted) or `private/` (git-ignored). The one exception is the first half of the saying on the door. `tools/check.mjs` enforces it for files, commit messages and email addresses, but only for exact phrases: keep hints about what she says out of comments, tests and placeholders too.
- `sh tools/publish.sh` is the only way to publish.
- The tone is a real government office taking itself completely seriously. The jokes are about the department and the family who break rules, never about the rules or her belief in them. Don't call them silly, and don't state where one comes from without a source.
- Nothing smaller than 17px. She will read it herself.
- Portraits stay in their own file: the staff desk re-uploads `data/register.json` on every save, and GitHub's API stops returning a file's contents above 1 MB.
- Anything saved through GitHub's API must name the no-reply `committer`, as `js/desk.js` does. Otherwise GitHub publishes the account's real email address. This Mac's default git identity is also the real one, so keep the no-reply address set in this folder.

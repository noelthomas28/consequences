# The Department of Consequences

A family museum of one woman's sayings, housing a solemn government office. Each saying is a regulation in two halves: the deed, and a consequence that has nothing to do with it. Read `private/brief.md` for who she is, what has been decided and **who may be told about it yet**.

It is live at https://noelthomas28.github.io/consequences/, from the public repo `noelthomas28/consequences`. **Show the owner any change to the look, pictures or wording, and publish it only after a clear yes.**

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
| `js/pictures.js` | The 62 drawings, and the words that choose them |
| `js/made.js` | Which drawings a made picture replaces. Written by `tools/pictures.mjs` |
| `js/posters.js` | The card: picture, words, then the consequence once it's opened |
| `js/office.js` | The door, the rooms, the regulations |
| `js/incident.js`, `js/exam.js` | The incident desk with its lizard; the examination |
| `js/notice.js`, `js/report.js` | The picture sent to the family chat; sayings sent in by the family |
| `js/desk.js`, `desk.html` | The staff desk: the form that saves to GitHub |
| `js/vault.js`, `js/visit.js` | The lock; remembering a device, sharing, fonts |

- `data/register.json` is the one true copy; `private/` is a working copy. If `private/key.txt` is missing, run `open` with `ANSWER` set to the end of the sentence on the door.
- The examination appears by itself at four different known consequences. Search appears at ten sayings.
- A regulation's number comes from its place in the list, so removing one renumbers the rest.
- `pictures` holds the picture names for the two halves; empty means chosen from the words, `letters` means words only.
- One rule has `door: true` (it's the question at the entrance) and `witness: true` (the lizard's stamp depends on it).
- **To change the door:** move `door: true` to another rule, rewrite `private/answers.json`, change the sentence in `index.html`, then `node tools/register.mjs relock`. Everyone has to answer again, and old invitation links stop working. Remake `assets/preview.png`, which shows the question.

## The look
- Near-white page, thin lines, rounded white cards. Source Serif 4 for titles and sayings, Figtree for the rest, Anek Malayalam for her own words. Terracotta for the main button and the consequence.
- **Pictures and words each get their own row or column. Never lay one over the other**, balance lines, or size lettering by the width of its card: words once ran over the pictures in the owner's Safari, and the cause was never found.
- The title is "Department of Consequences". The owner doesn't want "museum" on the site.
- The lizard in the peaked cap is the Department's clerk. It says the Department's lines in speech bubbles, so nobody puts words in her mouth.

## Pictures
All are outlined, softly coloured and drawn in a 200 x 200 square with ground either side. The owner is making better ones in their own time from `private/picture-prompts.md`. When they say they've added some:
1. Look at each one in `private/pictures/`: it must match the drawings' style, and have no writing, no real person and nothing personal in it, because these pictures are public.
2. `node tools/pictures.mjs`. It puts them on the site in place of the drawings with the same names, and says which file names it couldn't match.
3. Test, look, and ask before publishing.

If a picture is added to `js/pictures.js`, add its prompt too.

## Portraits
Three pictures: `director` (4:5, shown in a circle at the top), `desk` (5:4, transparent, at the incident desk) and `seal` (square, stamped on notices). The owner makes them with an image tool from real photos, using `private/portrait-prompts.md`, and saves them in `private/portraits/new/`. Never draw or retouch her yourself: give the owner a correction to paste in.
1. Crop and compress each to WebP (`cwebp` and `sips` are installed), about 400 KB for all three. If "transparent" came back with a background, remove it.
2. Save them as `private/portraits/<name>.webp` and run `node tools/register.mjs seal`. Placeholders disappear by themselves.
3. Check that the descriptions (`data-alt`) in `js/office.js` still match the pictures.

## Testing
- `swift tools/safari.swift` checks in Safari's own engine that words and pictures stay apart, that opened cards can be read, and that the lizard is on screen when it calls. About 15 seconds.
- `node tools/test.mjs` takes under a minute: 1, 5 and 100 sayings and the real ones, five sizes, keyboard, no motion, no connection, no Google, and the staff desk. `quick` uses the real sayings only. `live` checks the published site.
- Then look at the pictures both save. Blank cards and a tab broken mid-word both passed every check at first.
- iPhone Safari, the real share menu and saving to the real GitHub can't be tested on this Mac. Ask the owner to look.

## Rules
- This repo is public. Her name, the sayings, the portraits and the answer to the door may only appear inside `data/` (encrypted) or `private/` (git-ignored). The one exception is the first half of the saying on the door. `tools/check.mjs` enforces it for files, commit messages and email addresses, but only for exact phrases: keep hints about what she says out of comments, tests and placeholders too.
- `sh tools/publish.sh` is the only way to publish.
- The tone is mock-authoritarian: an office hugely proud of never having had a doubt, that cheerfully ignores every reason it might be wrong ("Science raised some concerns. Science was not invited."). The joke is always the Department or the reader, never her, her belief or the tradition. A joke never hides what a button does. Don't call the sayings silly, and don't state where one comes from without a source.
- Nothing smaller than 17px. She will read it herself.
- Portraits stay in their own file: the staff desk re-uploads `data/register.json` on every save, and GitHub's API stops returning a file's contents above 1 MB.
- Anything saved through GitHub's API must name the no-reply `committer`, as `js/desk.js` does. Otherwise GitHub publishes the account's real email address. This Mac's default git identity is also the real one, so keep the no-reply address set in this folder.

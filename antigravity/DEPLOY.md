# Deploy job: put the game on Cloudflare

You are putting a finished browser game online. It is a static website: no server, no database, no secrets, no environment variables other than the Node version.

## House rules

- **Do not change any game file.** If something needs changing, say what and stop.
- **Don't touch any other Cloudflare project,** domain or setting.
- **Free plan only.** Don't add a card, buy a domain, or accept new terms. Stop and ask first.
- Keep the GitHub repository **private**. Only the built game goes online.
- Never print a token, key or account number.
- If a step fails, copy the last lines of the error into your answer and stop. Don't try a different setup on your own.

## What to make

| Setting | Value |
|---|---|
| Kind | **Cloudflare Pages** project, **connected to GitHub** |
| Project name | `godmarket` |
| Repository | `Mkzay/godmarket` |
| Production branch | `main` |
| Framework preset | None |
| Build command | `npm run build` |
| Output folder | `dist` |
| Environment variable | `NODE_VERSION` = `22` |

It has to be connected to GitHub, so that every new push goes online by itself. A project made by uploading files can't be switched to GitHub later, so **don't use a direct upload** unless the person says yes.

If Cloudflare can't see the repository, the person has to allow it on GitHub: Settings, Applications, Cloudflare Workers and Pages, then add `godmarket`. Ask them to do that, and wait.

## Check it before you say it's done

1. The deployment says **Success**, and it was built from the newest commit on `main`.
2. The address opens and shows the title screen, with pictures.
3. Starting a new game plays the opening, with the narrator's voice.
4. These answer with "200" and are not web pages: one picture from `/art/` and one recording from `/voice/`.
5. The browser console shows no errors.
6. `/docs/world/brief.md` must **not** show the project's notes.

## When you finish

Tell the person:

- the live address (Cloudflare adds a few letters if `godmarket` is taken, so copy it exactly)
- the commit it was built from
- the result of each check above

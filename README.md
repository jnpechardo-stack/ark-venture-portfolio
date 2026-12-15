# ARK Venture Portfolio Map (prototype)

A phone and computer web app, with no server and no AI: score ventures on 17 statements, see them on a portfolio map, and get a suggested stance and next steps for each. Data stays in the browser of whoever enters it.

Prototype by Jason Pechardo, proposed to ARK Solves. Not an official ARK product. The "ARK" wordmark is a text stand-in.

**This repository is public and holds app files only. Never add venture data, backups or exports.**

- Wording and scoring: `app.js` (wording), `scoring.js` (rules, from the Venture Map app). Look: `theme.css`.
- After changing any app file run `node test/stamp.js`, or installed apps keep the old copy.
- Preview: `python3 -m http.server 8000`.

Method: Osterwalder, Pigneur, Etiemble and Smith, *The Invincible Company* (2020).

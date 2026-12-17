# ARK Venture Portfolio Map (prototype)

A phone and computer web app with no server, no account, no database and no AI:

- **Questionnaire** (`index.html`): a graduate group, with its ARK coach, answers 17 questions about its venture, sees where it sits on the portfolio map, and sends the answers by email or text.
- **Portfolio map** (`map.html`): ARK staff import the answers, score ventures, compare them, and see where to invest (stance per venture, budget split, what is working across ventures).

Method: adapted from the *Invincible Company* scorecard, Osterwalder, Pigneur, Etiemble and Smith, *The Invincible Company* (2020). Each venture is placed by the size of the prize (opportunity value, 0 to 10) and the evidence that it will work (risk reduction across desirability, viability, feasibility and adaptability, 0 to 130).

Prototype by Jason Pechardo, proposed to ARK Solves. Not an official ARK product. The "ARK" wordmark is a text stand-in until ARK supplies its logo file.

## Light on data, kept on the device
- Data is kept only in the browser of whoever uses the app (localStorage). Nothing is uploaded, synced or tracked.
- A submission is a few kilobytes of text, sent by the person's own email or chat app, only when they choose.
- The app itself is small, uses system fonts (nothing extra to download) and works offline after the first visit.

**This repository is public and holds app files only. Never add venture data, submissions or backups.**

## Change it
- Wording and score examples: `data.js`. Scoring rules, labels and next steps: `scoring.js`. Look: `theme.css`.
- Submissions go to nobody by default: the email opens with an empty "To" line. When ARK names an address, set `ARK_TO` in `form.js`.
- After changing any app file, run `node test/stamp.js`, or installed apps keep the old copy.
- Test: `NODE_PATH=<folder with playwright-core>/node_modules node test/test.js`
- Preview: `python3 -m http.server 8000`, then open http://localhost:8000

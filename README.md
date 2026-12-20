# Genre Mixer

A small browser app for game design practice. It rolls a mix of genres and, if you turn them on, a theme, twist, emotion, mechanic and art style. Design a game around the combo, then save it with notes.

## Features

- Deal 2 to 4 genre cards. Add Theme, Twist, Emotion, Mechanic or Art style cards from the deck tray.
- Click a card to redraw it. Right-click or long-press a card (or use its lock button) to keep it on the next deal.
- Step back and forward through your last 50 hands with the arrow buttons or the arrow keys.
- Write a pitch next to the hand. Drafts save as you type, one draft per hand.
- "Add pitch template" fills in prompts: core loop, player fantasy, hook, first prototype, biggest risk.
- Save hands to your deck. Give each one a status (Idea, Prototyping, Dropped) and a 1–5 star rating, then search, filter and sort them.
- Copy a share link that holds the hand, title and notes in the URL.
- Copy any hand as Markdown for Discord, Notion or a design doc.
- Built-in cards are based on Steam tags. Add your own in "Edit the deck".
- Export and import everything as JSON.

### Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Space` | Deal a new hand |
| `1`–`9` | Lock or unlock that card |
| `Shift` + `1`–`9` | Redraw that card |
| `←` / `→` | Previous or next hand |
| `S` | Save the pitch |
| `Esc` | Leave a text field |
| `?` | Show shortcuts |

All data stays in your browser's `localStorage`. Export now and then to keep a backup.

## Run locally

Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Host on GitHub Pages

1. Create a GitHub repository and push these files to the `main` branch.
2. In the repository, go to **Settings > Pages**.
3. Under **Build and deployment**, set **Source** to "Deploy from a branch", choose `main` and `/ (root)`, then save.
4. After a minute the site is live at `https://<your-username>.github.io/<repo-name>/`.

## Change the word lists

Edit `data.js` to change the built-in words. To add words without editing code, use the **Word pools** panel in the app.

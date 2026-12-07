# Zookie Clicker

Click the Zookie. Gain points. Conquer.

Click or tap the portrait to earn Zookies. Buy upgrades to earn more per click or generate Zookies each second while the game is open and visible. Purchases add skins to the collection, and secret skins unlock at lifetime earnings milestones. Select an unlocked skin to equip it. Progress is saved in the current browser.

## Run locally

Run `python3 -m http.server 8000` from the project root, then open `http://localhost:8000`.

## Deploy to Vercel

Import this GitHub repository as a new Vercel project. Leave the root directory at the repository root, choose the **Other** framework preset, and leave Build Command and Output Directory at their defaults. The project uses static HTML, CSS and JavaScript and needs no environment variables.

## Game balance

The Figma mockup provides the starting prices and upgrade effects. Repeat purchases increase in price by 15% per level, rounded up. The game starts from zero with the original Zookie equipped. The collection tracks six upgrade skins and four secret skins.

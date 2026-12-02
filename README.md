# Multiverse Draft Arena — Multiplayer Edition

This package adds online rooms to your existing game.

## Easiest way to put it online (free starter hosting)

1. Create a free account at https://render.com and https://github.com if you do not already have them.
2. Upload the contents of this folder to a new GitHub repository (the `public` folder must remain beside `server.js`).
3. In Render, choose **New + → Blueprint**, connect that repository, and accept the `render.yaml` settings.
4. Wait for Render to finish deploying. It gives you a public website address.
5. Open that address. Click **Create Room** and send the six-character room code to your opponent. They open the same address and click **Join Room**.

The first player is Player 1 and can start the battle. The second player is Player 2. A third visitor can spectate. Each player drafts their own team; each assigns debuffs to the opposing team's characters.

## AI key
The existing character lookup, debuff analysis, and battle judge still use the Gemini API from the original game. Each browser stores its own Gemini key locally. Player 1 needs a key to run the battle; a player also needs a key if they want to use the **Scan** button for debuffs. You can still type debuffs without scanning them.

## Run locally (optional)
Install Node.js 18 or newer, open a terminal in this folder, and run:

    npm install
    npm start

Then open http://localhost:3000. For a friend outside your home network, deploy it using the steps above; localhost is not a public address.

## Notes
- Rooms are temporary and stored in server memory. They disappear if the server restarts or goes to sleep.
- This is a casual game room, not a secure competitive service. Do not put secrets or sensitive information in it.

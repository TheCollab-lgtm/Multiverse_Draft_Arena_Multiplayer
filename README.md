# Multiverse Draft Arena — V10 Multiplayer

This build uses the V10 game frontend with the repository's Socket.IO room server and PixelLab API endpoint.

## Deploy
Push the contents of this folder to your GitHub repository. Render should use:
- Build command: `npm install`
- Start command: `npm start`
- Health check: `/health`

Keep `PIXELLAB_API_KEY` set in Render Environment Variables. The key is read only by `server.js` and is never sent to the browser.

## Pixel Art Gallery
Generated art is automatically stored in IndexedDB in the browser that generated it. It remains available after refreshes, closing the browser, and Render restarts. It is browser/device-specific and does not automatically transfer to another device or browser. Clear-site-data actions can erase it.

## Multiplayer
Create a room and share the six-character code. Rooms are in server memory and disappear when the Render service restarts or sleeps.

## Local run
Node.js 18+: `npm install`, then `npm start`; open `http://localhost:3000`.

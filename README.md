# Greg's Games Social: website

The React website for [cards-game-engine](https://github.com/groths89/cards-game-engine), which serves it
together with the API. See that repo's README for how to run and deploy the two.

```bash
npm install
npm start        # http://localhost:3000, forwards /api and /socket.io to localhost:8080
npm test
npm run build    # the server picks up build/ from here when the repos sit side by side
```

## Where things are

- `src/components/game-ui/table/`: the 3D table. `TableScene.js` is the Three.js scene, `cardTextures.js`
  draws the cards, and `Table2D.js` is the fallback for browsers without WebGL.
- `src/components/games/`: one folder per game.
- `src/contexts/`: who is playing (`AuthContext`) and the current room and game (`GameContext`).
- `src/index.css`, `src/App.css`: colors, fonts, buttons and panels.

// Used by `npm start` only: sends API and live-play traffic to the local server.
// The simpler "proxy" setting in package.json doesn't forward WebSockets.
const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = (app) => {
    app.use(createProxyMiddleware(['/api', '/socket.io'], { target: 'http://127.0.0.1:8080', ws: true }));
};

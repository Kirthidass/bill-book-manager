import { startServer } from './start.js';

export { startServer };

startServer({
  port: Number(process.env.PORT || 5000),
  serveFrontend: process.env.SERVE_FRONTEND === 'true',
});
import app from './app';
import { config } from './config';
import { initializeDatabase } from './db/init';

function startServer() {
  try {
    initializeDatabase();

    const server = app.listen(config.port, () => {
      console.log(`[InsightCart Backend] Server running on http://localhost:${config.port}`);
      console.log(`[InsightCart Backend] Environment: ${process.env.NODE_ENV || 'development'}`);
    });

    process.on('SIGTERM', () => {
      console.log('SIGTERM signal received: closing HTTP server');
      server.close(() => {
        console.log('HTTP server closed');
      });
    });
  } catch (error) {
    console.error('Fatal error starting server:', error);
    process.exit(1);
  }
}

startServer();

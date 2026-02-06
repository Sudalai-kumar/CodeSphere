import express from 'express';
import profileRoutes from './routes/profile.routes';

const app = express();
app.use('/api/profile', profileRoutes);

console.log('Profile routes registered!');
console.log('Testing route stack...');

// List all registered routes
app._router.stack.forEach((middleware: any) => {
  if (middleware.route) {
    console.log(`Route: ${middleware.route.path}`);
  } else if (middleware.name === 'router') {
    console.log(`Router mounted at: ${middleware.regexp}`);
    middleware.handle.stack.forEach((handler: any) => {
      if (handler.route) {
        console.log(`  - ${Object.keys(handler.route.methods)} ${handler.route.path}`);
      }
    });
  }
});

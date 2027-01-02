import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { allowedCorsOrigins } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { generalApiLimiter } from './middleware/rateLimit.js';
import { adminRouter } from './routes/admin.js';
import { checkoutRouter, providerWebhookHandler } from './routes/checkout.js';
import { ordersRouter } from './routes/orders.js';
import { publicRouter } from './routes/public.js';
import { logMetaCapiStartupStatus } from './services/metaCapi.js';

export function createApp() {
  logMetaCapiStartupStatus();
  const app = express();

  // Trust proxy for accurate rate limiting behind Render/Railway/Vercel proxies
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'script-src': [
            "'self'",
            'https://www.clarity.ms',
            'https://*.clarity.ms',
            'https://connect.facebook.net',
            'https://www.facebook.com',
          ],
          'connect-src': [
            "'self'",
            'https://www.clarity.ms',
            'https://*.clarity.ms',
            'https://connect.facebook.net',
            'https://www.facebook.com',
          ],
          'img-src': [
            "'self'",
            'data:',
            'https://www.clarity.ms',
            'https://*.clarity.ms',
            'https://connect.facebook.net',
            'https://www.facebook.com',
          ],
        },
      },
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedCorsOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error('Origin not allowed by CORS'));
        }
      },
      credentials: true,
    })
  );

  // IMPORTANT: Webhook route MUST be mounted before express.json() so it receives the raw Buffer
  app.post('/api/webhooks/:provider', ...providerWebhookHandler);

  app.use(express.json({ limit: '1mb' }));
  app.use('/api', generalApiLimiter);

  app.use('/api', publicRouter);
  app.use('/api/checkout', checkoutRouter);
  app.use('/api/orders', ordersRouter);
  app.use('/api/admin', adminRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();
export default app;

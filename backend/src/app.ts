import cors from 'cors';
import express from 'express';
import * as helmetModule from 'helmet';
import { allowedCorsOrigins } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { generalApiLimiter } from './middleware/rateLimit.js';
import { adminRouter } from './routes/admin.js';
import { checkoutRouter, razorpayWebhookHandler } from './routes/checkout.js';
import { ordersRouter } from './routes/orders.js';
import { publicRouter } from './routes/public.js';

type HelmetFn = typeof helmetModule.default;

export function createApp() {
  const app = express();
  const helmetMiddleware: HelmetFn =
    typeof (helmetModule as unknown) === 'function'
      ? (helmetModule as unknown as HelmetFn)
      : helmetModule.default;

  // Trust proxy for accurate rate limiting behind Render/Railway/Vercel proxies
  app.set('trust proxy', 1);

  app.use(
    helmetMiddleware({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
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
  app.post('/api/webhooks/razorpay', ...razorpayWebhookHandler);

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

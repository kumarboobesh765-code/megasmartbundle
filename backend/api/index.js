import app from '../dist/app.js';

// Preserve the raw request stream so Razorpay webhook HMAC verification
// (express.raw in src/routes/checkout.ts) receives the exact unparsed body.
export const config = {
  api: {
    bodyParser: false,
  },
};

export default app;

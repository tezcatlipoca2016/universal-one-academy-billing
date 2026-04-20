import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { startReminderCron } from "../services/reminderCron";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  const server = createServer(app);

  // Stripe webhook MUST come before express.json() to get raw body
  app.post("/api/stripe/webhook", express.raw({ type: "application/json" }), async (req, res) => {
    const sig = req.headers["stripe-signature"];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!sig || !webhookSecret) {
      res.status(400).send("Missing signature or secret");
      return;
    }
    let event: import("stripe").Stripe.Event;
    try {
      const { default: Stripe } = await import("stripe");
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "", { apiVersion: "2026-01-28.clover" });
      event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    } catch (err) {
      console.error("[Stripe Webhook] Signature verification failed:", err);
      res.status(400).send("Webhook signature verification failed");
      return;
    }
    if (event.id.startsWith("evt_test_")) {
      console.log("[Stripe Webhook] Test event detected");
      res.json({ verified: true });
      return;
    }
    try {
      if (event.type === "checkout.session.completed") {
        const session = event.data.object as import("stripe").Stripe.Checkout.Session;
        const invoiceId = parseInt(session.metadata?.invoiceId ?? "0");
        const parentId = parseInt(session.metadata?.parentId ?? "0");
        if (invoiceId && parentId && session.amount_total) {
          const { updateInvoice, createPayment, getInvoiceById } = await import("../db");
          const invoice = await getInvoiceById(invoiceId);
          if (invoice) {
            const amount = (session.amount_total / 100).toFixed(2);
            const newPaid = (parseFloat(invoice.paidAmount ?? "0") + parseFloat(amount)).toFixed(2);
            const newStatus = parseFloat(newPaid) >= parseFloat(invoice.totalAmount) ? "paid" : "partial";
            await updateInvoice(invoiceId, {
              paidAmount: newPaid,
              status: newStatus as any,
              stripePaymentIntentId: session.payment_intent as string,
            });
            await createPayment({
              invoiceId,
              parentId,
              amount,
              method: "stripe",
              transactionReference: session.payment_intent as string,
              paidAt: new Date(),
            });
          }
        }
      }
      res.json({ received: true });
    } catch (err) {
      console.error("[Stripe Webhook] Processing error:", err);
      res.status(500).send("Webhook processing failed");
    }
  });

  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  // OAuth callback under /api/oauth/callback
  registerOAuthRoutes(app);
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
    // Start the daily overdue reminder cron job
    startReminderCron();
  });
}

startServer().catch(console.error);

import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import {
  validateApiKey,
  testServeManagerConnection,
  saveApiConfig,
  getApiConfig,
  getJobs,
  getJob,
  getClients,
  getServers,
  getInvoices,
  createJob,
  updateJob,
  getAnalytics,
  downloadDocument
} from "./routes/servemanager";
import {
  getCustomer,
  getPaymentMethods,
  createPaymentIntent,
  confirmPaymentIntent,
  createSetupIntent,
  handleWebhook
} from "./routes/payments";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);

  // ServeManager API routes
  app.post("/api/servemanager/validate-key", validateApiKey);
  app.post("/api/servemanager/test-connection", testServeManagerConnection);
  app.post("/api/servemanager/config", saveApiConfig);
  app.get("/api/servemanager/config", getApiConfig);

  // Data endpoints
  app.get("/api/servemanager/jobs", getJobs);
  app.get("/api/servemanager/jobs/:jobId", getJob);
  app.post("/api/servemanager/jobs", createJob);
  app.patch("/api/servemanager/jobs/:jobId", updateJob);

  app.get("/api/servemanager/clients", getClients);
  app.get("/api/servemanager/servers", getServers);
  app.get("/api/servemanager/invoices", getInvoices);
  app.get("/api/servemanager/analytics", getAnalytics);
  app.get("/api/servemanager/documents/:documentId/download", downloadDocument);

  return app;
}

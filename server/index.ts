import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import {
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
  getAnalytics
} from "./routes/servemanager";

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

  return app;
}

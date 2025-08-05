import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";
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
  downloadDocument,
  proxyUrl,
  getAccount,
  getEmployees,
  getCompanies,
  createCompany,
  createInvoice,
  uploadDocuments,
} from "./routes/servemanager";
import {
  getCustomer,
  getPaymentMethods,
  createPaymentIntent,
  confirmPaymentIntent,
  createSetupIntent,
  handleWebhook,
} from "./routes/payments";
import { uploadDocument as uploadDocumentOld } from "./routes/upload";
import {
  startMigration,
  getMigrationStatus,
  checkMigrationCompleted,
  getLocalJobs,
  getLocalClients,
  getLocalServers,
  getLocalInvoices,
  serveLocalDocument,
} from "./routes/migration";
import {
  upload as documentsUpload,
  uploadDocument,
  getDocument,
  serveDocument,
  getDocumentsByJob,
  deleteDocument,
  listDocuments,
} from "./routes/documents";
import { simpleUpload, handleSimpleUpload } from "./routes/simpleUpload";
import {
  getLocalClients,
  createLocalClient,
  updateLocalClient,
  deleteLocalClient,
  getLocalClient,
} from "./routes/localClients";
import {
  getEmployees,
  getEmployeeById,
  createNewEmployee,
  updateEmployee,
  deleteEmployee,
  deactivateEmployee,
  reactivateEmployee,
} from "./routes/employees";
import {
  getLocalJobs,
  createLocalJob,
  updateLocalJob,
  deleteLocalJob,
  getLocalJob,
} from "./routes/localJobs";
import {
  getLocalServers,
  createLocalServer,
  updateLocalServer,
  deleteLocalServer,
  getLocalServer,
} from "./routes/localServers";
import {
  radarAutocomplete,
  radarGeocode,
  radarReverseGeocode,
  radarRoute,
  radarCreateGeofence,
  radarTrack,
  radarTrips,
  radarStatus,
  radarCountyLookup,
  radarCountyZipDiscovery,
  nominatimCountyZipDiscovery,
  nominatimZipToCounty,
} from "./routes/radar";
import {
  hudCountyZipLookup,
  hudZipToCounty,
  hudClearCache,
} from "./routes/hudZipData";
import {
  getBillingData,
  updateBillingAlerts,
  getApiCostBreakdown,
} from "./routes/apiBilling";
import {
  getLocalCourts,
  createLocalCourt,
  updateLocalCourt,
  deleteLocalCourt,
} from "./routes/localCourts";
import {
  getLocalCases,
  createLocalCase,
  updateLocalCase,
  deleteLocalCase,
  getLocalCase,
} from "./routes/localCases";
import { createSampleData, getSampleDataStatus } from "./routes/sampleData";
import { clearAllData, checkEmails } from "./routes/cleanup";
import {
  getWorkspaces,
  createWorkspace,
  getWorkspace,
  getWorkspaceBySubdomain,
  updateWorkspace,
  deleteWorkspace,
  updateWorkspaceUsage,
  checkSlugAvailability,
  autoCreateWorkspace,
} from "./routes/supabaseWorkspaces";
import {
  getSubscriptionPlans,
  getAllSubscriptionPlans,
  createSubscriptionPlan,
  updateSubscriptionPlan,
  deleteSubscriptionPlan,
  initializeDefaultPlans,
} from "./routes/subscriptionPlans";
import {
  broadcastJobToHive,
  getHiveJobs,
  placeBidOnHiveJob,
  getBidsForHiveJob,
  acceptHiveBid,
  getAssignedHiveJobs,
  completeHiveJob,
} from "./routes/hive";
import {
  getUsers,
  createUser,
  authenticateUser,
  updateUser,
  deleteUser,
  getUser,
} from "./routes/users";
import { initializeSystem, getSystemStatus } from "./routes/initialization";
import { registerWorkspace, checkAvailability } from "./routes/registration";
import { initializeWorkspace } from "./routes/workspaceInit";
import {
  checkDomainAvailability,
  setupCustomDomain,
  verifyCustomDomain,
  getCustomDomainStatus,
  removeCustomDomain,
} from "./routes/customDomains";
import {
  storeAuditLog,
  getAuditLogs,
  getAuditStats,
  exportAuditLogs,
  cleanupAuditLogs,
  getRetentionStats,
  archiveAuditLogs,
} from "./routes/auditLogs";
import {
  getLocalProducts,
  createLocalProduct,
  updateLocalProduct,
  deleteLocalProduct,
} from "./routes/localProducts";
import {
  getLocalApiKeys,
  createLocalApiKey,
  toggleApiKey,
  deleteLocalApiKey,
} from "./routes/localApiKeys";
import {
  getLocalWebhooks,
  createLocalWebhook,
  toggleWebhook,
  testWebhook,
  deleteLocalWebhook,
} from "./routes/localWebhooks";
import {
  getLocalTemplates,
  createLocalTemplate,
  updateLocalTemplate,
  deleteLocalTemplate,
} from "./routes/localTemplates";
import {
  getLocalPayables,
  createLocalPayable,
  updateLocalPayable,
  deleteLocalPayable,
} from "./routes/localPayables";
import {
  getLocalCategories,
  createLocalCategory,
  updateLocalCategory,
  deleteLocalCategory,
} from "./routes/localCategories";
import {
  getLocalJobTypes,
  createLocalJobType,
  updateLocalJobType,
  deleteLocalJobType,
} from "./routes/localJobTypes";
import {
  getLocalRecipients,
  getLocalRecipient,
  createLocalRecipient,
  updateLocalRecipient,
  deleteLocalRecipient,
  addRecipientAddress,
  addRecipientContact,
  searchLocalRecipients,
} from "./routes/localRecipients";
import {
  getLocalAttempts,
  getLocalAttempt,
  createLocalAttempt,
  updateLocalAttempt,
  deleteLocalAttempt,
  addAttemptAttachment,
  finalizeAttempt,
  approveAttempt,
  getAttemptStats,
  getJobAttempts,
} from "./routes/localAttempts";
import serverAssignmentRoutes from "./routes/serverAssignment";
import attemptsRoutes from "./routes/attempts";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json({ limit: "10mb" })); // Increased limit for workspace settings
  app.use(express.urlencoded({ extended: true, limit: "10mb" }));

  // Serve static files from uploads directory
  app.use("/uploads", express.static("public/uploads"));

  // Multer for handling multipart/form-data uploads
  const upload = multer({ storage: multer.memoryStorage() });

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);

  // Client IP endpoint for audit logging
  app.get("/api/client-ip", (req, res) => {
    const clientIP =
      req.ip ||
      req.connection.remoteAddress ||
      req.socket.remoteAddress ||
      (req.headers["x-forwarded-for"] as string)?.split(",")[0] ||
      "unknown";
    res.json({ ip: clientIP });
  });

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
  app.post("/api/servemanager/uploads", upload.single("file"), uploadDocuments);
  app.post(
    "/api/upload-document",
    upload.single("fileToUpload"),
    uploadDocument,
  );

  app.get("/api/servemanager/clients", getClients);
  app.get("/api/servemanager/servers", getServers);
  app.get("/api/servemanager/invoices", getInvoices);
  app.post("/api/servemanager/invoices", createInvoice);
  app.get("/api/servemanager/analytics", getAnalytics);
  app.get("/api/servemanager/account", getAccount);
  app.get("/api/servemanager/employees", getEmployees);
  app.get("/api/servemanager/companies", getCompanies);
  app.post("/api/servemanager/companies", createCompany);
  app.get("/api/servemanager/documents/:documentId/download", downloadDocument);
  app.get(
    "/api/servemanager/invoices/:invoiceId/download",
    (req, res, next) => {
      console.log(`Invoice download request for ID: ${req.params.invoiceId}`);
      console.log(`Full URL: ${req.url}`);
      console.log(`Route params:`, req.params);
      downloadDocument(req, res, next);
    },
  );

  // Generic proxy for any URL (mainly S3 documents)
  app.get("/api/proxy", proxyUrl);

  // Test route to verify routing works
  app.get("/api/test/invoice/:id", (req, res) => {
    res.json({ message: `Invoice test route works for ID: ${req.params.id}` });
  });

  // Migration routes
  app.post("/api/migration/start", startMigration);
  app.get("/api/migration/status", getMigrationStatus);
  app.get("/api/migration/completed", checkMigrationCompleted);

  // Local data routes (after migration)
  app.get("/api/local/jobs", getLocalJobs);
  app.get("/api/local/clients", getLocalClients);
  app.get("/api/local/servers", getLocalServers);
  app.get("/api/local/invoices", getLocalInvoices);
  app.get("/api/local/documents/:documentId", serveLocalDocument);

  // Document management routes - Simple upload that actually works
  app.post(
    "/api/documents/upload",
    simpleUpload.single("document"),
    handleSimpleUpload,
  );
  app.get("/api/documents", listDocuments);
  app.get("/api/documents/:documentId", getDocument);
  app.get("/api/documents/:documentId/download", serveDocument);
  app.get("/api/documents/job/:jobId", getDocumentsByJob);
  app.delete("/api/documents/:documentId", deleteDocument);

  // Local client management routes
  app.get("/api/clients", getLocalClients);
  app.post("/api/clients/create", createLocalClient);
  app.get("/api/clients/:clientId", getLocalClient);
  app.put("/api/clients/:clientId", updateLocalClient);
  app.delete("/api/clients/:clientId", deleteLocalClient);

  // Employee management routes
  app.get("/api/employees", getEmployees);
  app.post("/api/employees", createNewEmployee);
  app.get("/api/employees/:id", getEmployeeById);
  app.put("/api/employees/:id", updateEmployee);
  app.delete("/api/employees/:id", deleteEmployee);
  app.post("/api/employees/:id/deactivate", deactivateEmployee);
  app.post("/api/employees/:id/reactivate", reactivateEmployee);

  // Local job management routes
  app.get("/api/jobs", getLocalJobs);
  app.post("/api/jobs", createLocalJob);
  app.post("/api/jobs/create", createLocalJob);
  app.get("/api/jobs/:jobId", getLocalJob);
  app.put("/api/jobs/:jobId", updateLocalJob);
  app.delete("/api/jobs/:jobId", deleteLocalJob);

  // Local server management routes
  app.get("/api/servers", getLocalServers);
  app.post("/api/servers/create", createLocalServer);
  app.get("/api/servers/:serverId", getLocalServer);

  // Radar.io API proxy routes
  app.get("/api/radar/search/autocomplete", radarAutocomplete);
  app.get("/api/radar/geocode/forward", radarGeocode);
  app.get("/api/radar/geocode/reverse", radarReverseGeocode);
  app.get("/api/radar/route/matrix", radarRoute);
  app.post("/api/radar/geofences", radarCreateGeofence);
  app.post("/api/radar/track", radarTrack);
  app.get("/api/radar/trips", radarTrips);
  app.get("/api/radar/county-lookup", radarCountyLookup);
  app.get("/api/radar/county-zip-discovery", radarCountyZipDiscovery);
  app.get("/api/nominatim/county-zip-discovery", nominatimCountyZipDiscovery);
  app.get("/api/nominatim/zip-to-county", nominatimZipToCounty);
  app.get("/api/radar/status", radarStatus);

  // HUD USPS ZIP Code Crosswalk routes (official government data)
  app.get("/api/hud/county-zip-lookup", hudCountyZipLookup);
  app.get("/api/hud/zip-to-county", hudZipToCounty);
  app.post("/api/hud/clear-cache", hudClearCache);

  // API Billing and Usage Tracking routes
  app.get("/api/billing/data", getBillingData);
  app.post("/api/billing/alerts", updateBillingAlerts);
  app.get("/api/billing/breakdown", getApiCostBreakdown);
  app.put("/api/servers/:serverId", updateLocalServer);
  app.delete("/api/servers/:serverId", deleteLocalServer);

  // Server assignment routes
  app.use("/api", serverAssignmentRoutes);

  // Serve attempts routes
  app.use("/api", attemptsRoutes);

  // Local court management routes
  app.get("/api/courts", getLocalCourts);
  app.post("/api/courts/create", createLocalCourt);
  app.put("/api/courts/:courtId", updateLocalCourt);
  app.delete("/api/courts/:courtId", deleteLocalCourt);

  // Local case management routes
  app.get("/api/cases", getLocalCases);
  app.post("/api/cases/create", createLocalCase);
  app.get("/api/cases/:caseId", getLocalCase);
  app.put("/api/cases/:caseId", updateLocalCase);
  app.delete("/api/cases/:caseId", deleteLocalCase);

  // Sample data routes
  app.post("/api/sample-data/create", createSampleData);
  app.get("/api/sample-data/status", getSampleDataStatus);

  // Development cleanup routes
  app.post("/api/dev/clear-data", clearAllData);
  app.get("/api/dev/check-emails", checkEmails);

  // Workspace management routes
  app.get("/api/workspaces", getWorkspaces);
  app.post("/api/workspaces/create", createWorkspace);
  app.post("/api/workspaces/auto-create", autoCreateWorkspace);
  app.post("/api/workspaces/check-slug", checkSlugAvailability);
  app.get("/api/workspaces/:workspaceId", getWorkspace);
  app.get("/api/workspaces/by-subdomain/:subdomain", getWorkspaceBySubdomain);
  app.put("/api/workspaces/:workspaceId", updateWorkspace);
  app.delete("/api/workspaces/:workspaceId", deleteWorkspace);
  app.post("/api/workspaces/:workspaceId/usage", updateWorkspaceUsage);

  // Subscription plan management routes
  app.get("/api/subscription-plans", getSubscriptionPlans);
  app.get("/api/admin/subscription-plans", getAllSubscriptionPlans);
  app.post("/api/admin/subscription-plans/create", createSubscriptionPlan);
  app.put("/api/admin/subscription-plans/:planId", updateSubscriptionPlan);
  app.delete("/api/admin/subscription-plans/:planId", deleteSubscriptionPlan);
  app.post("/api/admin/subscription-plans/initialize", initializeDefaultPlans);

  // The Hive job broadcast system routes
  app.post("/api/hive/broadcast", broadcastJobToHive);
  app.get("/api/hive/jobs", getHiveJobs);
  app.post("/api/hive/jobs/:hiveJobId/bid", placeBidOnHiveJob);
  app.get("/api/hive/jobs/:hiveJobId/bids", getBidsForHiveJob);
  app.post("/api/hive/bids/:bidId/accept", acceptHiveBid);
  app.get("/api/hive/servers/:serverId/jobs", getAssignedHiveJobs);
  app.post("/api/hive/jobs/:hiveJobId/complete", completeHiveJob);

  // User management routes
  app.get("/api/users", getUsers);
  app.post("/api/users/create", createUser);
  app.post("/api/auth/login", authenticateUser);
  app.get("/api/users/:userId", getUser);
  app.put("/api/users/:userId", updateUser);
  app.delete("/api/users/:userId", deleteUser);

  // System initialization routes
  app.post("/api/system/initialize", initializeSystem);
  app.get("/api/system/status", getSystemStatus);

  // Registration routes
  app.post("/api/register/workspace", registerWorkspace);
  app.get("/api/register/check-availability", checkAvailability);

  // Workspace initialization
  app.post("/api/workspaces/:workspaceId/initialize", initializeWorkspace);

  // Custom domain routes
  app.post("/api/workspaces/check-domain", checkDomainAvailability);
  app.post("/api/workspaces/:workspaceId/setup-domain", setupCustomDomain);
  app.post("/api/workspaces/:workspaceId/verify-domain", verifyCustomDomain);
  app.get("/api/workspaces/:workspaceId/domain-status", getCustomDomainStatus);
  app.delete("/api/workspaces/:workspaceId/custom-domain", removeCustomDomain);

  // Audit logging routes (SOC 2 compliance)
  app.post("/api/audit/log", storeAuditLog);
  app.get("/api/audit/logs", getAuditLogs);
  app.get("/api/audit/stats", getAuditStats);
  app.get("/api/audit/export", exportAuditLogs);
  app.post("/api/audit/cleanup", cleanupAuditLogs);
  app.get("/api/audit/retention-stats", getRetentionStats);
  app.post("/api/audit/archive", archiveAuditLogs);

  // Local products management routes
  app.get("/api/products", getLocalProducts);
  app.post("/api/products/create", createLocalProduct);
  app.put("/api/products/:productId", updateLocalProduct);
  app.delete("/api/products/:productId", deleteLocalProduct);

  // Local API keys management routes
  app.get("/api/api-keys", getLocalApiKeys);
  app.post("/api/api-keys/create", createLocalApiKey);
  app.patch("/api/api-keys/:keyId/toggle", toggleApiKey);
  app.delete("/api/api-keys/:keyId", deleteLocalApiKey);

  // Local webhooks management routes
  app.get("/api/webhooks", getLocalWebhooks);
  app.post("/api/webhooks/create", createLocalWebhook);
  app.patch("/api/webhooks/:webhookId/toggle", toggleWebhook);
  app.post("/api/webhooks/:webhookId/test", testWebhook);
  app.delete("/api/webhooks/:webhookId", deleteLocalWebhook);

  // Local templates management routes
  app.get("/api/templates", getLocalTemplates);
  app.post("/api/templates/create", createLocalTemplate);
  app.put("/api/templates/:templateId", updateLocalTemplate);
  app.delete("/api/templates/:templateId", deleteLocalTemplate);

  // Local payables management routes
  app.get("/api/payables", getLocalPayables);
  app.post("/api/payables/create", createLocalPayable);
  app.put("/api/payables/:payableId", updateLocalPayable);
  app.delete("/api/payables/:payableId", deleteLocalPayable);

  // Local categories management routes
  app.get("/api/categories", getLocalCategories);
  app.post("/api/categories/create", createLocalCategory);
  app.put("/api/categories/:categoryId", updateLocalCategory);
  app.delete("/api/categories/:categoryId", deleteLocalCategory);

  // Local job types management routes
  app.get("/api/job-types", getLocalJobTypes);
  app.post("/api/job-types/create", createLocalJobType);
  app.put("/api/job-types/:jobTypeId", updateLocalJobType);
  app.delete("/api/job-types/:jobTypeId", deleteLocalJobType);

  // Local recipients management routes
  app.get("/api/recipients", getLocalRecipients);
  app.get("/api/recipients/search", searchLocalRecipients);
  app.get("/api/recipients/:recipientId", getLocalRecipient);
  app.post("/api/recipients/create", createLocalRecipient);
  app.put("/api/recipients/:recipientId", updateLocalRecipient);
  app.delete("/api/recipients/:recipientId", deleteLocalRecipient);
  app.post("/api/recipients/:recipientId/addresses", addRecipientAddress);
  app.post("/api/recipients/:recipientId/contacts", addRecipientContact);

  // Service attempts management routes
  app.get("/api/attempts", getLocalAttempts);
  app.get("/api/attempts/stats", getAttemptStats);
  app.get("/api/attempts/:attemptId", getLocalAttempt);
  app.post("/api/attempts/create", createLocalAttempt);
  app.put("/api/attempts/:attemptId", updateLocalAttempt);
  app.delete("/api/attempts/:attemptId", deleteLocalAttempt);
  app.post("/api/attempts/:attemptId/attachments", addAttemptAttachment);
  app.post("/api/attempts/:attemptId/finalize", finalizeAttempt);
  app.post("/api/attempts/:attemptId/approve", approveAttempt);
  app.get("/api/jobs/:jobId/attempts", getJobAttempts);

  // Payment routes
  app.post("/api/payments/customer", getCustomer);
  app.get(
    "/api/payments/customer/:customerId/payment-methods",
    getPaymentMethods,
  );
  app.post("/api/payments/payment-intent", createPaymentIntent);
  app.post(
    "/api/payments/payment-intent/:paymentIntentId/confirm",
    confirmPaymentIntent,
  );
  app.post("/api/payments/setup-intent", createSetupIntent);
  app.post("/api/payments/webhook", handleWebhook);

  return app;
}

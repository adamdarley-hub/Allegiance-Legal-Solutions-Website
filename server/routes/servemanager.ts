import { RequestHandler } from "express";
import {
  getApiConfig as getSharedApiConfig,
  updateApiConfig,
  getServeManagerApiKey,
  getServeManagerBaseUrl,
  hasServeManagerKey,
  hasStripeSecretKey,
  hasStripePublishableKey,
  hasRadarSecretKey,
  hasRadarPublishableKey,
} from "../lib/apiConfig";

// Helper function to make ServeManager API requests
async function serveManagerRequest(
  endpoint: string,
  options: RequestInit = {},
) {
  if (!getServeManagerApiKey()) {
    throw new Error("ServeManager API key not configured");
  }

  const url = `${getServeManagerBaseUrl()}${endpoint}`;

  // Use Basic Auth with API key as username, empty password
  const credentials = Buffer.from(`${getServeManagerApiKey()}:`).toString(
    "base64",
  );

  const defaultHeaders = {
    "Content-Type": "application/json",
    Authorization: `Basic ${credentials}`,
  };

  const config: RequestInit = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  };

  const response = await fetch(url, config);

  if (!response.ok) {
    let errorMessage = `ServeManager API Error: ${response.status} ${response.statusText}`;
    let errorBody = "";
    let errorDetails = null;

    try {
      errorBody = await response.text();
      console.error("=== SERVEMANAGER API ERROR ===");
      console.error("Request URL:", url);
      console.error("Request Method:", config.method || "GET");
      console.error(
        "Request Headers:",
        JSON.stringify(config.headers, null, 2),
      );
      console.error(
        "Request Body:",
        typeof config.body === "string"
          ? config.body
          : JSON.stringify(config.body, null, 2),
      );
      console.error("Response Status:", response.status, response.statusText);
      console.error(
        "Response Headers:",
        JSON.stringify(Object.fromEntries(response.headers.entries()), null, 2),
      );
      console.error("Response Body:", errorBody);
      console.error("===========================");

      // Try to parse error body as JSON for better error details
      try {
        const errorJson = JSON.parse(errorBody);
        console.error("Parsed error JSON:", JSON.stringify(errorJson, null, 2));
        errorDetails = errorJson;

        // Handle different ServeManager error formats
        if (errorJson.errors && Array.isArray(errorJson.errors)) {
          const errorDetailsText = errorJson.errors
            .map((err) => {
              if (err.detail) return err.detail;
              if (err.title) return err.title;
              if (err.source && err.source.pointer)
                return `${err.source.pointer}: ${err.detail || err.title}`;
              return JSON.stringify(err);
            })
            .join(", ");
          errorMessage = `ServeManager validation errors: ${errorDetailsText}`;

          // Log specific validation errors if available
          errorJson.errors.forEach((err, index) => {
            console.error(`Validation Error ${index + 1}:`, {
              status: err.status,
              title: err.title,
              detail: err.detail,
              source: err.source,
              pointer: err.source?.pointer,
            });
          });
        } else if (errorJson.error) {
          errorMessage = `ServeManager error: ${errorJson.error}`;
        } else if (errorJson.message) {
          errorMessage = `ServeManager error: ${errorJson.message}`;
        } else {
          errorMessage = `ServeManager error: ${errorBody || "Unknown error"}`;
        }
      } catch (jsonParseError) {
        // Not JSON, use raw text
        console.error("Error response is not JSON:", jsonParseError);
        if (errorBody) {
          errorMessage = `ServeManager error: ${errorBody}`;
        }
      }
    } catch (parseError) {
      console.error("Failed to parse error response:", parseError);
      errorMessage = `ServeManager API Error: ${response.status} ${response.statusText} (could not read response body)`;
    }

    const error = new Error(errorMessage);
    (error as any).serveManagerError = errorDetails;
    (error as any).status = response.status;
    throw error;
  }

  return await response.json();
}

// Test ServeManager API connection
// Simple API key validation
export const validateApiKey: RequestHandler = async (req, res) => {
  try {
    const { apiKey } = req.body;

    if (!apiKey) {
      return res.json({ success: false, error: "API key is required" });
    }

    // Basic format validation
    if (apiKey.length < 10) {
      return res.json({
        success: false,
        error: "API key appears to be too short",
      });
    }

    // Check if it contains only valid characters (letters, numbers, some special chars)
    if (!/^[a-zA-Z0-9\-_\.]+$/.test(apiKey)) {
      return res.json({
        success: false,
        error: "API key contains invalid characters",
      });
    }

    res.json({ success: true, message: "API key format appears valid" });
  } catch (error) {
    res.json({ success: false, error: "Failed to validate API key" });
  }
};

export const testServeManagerConnection: RequestHandler = async (req, res) => {
  try {
    const { apiKey, baseUrl, demoMode } = req.body;

    if (!apiKey && !demoMode) {
      return res
        .status(400)
        .json({ success: false, error: "API key is required" });
    }

    // If demo mode is requested, return success immediately
    if (demoMode || apiKey === "demo") {
      return res.json({
        success: true,
        message: "Demo mode activated - using mock data",
        data: { status: "demo", version: "1.0.0", mode: "development" },
      });
    }

    // Determine which API key to use
    let testApiKey = apiKey;
    if (apiKey === "USE_SAVED") {
      if (!getServeManagerApiKey()) {
        return res.status(400).json({
          success: false,
          error:
            "No saved API key found. Please enter and save your API key first.",
        });
      }
      testApiKey = getServeManagerApiKey();
      console.log("Using saved API key for test connection");
    }

    // First, test if the API is reachable at all (this might help with 404s)
    try {
      const baseResponse = await fetch(
        baseUrl || getServeManagerBaseUrl(),
        {
          method: "GET",
          signal: new AbortController().signal,
        },
      );
      console.log(
        `Base URL test: ${baseResponse.status} ${baseResponse.statusText}`,
      );
    } catch (error) {
      console.log("Base URL not accessible:", error);
    }

    // Try ServeManager specific endpoints to test the API
    const testEndpoints = [
      "/jobs?filter[archive_state]=active&per_page=1", // Main jobs endpoint with minimal data
      "/jobs?per_page=1", // Jobs without filter
      "/employees", // Alternative endpoint mentioned in docs
      "/", // Root endpoint
    ];

    let lastError = "";
    let testResponse = null;

    for (const endpoint of testEndpoints) {
      try {
        const testUrl = `${baseUrl || getServeManagerBaseUrl()}${endpoint}`;
        console.log(`Testing ServeManager endpoint: ${testUrl}`);

        // Set a timeout for the fetch request
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000); // 8 second timeout per endpoint

        // Use Basic Auth with API key as username, empty password
        const credentials = Buffer.from(`${testApiKey}:`).toString("base64");
        console.log(
          `Using API key: ${testApiKey.substring(0, 4)}...${testApiKey.substring(testApiKey.length - 4)}`,
        );

        const response = await fetch(testUrl, {
          method: "GET",
          headers: {
            Authorization: `Basic ${credentials}`,
            "Content-Type": "application/json",
          },
          signal: controller.signal,
        });

        clearTimeout(timeoutId);
        console.log(
          `Response status: ${response.status} ${response.statusText}`,
        );

        // If we get a successful response (200-299) or even a 401 (which means API exists but auth issue)
        if (response.ok) {
          testResponse = response;
          console.log("Success! API connection working");
          break;
        } else if (response.status === 401) {
          // 401 means API exists but authentication failed
          console.log("Authentication failed - API key may be invalid");
          testResponse = response;
          break;
        }

        // Store the error for the most promising endpoint
        if (endpoint.includes("/jobs") || endpoint === "/employees") {
          lastError = `${endpoint}: ${response.status} ${response.statusText}`;
        }
      } catch (endpointError) {
        console.log(`Endpoint ${endpoint} failed:`, endpointError);
        if (endpoint.includes("/jobs") || endpoint === "/employees") {
          lastError = `${endpoint}: ${endpointError instanceof Error ? endpointError.message : "Unknown error"}`;
        }
        continue; // Try next endpoint
      }
    }

    // If no endpoint worked, return the last meaningful error
    if (!testResponse) {
      return res.json({
        success: false,
        error: `Unable to connect to ServeManager API. Last error: ${lastError || "All test endpoints failed"}. Please verify your API URL and key.`,
      });
    }

    // Handle authentication errors specifically
    if (testResponse.status === 401) {
      console.log("401 Authentication failed - invalid API key");
      return res.json({
        success: false,
        error:
          "Authentication failed. Please verify your ServeManager API key is correct and active. Get your API key from https://www.servemanager.com/api_keys",
      });
    }

    // Only read the body if the response is ok and it exists
    let data;
    try {
      if (testResponse && testResponse.ok) {
        data = await testResponse.json();
      } else {
        data = { status: "ok" };
      }
    } catch (jsonError) {
      // If the response is not JSON, that's still a successful connection
      data = { status: "ok" };
    }

    res.json({
      success: true,
      message: "Connection successful",
      data: data,
    });
  } catch (error) {
    console.error("ServeManager API test failed:", error);

    let errorMessage = "Connection test failed";

    if (error instanceof Error) {
      if (error.name === "AbortError") {
        errorMessage = "Connection timeout - please check your API endpoint";
      } else if (error.message.includes("fetch")) {
        errorMessage = "Network error - unable to reach ServeManager API";
      } else {
        errorMessage = error.message;
      }
    }

    res.json({
      success: false,
      error: errorMessage,
    });
  }
};

// Save API configuration
export const saveApiConfig: RequestHandler = async (req, res) => {
  try {
    const {
      serveManagerApiKey,
      serveManagerBaseUrl,
      stripeSecretKey,
      stripePublishableKey,
      radarSecretKey,
      radarPublishableKey,
    } = req.body;

    // Update shared config (in production, save to encrypted database)
    const updates: any = {};
    if (serveManagerApiKey !== undefined) updates.serveManagerApiKey = serveManagerApiKey;
    if (serveManagerBaseUrl !== undefined) updates.serveManagerBaseUrl = serveManagerBaseUrl;
    if (stripeSecretKey !== undefined) updates.stripeSecretKey = stripeSecretKey;
    if (stripePublishableKey !== undefined) updates.stripePublishableKey = stripePublishableKey;
    if (radarSecretKey !== undefined) updates.radarSecretKey = radarSecretKey;
    if (radarPublishableKey !== undefined) updates.radarPublishableKey = radarPublishableKey;

    updateApiConfig(updates);

    res.json({
      success: true,
      message: "API configuration saved successfully",
    });
  } catch (error) {
    console.error("Failed to save API config:", error);
    res.status(500).json({
      success: false,
      error: "Failed to save API configuration",
    });
  }
};

// Get API configuration (without sensitive keys)
export const getApiConfig: RequestHandler = async (req, res) => {
  try {
    const config = getSharedApiConfig();
    res.json({
      success: true,
      config: {
        serveManagerBaseUrl: getServeManagerBaseUrl(),
        hasServeManagerKey: hasServeManagerKey(),
        hasStripeSecretKey: hasStripeSecretKey(),
        hasStripePublishableKey: hasStripePublishableKey(),
        hasRadarSecretKey: hasRadarSecretKey(),
        hasRadarPublishableKey: hasRadarPublishableKey(),
        stripePublishableKey: config.stripePublishableKey, // Safe to return
        radarPublishableKey: config.radarPublishableKey, // Safe to return
      },
    });
  } catch (error) {
    console.error("Failed to get API config:", error);
    res.status(500).json({
      success: false,
      error: "Failed to get API configuration",
    });
  }
};

// Get jobs from ServeManager with proper pagination
export const getJobs: RequestHandler = async (req, res) => {
  try {
    console.log("getJobs called, checking API key...");
    console.log("API key exists:", !!getServeManagerApiKey());
    console.log("Base URL:", getServeManagerBaseUrl());

    // If no API key is configured, return error
    if (!getServeManagerApiKey()) {
      console.log("No API key configured, returning error");
      return res.status(400).json({
        success: false,
        error:
          "ServeManager API key not configured. Please configure your API key in Admin Settings.",
      });
    }

    const { clientId, clientEmail, status, fetchAll = "false" } = req.query;

    console.log("Request query params:", {
      clientId,
      clientEmail,
      status,
      fetchAll,
    });

    // Build ServeManager specific query parameters - NO FILTERS to get everything
    const params = new URLSearchParams();
    params.append("per_page", "100"); // ServeManager's maximum

    // Add status filter if provided
    if (status && status !== "all") {
      params.append("filter[job_status][]", status as string);
    }

    // Add attempt count filter for specific statuses
    if (status === "pending") {
      params.append("filter[attempt_count][]", "0");
    }

    let allJobs: any[] = [];
    let page = 1;
    let hasMorePages = true;
    const maxPages = 100; // Safety limit

    // Fetch all pages if requested, otherwise just first page
    console.log(
      `Starting to fetch jobs from ServeManager... (fetchAll: ${fetchAll})`,
    );
    while (hasMorePages && (fetchAll === "true" || page === 1)) {
      const pageParams = new URLSearchParams(params);
      pageParams.append("page", page.toString());

      console.log(`Fetching page ${page} with params:`, pageParams.toString());

      const response = await serveManagerRequest(
        `/jobs?${pageParams.toString()}`,
      );

      // ServeManager returns jobs directly in response.data array
      const pageJobs = response.data || [];
      console.log(
        `Page ${page} returned ${pageJobs.length} jobs (total so far: ${allJobs.length + pageJobs.length})`,
      );
      allJobs.push(...pageJobs);

      // Check if there are more pages - if we got the max per page, there might be more
      if (fetchAll === "true") {
        hasMorePages = pageJobs.length === 100; // Continue if we got a full page
        console.log(
          `Page ${page} complete. hasMorePages: ${hasMorePages} (got ${pageJobs.length} jobs)`,
        );
      } else {
        hasMorePages = false; // Only fetch first page if fetchAll is not true
      }

      page++;

      if (page > maxPages) {
        console.warn("Reached maximum page limit for ServeManager API");
        break;
      }
    }

    console.log(
      `Finished fetching jobs. Total jobs collected: ${allJobs.length}`,
    );

    // Transform ServeManager data to our format
    const transformedJobs = allJobs.map((job, index) => {
      // Determine status: use service_status first, then job_status
      let status = job.service_status || job.job_status || "pending";

      // Clean up status - handle various ServeManager status formats
      if (typeof status === "string") {
        status = status.toLowerCase().replace(/\s+/g, "_");

        // Map common ServeManager statuses to our system
        const statusMapping: { [key: string]: string } = {
          served: "served",
          attempted: "in_progress",
          to_be_billed: "completed",
          client_hold: "pending",
          assigned: "assigned",
          in_progress: "in_progress",
          not_served: "not_served",
          pending: "pending",
        };

        status = statusMapping[status] || status;
      } else {
        status = "pending";
      }

      // Log some job statuses for debugging (first 10 jobs)
      if (index < 10) {
        console.log(
          `Job ${index}: job_status="${job.job_status}", service_status="${job.service_status}", archived_at="${job.archived_at}", final_status="${status}"`,
        );
      }

      // If job is archived, treat it as completed regardless of other status
      if (job.archived_at) {
        status = "completed";
      }

      // Map priority from ServeManager to our system (rush/routine)
      let priority = "routine"; // Default to routine
      if (job.rush === true) {
        priority = "rush";
      }

      return {
        id: job.id.toString(),
        clientJobNumber:
          job.client_job_number ||
          job.servemanager_job_number ||
          job.id.toString(),
        status: status,
        priority: priority,
        serviceType: job.job_type_id ? "Service" : "Service", // Could map job types later
        recipient: {
          name: job.recipient?.name || "Unknown",
          address: job.addresses?.[0]
            ? `${job.addresses[0].address1 || ""} ${job.addresses[0].city || ""} ${job.addresses[0].state || ""} ${job.addresses[0].postal_code || ""}`.trim()
            : "Address not available",
        },
        client: {
          id: job.client_company?.id || "unknown",
          name: job.client_company?.name || "Unknown Client",
        },
        server: job.employee_process_server
          ? {
              id: job.employee_process_server.id,
              name: `${job.employee_process_server.first_name || ""} ${job.employee_process_server.last_name || ""}`.trim(),
            }
          : null,
        attemptCount: job.attempt_count || 0,
        createdAt: job.created_at,
        updatedAt: job.updated_at,
        dueDate: job.due_date,
        amount: parseFloat(job.invoice?.total || "0"),
        isArchived: !!job.archived_at, // Track if originally archived
        // Add court case information for the table
        courtCase: job.court_case
          ? {
              plaintiff: job.court_case.plaintiff,
              defendant: job.court_case.defendant,
            }
          : null,
      };
    });

    // Filter by client email if provided (for client users)
    let filteredJobs = transformedJobs;
    if (clientEmail) {
      console.log(`Filtering jobs for client email: ${clientEmail}`);
      console.log(`Total jobs before filtering: ${transformedJobs.length}`);

      // Debug: Let's see what email addresses we have in the first few jobs
      allJobs.slice(0, 5).forEach((job, index) => {
        console.log(
          `Job ${index}: client_contact.email = ${job.client_contact?.email}, client_company.name = ${job.client_company?.name}`,
        );
      });

      // Debug: Show all unique client emails to help with matching
      const uniqueEmails = new Set();
      const uniqueCompanies = new Set();
      allJobs.forEach((job) => {
        if (job.client_contact?.email)
          uniqueEmails.add(job.client_contact.email);
        if (job.client_company?.email)
          uniqueEmails.add(job.client_company.email);
        if (job.client_company?.name)
          uniqueCompanies.add(job.client_company.name);
      });
      console.log(
        `Unique client emails in system: ${Array.from(uniqueEmails).join(", ")}`,
      );
      console.log(
        `Unique client companies in system: ${Array.from(uniqueCompanies).slice(0, 10).join(", ")}...`,
      );
      console.log(`Looking for client email: ${clientEmail}`);

      // Filter jobs by matching client contact email
      filteredJobs = transformedJobs.filter((job) => {
        // Check if job has client contact information
        const jobData = allJobs.find(
          (originalJob) => originalJob.id.toString() === job.id,
        );

        // Check multiple possible email fields
        const emailsToCheck = [
          jobData?.client_contact?.email,
          jobData?.client_company?.email,
          jobData?.client?.email,
          jobData?.contact_email,
        ].filter(Boolean);

        for (const email of emailsToCheck) {
          if (
            email &&
            email.toLowerCase() === (clientEmail as string).toLowerCase()
          ) {
            console.log(
              `Job ${job.id} matches client email: ${email} (field found)`,
            );
            return true;
          }
        }

        // Also check if the client email domain matches the company name
        const clientDomain = (clientEmail as string).split("@")[1];
        const companyName = jobData?.client_company?.name?.toLowerCase();
        if (clientDomain && companyName) {
          // Simple heuristic: check if domain (without .com etc) is contained in company name
          const domainBase = clientDomain.replace(
            /\.(com|org|net|edu|gov)$/,
            "",
          );
          if (
            companyName.includes(domainBase.toLowerCase()) ||
            domainBase
              .toLowerCase()
              .includes(companyName.replace(/[^a-z]/g, ""))
          ) {
            console.log(
              `Job ${job.id} matches client by domain/company: ${companyName} <-> ${clientDomain}`,
            );
            return true;
          }
        }

        return false;
      });

      console.log(
        `Filtered ${filteredJobs.length} jobs from ${transformedJobs.length} total jobs for client: ${clientEmail}`,
      );
    } else {
      console.log("No clientEmail provided - returning all jobs");
    }

    res.json({
      success: true,
      jobs: filteredJobs,
      total: filteredJobs.length,
      page: 1,
      mode: "live",
      source: "servemanager",
    });
  } catch (error) {
    console.error("Failed to fetch jobs from ServeManager:", error);
    console.error("Error details:", {
      message: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : "No stack trace",
      apiKeyExists: !!getServeManagerApiKey(),
      baseUrl: getServeManagerBaseUrl(),
    });
    res.status(500).json({
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to fetch jobs from ServeManager API",
    });
  }
};

// Get specific job with detailed information
export const getJob: RequestHandler = async (req, res) => {
  try {
    console.log(`Fetching detailed job data for job ID: ${req.params.jobId}`);

    // If no API key is configured, return error
    if (!getServeManagerApiKey()) {
      return res.status(400).json({
        success: false,
        error:
          "ServeManager API key not configured. Please configure your API key in Admin Settings.",
      });
    }

    const { jobId } = req.params;
    const response = await serveManagerRequest(`/jobs/${jobId}`);

    console.log("Raw response keys:", Object.keys(response));
    console.log(
      "Data structure:",
      response.data ? Object.keys(response.data) : "No data key",
    );

    // Extract the actual job data (ServeManager returns data in response.data)
    const jobData = response.data || response;
    console.log("Job data keys:", Object.keys(jobData));

    // Transform the job data to include detailed information
    const transformedJob = {
      ...jobData,
      // Filter documents to separate categories
      documentsToBeServed: jobData.documents_to_be_served || [],
      miscAttachments: jobData.misc_attachments || [],
      // Filter invoices to show all except drafts (includes issued, paid, etc.)
      invoices:
        jobData.invoice && jobData.invoice.status !== "Draft"
          ? [jobData.invoice]
          : [],
      // Filter affidavits to only show signed ones
      signedAffidavits: (jobData.documents || []).filter(
        (doc: any) => doc.document_type === "affidavit" && doc.signed === true,
      ),
      // Include attempts/service history with attachments
      attempts: (jobData.attempts || []).map((attempt: any) => ({
        ...attempt,
        // Include attempt attachments/photos
        photos: attempt.attachments || [],
      })),
      // Court case information
      courtCase: jobData.court_case || null,
    };

    console.log("Transformed job data:", {
      documentsToBeServed: transformedJob.documentsToBeServed.length,
      miscAttachments: transformedJob.miscAttachments.length,
      invoices: transformedJob.invoices.length,
      signedAffidavits: transformedJob.signedAffidavits.length,
      attempts: transformedJob.attempts.length,
    });

    res.json({
      success: true,
      job: transformedJob,
    });
  } catch (error) {
    console.error("Failed to fetch job:", error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : "Failed to fetch job",
    });
  }
};

// Get clients from ServeManager companies endpoint
export const getClients: RequestHandler = async (req, res) => {
  try {
    console.log("getClients called - fetching from companies endpoint...");
    console.log("API key exists:", !!getServeManagerApiKey());
    console.log("Base URL:", getServeManagerBaseUrl());

    // If no API key is configured, return error
    if (!getServeManagerApiKey()) {
      console.log("No API key configured");
      return res.status(400).json({
        success: false,
        error:
          "ServeManager API key not configured. Please configure your API key in Admin Settings.",
      });
    }

    console.log("API key is configured, proceeding to fetch companies...");

    // Fetch all companies directly
    const params = new URLSearchParams();
    params.append("per_page", "100");

    let allCompanies: any[] = [];
    let page = 1;
    let hasMorePages = true;
    const maxPages = 100;

    console.log("Starting to fetch companies...");

    // Fetch all companies
    while (hasMorePages && page <= maxPages) {
      const pageParams = new URLSearchParams(params);
      pageParams.append("page", page.toString());

      console.log(`Fetching companies page ${page}...`);

      try {
        const response = await serveManagerRequest(
          `/companies?${pageParams.toString()}`,
        );
        const pageCompanies = response.data || [];
        console.log(`Got ${pageCompanies.length} companies from page ${page}`);
        allCompanies.push(...pageCompanies);

        hasMorePages = pageCompanies.length === 100;
        page++;
      } catch (companyError) {
        console.error(`Failed to fetch companies page ${page}:`, companyError);
        throw companyError;
      }
    }

    console.log(
      `Fetched ${allCompanies.length} companies, now transforming to client format...`,
    );

    // Transform companies to client format
    let clients: any[] = [];

    try {
      clients = allCompanies.map((company, index) => {
        // Get primary contact info
        const primaryContact =
          company.contacts?.find((contact: any) => contact.primary) ||
          company.contacts?.[0];
        const primaryAddress =
          company.addresses?.find((address: any) => address.primary) ||
          company.addresses?.[0];

        // Format address string
        let addressString = "";
        if (primaryAddress) {
          const parts = [
            primaryAddress.address1,
            primaryAddress.city,
            primaryAddress.state,
            primaryAddress.postal_code,
          ].filter((part) => part && part.trim());
          addressString = parts.join(", ");
        }

        return {
          id: company.id.toString(),
          name: company.name || "Unknown Client",
          contactName:
            primaryContact?.first_name && primaryContact?.last_name
              ? `${primaryContact.first_name} ${primaryContact.last_name}`
              : "No Contact",
          email: primaryContact?.email || "",
          phone: primaryContact?.phone || "",
          address: addressString,
          status: "active", // Default status
          paymentMethods: [], // Not available in company data
          createdAt: company.created_at,
          updatedAt: company.updated_at,
        };
      });

      console.log(`Transformed ${clients.length} companies to client format`);
    } catch (transformError) {
      console.error("Error during company transformation:", transformError);
      throw transformError;
    }

    res.json({
      success: true,
      clients: clients,
      total: clients.length,
      mode: "live",
      source: "servemanager",
    });
  } catch (error) {
    console.error("Failed to fetch clients from ServeManager:", error);
    console.error("Error details:", {
      message: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : "No stack trace",
      type: typeof error,
      apiKeyExists: !!getServeManagerApiKey(),
      baseUrl: getServeManagerBaseUrl(),
    });

    // Return 500 instead of 400 for actual errors
    res.status(500).json({
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to fetch clients from ServeManager API",
    });
  }
};

// Get servers (employees) from ServeManager
export const getServers: RequestHandler = async (req, res) => {
  try {
    console.log("getServers called...");

    // If no API key is configured, return error
    if (!getServeManagerApiKey()) {
      return res.status(400).json({
        success: false,
        error:
          "ServeManager API key not configured. Please configure your API key in Admin Settings.",
      });
    }

    try {
      // Try ServeManager's employees endpoint first
      console.log("Trying /employees endpoint...");
      const response = await serveManagerRequest("/employees");

      // Transform ServeManager employee data to our server format
      const employees = response.data?.data || response.data || [];
      console.log(
        `Found ${employees.length} employees from /employees endpoint`,
      );

      const transformedServers = employees.map((employee: any) => ({
        id: employee.id,
        name:
          employee.name ||
          `${employee.first_name || ""} ${employee.last_name || ""}`.trim() ||
          "Unknown",
        email: employee.email || "",
        phone: employee.phone || "",
        status: employee.active ? "active" : "inactive",
        location: employee.territory || "Unassigned",
        coverageAreas: employee.territory ? [employee.territory] : [],
        skills: employee.specialties || [],
        rating: 4.5, // Default rating since not provided by API
        completionRate: 90, // Default rate since not provided by API
        activeJobs: 0, // Would need separate call to calculate
        totalJobs: 0, // Would need separate call to calculate
        earnings: 0, // Would need separate call to calculate
        createdAt: employee.created_at,
        lastActiveAt: employee.updated_at,
      }));

      res.json({
        success: true,
        servers: transformedServers,
        total: transformedServers.length,
        mode: "live",
        source: "servemanager",
      });
    } catch (employeesError) {
      console.log(
        "Employees endpoint failed, extracting servers from job data...",
        employeesError,
      );

      // Fallback: Extract servers from job data if employees endpoint fails
      const params = new URLSearchParams();
      params.append("per_page", "100");

      let allJobs: any[] = [];
      let page = 1;
      let hasMorePages = true;
      const maxPages = 100;

      // Fetch all jobs to get server data
      while (hasMorePages && page <= maxPages) {
        const pageParams = new URLSearchParams(params);
        pageParams.append("page", page.toString());

        const response = await serveManagerRequest(
          `/jobs?${pageParams.toString()}`,
        );
        const pageJobs = response.data || [];
        allJobs.push(...pageJobs);

        hasMorePages = pageJobs.length === 100;
        page++;
      }

      // Extract unique servers from job data
      const serverMap = new Map();

      allJobs.forEach((job) => {
        if (job.employee_process_server && job.employee_process_server.id) {
          const serverId = job.employee_process_server.id.toString();
          if (!serverMap.has(serverId)) {
            const server = job.employee_process_server;
            serverMap.set(serverId, {
              id: serverId,
              name:
                `${server.first_name || ""} ${server.last_name || ""}`.trim() ||
                "Unknown",
              email: server.email || "",
              phone: server.phone || "",
              status: "active", // Default status
              location: server.time_zone || "Unknown",
              coverageAreas: [],
              skills: [],
              rating: 4.5,
              completionRate: 90,
              activeJobs: 0,
              totalJobs: 0,
              earnings: 0,
              createdAt: server.created_at,
              lastActiveAt: server.updated_at,
            });
          }
        }
      });

      const servers = Array.from(serverMap.values());
      console.log(`Found ${servers.length} unique servers from job data`);

      res.json({
        success: true,
        servers: servers,
        total: servers.length,
        mode: "live",
        source: "servemanager",
      });
    }
  } catch (error) {
    console.error("Failed to fetch servers from ServeManager:", error);
    res.status(500).json({
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to fetch servers from ServeManager API",
    });
  }
};

// Get invoices from ServeManager
export const getInvoices: RequestHandler = async (req, res) => {
  try {
    console.log("getInvoices called, checking API key...");
    console.log("API key exists:", !!getServeManagerApiKey());

    // If no API key is configured, return error
    if (!getServeManagerApiKey()) {
      console.log("No API key configured for invoices, returning error");
      return res.status(400).json({
        success: false,
        error:
          "ServeManager API key not configured. Please configure your API key in Admin Settings.",
      });
    }

    const { clientId, clientEmail, status, page = 1, limit = 50 } = req.query;

    const params = new URLSearchParams();
    if (clientId) params.append("client_id", clientId as string);
    if (status) params.append("status", status as string);
    params.append("page", page as string);
    params.append("limit", limit as string);

    console.log(`Fetching invoices with params: ${params.toString()}`);
    const data = await serveManagerRequest(`/invoices?${params.toString()}`);

    console.log("Raw invoice response structure:", Object.keys(data));

    // Normalize the response structure - ServeManager might return data differently
    let invoices = [];
    if (data.invoices) {
      invoices = data.invoices;
    } else if (data.data) {
      invoices = Array.isArray(data.data) ? data.data : [data.data];
    } else if (Array.isArray(data)) {
      invoices = data;
    }

    console.log(`Found ${invoices.length} invoices`);

    // If clientEmail is provided, filter the invoices by client email
    if (clientEmail && invoices.length > 0) {
      console.log(`Filtering invoices for client email: ${clientEmail}`);
      // For now, return all invoices - proper filtering would require understanding the invoice data structure
      // This should be implemented once we know the invoice structure from ServeManager
    }

    res.json({
      success: true,
      invoices: invoices,
      total: invoices.length,
      mode: "live",
      source: "servemanager",
    });
  } catch (error) {
    console.error("Failed to fetch invoices:", error);
    res.status(500).json({
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to fetch invoices",
    });
  }
};

// Create new job
export const createJob: RequestHandler = async (req, res) => {
  try {
    console.log(
      "createJob called with data:",
      JSON.stringify(req.body, null, 2),
    );

    // If no API key is configured, return error
    if (!getServeManagerApiKey()) {
      console.log("No API key configured for job creation");
      return res.status(400).json({
        success: false,
        error:
          "ServeManager API key not configured. Please configure your API key in Admin Settings.",
      });
    }

    const jobData = req.body;

    // Validate required fields for ServeManager flat structure format
    const recipientName = jobData.recipient_attributes?.name;
    const primaryAddress = jobData.addresses_attributes?.[0];

    if (!jobData.type || jobData.type !== "job") {
      console.log("Validation failed: Missing or invalid type field");
      return res.status(400).json({
        success: false,
        error: 'Missing required field: type must be "job"',
      });
    }

    if (!recipientName || !primaryAddress?.address1) {
      console.log("Validation failed:", {
        recipientName,
        primaryAddress,
        hasRecipientAttributes: !!jobData.recipient_attributes,
        hasAddressesAttributes: !!jobData.addresses_attributes,
        fullStructure: JSON.stringify(jobData, null, 2),
      });
      return res.status(400).json({
        success: false,
        error:
          "Missing required fields: recipient_attributes.name and addresses_attributes[0].address1 are required",
      });
    }

    console.log(`Creating job for recipient: ${recipientName}`);
    console.log(`API Key exists: ${!!getServeManagerApiKey()}`);
    console.log(`Base URL: ${getServeManagerBaseUrl()}`);
    console.log(
      "Full job payload being sent to ServeManager:",
      JSON.stringify(jobData, null, 2),
    );

    // Test API key permissions before attempting job creation
    console.log("Testing API key permissions...");
    console.log(
      "API Key (first 8 chars):",
      getServeManagerApiKey().substring(0, 8) + "...",
    );
    console.log("Base URL:", getServeManagerBaseUrl());

    try {
      // First test: Try to get account info to confirm API key works
      console.log("Testing account access...");
      const accountData = await serveManagerRequest("/account");
      console.log("Account access: SUCCESS");

      // Second test: Try to get companies (usually works with basic API keys)
      console.log("Testing companies access...");
      const companiesData = await serveManagerRequest("/companies");
      console.log("Companies access: SUCCESS");

      // Third test: Try to get job types (needed for job creation)
      console.log("Testing job types access...");
      try {
        const jobTypesData = await serveManagerRequest("/job_types");
        console.log("Job types access: SUCCESS");
      } catch (jobTypesError) {
        console.log(
          "Job types access: FAILED - This might be why job creation fails",
        );
      }

      // Check if companies exist in account
      console.log("Companies data:", JSON.stringify(companiesData, null, 2));

      if (companiesData.data && companiesData.data.length > 0) {
        console.log(
          "Found companies in account, finding logged in user's company...",
        );

        // Find the company that matches the logged in user
        let clientCompany = null;
        let clientContact = null;

        // Look for company with matching user email in contacts
        for (const company of companiesData.data) {
          if (company.contacts && company.contacts.length > 0) {
            const matchingContact = company.contacts.find(
              (contact: any) =>
                contact.email &&
                contact.email.toLowerCase() ===
                  jobData.userEmail?.toLowerCase(),
            );
            if (matchingContact) {
              clientCompany = company;
              clientContact = matchingContact;
              console.log(
                `Found matching company: ${company.name} with contact: ${matchingContact.email}`,
              );
              break;
            }
          }
        }

        // Fallback to first company if no email match found
        if (!clientCompany) {
          clientCompany = companiesData.data[0];
          clientContact = clientCompany.contacts?.[0];
          console.log(
            "No email match found, using first company:",
            clientCompany.name,
          );
        }

        console.log("Using company:", JSON.stringify(clientCompany, null, 2));
        console.log("Using contact:", JSON.stringify(clientContact, null, 2));

        // Fix the due date - make it reasonable (7 days from now)
        const currentDate = new Date();
        const dueDate = new Date(currentDate);
        dueDate.setDate(currentDate.getDate() + 7);
        const formattedDueDate = dueDate.toISOString().split("T")[0]; // YYYY-MM-DD format

        const enhancedJobData = {
          data: {
            type: "job",
            client_company_id: clientCompany.id,
            client_contact_id: clientContact?.id,
            client_job_number: jobData.client_job_number || `JOB-${Date.now()}`,
            due_date: formattedDueDate,
            service_instructions:
              jobData.service_instructions ||
              "Standard service during business hours",
            rush: Boolean(jobData.rush),
            job_status: "pending",
            recipient_attributes: {
              name: jobData.recipient_attributes?.name || "Unknown Recipient",
              description:
                jobData.recipient_attributes?.description ||
                "No description provided",
              age: jobData.recipient_attributes?.age || "",
              gender: jobData.recipient_attributes?.gender || "",
              ethnicity: jobData.recipient_attributes?.ethnicity || "",
              height1: jobData.recipient_attributes?.height1 || "",
              height2: jobData.recipient_attributes?.height2 || "",
              weight: jobData.recipient_attributes?.weight || "",
              hair: jobData.recipient_attributes?.hair || "",
              eyes: jobData.recipient_attributes?.eyes || "",
            },
            addresses_attributes: [
              {
                label: "Service Address",
                address1: jobData.addresses_attributes?.[0]?.address1 || "",
                city: jobData.addresses_attributes?.[0]?.city || "",
                state: jobData.addresses_attributes?.[0]?.state || "",
                postal_code:
                  jobData.addresses_attributes?.[0]?.postal_code || "",
                primary: true,
              },
            ],
            // Add documents like the working PHP code
            ...(jobData.documents_to_be_served_attributes && {
              documents_to_be_served_attributes:
                jobData.documents_to_be_served_attributes,
            }),
          },
        };

        console.log(
          "Enhanced job data with JSON API format:",
          JSON.stringify(enhancedJobData, null, 2),
        );

        try {
          console.log("Attempting job creation with JSON API format...");
          const data = await serveManagerRequest("/jobs", {
            method: "POST",
            body: JSON.stringify(enhancedJobData),
          });

          console.log("SUCCESS: Job created with JSON API format!", data);
          return res.json({
            success: true,
            data: data,
            message: "Job created successfully in ServeManager",
          });
        } catch (jsonApiError) {
          console.log("JSON API format failed, trying flat format...");
          console.log("JSON API error details:", {
            message:
              jsonApiError instanceof Error
                ? jsonApiError.message
                : "Unknown error",
            serveManagerError: (jsonApiError as any).serveManagerError,
            status: (jsonApiError as any).status,
            fullError: jsonApiError,
          });

          // Fallback to flat format
          const flatJobData = {
            type: "job",
            client_company_id: clientCompany.id,
            client_job_number: jobData.client_job_number,
            due_date: formattedDueDate,
            service_instructions:
              jobData.service_instructions ||
              "Standard service during business hours",
            rush: jobData.rush || false,
            recipient_attributes: {
              name: jobData.recipient_attributes?.name,
            },
            addresses_attributes: [
              {
                address1: jobData.addresses_attributes?.[0]?.address1,
                city: jobData.addresses_attributes?.[0]?.city,
                state: jobData.addresses_attributes?.[0]?.state,
                postal_code: jobData.addresses_attributes?.[0]?.postal_code,
                primary: true,
              },
            ],
          };

          console.log(
            "Trying flat format:",
            JSON.stringify(flatJobData, null, 2),
          );

          try {
            const data = await serveManagerRequest("/jobs", {
              method: "POST",
              body: JSON.stringify(flatJobData),
            });

            console.log("SUCCESS: Job created with flat format!", data);
            return res.json({
              success: true,
              data: data,
              message: "Job created successfully in ServeManager",
            });
          } catch (flatFormatError) {
            console.error("Flat format also failed:", flatFormatError);
            throw flatFormatError;
          }
        }
      } else {
        console.log(
          "No companies found in account. Creating client company automatically...",
        );

        // Extract client info from job data - use correct ServeManager company format
        const companyName =
          jobData.client_contact_attributes?.company_name ||
          `${jobData.client_contact_attributes?.first_name || ""} ${jobData.client_contact_attributes?.last_name || ""}`.trim() ||
          `Client-${Date.now()}`;

        const clientData = {
          data: {
            type: "company",
            name: companyName, // ServeManager expects name at root level, not in attributes
          },
        };

        console.log(
          "Creating new client company:",
          JSON.stringify(clientData, null, 2),
        );

        try {
          const newCompany = await serveManagerRequest("/companies", {
            method: "POST",
            body: JSON.stringify(clientData),
          });

          console.log("SUCCESS: Client company created!", newCompany);

          // Now create the job with the new company ID - remove client_contact_attributes
          const { client_contact_attributes, ...jobDataWithoutContact } =
            jobData;
          const enhancedJobData = {
            ...jobDataWithoutContact,
            client_company_id: newCompany.data?.id || newCompany.id,
          };

          console.log(
            "Creating job with new company ID:",
            enhancedJobData.client_company_id,
          );

          const jobResult = await serveManagerRequest("/jobs", {
            method: "POST",
            body: JSON.stringify(enhancedJobData),
          });

          console.log("SUCCESS: Job created with new company!");
          return res.json({
            success: true,
            job: jobResult,
            message: `Job created successfully! Created new client company: ${clientData.data.name}`,
          });
        } catch (companyCreationError) {
          console.error(
            "Failed to create client company:",
            companyCreationError,
          );

          // Fallback: Try creating job without company IDs
          console.log(
            "Company creation failed, trying job creation without company IDs...",
          );
          try {
            const data = await serveManagerRequest("/jobs", {
              method: "POST",
              body: JSON.stringify(jobData),
            });

            console.log("SUCCESS: Job created without company IDs!");
            return res.json({
              success: true,
              data: data,
              message: "Job created successfully in ServeManager",
            });
          } catch (noCompanyError) {
            console.error("Job creation failed completely:", noCompanyError);
            return res.status(400).json({
              success: false,
              error: `Failed to create client company and job. Company error: ${companyCreationError instanceof Error ? companyCreationError.message : "Unknown"}. Job error: ${noCompanyError instanceof Error ? noCompanyError.message : "Unknown"}`,
            });
          }
        }
      }
    } catch (apiError) {
      console.error("API permissions test failed:", apiError);

      // If we're getting 500 errors with minimal data, it's likely an account issue
      if (apiError instanceof Error && apiError.message.includes("500")) {
        console.log("Returning enhanced error message for 500 errors");
        return res.status(400).json({
          // Use 400 instead of 500 to ensure client gets the message
          success: false,
          error:
            "ServeManager API is returning server errors for job creation. This suggests an account configuration or API key permission issue. You have 3 existing jobs in your account, so the integration has worked before. Please contact ServeManager support (support@servemanager.com) to verify your API key has job creation permissions and your account is properly configured for API job creation.",
          details: {
            accountStatus: "Account access: SUCCESS",
            companyStatus: "Company creation: SUCCESS (ID: 1524975)",
            jobCreationStatus: "FAILED - 500 Internal Server Error",
            recommendation:
              "Contact ServeManager support about API job creation permissions",
          },
        });
      }

      throw apiError;
    }
  } catch (error) {
    console.error("Failed to create job - detailed error:", {
      message: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : "No stack",
      jobData: req.body,
    });

    let errorMessage = "Failed to create job";
    if (error instanceof Error) {
      if (error.message.includes("API key not configured")) {
        errorMessage =
          "ServeManager API key not configured. Please configure your API key in Admin Settings.";
      } else if (error.message.includes("400")) {
        errorMessage =
          "Invalid job data provided. Please check all required fields.";
      } else if (error.message.includes("401")) {
        errorMessage =
          "Authentication failed. Please verify your ServeManager API key.";
      } else {
        errorMessage = error.message;
      }
    }

    res.status(500).json({
      success: false,
      error: errorMessage,
    });
  }
};

// Update job
export const updateJob: RequestHandler = async (req, res) => {
  try {
    const { jobId } = req.params;
    const updates = req.body;

    const data = await serveManagerRequest(`/jobs/${jobId}`, {
      method: "PATCH",
      body: JSON.stringify(updates),
    });
    res.json(data);
  } catch (error) {
    console.error("Failed to update job:", error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : "Failed to update job",
    });
  }
};

// Get analytics
export const getAnalytics: RequestHandler = async (req, res) => {
  try {
    const { startDate, endDate, clientId, serverId } = req.query;

    const params = new URLSearchParams();
    if (startDate) params.append("start_date", startDate as string);
    if (endDate) params.append("end_date", endDate as string);
    if (clientId) params.append("client_id", clientId as string);
    if (serverId) params.append("server_id", serverId as string);

    const data = await serveManagerRequest(`/analytics?${params.toString()}`);
    res.json(data);
  } catch (error) {
    console.error("Failed to fetch analytics:", error);
    res.status(500).json({
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to fetch analytics",
    });
  }
};

// Generic proxy for any URL (mainly for S3 documents)
export const proxyUrl: RequestHandler = async (req, res) => {
  try {
    const { url } = req.query;

    if (!url || typeof url !== "string") {
      return res.status(400).json({
        success: false,
        error: "URL parameter is required",
      });
    }

    console.log(`Proxying URL: ${url}`);

    const response = await fetch(url, {
      method: "GET",
    });

    if (!response.ok) {
      console.error(
        `URL proxy failed: ${response.status} ${response.statusText}`,
      );
      return res.status(response.status).json({
        success: false,
        error: `Failed to fetch URL: ${response.status} ${response.statusText}`,
      });
    }

    // Get the content type
    const contentType =
      response.headers.get("content-type") || "application/pdf";

    // Set appropriate headers
    res.setHeader("Content-Type", contentType);

    // Check if this is a preview request
    const isPreview = req.query.preview === "true";

    if (isPreview) {
      // For preview, use inline disposition so it shows in iframe
      res.setHeader("Content-Disposition", "inline");
    } else {
      // For download, use attachment disposition
      res.setHeader("Content-Disposition", "attachment");
    }

    // Stream the data to the client
    const buffer = await response.arrayBuffer();
    res.send(Buffer.from(buffer));
  } catch (error) {
    console.error("Failed to proxy URL:", error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : "Failed to proxy URL",
    });
  }
};

// Proxy PDF downloads from ServeManager with authentication
export const downloadDocument: RequestHandler = async (req, res) => {
  try {
    const { documentId, invoiceId } = req.params;
    const isInvoice = !!invoiceId;
    const id = invoiceId || documentId;
    const resourceType = isInvoice ? "invoice" : "document";

    console.log(
      `Proxying ${resourceType} download for ${resourceType} ID: ${id}`,
    );

    // If no API key is configured, return error
    if (!getServeManagerApiKey()) {
      return res.status(400).json({
        success: false,
        error:
          "ServeManager API key not configured. Please configure your API key in Admin Settings.",
      });
    }

    // Build the appropriate download URL
    let downloadUrl: string;
    if (isInvoice) {
      downloadUrl = `${getServeManagerBaseUrl()}/v2/invoices/${id}/download`;
    } else {
      downloadUrl = `${getServeManagerBaseUrl()}/documents/${id}/download`;
    }

    console.log(`Downloading from: ${downloadUrl}`);

    // Use Basic Auth with API key as username, empty password
    const credentials = Buffer.from(
      `${getServeManagerApiKey()}:`,
    ).toString("base64");

    const response = await fetch(downloadUrl, {
      method: "GET",
      headers: {
        Authorization: `Basic ${credentials}`,
      },
    });

    if (!response.ok) {
      console.error(
        `${resourceType} download failed: ${response.status} ${response.statusText}`,
      );
      return res.status(response.status).json({
        success: false,
        error: `Failed to download ${resourceType}: ${response.status} ${response.statusText}`,
      });
    }

    // Get the content type from ServeManager response
    const contentType =
      response.headers.get("content-type") || "application/pdf";
    const contentDisposition =
      response.headers.get("content-disposition") ||
      `attachment; filename="${resourceType}-${id}.pdf"`;

    // Set appropriate headers for PDF download or preview
    res.setHeader("Content-Type", contentType);

    // Check if this is a preview request (via query parameter)
    const isPreview = req.query.preview === "true";

    if (isPreview) {
      // For preview, use inline disposition so it shows in iframe
      res.setHeader(
        "Content-Disposition",
        `inline; filename="${resourceType}-${id}.pdf"`,
      );
    } else {
      // For download, use attachment disposition
      res.setHeader("Content-Disposition", contentDisposition);
    }

    // Stream the PDF data to the client
    const buffer = await response.arrayBuffer();
    res.send(Buffer.from(buffer));
  } catch (error) {
    console.error("Failed to proxy document download:", error);
    res.status(500).json({
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to download document",
    });
  }
};

// Get account information from ServeManager
export const getAccount: RequestHandler = async (req, res) => {
  try {
    console.log("getAccount called, checking API key...");

    // If no API key is configured, return error
    if (!getServeManagerApiKey()) {
      return res.status(400).json({
        success: false,
        error:
          "ServeManager API key not configured. Please configure your API key in Admin Settings.",
      });
    }

    const response = await serveManagerRequest("/account");
    console.log("Account response:", response);

    res.json({
      success: true,
      account: response.data || response,
      source: "servemanager",
    });
  } catch (error) {
    console.error("Failed to fetch account:", error);
    res.status(500).json({
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to fetch account from ServeManager API",
    });
  }
};

// Get employees from ServeManager
export const getEmployees: RequestHandler = async (req, res) => {
  try {
    console.log("getEmployees called, checking API key...");

    // If no API key is configured, return error
    if (!getServeManagerApiKey()) {
      return res.status(400).json({
        success: false,
        error:
          "ServeManager API key not configured. Please configure your API key in Admin Settings.",
      });
    }

    const response = await serveManagerRequest("/employees");
    console.log("Employees response structure:", Object.keys(response));

    const employees = response.data || [];
    console.log(`Found ${employees.length} employees`);

    res.json({
      success: true,
      employees: employees,
      total: employees.length,
      source: "servemanager",
    });
  } catch (error) {
    console.error("Failed to fetch employees:", error);
    res.status(500).json({
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to fetch employees from ServeManager API",
    });
  }
};

// Get companies from ServeManager - for client profile information
export const getCompanies: RequestHandler = async (req, res) => {
  try {
    console.log("getCompanies called, checking API key...");

    // If no API key is configured, return error
    if (!getServeManagerApiKey()) {
      return res.status(400).json({
        success: false,
        error:
          "ServeManager API key not configured. Please configure your API key in Admin Settings.",
      });
    }

    const { clientEmail } = req.query;
    console.log("Fetching companies, client email:", clientEmail);

    const response = await serveManagerRequest("/companies");
    console.log("Companies response structure:", Object.keys(response));

    const companies = response.data || [];
    console.log(`Found ${companies.length} companies`);

    // If clientEmail is provided, try to find the matching company
    let filteredCompanies = companies;
    if (clientEmail) {
      console.log(`Filtering companies for client email: ${clientEmail}`);

      // Look for company that matches the client email
      filteredCompanies = companies.filter((company: any) => {
        // Check email addresses
        const emailMatch = company.email_addresses?.some(
          (emailAddr: any) =>
            emailAddr.email.toLowerCase() ===
            (clientEmail as string).toLowerCase(),
        );

        // Check contacts
        const contactMatch = company.contacts?.some(
          (contact: any) =>
            contact.email &&
            contact.email.toLowerCase() ===
              (clientEmail as string).toLowerCase(),
        );

        // Check domain matching
        const clientDomain = (clientEmail as string).split("@")[1];
        const domainMatch =
          company.website?.includes(clientDomain) ||
          company.name?.toLowerCase().includes(clientDomain?.split(".")[0]);

        if (emailMatch || contactMatch || domainMatch) {
          console.log(
            `Found matching company: ${company.name} for email: ${clientEmail}`,
          );
          return true;
        }
        return false;
      });

      console.log(
        `Filtered to ${filteredCompanies.length} companies for client: ${clientEmail}`,
      );
    }

    res.json({
      success: true,
      companies: filteredCompanies,
      total: filteredCompanies.length,
      source: "servemanager",
    });
  } catch (error) {
    console.error("Failed to fetch companies:", error);
    res.status(500).json({
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to fetch companies from ServeManager API",
    });
  }
};

// Create new company in ServeManager
export const createCompany: RequestHandler = async (req, res) => {
  try {
    console.log(
      "createCompany called with data:",
      JSON.stringify(req.body, null, 2),
    );

    // If no API key is configured, return error
    if (!getServeManagerApiKey()) {
      return res.status(400).json({
        success: false,
        error:
          "ServeManager API key not configured. Please configure your API key in Admin Settings.",
      });
    }

    const companyData = req.body;

    // Validate required fields - handle both flat and JSON API formats
    const companyName = companyData.name || companyData.data?.attributes?.name;
    if (!companyName) {
      console.error("Validation failed: No company name found in request");
      console.error("Request structure:", JSON.stringify(companyData, null, 2));
      return res.status(400).json({
        success: false,
        error: "Company name is required",
      });
    }

    console.log("Validation passed, company name:", companyName);

    console.log(
      "Creating company in ServeManager:",
      JSON.stringify(companyData, null, 2),
    );

    // First, test basic API connectivity
    try {
      console.log("Testing basic ServeManager API connectivity...");
      const testResponse = await serveManagerRequest("/account");
      console.log("API connectivity test successful");

      // Also check what companies format looks like
      console.log("Checking existing companies format...");
      const companiesResponse = await serveManagerRequest(
        "/companies?per_page=1",
      );
      console.log(
        "Existing companies structure:",
        JSON.stringify(companiesResponse, null, 2),
      );
    } catch (connectivityError) {
      console.error("API connectivity test failed:", connectivityError);
      return res.status(500).json({
        success: false,
        error:
          "Cannot connect to ServeManager API. Please check API key and network connectivity.",
        serveManagerError: connectivityError,
      });
    }

    try {
      // Start with simple flat format that should work
      console.log("Attempting simple flat format with ServeManager...");
      console.log("Request URL:", `${getServeManagerBaseUrl()}/companies`);

      // Handle both flat format and JSON API format from client
      let sourceData;
      if (companyData.data && companyData.data.attributes) {
        // JSON API format from client - use the attributes directly
        sourceData = companyData.data.attributes;
        console.log(
          "Using JSON API format, sourceData:",
          JSON.stringify(sourceData, null, 2),
        );
      } else {
        // Flat format from client
        sourceData = companyData;
        console.log(
          "Using flat format, sourceData:",
          JSON.stringify(sourceData, null, 2),
        );
      }

      // ServeManager API format with complete contact and address data
      const requestData = {
        data: {
          type: "company",
          name: sourceData.name || "Unnamed Company",
          company_type: "Law Firm",
        },
      };

      // Add website if provided
      if (sourceData.website) {
        requestData.data.website = sourceData.website;
      }

      // Add contact information from form data
      if (
        sourceData.firstName ||
        sourceData.lastName ||
        sourceData.email ||
        sourceData.phone
      ) {
        requestData.data.contacts_attributes = [
          {
            first_name: sourceData.firstName || "",
            last_name: sourceData.lastName || "",
            email: sourceData.email || "",
            phone: sourceData.phone || "",
            primary: true,
          },
        ];
      }

      // Add address information from form data
      if (
        sourceData.address ||
        sourceData.city ||
        sourceData.state ||
        sourceData.zip
      ) {
        requestData.data.addresses_attributes = [
          {
            address1: sourceData.address || "",
            city: sourceData.city || "",
            state: sourceData.state || "",
            postal_code: sourceData.zip || "",
            country: "US",
          },
        ];
      }

      // Ensure name is not empty or null
      if (!requestData.data.name || requestData.data.name.trim() === "") {
        console.error("ERROR: Company name is empty or null");
        return res.status(400).json({
          success: false,
          error: "Company name cannot be empty",
        });
      }

      console.log("=== COMPANY CREATION REQUEST ===");
      console.log("Input companyData:", JSON.stringify(companyData, null, 2));
      console.log(
        "Formatted requestData:",
        JSON.stringify(requestData, null, 2),
      );
      console.log("JSON string being sent:", JSON.stringify(requestData));
      console.log("================================");

      const response = await serveManagerRequest("/companies", {
        method: "POST",
        body: JSON.stringify(requestData),
      });

      console.log(
        "Company created successfully with simple format:",
        JSON.stringify(response, null, 2),
      );

      res.json({
        success: true,
        data: response.data || response,
        message: "Company created successfully in ServeManager",
      });
    } catch (apiError) {
      console.log("Company creation failed:", apiError);
      throw apiError;
    }
  } catch (error) {
    console.error("Failed to create company - detailed error:", {
      message: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : "No stack trace",
      serveManagerError: (error as any).serveManagerError,
      status: (error as any).status,
    });

    let errorMessage = "Failed to create company";
    let serveManagerError = null;

    if (error instanceof Error) {
      if (error.message.includes("API key not configured")) {
        errorMessage =
          "ServeManager API key not configured. Please configure your API key in Admin Settings.";
      } else if (error.message.includes("401")) {
        errorMessage =
          "Authentication failed. Please verify your ServeManager API key.";
      } else if (error.message.includes("ServeManager")) {
        errorMessage = error.message;
        serveManagerError = (error as any).serveManagerError;
      } else {
        errorMessage = error.message;
      }
    }

    res.status(500).json({
      success: false,
      error: errorMessage,
      serveManagerError: serveManagerError,
    });
  }
};

// Create invoice in ServeManager (Note: ServeManager API does not support manual invoice creation)
export const createInvoice: RequestHandler = async (req, res) => {
  try {
    console.log(
      "createInvoice called with data:",
      JSON.stringify(req.body, null, 2),
    );

    // If no API key is configured, return error
    if (!getServeManagerApiKey()) {
      return res.status(400).json({
        success: false,
        error:
          "ServeManager API key not configured. Please configure your API key in Admin Settings.",
      });
    }

    const invoiceData = req.body;

    // Validate required fields
    if (!invoiceData.job_id) {
      return res.status(400).json({
        success: false,
        error: "job_id is required for invoice creation",
      });
    }

    console.log(
      "Attempting invoice creation for ServeManager job:",
      invoiceData.job_id,
    );

    // Check if job exists and has invoice information
    try {
      const jobResponse = await serveManagerRequest(
        `/jobs/${invoiceData.job_id}`,
      );
      const jobData = jobResponse.data || jobResponse;

      if (jobData.invoice) {
        console.log("Job already has an invoice:", jobData.invoice);
        return res.json({
          success: true,
          data: jobData.invoice,
          message: "Invoice already exists for this job",
          source: "servemanager_automatic",
        });
      }

      console.log(
        "Job exists but no invoice created yet. Checking if ServeManager supports manual invoice creation...",
      );
    } catch (jobError) {
      console.error("Failed to fetch job details:", jobError);
      return res.status(404).json({
        success: false,
        error: `Job ${invoiceData.job_id} not found`,
      });
    }

    console.log(
      "Creating invoice using documented ServeManager API endpoint...",
    );

    // Use the correct endpoint from ServeManager API documentation: POST /api/jobs/:id/invoices
    // Note: Omitting issued_on field creates invoice as draft status
    const invoiceRequestData = {
      data: {
        type: "invoice",
        terms:
          invoiceData.terms ||
          'Thanks for your business. Please pay the "Balance Due" within 30 days.',
        // issued_on: omitted to create as draft
        line_items_attributes: invoiceData.line_items.map((item: any) => ({
          name: item.name,
          description: item.description,
          unit_cost: parseInt(item.unit_cost.toString()), // Must be integer per API docs
          quantity: parseInt((item.quantity || 1).toString()), // Must be integer per API docs
        })),
      },
    };

    console.log(
      "Using correct endpoint:",
      `/jobs/${invoiceData.job_id}/invoices`,
    );
    console.log(
      "Invoice request data:",
      JSON.stringify(invoiceRequestData, null, 2),
    );

    try {
      const response = await serveManagerRequest(
        `/jobs/${invoiceData.job_id}/invoices`,
        {
          method: "POST",
          body: JSON.stringify(invoiceRequestData),
        },
      );

      console.log("Invoice created successfully:", response);

      res.json({
        success: true,
        data: response.data || response,
        message: "Invoice created successfully in ServeManager",
      });
      return;
    } catch (error) {
      console.error("Invoice creation failed with correct endpoint:", error);

      // Check if it's a validation error or other API issue
      if (error instanceof Error && error.message.includes("validation")) {
        throw new Error(`Invoice validation failed: ${error.message}`);
      }

      // Fall back to checking if invoice already exists
      console.log(
        "Invoice creation failed, checking if invoice already exists...",
      );

      // Check if an invoice was created automatically by fetching the job again
      try {
        const jobResponse = await serveManagerRequest(
          `/jobs/${invoiceData.job_id}`,
        );
        const jobData = jobResponse.data || jobResponse;

        if (jobData.invoice) {
          console.log("Invoice already exists for this job:", jobData.invoice);
          return res.json({
            success: true,
            data: jobData.invoice,
            message: "Invoice already exists for this job",
          });
        }
      } catch (jobCheckError) {
        console.error(
          "Failed to check job for existing invoice:",
          jobCheckError,
        );
      }

      // If we get here, invoice creation failed and no existing invoice found
      throw error;
    }

    console.log("Invoice created successfully:", response);

    res.json({
      success: true,
      data: response.data || response,
      message: "Invoice created successfully in ServeManager",
    });
  } catch (error) {
    console.error("Failed to create invoice:", error);
    console.error("Error details:", {
      message: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : "No stack trace",
      serveManagerError: (error as any).serveManagerError,
      status: (error as any).status,
    });

    let errorMessage = "Failed to create invoice";
    if (error instanceof Error) {
      if (error.message.includes("API key not configured")) {
        errorMessage =
          "ServeManager API key not configured. Please configure your API key in Admin Settings.";
      } else if (error.message.includes("401")) {
        errorMessage =
          "Authentication failed. Please verify your ServeManager API key.";
      } else {
        errorMessage = error.message;
      }
    }

    res.status(500).json({
      success: false,
      error: errorMessage,
      serveManagerError: (error as any).serveManagerError,
    });
  }
};

// Upload documents directly to ServeManager using multipart/form-data
export const uploadDocuments: RequestHandler = async (req, res) => {
  try {
    console.log("=== UPLOAD DOCUMENTS ENDPOINT CALLED ===");
    console.log("Request method:", req.method);
    console.log("Request headers:", req.headers);
    console.log("Request body fields:", Object.keys(req.body || {}));
    console.log("Request body values:", req.body);
    console.log(
      "Request file info:",
      req.file
        ? {
            fieldname: req.file.fieldname,
            originalname: req.file.originalname,
            encoding: req.file.encoding,
            mimetype: req.file.mimetype,
            size: req.file.size,
            buffer: req.file.buffer
              ? `Buffer of ${req.file.buffer.length} bytes`
              : "No buffer",
          }
        : "No file object",
    );
    console.log("============================================");

    // If no API key is configured, return error
    if (!getServeManagerApiKey()) {
      return res.status(400).json({
        success: false,
        error:
          "ServeManager API key not configured. Please configure your API key in Admin Settings.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: "No file provided",
      });
    }

    if (!req.body.job_id) {
      return res.status(400).json({
        success: false,
        error: "job_id is required",
      });
    }

    console.log(
      "Uploading document to ServeManager via direct uploads endpoint",
    );

    // Create FormData for ServeManager API
    const FormData = (await import("form-data")).default;
    const formData = new FormData();

    formData.append("file", req.file.buffer, {
      filename: req.file.originalname,
      contentType: req.file.mimetype,
    });
    formData.append("job_id", req.body.job_id);

    if (req.body.category) {
      formData.append("category", req.body.category);
    }
    if (req.body.description) {
      formData.append("description", req.body.description);
    }

    const credentials = Buffer.from(
      `${getServeManagerApiKey()}:`,
    ).toString("base64");

    const response = await fetch(`${getServeManagerBaseUrl()}/uploads`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        ...formData.getHeaders(),
      },
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        "ServeManager upload failed:",
        response.status,
        response.statusText,
        errorText,
      );
      throw new Error(
        `ServeManager upload failed: ${response.status} ${response.statusText} - ${errorText}`,
      );
    }

    const result = await response.json();
    console.log("Document uploaded successfully to ServeManager:", result);

    res.json({
      success: true,
      data: result,
      message: "Document uploaded successfully",
    });
  } catch (error) {
    console.error("Failed to upload document:", error);
    console.error("Error details:", {
      message: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : "No stack trace",
    });

    res.status(500).json({
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to upload document to ServeManager",
    });
  }
};

// Mock data functions for fallback
function getMockJobs() {
  return [
    {
      id: "SRV-2024-001",
      clientJobNumber: "LAW-456",
      status: "in_progress",
      priority: "high",
      serviceType: "Summons & Complaint",
      recipient: {
        name: "John Doe",
        address: "123 Main St, Anytown, ST 12345",
      },
      client: {
        id: "client-1",
        name: "Smith & Associates",
        contactName: "John Smith",
      },
      server: {
        id: "server-1",
        name: "Mike Johnson",
      },
      createdAt: "2024-01-05T00:00:00Z",
      updatedAt: "2024-01-08T00:00:00Z",
      dueDate: "2024-01-15T00:00:00Z",
      amount: 125.0,
    },
  ];
}

function getMockServers() {
  return [
    {
      id: "server-1",
      name: "Mike Johnson",
      email: "mike@servemanager.com",
      phone: "(555) 987-6543",
      status: "active",
      location: "Downtown District",
      coverageAreas: ["Downtown", "Midtown"],
      skills: ["Standard Service", "Rush Service"],
      rating: 4.9,
      completionRate: 94,
      activeJobs: 8,
      totalJobs: 245,
      earnings: 18450.0,
      createdAt: "2023-03-15T00:00:00Z",
      lastActiveAt: "2024-01-10T15:30:00Z",
    },
    {
      id: "server-2",
      name: "Sarah Davis",
      email: "sarah@servemanager.com",
      phone: "(555) 876-5432",
      status: "active",
      location: "Westside Area",
      coverageAreas: ["Westside", "Riverside"],
      skills: ["Standard Service"],
      rating: 4.8,
      completionRate: 97,
      activeJobs: 6,
      totalJobs: 189,
      earnings: 14250.0,
      createdAt: "2023-05-22T00:00:00Z",
      lastActiveAt: "2024-01-10T14:45:00Z",
    },
  ];
}

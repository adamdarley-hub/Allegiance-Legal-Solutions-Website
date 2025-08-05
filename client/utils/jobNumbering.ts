// Job numbering utility functions

export interface JobNumberingConfig {
  prefix: string;
  startingNumber: number;
  currentNumber: number;
  numberLength: number;
  format: "prefix-number" | "number-prefix" | "number-only";
  separator: string;
}

export const generateJobNumber = (config: JobNumberingConfig): string => {
  const paddedNumber = config.currentNumber
    .toString()
    .padStart(config.numberLength, "0");
  const separator = config.separator === "none" ? "" : config.separator;

  switch (config.format) {
    case "prefix-number":
      return `${config.prefix}${separator}${paddedNumber}`;
    case "number-prefix":
      return `${paddedNumber}${separator}${config.prefix}`;
    case "number-only":
      return paddedNumber;
    default:
      return `${config.prefix}${separator}${paddedNumber}`;
  }
};

export const getNextJobNumber = async (
  workspaceId?: string,
): Promise<string> => {
  const getFallbackJobNumber = () => {
    const now = new Date();
    const dateStr =
      now.getFullYear().toString().slice(-2) +
      (now.getMonth() + 1).toString().padStart(2, "0") +
      now.getDate().toString().padStart(2, "0");
    const timeStr =
      now.getHours().toString().padStart(2, "0") +
      now.getMinutes().toString().padStart(2, "0");
    return `JOB-${dateStr}-${timeStr}`;
  };

  try {
    // Get workspaceId from localStorage if not provided
    if (!workspaceId) {
      workspaceId = localStorage.getItem("workspaceId") || "";
      console.log(
        "Job numbering: Using workspaceId from localStorage:",
        workspaceId,
      );
    }

    // If no workspaceId (client user), use client defaults
    if (!workspaceId) {
      console.log("Job numbering: No workspaceId found, using client defaults");
      const defaultConfig: JobNumberingConfig = {
        prefix: "CLT",
        startingNumber: 1000,
        currentNumber: 1000 + Math.floor(Math.random() * 1000), // Random number for clients
        numberLength: 4,
        format: "prefix-number",
        separator: "-",
      };
      return generateJobNumber(defaultConfig);
    }

    // Fetch workspace settings for workspace owners
    console.log("Job numbering: Fetching workspace settings for:", workspaceId);
    const response = await fetch(`/api/workspaces/${workspaceId}`);

    if (!response.ok) {
      console.warn(
        `Job numbering: Workspace API returned ${response.status} ${response.statusText}`,
      );
      console.warn("Job numbering: Using fallback due to API error");
      return getFallbackJobNumber();
    }

    const result = await response.json();
    console.log("Job numbering: Workspace API response:", result);

    if (!result.success || !result.workspace) {
      console.warn("Job numbering: Invalid workspace response, using fallback");
      return getFallbackJobNumber();
    }

    const workspace = result.workspace;

    // Validate workspace data
    if (!workspace || typeof workspace !== "object") {
      console.warn(
        "Job numbering: Invalid workspace data structure, using fallback",
      );
      return getFallbackJobNumber();
    }

    // Extract job numbering config with defaults
    const config: JobNumberingConfig = {
      prefix: workspace.jobNumberPrefix || "PS",
      startingNumber: workspace.jobNumberStarting || 1000,
      currentNumber:
        workspace.jobNumberCurrent || workspace.jobNumberStarting || 1000,
      numberLength: workspace.jobNumberLength || 4,
      format: workspace.jobNumberFormat || "prefix-number",
      separator: workspace.jobNumberSeparator || "-",
    };

    console.log("Job numbering: Using config:", config);

    // Generate the job number
    const jobNumber = generateJobNumber(config);
    console.log("Job numbering: Generated number:", jobNumber);

    // Update workspace job counter in background (don't block on this)
    try {
      const updatedWorkspace = {
        ...workspace,
        jobNumberCurrent: config.currentNumber + 1,
      };

      // Fire and forget - don't await this
      fetch(`/api/workspaces/${workspaceId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedWorkspace),
      }).catch((error) => {
        console.warn(
          "Job numbering: Failed to update workspace counter (non-critical):",
          error,
        );
      });
    } catch (updateError) {
      console.warn(
        "Job numbering: Failed to update workspace counter (non-critical):",
        updateError,
      );
    }

    return jobNumber;
  } catch (error) {
    console.error("Job numbering: Unexpected error, using fallback:", error);
    return getFallbackJobNumber();
  }
};

export const validateJobNumberConfig = (
  config: Partial<JobNumberingConfig>,
): string[] => {
  const errors: string[] = [];

  if (config.prefix && config.prefix.length > 10) {
    errors.push("Prefix must be 10 characters or less");
  }

  if (config.prefix && !/^[A-Z0-9]+$/.test(config.prefix)) {
    errors.push("Prefix can only contain letters and numbers");
  }

  if (config.startingNumber && config.startingNumber < 1) {
    errors.push("Starting number must be greater than 0");
  }

  if (
    config.numberLength &&
    (config.numberLength < 1 || config.numberLength > 10)
  ) {
    errors.push("Number length must be between 1 and 10");
  }

  return errors;
};

export const previewJobNumber = (
  config: JobNumberingConfig,
  increment: number = 0,
): string => {
  const tempConfig = {
    ...config,
    currentNumber: config.currentNumber + increment,
  };
  return generateJobNumber(tempConfig);
};

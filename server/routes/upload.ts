import { RequestHandler } from 'express';
import path from 'path';
import fs from 'fs';

// Simple file upload that saves to public directory and returns URL
export const uploadDocument: RequestHandler = async (req, res) => {
  try {
    console.log('=== DOCUMENT UPLOAD REQUEST ===');
    console.log('File info:', req.file ? {
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      fieldname: req.file.fieldname
    } : 'No file');
    console.log('Body:', req.body);

    if (!req.file) {
      console.log('ERROR: No file provided in request');
      return res.status(400).json({
        success: false,
        error: 'No file provided'
      });
    }

    // Create uploads directory if it doesn't exist
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    // Generate unique filename exactly like the working PHP code
    const timestamp = Math.floor(Date.now() / 1000); // Unix timestamp like PHP time()
    const originalName = req.file.originalname;
    const filename = `${timestamp}_${originalName}`;
    const filePath = path.join(uploadsDir, filename);

    // Save file
    fs.writeFileSync(filePath, req.file.buffer);

    // Return the URL exactly like PHP: $projectUrl . '/uploads/' . $uniqueFileName
    // CRITICAL: ServeManager needs to access this URL, so use public URL not localhost
    const host = req.get('host');
    const protocol = req.protocol;

    let baseUrl;

    // Always use the public URL if available
    if (host?.includes('fly.dev') || req.get('X-Forwarded-Host')) {
      // We're on Fly.dev or behind a proxy
      const forwardedHost = req.get('X-Forwarded-Host') || host;
      baseUrl = `https://${forwardedHost}`;
    } else if (host?.includes('localhost') || host?.includes('127.0.0.1')) {
      // For localhost, we need to find a way to make it publicly accessible
      // Check if there's a public tunnel URL or use a placeholder
      console.log('WARNING: Using localhost URL - ServeManager may not be able to access this');
      baseUrl = `${protocol}://${host}`;

      // Log the issue for debugging
      console.log('IMPORTANT: File uploaded to localhost but ServeManager needs public URL access');
      console.log('Consider using a service like ngrok or deploying to a public server');
    } else {
      baseUrl = `${protocol}://${host}`;
    }

    const fileUrl = `${baseUrl}/uploads/${filename}`;
    console.log('Generated file URL (for ServeManager access):', fileUrl);
    
    console.log(`File uploaded successfully: ${req.file.originalname} -> ${fileUrl}`);

    res.json({
      success: true,
      url: fileUrl,
      path: `./uploads/${filename}`, // Match PHP response format
      filename: filename,
      originalName: req.file.originalname,
      size: req.file.size
    });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Upload failed'
    });
  }
};

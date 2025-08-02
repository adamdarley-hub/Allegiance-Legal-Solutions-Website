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
    console.log('Host headers:', {
      host: req.get('host'),
      'x-forwarded-host': req.get('X-Forwarded-Host'),
      'x-forwarded-proto': req.get('X-Forwarded-Proto'),
      'x-forwarded-for': req.get('X-Forwarded-For')
    });
    console.log('Environment URLs:', {
      PUBLIC_URL: process.env.PUBLIC_URL,
      FLY_APP_URL: process.env.FLY_APP_URL,
      NODE_ENV: process.env.NODE_ENV
    });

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

    let baseUrl;

    // Check if we're running on Fly.dev (look for the fly.dev domain)
    if (host?.includes('fly.dev')) {
      baseUrl = `https://${host}`;
      console.log('Using Fly.dev URL:', baseUrl);
    } else if (host?.includes('localhost') || host?.includes('127.0.0.1')) {
      // For development, try to use a publicly accessible URL
      // From the error logs, I can see the app URL is something like:
      // https://388fcafb66cb4d02a740655afd0e41dd-ad49714b2cd64723ac864d903.fly.dev

      // Try to get the public URL from environment or headers
      const publicUrl = process.env.PUBLIC_URL ||
                       process.env.FLY_APP_URL ||
                       req.get('X-Forwarded-Host');

      if (publicUrl) {
        baseUrl = publicUrl.startsWith('http') ? publicUrl : `https://${publicUrl}`;
        console.log('Using environment public URL:', baseUrl);
      } else {
        // Fallback to localhost (will likely fail with ServeManager)
        baseUrl = `http://${host}`;
        console.log('WARNING: Using localhost URL - ServeManager cannot access this!');
        console.log('File will be uploaded but ServeManager job creation will fail');
      }
    } else {
      baseUrl = `https://${host}`;
    }

    const fileUrl = `${baseUrl}/uploads/${filename}`;
    console.log('Final file URL for ServeManager:', fileUrl);
    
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

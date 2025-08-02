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

    // Return the URL that can be accessed (matching PHP $projectUrl . '/uploads/' pattern)
    // For development, we need to use a publicly accessible URL, not localhost
    const host = req.get('host');
    let fileUrl;

    if (host?.includes('localhost') || host?.includes('127.0.0.1')) {
      // In development, use the fly.dev URL if available, otherwise fall back to a placeholder approach
      const flyHost = process.env.FLY_PUBLIC_URL || req.get('X-Forwarded-Host');
      if (flyHost) {
        fileUrl = `https://${flyHost}/uploads/${filename}`;
      } else {
        // For now, create a URL that points to our server but may need manual hosting
        fileUrl = `${req.protocol}://${host}/uploads/${filename}`;
        console.log('WARNING: Using localhost URL that ServeManager may not be able to access:', fileUrl);
      }
    } else {
      fileUrl = `${req.protocol}://${host}/uploads/${filename}`;
    }

    console.log('Generated file URL:', fileUrl);
    
    console.log(`File uploaded successfully: ${req.file.originalname} -> ${fileUrl}`);

    res.json({
      success: true,
      url: fileUrl,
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

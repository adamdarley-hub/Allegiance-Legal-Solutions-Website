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

    // CRITICAL: ServeManager needs to access this URL, so we need the correct public URL
    const host = req.get('host');
    const originalUrl = req.get('origin') || `${req.protocol}://${host}`;

    // Use the origin from the request, which should be the public URL
    const fileUrl = `${originalUrl}/uploads/${filename}`;

    console.log('File URL for ServeManager access:', fileUrl);
    console.log('Host:', host);
    console.log('Origin:', req.get('origin'));
    console.log('Protocol:', req.protocol);
    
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

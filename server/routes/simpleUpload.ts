import { RequestHandler } from "express";
import { promises as fs } from "fs";
import path from "path";
import multer from "multer";

// Ensure uploads directory exists
const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');

const ensureUploadsDir = async () => {
  try {
    await fs.mkdir(UPLOADS_DIR, { recursive: true });
    console.log('Uploads directory ensured:', UPLOADS_DIR);
  } catch (error) {
    console.error('Failed to create uploads directory:', error);
  }
};

// Initialize directory
ensureUploadsDir();

// Simple multer configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const timestamp = Date.now();
    const extension = path.extname(file.originalname);
    const basename = path.basename(file.originalname, extension);
    const sanitizedName = basename.replace(/[^a-zA-Z0-9]/g, '_');
    const filename = `${timestamp}_${sanitizedName}${extension}`;
    console.log('Generated filename:', filename);
    cb(null, filename);
  }
});

export const simpleUpload = multer({ 
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB limit
  }
});

export const handleSimpleUpload: RequestHandler = async (req, res) => {
  try {
    console.log('Upload request received');
    console.log('File:', req.file);
    console.log('Body:', req.body);

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }

    const document = {
      id: `doc_${Date.now()}`,
      name: req.file.originalname,
      filename: req.file.filename,
      url: `/uploads/${req.file.filename}`,
      size: req.file.size,
      mimetype: req.file.mimetype,
      uploadedAt: new Date().toISOString()
    };

    console.log('Created document object:', document);

    res.json({
      success: true,
      document
    });

  } catch (error) {
    console.error('Upload failed:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Upload failed'
    });
  }
};

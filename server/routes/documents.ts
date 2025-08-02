import { RequestHandler } from "express";
import { promises as fs } from "fs";
import path from "path";
import multer from "multer";

// Document storage configuration
const DOCUMENTS_DIR = path.join(process.cwd(), 'documents');
const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');

// Ensure directories exist
const ensureDirectories = async () => {
  try {
    await fs.mkdir(DOCUMENTS_DIR, { recursive: true });
    await fs.mkdir(UPLOADS_DIR, { recursive: true });
  } catch (error) {
    console.error('Failed to create directories:', error);
  }
};

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    await ensureDirectories();
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    // Generate unique filename with timestamp
    const timestamp = Date.now();
    const sanitizedName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    cb(null, `${timestamp}_${sanitizedName}`);
  }
});

export const upload = multer({ 
  storage,
  fileFilter: (req, file, cb) => {
    // Allow common document types
    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/gif',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('File type not allowed. Only PDF, images, and documents are accepted.'));
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

// Upload document endpoint
export const uploadDocument: RequestHandler = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }

    const { jobId, documentType = 'general' } = req.body;

    const document = {
      id: `doc_${Date.now()}`,
      jobId: jobId || 'general',
      name: req.file.originalname,
      filename: req.file.filename,
      type: documentType,
      mimetype: req.file.mimetype,
      size: req.file.size,
      url: `/uploads/${req.file.filename}`,
      uploadedAt: new Date().toISOString(),
      uploadedBy: req.body.uploadedBy || 'system'
    };

    // Save document metadata to local storage
    await saveDocumentMetadata(document);

    res.json({
      success: true,
      document
    });

  } catch (error) {
    console.error('Failed to upload document:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to upload document'
    });
  }
};

// Save document metadata
const saveDocumentMetadata = async (document: any) => {
  try {
    const metadataPath = path.join(DOCUMENTS_DIR, 'metadata.json');
    
    let metadata = [];
    try {
      const existingData = await fs.readFile(metadataPath, 'utf-8');
      metadata = JSON.parse(existingData);
    } catch (error) {
      // File doesn't exist yet, start with empty array
    }
    
    metadata.push(document);
    await fs.writeFile(metadataPath, JSON.stringify(metadata, null, 2));
    
  } catch (error) {
    console.error('Failed to save document metadata:', error);
  }
};

// Get document by ID
export const getDocument: RequestHandler = async (req, res) => {
  try {
    const { documentId } = req.params;
    
    const metadataPath = path.join(DOCUMENTS_DIR, 'metadata.json');
    const metadata = await fs.readFile(metadataPath, 'utf-8');
    const documents = JSON.parse(metadata);
    
    const document = documents.find((doc: any) => doc.id === documentId);
    
    if (!document) {
      return res.status(404).json({
        success: false,
        error: 'Document not found'
      });
    }

    res.json({
      success: true,
      document
    });

  } catch (error) {
    console.error('Failed to get document:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get document'
    });
  }
};

// Serve document file
export const serveDocument: RequestHandler = async (req, res) => {
  try {
    const { documentId } = req.params;
    const { preview = 'false' } = req.query;
    
    const metadataPath = path.join(DOCUMENTS_DIR, 'metadata.json');
    const metadata = await fs.readFile(metadataPath, 'utf-8');
    const documents = JSON.parse(metadata);
    
    const document = documents.find((doc: any) => doc.id === documentId);
    
    if (!document) {
      return res.status(404).json({
        success: false,
        error: 'Document not found'
      });
    }

    const filePath = path.join(UPLOADS_DIR, document.filename);
    
    try {
      const fileData = await fs.readFile(filePath);
      
      // Set appropriate headers
      res.setHeader('Content-Type', document.mimetype);
      res.setHeader('Content-Length', document.size);
      
      if (preview === 'true') {
        res.setHeader('Content-Disposition', `inline; filename="${document.name}"`);
      } else {
        res.setHeader('Content-Disposition', `attachment; filename="${document.name}"`);
      }
      
      res.send(fileData);
      
    } catch (fileError) {
      console.error('Failed to read document file:', fileError);
      res.status(404).json({
        success: false,
        error: 'Document file not found'
      });
    }

  } catch (error) {
    console.error('Failed to serve document:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to serve document'
    });
  }
};

// Get documents by job ID
export const getDocumentsByJob: RequestHandler = async (req, res) => {
  try {
    const { jobId } = req.params;
    
    const metadataPath = path.join(DOCUMENTS_DIR, 'metadata.json');
    
    try {
      const metadata = await fs.readFile(metadataPath, 'utf-8');
      const documents = JSON.parse(metadata);
      
      const jobDocuments = documents.filter((doc: any) => doc.jobId === jobId);
      
      res.json({
        success: true,
        documents: jobDocuments,
        total: jobDocuments.length
      });
      
    } catch (error) {
      // No metadata file exists yet
      res.json({
        success: true,
        documents: [],
        total: 0
      });
    }

  } catch (error) {
    console.error('Failed to get documents by job:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get documents'
    });
  }
};

// Delete document
export const deleteDocument: RequestHandler = async (req, res) => {
  try {
    const { documentId } = req.params;
    
    const metadataPath = path.join(DOCUMENTS_DIR, 'metadata.json');
    const metadata = await fs.readFile(metadataPath, 'utf-8');
    const documents = JSON.parse(metadata);
    
    const documentIndex = documents.findIndex((doc: any) => doc.id === documentId);
    
    if (documentIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Document not found'
      });
    }

    const document = documents[documentIndex];
    
    // Remove file
    try {
      const filePath = path.join(UPLOADS_DIR, document.filename);
      await fs.unlink(filePath);
    } catch (fileError) {
      console.warn('Failed to delete file:', fileError);
      // Continue even if file deletion fails
    }
    
    // Remove from metadata
    documents.splice(documentIndex, 1);
    await fs.writeFile(metadataPath, JSON.stringify(documents, null, 2));

    res.json({
      success: true,
      message: 'Document deleted successfully'
    });

  } catch (error) {
    console.error('Failed to delete document:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete document'
    });
  }
};

// List all documents (for admin)
export const listDocuments: RequestHandler = async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    
    const metadataPath = path.join(DOCUMENTS_DIR, 'metadata.json');
    
    try {
      const metadata = await fs.readFile(metadataPath, 'utf-8');
      const allDocuments = JSON.parse(metadata);
      
      // Sort by upload date (newest first)
      allDocuments.sort((a: any, b: any) => 
        new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
      );
      
      // Paginate
      const startIndex = (pageNum - 1) * limitNum;
      const endIndex = startIndex + limitNum;
      const documents = allDocuments.slice(startIndex, endIndex);
      
      res.json({
        success: true,
        documents,
        total: allDocuments.length,
        page: pageNum,
        totalPages: Math.ceil(allDocuments.length / limitNum)
      });
      
    } catch (error) {
      // No metadata file exists yet
      res.json({
        success: true,
        documents: [],
        total: 0,
        page: pageNum,
        totalPages: 0
      });
    }

  } catch (error) {
    console.error('Failed to list documents:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to list documents'
    });
  }
};

// Initialize directories on module load
ensureDirectories();

import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// Helper functions for data management
const getAttemptsPath = () => path.join(process.cwd(), 'data', 'attempts.json');
const getJobsPath = () => path.join(process.cwd(), 'data', 'jobs.json');

const readAttempts = () => {
  try {
    const filePath = getAttemptsPath();
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(data);
    }
    return [];
  } catch (error) {
    console.error('Error reading attempts:', error);
    return [];
  }
};

const writeAttempts = (attempts: any[]) => {
  try {
    const filePath = getAttemptsPath();
    fs.writeFileSync(filePath, JSON.stringify(attempts, null, 2));
  } catch (error) {
    console.error('Error writing attempts:', error);
  }
};

const readJobs = () => {
  try {
    const filePath = getJobsPath();
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(data);
    }
    return [];
  } catch (error) {
    console.error('Error reading jobs:', error);
    return [];
  }
};

const writeJobs = (jobs: any[]) => {
  try {
    const filePath = getJobsPath();
    fs.writeFileSync(filePath, JSON.stringify(jobs, null, 2));
  } catch (error) {
    console.error('Error writing jobs:', error);
  }
};

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'attempts');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const timestamp = Date.now();
    const uniqueId = uuidv4().substring(0, 8);
    const extension = path.extname(file.originalname);
    const filename = `${timestamp}_${uniqueId}${extension}`;
    cb(null, filename);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
    files: 10 // Max 10 files
  },
  fileFilter: (req, file, cb) => {
    if (file.fieldname === 'file') {
      // Photo uploads
      if (file.mimetype.startsWith('image/')) {
        cb(null, true);
      } else {
        cb(new Error('Only image files are allowed for photos'));
      }
    } else if (file.fieldname === 'voice') {
      // Voice note uploads
      if (file.mimetype.startsWith('audio/')) {
        cb(null, true);
      } else {
        cb(new Error('Only audio files are allowed for voice notes'));
      }
    } else {
      cb(new Error('Invalid field name'));
    }
  }
});

// Helper function to update job status based on attempts
const updateJobStatus = async (jobId: string, attempts: any[]) => {
  const jobs = readJobs();
  const jobIndex = jobs.findIndex((job: any) => job.id === jobId);
  
  if (jobIndex === -1) return;
  
  const job = jobs[jobIndex];
  const jobAttempts = attempts.filter(attempt => attempt.jobId === jobId);
  
  // Determine new status based on attempts
  let newStatus = job.status;
  
  if (jobAttempts.length === 0) {
    // No attempts yet
    newStatus = job.status || 'pending';
  } else {
    const hasSuccessfulAttempt = jobAttempts.some(attempt => attempt.isSuccessful);
    const latestAttempt = jobAttempts.sort((a, b) => 
      new Date(b.attemptedAt).getTime() - new Date(a.attemptedAt).getTime()
    )[0];
    
    if (hasSuccessfulAttempt) {
      newStatus = 'served';
    } else if (latestAttempt?.outcome === 'refused' || 
               latestAttempt?.outcome === 'bad_address' ||
               latestAttempt?.outcome === 'moved' ||
               latestAttempt?.outcome === 'deceased') {
      newStatus = 'not_served';
    } else {
      newStatus = 'attempted';
    }
  }
  
  // Update job if status changed
  if (newStatus !== job.status) {
    jobs[jobIndex] = {
      ...job,
      status: newStatus,
      lastAttemptAt: jobAttempts.length > 0 ? 
        jobAttempts.sort((a, b) => new Date(b.attemptedAt).getTime() - new Date(a.attemptedAt).getTime())[0].attemptedAt : 
        undefined,
      attemptCount: jobAttempts.length,
      updatedAt: new Date().toISOString()
    };
    
    writeJobs(jobs);
  }
};

// Get all attempts for a job
router.get('/jobs/:jobId/attempts', async (req, res) => {
  try {
    const { jobId } = req.params;
    const attempts = readAttempts();
    const jobAttempts = attempts
      .filter((attempt: any) => attempt.jobId === jobId)
      .sort((a: any, b: any) => new Date(b.attemptedAt).getTime() - new Date(a.attemptedAt).getTime());
    
    res.json({ attempts: jobAttempts });
  } catch (error) {
    console.error('Error fetching attempts:', error);
    res.status(500).json({ error: 'Failed to fetch attempts' });
  }
});

// Create new attempt
router.post('/attempts', async (req, res) => {
  try {
    const attemptData = req.body;
    const attempts = readAttempts();
    
    // Get next attempt number for this job
    const jobAttempts = attempts.filter((attempt: any) => attempt.jobId === attemptData.jobId);
    const nextAttemptNumber = jobAttempts.length + 1;
    
    // Create new attempt
    const newAttempt = {
      id: uuidv4(),
      attemptNumber: nextAttemptNumber,
      ...attemptData,
      attemptedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: attemptData.createdBy || 'unknown',
      createdByName: attemptData.createdByName || 'Unknown User'
    };
    
    attempts.push(newAttempt);
    writeAttempts(attempts);
    
    // Update job status
    await updateJobStatus(attemptData.jobId, attempts);
    
    res.json({ 
      success: true, 
      attempt: newAttempt,
      message: 'Attempt logged successfully' 
    });
    
  } catch (error) {
    console.error('Error creating attempt:', error);
    res.status(500).json({ error: 'Failed to create attempt' });
  }
});

// Update existing attempt
router.put('/attempts/:attemptId', async (req, res) => {
  try {
    const { attemptId } = req.params;
    const updateData = req.body;
    const attempts = readAttempts();
    
    const attemptIndex = attempts.findIndex((attempt: any) => attempt.id === attemptId);
    if (attemptIndex === -1) {
      return res.status(404).json({ error: 'Attempt not found' });
    }
    
    const existingAttempt = attempts[attemptIndex];
    
    // Update attempt
    attempts[attemptIndex] = {
      ...existingAttempt,
      ...updateData,
      id: attemptId, // Preserve ID
      attemptNumber: existingAttempt.attemptNumber, // Preserve attempt number
      createdAt: existingAttempt.createdAt, // Preserve created timestamp
      updatedAt: new Date().toISOString(),
      updatedBy: updateData.updatedBy || existingAttempt.createdBy,
      editHistory: [
        ...(existingAttempt.editHistory || []),
        {
          editedAt: new Date().toISOString(),
          editedBy: updateData.updatedBy || 'unknown',
          editedByName: updateData.updatedByName || 'Unknown User',
          changes: Object.keys(updateData).map(field => ({
            field,
            oldValue: existingAttempt[field],
            newValue: updateData[field]
          })),
          reason: updateData.editReason || 'Updated attempt details'
        }
      ]
    };
    
    writeAttempts(attempts);
    
    // Update job status
    await updateJobStatus(existingAttempt.jobId, attempts);
    
    res.json({ 
      success: true, 
      attempt: attempts[attemptIndex],
      message: 'Attempt updated successfully' 
    });
    
  } catch (error) {
    console.error('Error updating attempt:', error);
    res.status(500).json({ error: 'Failed to update attempt' });
  }
});

// Delete attempt
router.delete('/attempts/:attemptId', async (req, res) => {
  try {
    const { attemptId } = req.params;
    const attempts = readAttempts();
    
    const attemptIndex = attempts.findIndex((attempt: any) => attempt.id === attemptId);
    if (attemptIndex === -1) {
      return res.status(404).json({ error: 'Attempt not found' });
    }
    
    const deletedAttempt = attempts[attemptIndex];
    
    // Remove attempt
    attempts.splice(attemptIndex, 1);
    
    // Renumber remaining attempts for this job
    const jobAttempts = attempts
      .filter((attempt: any) => attempt.jobId === deletedAttempt.jobId)
      .sort((a: any, b: any) => new Date(a.attemptedAt).getTime() - new Date(b.attemptedAt).getTime());
    
    jobAttempts.forEach((attempt: any, index: number) => {
      const attemptIndex = attempts.findIndex((a: any) => a.id === attempt.id);
      if (attemptIndex !== -1) {
        attempts[attemptIndex].attemptNumber = index + 1;
      }
    });
    
    writeAttempts(attempts);
    
    // Update job status
    await updateJobStatus(deletedAttempt.jobId, attempts);
    
    // Delete associated files
    if (deletedAttempt.photos?.length) {
      deletedAttempt.photos.forEach((photo: any) => {
        try {
          const photoPath = path.join(process.cwd(), 'public', photo.url);
          if (fs.existsSync(photoPath)) {
            fs.unlinkSync(photoPath);
          }
        } catch (error) {
          console.warn('Failed to delete photo file:', error);
        }
      });
    }
    
    if (deletedAttempt.voiceNotes?.length) {
      deletedAttempt.voiceNotes.forEach((voice: any) => {
        try {
          const voicePath = path.join(process.cwd(), 'public', voice.url);
          if (fs.existsSync(voicePath)) {
            fs.unlinkSync(voicePath);
          }
        } catch (error) {
          console.warn('Failed to delete voice file:', error);
        }
      });
    }
    
    res.json({ 
      success: true,
      message: 'Attempt deleted successfully' 
    });
    
  } catch (error) {
    console.error('Error deleting attempt:', error);
    res.status(500).json({ error: 'Failed to delete attempt' });
  }
});

// Upload photo for attempt
router.post('/attempts/upload-photo', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    const { jobId, caption = '' } = req.body;
    
    const photo = {
      id: uuidv4(),
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      url: `/uploads/attempts/${req.file.filename}`,
      caption: caption || '',
      uploadedAt: new Date().toISOString(),
      uploadedBy: 'user' // This would be extracted from auth
    };
    
    res.json({ 
      success: true, 
      photo,
      message: 'Photo uploaded successfully' 
    });
    
  } catch (error) {
    console.error('Error uploading photo:', error);
    res.status(500).json({ error: 'Failed to upload photo' });
  }
});

// Upload voice note for attempt
router.post('/attempts/upload-voice', upload.single('voice'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No voice file uploaded' });
    }
    
    const { jobId, duration = 0 } = req.body;
    
    const voiceNote = {
      filename: req.file.filename,
      url: `/uploads/attempts/${req.file.filename}`,
      duration: parseInt(duration) || 0,
      uploadedAt: new Date().toISOString(),
      uploadedBy: 'user' // This would be extracted from auth
    };
    
    res.json({ 
      success: true, 
      voiceNote,
      message: 'Voice note uploaded successfully' 
    });
    
  } catch (error) {
    console.error('Error uploading voice note:', error);
    res.status(500).json({ error: 'Failed to upload voice note' });
  }
});

// Get attempt statistics
router.get('/attempts/stats', async (req, res) => {
  try {
    const { jobId, serverId, dateFrom, dateTo } = req.query;
    const attempts = readAttempts();
    
    let filteredAttempts = attempts;
    
    if (jobId) {
      filteredAttempts = filteredAttempts.filter((attempt: any) => attempt.jobId === jobId);
    }
    
    if (serverId) {
      filteredAttempts = filteredAttempts.filter((attempt: any) => attempt.createdBy === serverId);
    }
    
    if (dateFrom) {
      filteredAttempts = filteredAttempts.filter((attempt: any) => 
        new Date(attempt.attemptedAt) >= new Date(dateFrom as string)
      );
    }
    
    if (dateTo) {
      filteredAttempts = filteredAttempts.filter((attempt: any) => 
        new Date(attempt.attemptedAt) <= new Date(dateTo as string)
      );
    }
    
    // Calculate statistics
    const totalAttempts = filteredAttempts.length;
    const successfulAttempts = filteredAttempts.filter((attempt: any) => attempt.isSuccessful).length;
    const successRate = totalAttempts > 0 ? (successfulAttempts / totalAttempts) * 100 : 0;
    
    const outcomeStats = filteredAttempts.reduce((acc: any, attempt: any) => {
      acc[attempt.outcome] = (acc[attempt.outcome] || 0) + 1;
      return acc;
    }, {});
    
    const typeStats = filteredAttempts.reduce((acc: any, attempt: any) => {
      acc[attempt.attemptType] = (acc[attempt.attemptType] || 0) + 1;
      return acc;
    }, {});
    
    const uniqueJobs = new Set(filteredAttempts.map((attempt: any) => attempt.jobId)).size;
    const uniqueServers = new Set(filteredAttempts.map((attempt: any) => attempt.createdBy)).size;
    
    const averageAttemptsPerJob = uniqueJobs > 0 ? totalAttempts / uniqueJobs : 0;
    
    const photoCount = filteredAttempts.reduce((sum: number, attempt: any) => 
      sum + (attempt.photos?.length || 0), 0
    );
    
    const voiceNoteCount = filteredAttempts.reduce((sum: number, attempt: any) => 
      sum + (attempt.voiceNotes?.length || 0), 0
    );
    
    res.json({
      totalAttempts,
      successfulAttempts,
      successRate: Math.round(successRate * 100) / 100,
      uniqueJobs,
      uniqueServers,
      averageAttemptsPerJob: Math.round(averageAttemptsPerJob * 100) / 100,
      photoCount,
      voiceNoteCount,
      outcomeStats,
      typeStats,
      dateRange: {
        from: dateFrom,
        to: dateTo
      }
    });
    
  } catch (error) {
    console.error('Error fetching attempt statistics:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// Get attempts by server
router.get('/servers/:serverId/attempts', async (req, res) => {
  try {
    const { serverId } = req.params;
    const { page = 1, limit = 50, status } = req.query;
    const attempts = readAttempts();
    
    let serverAttempts = attempts.filter((attempt: any) => attempt.createdBy === serverId);
    
    if (status) {
      if (status === 'successful') {
        serverAttempts = serverAttempts.filter((attempt: any) => attempt.isSuccessful);
      } else if (status === 'unsuccessful') {
        serverAttempts = serverAttempts.filter((attempt: any) => !attempt.isSuccessful);
      }
    }
    
    // Sort by date, newest first
    serverAttempts.sort((a: any, b: any) => 
      new Date(b.attemptedAt).getTime() - new Date(a.attemptedAt).getTime()
    );
    
    // Pagination
    const startIndex = (Number(page) - 1) * Number(limit);
    const endIndex = startIndex + Number(limit);
    const paginatedAttempts = serverAttempts.slice(startIndex, endIndex);
    
    res.json({
      attempts: paginatedAttempts,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: serverAttempts.length,
        pages: Math.ceil(serverAttempts.length / Number(limit))
      }
    });
    
  } catch (error) {
    console.error('Error fetching server attempts:', error);
    res.status(500).json({ error: 'Failed to fetch server attempts' });
  }
});

// Export attempts (CSV format)
router.get('/attempts/export', async (req, res) => {
  try {
    const { jobId, serverId, dateFrom, dateTo, format = 'csv' } = req.query;
    const attempts = readAttempts();
    
    let filteredAttempts = attempts;
    
    if (jobId) {
      filteredAttempts = filteredAttempts.filter((attempt: any) => attempt.jobId === jobId);
    }
    
    if (serverId) {
      filteredAttempts = filteredAttempts.filter((attempt: any) => attempt.createdBy === serverId);
    }
    
    if (dateFrom) {
      filteredAttempts = filteredAttempts.filter((attempt: any) => 
        new Date(attempt.attemptedAt) >= new Date(dateFrom as string)
      );
    }
    
    if (dateTo) {
      filteredAttempts = filteredAttempts.filter((attempt: any) => 
        new Date(attempt.attemptedAt) <= new Date(dateTo as string)
      );
    }
    
    if (format === 'csv') {
      // Generate CSV
      const headers = [
        'Attempt ID',
        'Job ID',
        'Attempt Number',
        'Date/Time',
        'Outcome',
        'Type',
        'Successful',
        'Contact Name',
        'Contact Relationship',
        'Notes',
        'Photos Count',
        'Voice Notes Count',
        'Location',
        'Created By',
        'Device Type'
      ];
      
      const rows = filteredAttempts.map((attempt: any) => [
        attempt.id,
        attempt.jobId,
        attempt.attemptNumber,
        attempt.attemptedAt,
        attempt.outcome,
        attempt.attemptType,
        attempt.isSuccessful ? 'Yes' : 'No',
        attempt.contact?.name || '',
        attempt.contact?.relationship || '',
        (attempt.notes || '').replace(/"/g, '""'), // Escape quotes
        attempt.photos?.length || 0,
        attempt.voiceNotes?.length || 0,
        attempt.location?.address || `${attempt.location?.latitude},${attempt.location?.longitude}`,
        attempt.createdByName,
        attempt.deviceInfo?.isMobile ? 'Mobile' : 'Desktop'
      ]);
      
      const csvContent = [headers, ...rows]
        .map(row => row.map(cell => `"${cell}"`).join(','))
        .join('\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="attempts-export-${new Date().toISOString().split('T')[0]}.csv"`);
      res.send(csvContent);
    } else {
      // Return JSON
      res.json({ attempts: filteredAttempts });
    }
    
  } catch (error) {
    console.error('Error exporting attempts:', error);
    res.status(500).json({ error: 'Failed to export attempts' });
  }
});

export default router;

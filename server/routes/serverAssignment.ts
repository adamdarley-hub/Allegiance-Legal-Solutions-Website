import { Router } from 'express';
import fs from 'fs';
import path from 'path';

const router = Router();

// Helper function to read and write assignment history
const getAssignmentHistoryPath = () => path.join(process.cwd(), 'data', 'serverAssignmentHistory.json');

const readAssignmentHistory = () => {
  try {
    const filePath = getAssignmentHistoryPath();
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(data);
    }
    return [];
  } catch (error) {
    console.error('Error reading assignment history:', error);
    return [];
  }
};

const writeAssignmentHistory = (history: any[]) => {
  try {
    const filePath = getAssignmentHistoryPath();
    fs.writeFileSync(filePath, JSON.stringify(history, null, 2));
  } catch (error) {
    console.error('Error writing assignment history:', error);
  }
};

// Helper function to read and write jobs
const getJobsPath = () => path.join(process.cwd(), 'data', 'jobs.json');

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

// Assign server to job
router.post('/jobs/:jobId/assign-server', async (req, res) => {
  try {
    const { jobId } = req.params;
    const { serverId, serverData, instructions, estimatedCost, serviceType, assignmentHistory } = req.body;

    // Read current jobs
    const jobs = readJobs();
    const jobIndex = jobs.findIndex((job: any) => job.id === jobId);
    
    if (jobIndex === -1) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const job = jobs[jobIndex];
    const previousServer = job.assignedServer || job.server;

    // Update job with new assignment
    jobs[jobIndex] = {
      ...job,
      serverId: serverId,
      assignedServer: serverData,
      server: serverData, // For backward compatibility
      serverInstructions: instructions,
      estimatedCost: estimatedCost,
      serviceType: serviceType,
      assignmentStatus: 'pending',
      serverAccepted: null,
      updatedAt: new Date().toISOString(),
      lastModifiedBy: assignmentHistory?.assignedBy || 'system'
    };

    // Save updated jobs
    writeJobs(jobs);

    // Add to assignment history
    if (assignmentHistory) {
      const history = readAssignmentHistory();
      const historyEntry = {
        id: `assignment_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        ...assignmentHistory,
        timestamp: new Date().toISOString()
      };
      history.push(historyEntry);
      writeAssignmentHistory(history);
    }

    // Update server workload (increment current jobs)
    if (serverData) {
      try {
        const serversPath = path.join(process.cwd(), 'data', 'servers.json');
        if (fs.existsSync(serversPath)) {
          const servers = JSON.parse(fs.readFileSync(serversPath, 'utf8'));
          const serverIndex = servers.findIndex((s: any) => s.id === serverId);
          if (serverIndex !== -1) {
            servers[serverIndex].currentJobs = (servers[serverIndex].currentJobs || 0) + 1;
            servers[serverIndex].lastActiveAt = new Date().toISOString();
            fs.writeFileSync(serversPath, JSON.stringify(servers, null, 2));
          }
        }
      } catch (error) {
        console.error('Error updating server workload:', error);
      }
    }

    // If there was a previous server, decrement their workload
    if (previousServer && previousServer.id !== serverId) {
      try {
        const serversPath = path.join(process.cwd(), 'data', 'servers.json');
        if (fs.existsSync(serversPath)) {
          const servers = JSON.parse(fs.readFileSync(serversPath, 'utf8'));
          const prevServerIndex = servers.findIndex((s: any) => s.id === previousServer.id);
          if (prevServerIndex !== -1) {
            servers[prevServerIndex].currentJobs = Math.max(0, (servers[prevServerIndex].currentJobs || 1) - 1);
            fs.writeFileSync(serversPath, JSON.stringify(servers, null, 2));
          }
        }
      } catch (error) {
        console.error('Error updating previous server workload:', error);
      }
    }

    res.json({ 
      success: true, 
      job: jobs[jobIndex],
      message: `Job assigned to ${serverData.name}` 
    });

  } catch (error) {
    console.error('Error assigning server:', error);
    res.status(500).json({ error: 'Failed to assign server' });
  }
});

// Get assignment history for a job
router.get('/jobs/:jobId/assignment-history', async (req, res) => {
  try {
    const { jobId } = req.params;
    const history = readAssignmentHistory();
    const jobHistory = history.filter((entry: any) => entry.jobId === jobId);
    
    // Sort by timestamp, most recent first
    jobHistory.sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    
    res.json({ history: jobHistory });
  } catch (error) {
    console.error('Error fetching assignment history:', error);
    res.status(500).json({ error: 'Failed to fetch assignment history' });
  }
});

// Update server acceptance status
router.put('/jobs/:jobId/server-response', async (req, res) => {
  try {
    const { jobId } = req.params;
    const { accepted, notes } = req.body;

    const jobs = readJobs();
    const jobIndex = jobs.findIndex((job: any) => job.id === jobId);
    
    if (jobIndex === -1) {
      return res.status(404).json({ error: 'Job not found' });
    }

    // Update job with server response
    jobs[jobIndex] = {
      ...jobs[jobIndex],
      serverAccepted: accepted,
      serverResponse: notes,
      assignmentStatus: accepted ? 'confirmed' : 'declined',
      updatedAt: new Date().toISOString()
    };

    writeJobs(jobs);

    // Add to assignment history
    const history = readAssignmentHistory();
    const historyEntry = {
      id: `response_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      jobId: jobId,
      serverId: jobs[jobIndex].serverId,
      serverName: jobs[jobIndex].assignedServer?.name || jobs[jobIndex].server?.name,
      action: accepted ? 'accepted' : 'declined',
      notes: notes || '',
      timestamp: new Date().toISOString()
    };
    history.push(historyEntry);
    writeAssignmentHistory(history);

    res.json({ 
      success: true, 
      job: jobs[jobIndex],
      message: `Assignment ${accepted ? 'accepted' : 'declined'}` 
    });

  } catch (error) {
    console.error('Error updating server response:', error);
    res.status(500).json({ error: 'Failed to update server response' });
  }
});

// Get server workload statistics
router.get('/servers/:serverId/workload', async (req, res) => {
  try {
    const { serverId } = req.params;
    
    // Get current jobs for this server
    const jobs = readJobs();
    const serverJobs = jobs.filter((job: any) => 
      (job.serverId === serverId || job.assignedServer?.id === serverId) &&
      ['pending', 'assigned', 'in_progress'].includes(job.status)
    );
    
    // Get completed jobs this month
    const thisMonth = new Date();
    thisMonth.setDate(1);
    const completedThisMonth = jobs.filter((job: any) => 
      (job.serverId === serverId || job.assignedServer?.id === serverId) &&
      job.status === 'completed' &&
      new Date(job.completedAt || job.updatedAt) >= thisMonth
    );

    // Calculate average rating for this server's jobs
    const completedJobs = jobs.filter((job: any) => 
      (job.serverId === serverId || job.assignedServer?.id === serverId) &&
      job.status === 'completed' &&
      job.rating !== undefined
    );
    
    const averageRating = completedJobs.length > 0 
      ? completedJobs.reduce((sum: number, job: any) => sum + (job.rating || 0), 0) / completedJobs.length
      : 0;

    res.json({
      currentJobs: serverJobs.length,
      completedThisMonth: completedThisMonth.length,
      totalCompleted: completedJobs.length,
      averageRating: averageRating.toFixed(1),
      activeJobs: serverJobs.map((job: any) => ({
        id: job.id,
        jobNumber: job.jobNumber,
        status: job.status,
        priority: job.priority,
        serviceAddress: job.recipient?.address || job.serviceAddress,
        deadline: job.deadline,
        assignedAt: job.updatedAt
      }))
    });

  } catch (error) {
    console.error('Error fetching server workload:', error);
    res.status(500).json({ error: 'Failed to fetch server workload' });
  }
});

// Send notification to server about assignment
router.post('/notifications/server-assignment', async (req, res) => {
  try {
    const { 
      serverId, 
      serverEmail, 
      jobId, 
      jobNumber, 
      serviceAddress, 
      instructions, 
      priority, 
      assignedBy 
    } = req.body;

    // In a real implementation, this would send an actual email
    // For now, we'll just log it and return success
    console.log('Server Assignment Notification:', {
      to: serverEmail,
      subject: `New Job Assignment: ${jobNumber}`,
      body: `
        You have been assigned a new job:
        
        Job Number: ${jobNumber}
        Service Address: ${serviceAddress}
        Priority: ${priority}
        Instructions: ${instructions || 'None'}
        Assigned By: ${assignedBy}
        
        Please log into the system to accept or decline this assignment.
      `
    });

    // Update assignment history to mark notification as sent
    const history = readAssignmentHistory();
    const recentEntry = history
      .filter((entry: any) => entry.jobId === jobId && entry.newServerId === serverId)
      .sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];
    
    if (recentEntry) {
      recentEntry.notificationSent = true;
      recentEntry.notificationSentAt = new Date().toISOString();
      writeAssignmentHistory(history);
    }

    res.json({ 
      success: true, 
      message: 'Notification sent successfully' 
    });

  } catch (error) {
    console.error('Error sending notification:', error);
    res.status(500).json({ error: 'Failed to send notification' });
  }
});

export default router;

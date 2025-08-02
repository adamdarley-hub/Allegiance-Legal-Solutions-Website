import { RequestHandler } from "express";
import { promises as fs } from "fs";
import path from "path";

// Data storage paths
const DATA_DIR = path.join(process.cwd(), 'data');
const HIVE_JOBS_FILE = path.join(DATA_DIR, 'hiveJobs.json');
const HIVE_BIDS_FILE = path.join(DATA_DIR, 'hiveBids.json');

// Ensure data directory exists
const ensureDataDir = async () => {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (error) {
    console.error('Failed to create data directory:', error);
  }
};

// Helper functions to read/write hive data
const readHiveJobs = async () => {
  try {
    await ensureDataDir();
    const data = await fs.readFile(HIVE_JOBS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
};

const writeHiveJobs = async (jobs: any[]) => {
  try {
    await ensureDataDir();
    await fs.writeFile(HIVE_JOBS_FILE, JSON.stringify(jobs, null, 2));
  } catch (error) {
    console.error('Failed to write hive jobs file:', error);
    throw error;
  }
};

const readHiveBids = async () => {
  try {
    await ensureDataDir();
    const data = await fs.readFile(HIVE_BIDS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
};

const writeHiveBids = async (bids: any[]) => {
  try {
    await ensureDataDir();
    await fs.writeFile(HIVE_BIDS_FILE, JSON.stringify(bids, null, 2));
  } catch (error) {
    console.error('Failed to write hive bids file:', error);
    throw error;
  }
};

// Broadcast job to The Hive
export const broadcastJobToHive: RequestHandler = async (req, res) => {
  try {
    const jobData = req.body;
    console.log('Broadcasting job to Hive:', jobData);
    
    // Validate required fields
    const missingFields = [];
    if (!jobData.originalJobId) missingFields.push('originalJobId');
    if (!jobData.workspaceId) missingFields.push('workspaceId');
    if (!jobData.title) missingFields.push('title');
    if (!jobData.serviceAddress) missingFields.push('serviceAddress');
    if (!jobData.maxBidAmount) missingFields.push('maxBidAmount');
    if (!jobData.dueDate) missingFields.push('dueDate');
    
    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        error: `Missing required fields: ${missingFields.join(', ')}`
      });
    }

    const hiveJobs = await readHiveJobs();
    
    // Check if job already broadcast
    const existingHiveJob = hiveJobs.find((hj: any) => hj.originalJobId === jobData.originalJobId);
    if (existingHiveJob) {
      return res.status(400).json({
        success: false,
        error: 'Job already broadcast to The Hive'
      });
    }

    // Parse address to extract location data
    const parseAddress = (address: string) => {
      const parts = address.split(',').map(s => s.trim());
      return {
        fullAddress: address,
        city: parts[parts.length - 3] || '',
        state: parts[parts.length - 2] || '',
        zipCode: parts[parts.length - 1] || ''
      };
    };

    const addressInfo = parseAddress(jobData.serviceAddress);

    // Create hive job
    const newHiveJob = {
      id: `hive_${Date.now()}`,
      originalJobId: jobData.originalJobId,
      workspaceId: jobData.workspaceId,
      workspaceName: jobData.workspaceName || 'Unknown Firm',
      
      // Job Information
      title: jobData.title,
      description: jobData.description || '',
      serviceType: jobData.serviceType || 'Standard Service',
      priority: jobData.priority || 'normal',
      
      // Location
      serviceAddress: jobData.serviceAddress,
      city: addressInfo.city,
      state: addressInfo.state,
      zipCode: addressInfo.zipCode,
      coordinates: jobData.coordinates || null, // { lat, lng }
      
      // Recipient
      recipientName: jobData.recipientName || '',
      recipientDescription: jobData.recipientDescription || '',
      
      // Financial
      maxBidAmount: parseFloat(jobData.maxBidAmount),
      suggestedBidAmount: parseFloat(jobData.suggestedBidAmount) || parseFloat(jobData.maxBidAmount) * 0.8,
      
      // Timing
      dueDate: jobData.dueDate,
      estimatedDuration: jobData.estimatedDuration || '2-4 hours',
      preferredTimeWindow: jobData.preferredTimeWindow || 'business_hours', // business_hours, morning, afternoon, evening, anytime
      
      // Requirements
      specialRequirements: jobData.specialRequirements || '',
      documentsRequired: jobData.documentsRequired || [],
      skillsRequired: jobData.skillsRequired || [],
      
      // Hive Status
      status: 'available', // available, bidding, assigned, in_progress, completed, cancelled
      bidsCount: 0,
      assignedServerId: null,
      assignedAt: null,
      completedAt: null,
      
      // Visibility & Filtering
      isUrgent: !!jobData.isUrgent,
      experienceRequired: jobData.experienceRequired || 'any', // any, beginner, intermediate, expert
      
      // Metadata
      broadcastAt: new Date().toISOString(),
      expiresAt: jobData.expiresAt || new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(), // 48 hours default
      lastUpdated: new Date().toISOString()
    };

    hiveJobs.push(newHiveJob);
    await writeHiveJobs(hiveJobs);
    
    console.log('Job broadcast to Hive successfully:', newHiveJob.id);

    res.json({
      success: true,
      hiveJob: newHiveJob,
      message: 'Job broadcast to The Hive successfully'
    });

  } catch (error) {
    console.error('Failed to broadcast job to Hive:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to broadcast job to Hive'
    });
  }
};

// Get available Hive jobs (for process servers)
export const getHiveJobs: RequestHandler = async (req, res) => {
  try {
    const { 
      city, 
      state, 
      zipCode, 
      maxDistance, 
      serviceType, 
      maxBudget, 
      urgentOnly,
      skillsRequired 
    } = req.query;
    
    let hiveJobs = await readHiveJobs();
    
    // Filter to only available jobs and not expired
    const now = new Date();
    hiveJobs = hiveJobs.filter((job: any) => 
      job.status === 'available' && 
      new Date(job.expiresAt) > now
    );

    // Apply filters
    if (city) {
      hiveJobs = hiveJobs.filter((job: any) => 
        job.city.toLowerCase().includes((city as string).toLowerCase())
      );
    }

    if (state) {
      hiveJobs = hiveJobs.filter((job: any) => 
        job.state.toLowerCase() === (state as string).toLowerCase()
      );
    }

    if (zipCode) {
      hiveJobs = hiveJobs.filter((job: any) => 
        job.zipCode === zipCode
      );
    }

    if (serviceType) {
      hiveJobs = hiveJobs.filter((job: any) => 
        job.serviceType.toLowerCase().includes((serviceType as string).toLowerCase())
      );
    }

    if (maxBudget) {
      hiveJobs = hiveJobs.filter((job: any) => 
        job.maxBidAmount <= parseFloat(maxBudget as string)
      );
    }

    if (urgentOnly === 'true') {
      hiveJobs = hiveJobs.filter((job: any) => job.isUrgent);
    }

    if (skillsRequired) {
      const skills = (skillsRequired as string).split(',').map(s => s.trim().toLowerCase());
      hiveJobs = hiveJobs.filter((job: any) => 
        skills.some(skill => 
          job.skillsRequired.some((jobSkill: string) => 
            jobSkill.toLowerCase().includes(skill)
          )
        )
      );
    }

    // Sort by urgency, then by bid amount (highest first), then by due date
    hiveJobs.sort((a: any, b: any) => {
      if (a.isUrgent && !b.isUrgent) return -1;
      if (!a.isUrgent && b.isUrgent) return 1;
      if (a.maxBidAmount !== b.maxBidAmount) return b.maxBidAmount - a.maxBidAmount;
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    });

    res.json({
      success: true,
      jobs: hiveJobs,
      total: hiveJobs.length,
      source: 'hive'
    });

  } catch (error) {
    console.error('Failed to get Hive jobs:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get Hive jobs'
    });
  }
};

// Place bid on Hive job
export const placeBidOnHiveJob: RequestHandler = async (req, res) => {
  try {
    const { hiveJobId } = req.params;
    const bidData = req.body;
    
    console.log('Placing bid on Hive job:', hiveJobId, bidData);
    
    // Validate required fields
    if (!bidData.serverId || !bidData.bidAmount || !bidData.message) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: serverId, bidAmount, and message are required'
      });
    }

    const hiveJobs = await readHiveJobs();
    const hiveBids = await readHiveBids();
    
    // Find the hive job
    const hiveJobIndex = hiveJobs.findIndex((job: any) => job.id === hiveJobId);
    if (hiveJobIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Hive job not found'
      });
    }

    const hiveJob = hiveJobs[hiveJobIndex];
    
    // Check if job is still available
    if (hiveJob.status !== 'available') {
      return res.status(400).json({
        success: false,
        error: 'Job is no longer available for bidding'
      });
    }

    // Check if server already bid on this job
    const existingBid = hiveBids.find((bid: any) => 
      bid.hiveJobId === hiveJobId && bid.serverId === bidData.serverId
    );
    
    if (existingBid) {
      return res.status(400).json({
        success: false,
        error: 'You have already placed a bid on this job'
      });
    }

    // Validate bid amount
    const bidAmount = parseFloat(bidData.bidAmount);
    if (bidAmount > hiveJob.maxBidAmount) {
      return res.status(400).json({
        success: false,
        error: `Bid amount cannot exceed maximum bid of $${hiveJob.maxBidAmount}`
      });
    }

    // Create new bid
    const newBid = {
      id: `bid_${Date.now()}`,
      hiveJobId: hiveJobId,
      serverId: bidData.serverId,
      serverName: bidData.serverName || 'Unknown Server',
      
      // Bid Details
      bidAmount: bidAmount,
      message: bidData.message,
      estimatedCompletionTime: bidData.estimatedCompletionTime || '2-4 hours',
      
      // Server Info
      serverRating: bidData.serverRating || 5.0,
      serverCompletionRate: bidData.serverCompletionRate || 100,
      serverExperience: bidData.serverExperience || 'intermediate',
      
      // Status
      status: 'pending', // pending, accepted, rejected, withdrawn
      
      // Metadata
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // Add bid
    hiveBids.push(newBid);
    
    // Update hive job
    hiveJob.bidsCount += 1;
    hiveJob.lastUpdated = new Date().toISOString();
    hiveJobs[hiveJobIndex] = hiveJob;

    // Save both files
    await writeHiveBids(hiveBids);
    await writeHiveJobs(hiveJobs);
    
    console.log('Bid placed successfully:', newBid.id);

    res.json({
      success: true,
      bid: newBid,
      message: 'Bid placed successfully'
    });

  } catch (error) {
    console.error('Failed to place bid on Hive job:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to place bid on Hive job'
    });
  }
};

// Get bids for a Hive job (for workspace owners)
export const getBidsForHiveJob: RequestHandler = async (req, res) => {
  try {
    const { hiveJobId } = req.params;
    
    const hiveBids = await readHiveBids();
    const jobBids = hiveBids.filter((bid: any) => bid.hiveJobId === hiveJobId);
    
    // Sort by bid amount (lowest first) and then by server rating (highest first)
    jobBids.sort((a: any, b: any) => {
      if (a.bidAmount !== b.bidAmount) return a.bidAmount - b.bidAmount;
      return b.serverRating - a.serverRating;
    });

    res.json({
      success: true,
      bids: jobBids,
      total: jobBids.length
    });

  } catch (error) {
    console.error('Failed to get bids for Hive job:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get bids for Hive job'
    });
  }
};

// Accept bid and assign job
export const acceptHiveBid: RequestHandler = async (req, res) => {
  try {
    const { bidId } = req.params;
    
    const hiveBids = await readHiveBids();
    const hiveJobs = await readHiveJobs();
    
    // Find the bid
    const bidIndex = hiveBids.findIndex((bid: any) => bid.id === bidId);
    if (bidIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Bid not found'
      });
    }

    const bid = hiveBids[bidIndex];
    
    // Find the hive job
    const hiveJobIndex = hiveJobs.findIndex((job: any) => job.id === bid.hiveJobId);
    if (hiveJobIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Hive job not found'
      });
    }

    const hiveJob = hiveJobs[hiveJobIndex];
    
    // Check if job is still available
    if (hiveJob.status !== 'available') {
      return res.status(400).json({
        success: false,
        error: 'Job is no longer available'
      });
    }

    // Accept the bid
    bid.status = 'accepted';
    bid.acceptedAt = new Date().toISOString();
    bid.updatedAt = new Date().toISOString();
    
    // Update hive job
    hiveJob.status = 'assigned';
    hiveJob.assignedServerId = bid.serverId;
    hiveJob.assignedAt = new Date().toISOString();
    hiveJob.finalBidAmount = bid.bidAmount;
    hiveJob.lastUpdated = new Date().toISOString();
    
    // Reject all other bids
    hiveBids.forEach((otherBid: any) => {
      if (otherBid.hiveJobId === bid.hiveJobId && otherBid.id !== bidId) {
        otherBid.status = 'rejected';
        otherBid.rejectedAt = new Date().toISOString();
        otherBid.updatedAt = new Date().toISOString();
      }
    });

    // Save updates
    hiveBids[bidIndex] = bid;
    hiveJobs[hiveJobIndex] = hiveJob;
    
    await writeHiveBids(hiveBids);
    await writeHiveJobs(hiveJobs);
    
    console.log('Hive bid accepted successfully:', bidId);

    res.json({
      success: true,
      bid: bid,
      hiveJob: hiveJob,
      message: 'Bid accepted and job assigned successfully'
    });

  } catch (error) {
    console.error('Failed to accept Hive bid:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to accept Hive bid'
    });
  }
};

// Get assigned Hive jobs for a process server
export const getAssignedHiveJobs: RequestHandler = async (req, res) => {
  try {
    const { serverId } = req.params;
    
    const hiveJobs = await readHiveJobs();
    const assignedJobs = hiveJobs.filter((job: any) => 
      job.assignedServerId === serverId && 
      ['assigned', 'in_progress'].includes(job.status)
    );

    res.json({
      success: true,
      jobs: assignedJobs,
      total: assignedJobs.length
    });

  } catch (error) {
    console.error('Failed to get assigned Hive jobs:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get assigned Hive jobs'
    });
  }
};

// Complete Hive job
export const completeHiveJob: RequestHandler = async (req, res) => {
  try {
    const { hiveJobId } = req.params;
    const completionData = req.body;
    
    const hiveJobs = await readHiveJobs();
    const hiveJobIndex = hiveJobs.findIndex((job: any) => job.id === hiveJobId);
    
    if (hiveJobIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Hive job not found'
      });
    }

    const hiveJob = hiveJobs[hiveJobIndex];
    
    // Update job status
    hiveJob.status = 'completed';
    hiveJob.completedAt = new Date().toISOString();
    hiveJob.lastUpdated = new Date().toISOString();
    
    // Add completion details
    if (completionData) {
      hiveJob.completionNotes = completionData.notes || '';
      hiveJob.actualCompletionTime = completionData.actualCompletionTime || '';
      hiveJob.proofDocuments = completionData.proofDocuments || [];
    }

    hiveJobs[hiveJobIndex] = hiveJob;
    await writeHiveJobs(hiveJobs);
    
    console.log('Hive job completed successfully:', hiveJobId);

    res.json({
      success: true,
      hiveJob: hiveJob,
      message: 'Hive job marked as completed'
    });

  } catch (error) {
    console.error('Failed to complete Hive job:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to complete Hive job'
    });
  }
};

import { RequestHandler } from "express";
import { supabase } from "../lib/supabase";

// Check if domain is available (not taken by another workspace)
export const checkDomainAvailability: RequestHandler = async (req, res) => {
  try {
    const { domain } = req.body;

    if (!domain) {
      return res.status(400).json({
        success: false,
        error: 'Domain is required'
      });
    }

    // Basic domain validation
    const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]{1,61}[a-zA-Z0-9]\.[a-zA-Z]{2,}$/;
    if (!domainRegex.test(domain)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid domain format'
      });
    }

    // Check if domain is already taken by another workspace
    const { data: existingWorkspace, error } = await supabase
      .from('workspaces')
      .select('id')
      .eq('custom_domain', domain.toLowerCase())
      .single();

    if (error && error.code !== 'PGRST116') {
      throw error;
    }

    res.json({
      success: true,
      available: !existingWorkspace,
      domain: domain
    });

  } catch (error) {
    console.error('Domain availability check failed:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check domain availability'
    });
  }
};

// Setup custom domain for workspace
export const setupCustomDomain: RequestHandler = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { domain, adminOverride } = req.body;

    if (!domain) {
      return res.status(400).json({
        success: false,
        error: 'Domain is required'
      });
    }

    // Basic domain validation
    const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]{1,61}[a-zA-Z0-9]\.[a-zA-Z]{2,}$/;
    if (!domainRegex.test(domain)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid domain format'
      });
    }

    // Check if workspace exists and get current domain status
    const { data: workspace, error: workspaceError } = await supabase
      .from('workspaces')
      .select('id, custom_domain, custom_domain_verified')
      .eq('id', workspaceId)
      .single();

    if (workspaceError || !workspace) {
      return res.status(404).json({
        success: false,
        error: 'Workspace not found'
      });
    }

    // Check if domain is already verified and prevent changes unless admin override
    if (workspace.custom_domain_verified && workspace.custom_domain && !adminOverride) {
      return res.status(400).json({
        success: false,
        error: 'Custom domain is locked once verified. Contact platform admin for changes.',
        locked: true
      });
    }

    // Check if domain is already taken by another workspace
    const { data: existingWorkspace, error: domainError } = await supabase
      .from('workspaces')
      .select('id')
      .eq('custom_domain', domain.toLowerCase())
      .neq('id', workspaceId)
      .single();

    if (domainError && domainError.code !== 'PGRST116') {
      throw domainError;
    }

    if (existingWorkspace) {
      return res.status(400).json({
        success: false,
        error: 'Domain is already taken by another workspace'
      });
    }

    // Generate DNS records for domain verification
    const dnsRecords = {
      cname: {
        type: 'CNAME',
        name: domain.startsWith('www.') ? domain : `www.${domain}`,
        value: 'your-app-domain.vercel.app', // This would be your actual Vercel domain
        ttl: 3600
      },
      txt: {
        type: 'TXT',
        name: `_verification.${domain}`,
        value: `verify-${workspaceId}-${Date.now()}`,
        ttl: 3600
      }
    };

    // Update workspace with custom domain info
    const { data: updatedWorkspace, error: updateError } = await supabase
      .from('workspaces')
      .update({
        custom_domain: domain,
        custom_domain_verified: false,
        custom_domain_status: 'pending',
        custom_domain_dns_records: dnsRecords,
        custom_domain_setup_date: new Date().toISOString()
      })
      .eq('id', workspaceId)
      .select()
      .single();

    if (updateError) {
      throw updateError;
    }

    res.json({
      success: true,
      message: 'Domain setup initiated',
      dnsRecords: dnsRecords,
      workspace: updatedWorkspace
    });

  } catch (error) {
    console.error('Domain setup failed:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to setup custom domain'
    });
  }
};

// Verify custom domain DNS configuration
export const verifyCustomDomain: RequestHandler = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { domain } = req.body;

    // Get workspace and check domain
    const { data: workspace, error } = await supabase
      .from('workspaces')
      .select('*')
      .eq('id', workspaceId)
      .single();

    if (error || !workspace) {
      return res.status(404).json({
        success: false,
        error: 'Workspace not found'
      });
    }

    if (workspace.custom_domain !== domain) {
      return res.status(400).json({
        success: false,
        error: 'Domain does not match workspace configuration'
      });
    }

    // In a real implementation, you would:
    // 1. Check DNS records using DNS lookup
    // 2. Verify CNAME points to your domain
    // 3. Verify TXT record exists
    // 4. Test actual HTTP connectivity

    // For demo purposes, we'll simulate verification
    const verified = true; // In reality, this would be the result of DNS checks

    // Update workspace verification status
    const { data: updatedWorkspace, error: updateError } = await supabase
      .from('workspaces')
      .update({
        custom_domain_verified: verified,
        custom_domain_status: verified ? 'verified' : 'failed',
        custom_domain_verified_date: verified ? new Date().toISOString() : null
      })
      .eq('id', workspaceId)
      .select()
      .single();

    if (updateError) {
      throw updateError;
    }

    res.json({
      success: true,
      verified: verified,
      message: verified ? 'Domain verified successfully' : 'Domain verification failed',
      workspace: updatedWorkspace
    });

  } catch (error) {
    console.error('Domain verification failed:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to verify custom domain'
    });
  }
};

// Get custom domain status for workspace
export const getCustomDomainStatus: RequestHandler = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    const { data: workspace, error } = await supabase
      .from('workspaces')
      .select('custom_domain, custom_domain_verified, custom_domain_status, custom_domain_dns_records, custom_domain_setup_date, custom_domain_verified_date')
      .eq('id', workspaceId)
      .single();

    if (error || !workspace) {
      return res.status(404).json({
        success: false,
        error: 'Workspace not found'
      });
    }

    const domainInfo = {
      domain: workspace.custom_domain || null,
      verified: workspace.custom_domain_verified || false,
      status: workspace.custom_domain_status || 'none',
      dnsRecords: workspace.custom_domain_dns_records || null,
      setupDate: workspace.custom_domain_setup_date || null,
      verifiedDate: workspace.custom_domain_verified_date || null
    };

    res.json({
      success: true,
      domainInfo
    });

  } catch (error) {
    console.error('Failed to get domain status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get custom domain status'
    });
  }
};

// Remove custom domain from workspace
export const removeCustomDomain: RequestHandler = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    // Remove custom domain fields
    const { data: updatedWorkspace, error } = await supabase
      .from('workspaces')
      .update({
        custom_domain: null,
        custom_domain_verified: false,
        custom_domain_status: 'none',
        custom_domain_dns_records: null,
        custom_domain_setup_date: null,
        custom_domain_verified_date: null
      })
      .eq('id', workspaceId)
      .select()
      .single();

    if (error) {
      throw error;
    }

    res.json({
      success: true,
      message: 'Custom domain removed successfully',
      workspace: updatedWorkspace
    });

  } catch (error) {
    console.error('Failed to remove custom domain:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to remove custom domain'
    });
  }
};

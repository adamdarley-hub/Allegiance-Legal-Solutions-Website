-- Enable RLS (Row Level Security) for workspace isolation
ALTER DATABASE postgres SET "app.current_workspace_id" = '';

-- Create workspaces table
CREATE TABLE workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  firm_name TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  owner_email TEXT NOT NULL,
  owner_phone TEXT,
  business_address TEXT,
  business_phone TEXT,
  business_website TEXT,
  business_license TEXT,
  logo_url TEXT,
  primary_color TEXT DEFAULT '#3b82f6',
  secondary_color TEXT DEFAULT '#60a5fa',
  font_family TEXT DEFAULT 'Inter',
  custom_css TEXT,
  email_notifications BOOLEAN DEFAULT true,
  sms_notifications BOOLEAN DEFAULT false,
  job_updates BOOLEAN DEFAULT true,
  hive_alerts BOOLEAN DEFAULT true,
  client_notifications BOOLEAN DEFAULT true,
  server_notifications BOOLEAN DEFAULT true,
  allow_hive_jobs BOOLEAN DEFAULT true,
  auto_assign_jobs BOOLEAN DEFAULT true,
  require_client_approval BOOLEAN DEFAULT false,
  enable_gps_tracking BOOLEAN DEFAULT false,
  enable_two_factor_auth BOOLEAN DEFAULT false,
  allow_client_portal BOOLEAN DEFAULT true,
  subscription_plan_id TEXT,
  subscription_status TEXT DEFAULT 'trial',
  subscription_start_date TIMESTAMPTZ,
  subscription_end_date TIMESTAMPTZ,
  current_jobs_this_month INTEGER DEFAULT 0,
  total_jobs_all_time INTEGER DEFAULT 0,
  total_revenue DECIMAL DEFAULT 0,
  storage_used_bytes BIGINT DEFAULT 0,
  storage_quota_bytes BIGINT DEFAULT 5368709120, -- 5GB
  custom_domain TEXT,
  custom_domain_verified BOOLEAN DEFAULT false,
  custom_domain_status TEXT DEFAULT 'none',
  custom_domain_dns_records JSONB,
  custom_domain_setup_date TIMESTAMPTZ,
  custom_domain_verified_date TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  is_verified BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create jobs table
CREATE TABLE jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  client_job_number TEXT,
  status TEXT DEFAULT 'pending',
  priority TEXT DEFAULT 'standard',
  service_type TEXT DEFAULT 'standard-service',
  client_id UUID,
  server_id UUID,
  recipient_name TEXT NOT NULL,
  recipient_address TEXT NOT NULL,
  recipient_phone TEXT,
  recipient_email TEXT,
  recipient_description TEXT,
  documents JSONB DEFAULT '[]',
  service_deadline TIMESTAMPTZ,
  service_location TEXT,
  service_county TEXT,
  service_state TEXT,
  method_of_service TEXT,
  person_served TEXT,
  relationship_to_defendant TEXT,
  witness_name TEXT,
  witness_address TEXT,
  date_of_service TIMESTAMPTZ,
  time_of_service TEXT,
  mileage DECIMAL,
  expenses DECIMAL,
  notes TEXT,
  special_instructions TEXT,
  rush_service BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create clients table
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  contact_name TEXT,
  email TEXT,
  phone TEXT,
  company_phone TEXT,
  address TEXT,
  company_address TEXT,
  company_city TEXT,
  company_state TEXT,
  company_zip TEXT,
  billing_address TEXT,
  first_name TEXT,
  last_name TEXT,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create servers table
CREATE TABLE servers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  first_name TEXT,
  last_name TEXT,
  company_name TEXT,
  email TEXT,
  phone TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  zip_code TEXT,
  hourly_rate DECIMAL,
  service_areas TEXT[] DEFAULT '{}',
  specializations TEXT[] DEFAULT '{}',
  certifications TEXT[] DEFAULT '{}',
  status TEXT DEFAULT 'active',
  rating DECIMAL,
  completed_jobs INTEGER DEFAULT 0,
  total_earnings DECIMAL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create courts table
CREATE TABLE courts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  district TEXT,
  city TEXT,
  state TEXT,
  address TEXT,
  phone TEXT,
  email TEXT,
  website TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create documents table
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  original_name TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  mime_type TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  uploaded_by TEXT NOT NULL,
  uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add foreign key constraints for jobs
ALTER TABLE jobs ADD CONSTRAINT jobs_client_id_fkey 
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE SET NULL;
ALTER TABLE jobs ADD CONSTRAINT jobs_server_id_fkey 
  FOREIGN KEY (server_id) REFERENCES servers(id) ON DELETE SET NULL;

-- Create indexes for better performance
CREATE INDEX idx_workspaces_slug ON workspaces(slug);
CREATE INDEX idx_workspaces_owner_email ON workspaces(owner_email);
CREATE INDEX idx_workspaces_custom_domain ON workspaces(custom_domain);

CREATE INDEX idx_jobs_workspace_id ON jobs(workspace_id);
CREATE INDEX idx_jobs_status ON jobs(status);
CREATE INDEX idx_jobs_client_id ON jobs(client_id);
CREATE INDEX idx_jobs_server_id ON jobs(server_id);
CREATE INDEX idx_jobs_created_at ON jobs(created_at);

CREATE INDEX idx_clients_workspace_id ON clients(workspace_id);
CREATE INDEX idx_clients_email ON clients(email);
CREATE INDEX idx_clients_status ON clients(status);

CREATE INDEX idx_servers_workspace_id ON servers(workspace_id);
CREATE INDEX idx_servers_email ON servers(email);
CREATE INDEX idx_servers_status ON servers(status);

CREATE INDEX idx_courts_workspace_id ON courts(workspace_id);

CREATE INDEX idx_documents_workspace_id ON documents(workspace_id);
CREATE INDEX idx_documents_job_id ON documents(job_id);

-- Enable Row Level Security on all tables
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE servers ENABLE ROW LEVEL SECURITY;
ALTER TABLE courts ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for workspace isolation

-- Workspaces: Users can only see their own workspace
CREATE POLICY "Users can view their own workspace" ON workspaces
  FOR SELECT USING (auth.uid()::text = owner_email OR auth.uid()::text = id::text);

CREATE POLICY "Users can update their own workspace" ON workspaces
  FOR UPDATE USING (auth.uid()::text = owner_email OR auth.uid()::text = id::text);

CREATE POLICY "Users can insert their own workspace" ON workspaces
  FOR INSERT WITH CHECK (auth.uid()::text = owner_email OR auth.uid()::text = id::text);

-- Jobs: Users can only see jobs in their workspace
CREATE POLICY "Users can view jobs in their workspace" ON jobs
  FOR SELECT USING (
    workspace_id IN (
      SELECT id FROM workspaces WHERE auth.uid()::text = owner_email OR auth.uid()::text = id::text
    )
  );

CREATE POLICY "Users can manage jobs in their workspace" ON jobs
  FOR ALL USING (
    workspace_id IN (
      SELECT id FROM workspaces WHERE auth.uid()::text = owner_email OR auth.uid()::text = id::text
    )
  );

-- Clients: Users can only see clients in their workspace
CREATE POLICY "Users can view clients in their workspace" ON clients
  FOR SELECT USING (
    workspace_id IN (
      SELECT id FROM workspaces WHERE auth.uid()::text = owner_email OR auth.uid()::text = id::text
    )
  );

CREATE POLICY "Users can manage clients in their workspace" ON clients
  FOR ALL USING (
    workspace_id IN (
      SELECT id FROM workspaces WHERE auth.uid()::text = owner_email OR auth.uid()::text = id::text
    )
  );

-- Servers: Users can only see servers in their workspace
CREATE POLICY "Users can view servers in their workspace" ON servers
  FOR SELECT USING (
    workspace_id IN (
      SELECT id FROM workspaces WHERE auth.uid()::text = owner_email OR auth.uid()::text = id::text
    )
  );

CREATE POLICY "Users can manage servers in their workspace" ON servers
  FOR ALL USING (
    workspace_id IN (
      SELECT id FROM workspaces WHERE auth.uid()::text = owner_email OR auth.uid()::text = id::text
    )
  );

-- Courts: Users can only see courts in their workspace
CREATE POLICY "Users can view courts in their workspace" ON courts
  FOR SELECT USING (
    workspace_id IN (
      SELECT id FROM workspaces WHERE auth.uid()::text = owner_email OR auth.uid()::text = id::text
    )
  );

CREATE POLICY "Users can manage courts in their workspace" ON courts
  FOR ALL USING (
    workspace_id IN (
      SELECT id FROM workspaces WHERE auth.uid()::text = owner_email OR auth.uid()::text = id::text
    )
  );

-- Documents: Users can only see documents in their workspace
CREATE POLICY "Users can view documents in their workspace" ON documents
  FOR SELECT USING (
    workspace_id IN (
      SELECT id FROM workspaces WHERE auth.uid()::text = owner_email OR auth.uid()::text = id::text
    )
  );

CREATE POLICY "Users can manage documents in their workspace" ON documents
  FOR ALL USING (
    workspace_id IN (
      SELECT id FROM workspaces WHERE auth.uid()::text = owner_email OR auth.uid()::text = id::text
    )
  );

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Add updated_at triggers to all tables
CREATE TRIGGER update_workspaces_updated_at BEFORE UPDATE ON workspaces
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_jobs_updated_at BEFORE UPDATE ON jobs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_clients_updated_at BEFORE UPDATE ON clients
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_servers_updated_at BEFORE UPDATE ON servers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_courts_updated_at BEFORE UPDATE ON courts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create storage bucket for workspace documents
INSERT INTO storage.buckets (id, name, public) VALUES ('workspace-documents', 'workspace-documents', false);

-- Create storage policy for workspace documents
CREATE POLICY "Workspace documents are private" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'workspace-documents' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can upload to their workspace folder" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'workspace-documents' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can update their workspace documents" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'workspace-documents' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete their workspace documents" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'workspace-documents' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- Create profiles table (linked to auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create tenants table
CREATE TABLE IF NOT EXISTS tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  logo_url TEXT,
  settings JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create tenant_memberships (multi-tenant mapping)
CREATE TABLE IF NOT EXISTS tenant_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'member')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(tenant_id, user_id)
);

-- Create clients table
CREATE TABLE IF NOT EXISTS clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  zip_code TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create jobs table
CREATE TABLE IF NOT EXISTS jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  job_number TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'assigned', 'attempted', 'completed', 'failed')),
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'rush')),
  service_type TEXT NOT NULL,
  recipient_name TEXT,
  recipient_address TEXT,
  due_date TIMESTAMP WITH TIME ZONE,
  instructions TEXT,
  amount DECIMAL(10, 2),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(tenant_id, job_number)
);

-- Create attempts table
CREATE TABLE IF NOT EXISTS attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  attempt_number INTEGER NOT NULL,
  outcome TEXT NOT NULL CHECK (outcome IN ('successful', 'no_answer', 'refused', 'moved', 'other')),
  notes TEXT,
  location JSONB,
  photos TEXT[],
  attempted_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create documents table
CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  job_id UUID REFERENCES jobs(id) ON DELETE SET NULL,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_size INTEGER,
  mime_type TEXT,
  uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles (users can only see their own)
CREATE POLICY profiles_self_access ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY profiles_own_update ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- RLS Policies for tenants (users can see tenants they're members of)
CREATE POLICY tenants_member_access ON tenants
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tenant_memberships 
      WHERE tenant_memberships.tenant_id = tenants.id 
      AND tenant_memberships.user_id = auth.uid()
    )
  );

-- RLS Policies for tenant_memberships
CREATE POLICY tenant_memberships_view ON tenant_memberships
  FOR SELECT USING (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM tenant_memberships tm2
      WHERE tm2.tenant_id = tenant_memberships.tenant_id
      AND tm2.user_id = auth.uid()
      AND tm2.role IN ('owner', 'admin')
    )
  );

-- RLS Policies for clients (tenant members only)
CREATE POLICY clients_tenant_access ON clients
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tenant_memberships 
      WHERE tenant_memberships.tenant_id = clients.tenant_id 
      AND tenant_memberships.user_id = auth.uid()
    )
  );

CREATE POLICY clients_tenant_insert ON clients
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM tenant_memberships 
      WHERE tenant_memberships.tenant_id = clients.tenant_id 
      AND tenant_memberships.user_id = auth.uid()
    )
  );

CREATE POLICY clients_tenant_update ON clients
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM tenant_memberships 
      WHERE tenant_memberships.tenant_id = clients.tenant_id 
      AND tenant_memberships.user_id = auth.uid()
    )
  );

-- RLS Policies for jobs (tenant members only)
CREATE POLICY jobs_tenant_access ON jobs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tenant_memberships 
      WHERE tenant_memberships.tenant_id = jobs.tenant_id 
      AND tenant_memberships.user_id = auth.uid()
    )
  );

CREATE POLICY jobs_tenant_insert ON jobs
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM tenant_memberships 
      WHERE tenant_memberships.tenant_id = jobs.tenant_id 
      AND tenant_memberships.user_id = auth.uid()
    )
  );

CREATE POLICY jobs_tenant_update ON jobs
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM tenant_memberships 
      WHERE tenant_memberships.tenant_id = jobs.tenant_id 
      AND tenant_memberships.user_id = auth.uid()
    )
  );

-- RLS Policies for attempts (tenant members only)
CREATE POLICY attempts_tenant_access ON attempts
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tenant_memberships 
      WHERE tenant_memberships.tenant_id = attempts.tenant_id 
      AND tenant_memberships.user_id = auth.uid()
    )
  );

CREATE POLICY attempts_tenant_insert ON attempts
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM tenant_memberships 
      WHERE tenant_memberships.tenant_id = attempts.tenant_id 
      AND tenant_memberships.user_id = auth.uid()
    )
  );

-- RLS Policies for documents (tenant members only)
CREATE POLICY documents_tenant_access ON documents
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tenant_memberships 
      WHERE tenant_memberships.tenant_id = documents.tenant_id 
      AND tenant_memberships.user_id = auth.uid()
    )
  );

CREATE POLICY documents_tenant_insert ON documents
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM tenant_memberships 
      WHERE tenant_memberships.tenant_id = documents.tenant_id 
      AND tenant_memberships.user_id = auth.uid()
    )
  );

-- Create indexes for performance
CREATE INDEX idx_profiles_email ON profiles(email);
CREATE INDEX idx_tenants_slug ON tenants(slug);
CREATE INDEX idx_tenant_memberships_user ON tenant_memberships(user_id);
CREATE INDEX idx_tenant_memberships_tenant ON tenant_memberships(tenant_id);
CREATE INDEX idx_clients_tenant ON clients(tenant_id);
CREATE INDEX idx_jobs_tenant ON jobs(tenant_id);
CREATE INDEX idx_jobs_client ON jobs(client_id);
CREATE INDEX idx_attempts_job ON attempts(job_id);
CREATE INDEX idx_attempts_tenant ON attempts(tenant_id);
CREATE INDEX idx_documents_tenant ON documents(tenant_id);
CREATE INDEX idx_documents_job ON documents(job_id);

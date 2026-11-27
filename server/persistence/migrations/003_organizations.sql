BEGIN;

CREATE TABLE IF NOT EXISTS cspm_organizations (
  organization_id text PRIMARY KEY,
  display_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  updated_at timestamptz NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cspm_organization_members (
  organization_id text NOT NULL REFERENCES cspm_organizations(organization_id) ON DELETE CASCADE,
  subject text NOT NULL,
  email text,
  role text NOT NULL CHECK (role IN ('viewer', 'analyst', 'admin')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  created_at timestamptz NOT NULL DEFAULT NOW(),
  updated_at timestamptz NOT NULL DEFAULT NOW(),
  PRIMARY KEY (organization_id, subject)
);

CREATE UNIQUE INDEX IF NOT EXISTS cspm_organization_members_email_idx
  ON cspm_organization_members (organization_id, lower(email))
  WHERE email IS NOT NULL;

CREATE TABLE IF NOT EXISTS cspm_organization_projects (
  organization_id text NOT NULL REFERENCES cspm_organizations(organization_id) ON DELETE CASCADE,
  project_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  PRIMARY KEY (organization_id, project_id)
);

CREATE INDEX IF NOT EXISTS cspm_organization_projects_project_idx
  ON cspm_organization_projects (project_id, organization_id);

INSERT INTO cspm_schema_migrations (version)
VALUES (3)
ON CONFLICT (version) DO NOTHING;

COMMIT;

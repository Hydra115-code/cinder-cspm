BEGIN;

CREATE TABLE IF NOT EXISTS cspm_schema_migrations (
  version integer PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cspm_projects (
  project_id text PRIMARY KEY,
  display_name text NOT NULL,
  organization text NOT NULL,
  environment text NOT NULL,
  source text NOT NULL CHECK (source IN ('google-cloud', 'floci-gcp')),
  created_at timestamptz NOT NULL DEFAULT NOW(),
  updated_at timestamptz NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cspm_scan_runs (
  scan_id text PRIMARY KEY,
  project_id text NOT NULL REFERENCES cspm_projects(project_id) ON DELETE CASCADE,
  name text NOT NULL,
  trigger text NOT NULL,
  target_scope text NOT NULL,
  status text NOT NULL,
  assets_evaluated integer NOT NULL CHECK (assets_evaluated >= 0),
  total_assets integer NOT NULL CHECK (total_assets >= 0),
  findings_count integer NOT NULL CHECK (findings_count >= 0),
  critical_findings integer NOT NULL CHECK (critical_findings >= 0),
  posture_score integer NOT NULL CHECK (posture_score BETWEEN 0 AND 100),
  duration text NOT NULL,
  completed_at timestamptz NOT NULL,
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS cspm_scan_runs_project_completed_idx
  ON cspm_scan_runs (project_id, completed_at DESC);

CREATE TABLE IF NOT EXISTS cspm_resources (
  project_id text NOT NULL REFERENCES cspm_projects(project_id) ON DELETE CASCADE,
  resource_id text NOT NULL,
  display_name text NOT NULL,
  resource_type text NOT NULL,
  service text NOT NULL,
  location text NOT NULL,
  status text NOT NULL,
  findings_count integer NOT NULL CHECK (findings_count >= 0),
  critical_count integer NOT NULL CHECK (critical_count >= 0),
  first_seen_at timestamptz NOT NULL,
  last_seen_at timestamptz NOT NULL,
  last_scan_id text NOT NULL REFERENCES cspm_scan_runs(scan_id),
  payload jsonb NOT NULL,
  PRIMARY KEY (project_id, resource_id)
);

CREATE TABLE IF NOT EXISTS cspm_findings (
  project_id text NOT NULL REFERENCES cspm_projects(project_id) ON DELETE CASCADE,
  finding_id text NOT NULL,
  rule_id text NOT NULL,
  title text NOT NULL,
  severity text NOT NULL CHECK (severity IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
  service text NOT NULL,
  target_resource text NOT NULL,
  compliance_tag text NOT NULL,
  status text NOT NULL CHECK (status IN ('OPEN', 'INVESTIGATING', 'RESOLVED', 'SUPPRESSED')),
  first_seen_at timestamptz NOT NULL,
  last_seen_at timestamptz NOT NULL,
  resolved_at timestamptz,
  last_scan_id text NOT NULL REFERENCES cspm_scan_runs(scan_id),
  evidence jsonb NOT NULL,
  remediation jsonb NOT NULL,
  payload jsonb NOT NULL,
  PRIMARY KEY (project_id, finding_id)
);

CREATE INDEX IF NOT EXISTS cspm_findings_project_status_idx
  ON cspm_findings (project_id, status, severity);

CREATE TABLE IF NOT EXISTS cspm_scan_findings (
  scan_id text NOT NULL REFERENCES cspm_scan_runs(scan_id) ON DELETE CASCADE,
  project_id text NOT NULL,
  finding_id text NOT NULL,
  observed_at timestamptz NOT NULL,
  PRIMARY KEY (scan_id, finding_id),
  FOREIGN KEY (project_id, finding_id)
    REFERENCES cspm_findings(project_id, finding_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS cspm_snapshot_history (
  scan_id text PRIMARY KEY REFERENCES cspm_scan_runs(scan_id) ON DELETE CASCADE,
  project_id text NOT NULL REFERENCES cspm_projects(project_id) ON DELETE CASCADE,
  generated_at timestamptz NOT NULL,
  snapshot jsonb NOT NULL
);

INSERT INTO cspm_schema_migrations (version)
VALUES (1)
ON CONFLICT (version) DO NOTHING;

COMMIT;

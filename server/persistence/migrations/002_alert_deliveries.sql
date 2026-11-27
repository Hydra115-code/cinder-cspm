BEGIN;

CREATE TABLE IF NOT EXISTS cspm_alert_deliveries (
  event_id text PRIMARY KEY,
  project_id text NOT NULL,
  finding_id text NOT NULL,
  scan_id text NOT NULL REFERENCES cspm_scan_runs(scan_id) ON DELETE CASCADE,
  channel text NOT NULL CHECK (channel IN ('webhook')),
  status text NOT NULL CHECK (status IN ('PENDING', 'DELIVERED', 'FAILED')),
  attempt_count integer NOT NULL DEFAULT 1 CHECK (attempt_count > 0),
  http_status integer,
  last_error text,
  last_attempt_at timestamptz NOT NULL DEFAULT NOW(),
  delivered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  FOREIGN KEY (project_id, finding_id)
    REFERENCES cspm_findings(project_id, finding_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS cspm_alert_deliveries_project_status_idx
  ON cspm_alert_deliveries (project_id, status, last_attempt_at DESC);

INSERT INTO cspm_schema_migrations (version)
VALUES (2)
ON CONFLICT (version) DO NOTHING;

COMMIT;

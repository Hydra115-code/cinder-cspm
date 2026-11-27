import { Pool, type PoolConfig } from 'pg';
import type { AuthenticatedIdentity, CinderRole } from './oidcAuth';

export interface WorkspaceAccessEnvironment {
  CINDER_PERSISTENCE?: string;
  DATABASE_URL?: string;
  DATABASE_SSL?: string;
  DATABASE_MAX_CONNECTIONS?: string;
  CINDER_DEFAULT_ORGANIZATION_ID?: string;
  CINDER_DEFAULT_ORGANIZATION_NAME?: string;
  CINDER_AUTH_PROJECT_IDS?: string;
  CINDER_GCP_CONNECTOR?: string;
  GCP_PROJECT_ID?: string;
  FLOCI_GCP_PROJECT_ID?: string;
}

export interface OrganizationMembership {
  id: string;
  name: string;
  role: CinderRole;
  projects: string[];
}

export interface WorkspaceContext {
  subject: string;
  email?: string;
  organizations: OrganizationMembership[];
}

export interface WorkspaceAccess {
  initialize(): Promise<void>;
  contextFor(identity: AuthenticatedIdentity): Promise<WorkspaceContext>;
  close(): Promise<void>;
  health(): { mode: 'configured' | 'postgres'; organizationId: string; projectCount: number };
}

export class WorkspaceAccessConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WorkspaceAccessConfigurationError';
  }
}

export class WorkspaceAccessError extends Error {
  constructor(message = 'No fue posible resolver el acceso de la organización.') {
    super(message);
    this.name = 'WorkspaceAccessError';
  }
}

interface WorkspaceConfiguration {
  organizationId: string;
  organizationName: string;
  projectIds: string[];
}

interface QueryablePool {
  query: Pool['query'];
  end(): Promise<void>;
}

const ORGANIZATION_ID_PATTERN = /^[a-z][a-z0-9-]{2,62}$/;
const PROJECT_ID_PATTERN = /^[a-z][a-z0-9-]{4,62}$/;

const getConfiguration = (environment: WorkspaceAccessEnvironment): WorkspaceConfiguration => {
  const organizationId = environment.CINDER_DEFAULT_ORGANIZATION_ID?.trim() || 'cinder-default';
  const organizationName = environment.CINDER_DEFAULT_ORGANIZATION_NAME?.trim() || 'Cinder';
  if (!ORGANIZATION_ID_PATTERN.test(organizationId)) {
    throw new WorkspaceAccessConfigurationError('CINDER_DEFAULT_ORGANIZATION_ID no tiene un formato válido.');
  }
  if (!organizationName || organizationName.length > 120) {
    throw new WorkspaceAccessConfigurationError('CINDER_DEFAULT_ORGANIZATION_NAME debe contener entre 1 y 120 caracteres.');
  }
  const connectorProject = environment.CINDER_GCP_CONNECTOR === 'floci'
    ? environment.FLOCI_GCP_PROJECT_ID?.trim()
    : environment.GCP_PROJECT_ID?.trim();
  const projectIds = [...new Set([
    ...(connectorProject ? [connectorProject] : []),
    ...(environment.CINDER_AUTH_PROJECT_IDS ?? '').split(',').map((value) => value.trim()).filter(Boolean),
  ])];
  const invalid = projectIds.filter((projectId) => !PROJECT_ID_PATTERN.test(projectId));
  if (invalid.length > 0) {
    throw new WorkspaceAccessConfigurationError(`Proyectos con formato inválido: ${invalid.join(', ')}.`);
  }
  return { organizationId, organizationName, projectIds };
};

class ConfiguredWorkspaceAccess implements WorkspaceAccess {
  constructor(private readonly configuration: WorkspaceConfiguration) {}

  async initialize(): Promise<void> {}

  async contextFor(identity: AuthenticatedIdentity): Promise<WorkspaceContext> {
    return {
      subject: identity.subject,
      email: identity.email,
      organizations: [{
        id: this.configuration.organizationId,
        name: this.configuration.organizationName,
        role: identity.role,
        projects: [...this.configuration.projectIds],
      }],
    };
  }

  async close(): Promise<void> {}

  health() {
    return {
      mode: 'configured' as const,
      organizationId: this.configuration.organizationId,
      projectCount: this.configuration.projectIds.length,
    };
  }
}

export class PostgresWorkspaceAccess implements WorkspaceAccess {
  constructor(
    private readonly pool: QueryablePool,
    private readonly configuration: WorkspaceConfiguration,
  ) {}

  async initialize(): Promise<void> {
    try {
      const result = await this.pool.query('SELECT version FROM cspm_schema_migrations WHERE version = 3');
      if (result.rowCount !== 1) throw new Error('migration_missing');
    } catch {
      throw new WorkspaceAccessConfigurationError('PostgreSQL no tiene la migración de organizaciones. Ejecuta pnpm db:migrate.');
    }
  }

  async contextFor(identity: AuthenticatedIdentity): Promise<WorkspaceContext> {
    try {
      await this.pool.query(
        `INSERT INTO cspm_organizations (organization_id, display_name)
         VALUES ($1, $2)
         ON CONFLICT (organization_id) DO UPDATE SET display_name = EXCLUDED.display_name, updated_at = NOW()`,
        [this.configuration.organizationId, this.configuration.organizationName],
      );
      await this.pool.query(
        `INSERT INTO cspm_organization_members (organization_id, subject, email, role)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (organization_id, subject) DO UPDATE SET
           email = EXCLUDED.email,
           updated_at = NOW()`,
        [this.configuration.organizationId, identity.subject, identity.email ?? null, identity.role],
      );
      for (const projectId of this.configuration.projectIds) {
        await this.pool.query(
          `INSERT INTO cspm_organization_projects (organization_id, project_id)
           VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [this.configuration.organizationId, projectId],
        );
      }
      const result = await this.pool.query<{
        organization_id: string;
        display_name: string;
        role: CinderRole;
        project_id: string | null;
      }>(
        `SELECT o.organization_id, o.display_name, m.role, p.project_id
         FROM cspm_organization_members m
         JOIN cspm_organizations o ON o.organization_id = m.organization_id
         LEFT JOIN cspm_organization_projects p ON p.organization_id = o.organization_id
         WHERE m.subject = $1 AND m.status = 'active'
         ORDER BY o.organization_id, p.project_id`,
        [identity.subject],
      );
      const organizations = new Map<string, OrganizationMembership>();
      for (const row of result.rows) {
        const membership = organizations.get(row.organization_id) ?? {
          id: row.organization_id,
          name: row.display_name,
          role: row.role,
          projects: [],
        };
        if (row.project_id) membership.projects.push(row.project_id);
        organizations.set(row.organization_id, membership);
      }
      return { subject: identity.subject, email: identity.email, organizations: [...organizations.values()] };
    } catch (error) {
      throw new WorkspaceAccessError(error instanceof Error
        ? `PostgreSQL rechazó el contexto de acceso: ${error.message}`
        : undefined);
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }

  health() {
    return {
      mode: 'postgres' as const,
      organizationId: this.configuration.organizationId,
      projectCount: this.configuration.projectIds.length,
    };
  }
}

export const createWorkspaceAccess = (
  environment: WorkspaceAccessEnvironment = process.env,
): WorkspaceAccess => {
  const configuration = getConfiguration(environment);
  if (environment.CINDER_PERSISTENCE !== 'postgres') return new ConfiguredWorkspaceAccess(configuration);
  const connectionString = environment.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new WorkspaceAccessConfigurationError('DATABASE_URL es obligatorio para organizaciones en PostgreSQL.');
  }
  const poolConfig: PoolConfig = {
    connectionString,
    max: Number.parseInt(environment.DATABASE_MAX_CONNECTIONS ?? '5', 10),
    ssl: environment.DATABASE_SSL === 'require' ? { rejectUnauthorized: true } : undefined,
  };
  return new PostgresWorkspaceAccess(new Pool(poolConfig), configuration);
};

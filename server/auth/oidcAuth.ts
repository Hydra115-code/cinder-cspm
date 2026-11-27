import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose';

export interface AuthenticationEnvironment {
  CINDER_AUTH_MODE?: string;
  CINDER_OIDC_ISSUER?: string;
  CINDER_OIDC_AUDIENCE?: string;
  CINDER_OIDC_JWKS_URL?: string;
  CINDER_AUTH_ALLOWED_EMAILS?: string;
  CINDER_AUTH_ALLOWED_DOMAINS?: string;
  CINDER_AUTH_ALLOWED_SUBJECTS?: string;
  CINDER_AUTH_ALLOW_ANY_VALID_IDENTITY?: string;
  CINDER_AUTH_DEFAULT_ROLE?: string;
  CINDER_AUTH_ANALYST_EMAILS?: string;
  CINDER_AUTH_ADMIN_EMAILS?: string;
}

export type CinderRole = 'viewer' | 'analyst' | 'admin';
export type CinderPermission = 'posture:read' | 'scan:run' | 'settings:manage';

export interface AuthenticatedIdentity {
  subject: string;
  email?: string;
  role: CinderRole;
}

type VerifiedIdentity = Omit<AuthenticatedIdentity, 'role'>;

interface OidcConfiguration {
  issuer: string;
  audience: string;
  jwksUrl: URL;
  allowedEmails: Set<string>;
  allowedDomains: Set<string>;
  allowedSubjects: Set<string>;
  allowAnyValidIdentity: boolean;
  defaultRole: CinderRole;
  analystEmails: Set<string>;
  adminEmails: Set<string>;
}

export interface AuthenticationHealth {
  mode: 'disabled' | 'oidc';
  status: 'disabled' | 'configured';
  issuer?: string;
  audienceConfigured: boolean;
  accessPolicyConfigured: boolean;
  rolePolicyConfigured: boolean;
}

export class AuthenticationConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthenticationConfigurationError';
  }
}

export class AuthenticationError extends Error {
  constructor(readonly publicCode: 'invalid_token' | 'identity_not_allowed') {
    super(publicCode);
    this.name = 'AuthenticationError';
  }
}

type TokenVerifier = (token: string) => Promise<VerifiedIdentity>;

interface AuthenticationDependencies {
  verifyToken?: TokenVerifier;
}

const parseList = (value: string | undefined, lowercase = true): Set<string> =>
  new Set((value ?? '').split(',').map((entry) => {
    const trimmed = entry.trim();
    return lowercase ? trimmed.toLowerCase() : trimmed;
  }).filter(Boolean));

const parseBoolean = (value: string | undefined, fallback: boolean, name: string): boolean => {
  if (!value?.trim()) return fallback;
  const normalized = value.trim().toLowerCase();
  if (normalized === 'true') return true;
  if (normalized === 'false') return false;
  throw new AuthenticationConfigurationError(`${name} debe ser true o false.`);
};

const parseRole = (value: string | undefined): CinderRole => {
  const role = value?.trim().toLowerCase() || 'viewer';
  if (role !== 'viewer' && role !== 'analyst' && role !== 'admin') {
    throw new AuthenticationConfigurationError('CINDER_AUTH_DEFAULT_ROLE debe ser viewer, analyst o admin.');
  }
  return role;
};

const parseHttpsUrl = (value: string, name: string): URL => {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new AuthenticationConfigurationError(`${name} debe contener una URL válida.`);
  }
  if (url.protocol !== 'https:' || url.username || url.password) {
    throw new AuthenticationConfigurationError(`${name} debe usar HTTPS y no incluir credenciales.`);
  }
  return url;
};

const getOidcConfiguration = (environment: AuthenticationEnvironment): OidcConfiguration => {
  const issuer = environment.CINDER_OIDC_ISSUER?.trim().replace(/\/$/, '') ?? '';
  const audience = environment.CINDER_OIDC_AUDIENCE?.trim() ?? '';
  const jwksValue = environment.CINDER_OIDC_JWKS_URL?.trim() ?? '';
  if (!issuer) throw new AuthenticationConfigurationError('CINDER_OIDC_ISSUER es obligatorio en modo oidc.');
  if (!audience) throw new AuthenticationConfigurationError('CINDER_OIDC_AUDIENCE es obligatorio en modo oidc.');
  if (!jwksValue) throw new AuthenticationConfigurationError('CINDER_OIDC_JWKS_URL es obligatorio en modo oidc.');
  parseHttpsUrl(issuer, 'CINDER_OIDC_ISSUER');

  const allowedEmails = parseList(environment.CINDER_AUTH_ALLOWED_EMAILS);
  const allowedDomains = parseList(environment.CINDER_AUTH_ALLOWED_DOMAINS);
  const allowedSubjects = parseList(environment.CINDER_AUTH_ALLOWED_SUBJECTS, false);
  const allowAnyValidIdentity = parseBoolean(
    environment.CINDER_AUTH_ALLOW_ANY_VALID_IDENTITY,
    false,
    'CINDER_AUTH_ALLOW_ANY_VALID_IDENTITY',
  );
  const defaultRole = parseRole(environment.CINDER_AUTH_DEFAULT_ROLE);
  if (!allowAnyValidIdentity && allowedEmails.size + allowedDomains.size + allowedSubjects.size === 0) {
    throw new AuthenticationConfigurationError(
      'Configura una lista de identidades autorizadas o CINDER_AUTH_ALLOW_ANY_VALID_IDENTITY=true.',
    );
  }

  return {
    issuer,
    audience,
    jwksUrl: parseHttpsUrl(jwksValue, 'CINDER_OIDC_JWKS_URL'),
    allowedEmails,
    allowedDomains,
    allowedSubjects,
    allowAnyValidIdentity,
    defaultRole,
    analystEmails: parseList(environment.CINDER_AUTH_ANALYST_EMAILS),
    adminEmails: parseList(environment.CINDER_AUTH_ADMIN_EMAILS),
  };
};

const claimString = (payload: JWTPayload, name: string): string | undefined => {
  const value = payload[name];
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
};

const identityAllowed = (identity: VerifiedIdentity, payload: JWTPayload, config: OidcConfiguration): boolean => {
  if (config.allowAnyValidIdentity) return true;
  if (config.allowedSubjects.has(identity.subject)) return true;
  if (!identity.email || payload.email_verified !== true) return false;
  const normalizedEmail = identity.email.toLowerCase();
  const domain = normalizedEmail.split('@')[1] ?? '';
  return config.allowedEmails.has(normalizedEmail) || config.allowedDomains.has(domain);
};

const resolveRole = (identity: VerifiedIdentity, config: OidcConfiguration): CinderRole => {
  const email = identity.email?.toLowerCase();
  if (email && config.adminEmails.has(email)) return 'admin';
  if (email && config.analystEmails.has(email)) return 'analyst';
  return config.defaultRole;
};

const ROLE_PERMISSIONS: Record<CinderRole, ReadonlySet<CinderPermission>> = {
  viewer: new Set(['posture:read']),
  analyst: new Set(['posture:read', 'scan:run']),
  admin: new Set(['posture:read', 'scan:run', 'settings:manage']),
};

const createOidcVerifier = (config: OidcConfiguration): TokenVerifier => {
  const jwks = createRemoteJWKSet(config.jwksUrl);
  return async (token) => {
    try {
      const { payload } = await jwtVerify(token, jwks, {
        issuer: config.issuer,
        audience: config.audience,
        algorithms: ['RS256', 'ES256'],
      });
      if (!payload.sub) throw new AuthenticationError('invalid_token');
      const identity = { subject: payload.sub, email: claimString(payload, 'email') };
      if (!identityAllowed(identity, payload, config)) throw new AuthenticationError('identity_not_allowed');
      return identity;
    } catch (error) {
      if (error instanceof AuthenticationError) throw error;
      throw new AuthenticationError('invalid_token');
    }
  };
};

const bearerToken = (request: Request): string | undefined => {
  const authorization = request.header('authorization')?.trim() ?? '';
  const match = /^Bearer ([A-Za-z0-9._~-]+)$/.exec(authorization);
  return match?.[1]?.length && match[1].length <= 8192 ? match[1] : undefined;
};

export interface ApiAuthentication {
  requireIdentity: RequestHandler;
  requirePermission(permission: CinderPermission): RequestHandler;
  health(): AuthenticationHealth;
}

export const createApiAuthentication = (
  environment: AuthenticationEnvironment = process.env,
  dependencies: AuthenticationDependencies = {},
): ApiAuthentication => {
  const mode = environment.CINDER_AUTH_MODE?.trim().toLowerCase() || 'disabled';
  if (mode === 'disabled') {
    const localIdentity: AuthenticatedIdentity = {
      subject: 'local-development',
      email: 'local@cinder.invalid',
      role: 'admin',
    };
    return {
      requireIdentity: (_request: Request, response: Response, next: NextFunction) => {
        response.locals.identity = localIdentity;
        next();
      },
      requirePermission: () => (_request: Request, _response: Response, next: NextFunction) => next(),
      health: () => ({
        mode: 'disabled',
        status: 'disabled',
        audienceConfigured: false,
        accessPolicyConfigured: false,
        rolePolicyConfigured: false,
      }),
    };
  }
  if (mode !== 'oidc') {
    throw new AuthenticationConfigurationError('CINDER_AUTH_MODE debe ser disabled u oidc.');
  }

  const configuration = getOidcConfiguration(environment);
  const verifyToken = dependencies.verifyToken ?? createOidcVerifier(configuration);
  return {
    requireIdentity: async (request, response, next) => {
      const token = bearerToken(request);
      if (!token) {
        response.setHeader('WWW-Authenticate', 'Bearer realm="cinder-api"');
        response.status(401).json({ error: 'authentication_required', message: 'Se requiere una sesión válida.' });
        return;
      }
      try {
        const verifiedIdentity = await verifyToken(token);
        response.locals.identity = {
          ...verifiedIdentity,
          role: resolveRole(verifiedIdentity, configuration),
        } satisfies AuthenticatedIdentity;
        next();
      } catch (error) {
        const forbidden = error instanceof AuthenticationError && error.publicCode === 'identity_not_allowed';
        response.setHeader('WWW-Authenticate', 'Bearer realm="cinder-api", error="invalid_token"');
        response.status(forbidden ? 403 : 401).json({
          error: forbidden ? 'identity_not_allowed' : 'invalid_token',
          message: forbidden ? 'La identidad no tiene acceso a Cinder.' : 'El token no es válido o expiró.',
        });
      }
    },
    requirePermission: (permission) => (_request, response, next) => {
      const identity = response.locals.identity as AuthenticatedIdentity | undefined;
      if (!identity) {
        response.status(401).json({ error: 'authentication_required', message: 'Se requiere una sesión válida.' });
        return;
      }
      if (!ROLE_PERMISSIONS[identity.role].has(permission)) {
        response.status(403).json({
          error: 'insufficient_role',
          message: `El rol ${identity.role} no permite realizar esta operación.`,
        });
        return;
      }
      next();
    },
    health: () => ({
      mode: 'oidc',
      status: 'configured',
      issuer: configuration.issuer,
      audienceConfigured: true,
      accessPolicyConfigured: true,
      rolePolicyConfigured: true,
    }),
  };
};

import assert from 'node:assert/strict';
import test from 'node:test';
import type { NextFunction, Request, Response } from 'express';
import {
  AuthenticationConfigurationError,
  AuthenticationError,
  createApiAuthentication,
  type AuthenticationEnvironment,
} from '../server/auth/oidcAuth';

const oidcEnvironment = {
  CINDER_AUTH_MODE: 'oidc',
  CINDER_OIDC_ISSUER: 'https://accounts.google.com',
  CINDER_OIDC_AUDIENCE: 'client-id.apps.googleusercontent.com',
  CINDER_OIDC_JWKS_URL: 'https://www.googleapis.com/oauth2/v3/certs',
  CINDER_AUTH_ALLOWED_EMAILS: 'security@example.com',
};

const invoke = async (
  authorization: string | undefined,
  verifyToken: (token: string) => Promise<{ subject: string; email?: string }>,
  environment: Partial<AuthenticationEnvironment> = {},
) => {
  const authentication = createApiAuthentication({ ...oidcEnvironment, ...environment }, { verifyToken });
  let statusCode = 200;
  let body: unknown;
  let nextCalled = false;
  const request = {
    header: (name: string) => name.toLowerCase() === 'authorization' ? authorization : undefined,
  } as Request;
  const response = {
    locals: {},
    setHeader: () => undefined,
    status: (status: number) => {
      statusCode = status;
      return response;
    },
    json: (value: unknown) => {
      body = value;
      return response;
    },
  } as unknown as Response;
  await authentication.requireIdentity(request, response, (() => { nextCalled = true; }) as NextFunction);
  return { statusCode, body: body as { error?: string } | undefined, nextCalled, identity: response.locals.identity };
};

test('la autenticación permanece deshabilitada en desarrollo de forma predeterminada', () => {
  const authentication = createApiAuthentication({});
  assert.deepEqual(authentication.health(), {
    mode: 'disabled',
    status: 'disabled',
    audienceConfigured: false,
    accessPolicyConfigured: false,
    rolePolicyConfigured: false,
  });
});

test('asigna el rol más privilegiado configurado para el correo verificado', async () => {
  const result = await invoke(
    'Bearer signed.jwt.token',
    async () => ({ subject: 'google-subject', email: 'security@example.com' }),
    {
      CINDER_AUTH_DEFAULT_ROLE: 'viewer',
      CINDER_AUTH_ANALYST_EMAILS: 'security@example.com',
      CINDER_AUTH_ADMIN_EMAILS: 'security@example.com',
    },
  );
  assert.equal(result.identity.role, 'admin');
});

test('OIDC exige emisor, audiencia, JWKS y una política explícita de acceso', () => {
  assert.throws(
    () => createApiAuthentication({ CINDER_AUTH_MODE: 'oidc' }),
    AuthenticationConfigurationError,
  );
  assert.throws(
    () => createApiAuthentication({
      CINDER_AUTH_MODE: 'oidc',
      CINDER_OIDC_ISSUER: 'https://accounts.google.com',
      CINDER_OIDC_AUDIENCE: 'client-id',
      CINDER_OIDC_JWKS_URL: 'https://example.com/jwks',
    }),
    /lista de identidades/,
  );
});

test('rechaza solicitudes sin Bearer token antes de ejecutar el endpoint', async () => {
  const result = await invoke(undefined, async () => ({ subject: 'unused' }));
  assert.equal(result.statusCode, 401);
  assert.equal(result.body?.error, 'authentication_required');
  assert.equal(result.nextCalled, false);
});

test('acepta una identidad verificada y la conserva en response.locals', async () => {
  const result = await invoke('Bearer signed.jwt.token', async (token) => {
    assert.equal(token, 'signed.jwt.token');
    return { subject: 'google-subject', email: 'security@example.com' };
  });
  assert.equal(result.statusCode, 200);
  assert.equal(result.nextCalled, true);
  assert.deepEqual(result.identity, { subject: 'google-subject', email: 'security@example.com', role: 'viewer' });
});

test('distingue un token inválido de una identidad no autorizada', async () => {
  const invalid = await invoke('Bearer invalid.token.value', async () => {
    throw new AuthenticationError('invalid_token');
  });
  const forbidden = await invoke('Bearer valid.but.forbidden', async () => {
    throw new AuthenticationError('identity_not_allowed');
  });
  assert.equal(invalid.statusCode, 401);
  assert.equal(invalid.body?.error, 'invalid_token');
  assert.equal(forbidden.statusCode, 403);
  assert.equal(forbidden.body?.error, 'identity_not_allowed');
});

test('aplica viewer, analyst y admin con permisos acumulativos', async () => {
  const createResponse = (role: 'viewer' | 'analyst' | 'admin') => {
    let statusCode = 200;
    let body: { error?: string } | undefined;
    let nextCalled = false;
    const response = {
      locals: { identity: { subject: role, email: `${role}@example.com`, role } },
      status: (status: number) => { statusCode = status; return response; },
      json: (value: { error?: string }) => { body = value; return response; },
    } as unknown as Response;
    return {
      response,
      next: (() => { nextCalled = true; }) as NextFunction,
      result: () => ({ statusCode, body, nextCalled }),
    };
  };
  const authentication = createApiAuthentication(oidcEnvironment, {
    verifyToken: async () => ({ subject: 'unused' }),
  });

  const viewer = createResponse('viewer');
  authentication.requirePermission('scan:run')({} as Request, viewer.response, viewer.next);
  assert.equal(viewer.result().statusCode, 403);
  assert.equal(viewer.result().body?.error, 'insufficient_role');

  const analyst = createResponse('analyst');
  authentication.requirePermission('scan:run')({} as Request, analyst.response, analyst.next);
  assert.equal(analyst.result().nextCalled, true);

  const admin = createResponse('admin');
  authentication.requirePermission('settings:manage')({} as Request, admin.response, admin.next);
  assert.equal(admin.result().nextCalled, true);
});

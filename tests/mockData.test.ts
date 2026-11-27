import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CIS_BENCHMARKS,
  INITIAL_FINDINGS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PROJECTS,
  INITIAL_RESOURCES,
  INITIAL_SCANS,
  SERVICE_DISTRIBUTIONS,
} from '../src/data/mockData';
import {
  CSPMDataSourceError,
  createCSPMDataSource,
  createMockSnapshot,
  validateSnapshot,
} from '../src/services/cspmDataSource';
import { dashboardHash, parseProductRoute, productHash } from '../src/services/productRoute';

test('el escenario inicial conserva el alcance académico acordado', () => {
  assert.equal(INITIAL_PROJECTS.length, 1);
  assert.equal(INITIAL_PROJECTS[0].resourceCount, 8);
  assert.equal(INITIAL_RESOURCES.length, 8);
  assert.equal(INITIAL_FINDINGS.length, 4);
  assert.equal(CIS_BENCHMARKS.length, 4);
  assert.equal(INITIAL_PROJECTS[0].activeFindings, INITIAL_FINDINGS.length);
});

test('los hallazgos son coherentes, únicos y pertenecen al laboratorio', () => {
  const projectName = INITIAL_PROJECTS[0].name;
  const ids = new Set(INITIAL_FINDINGS.map((finding) => finding.id));

  assert.equal(ids.size, INITIAL_FINDINGS.length);
  for (const finding of INITIAL_FINDINGS) {
    assert.equal(finding.project, projectName);
    assert.equal(finding.autoRemediable, false);
    assert.ok(finding.rawJsonContext.length > 0);
    assert.ok(finding.remediationRecipes.explanation.length > 0);
  }
});

test('la clasificación de severidad coincide con las métricas visibles', () => {
  const totals = INITIAL_FINDINGS.reduce<Record<string, number>>((result, finding) => {
    result[finding.severity] = (result[finding.severity] ?? 0) + 1;
    return result;
  }, {});

  assert.deepEqual(totals, { CRITICAL: 1, HIGH: 2, MEDIUM: 1 });
  assert.equal(INITIAL_PROJECTS[0].criticalFindings, totals.CRITICAL);
});

test('servicios, controles y simulaciones no exceden el alcance inicial', () => {
  const allowedServices = new Set(['Cloud Storage', 'IAM & Service Accounts', 'Compute Engine']);

  for (const distribution of SERVICE_DISTRIBUTIONS) {
    assert.ok(allowedServices.has(distribution.service));
  }
  assert.equal(
    SERVICE_DISTRIBUTIONS.reduce((total, distribution) => total + distribution.count, 0),
    INITIAL_FINDINGS.length,
  );
  assert.equal(
    CIS_BENCHMARKS.reduce((total, requirement) => total + requirement.findingsCount, 0),
    INITIAL_FINDINGS.length,
  );
  for (const scan of INITIAL_SCANS) {
    assert.ok(scan.assetsEvaluated <= scan.totalAssets);
    assert.ok(scan.totalAssets <= INITIAL_PROJECTS[0].resourceCount);
  }
});

test('las notificaciones apuntan a scans y hallazgos existentes', () => {
  const findingIds = new Set(INITIAL_FINDINGS.map((finding) => finding.id));
  const scanIds = new Set(INITIAL_SCANS.map((scan) => scan.id));

  assert.equal(INITIAL_NOTIFICATIONS.filter((notification) => !notification.isRead).length, 2);
  for (const notification of INITIAL_NOTIFICATIONS) {
    assert.ok(scanIds.has(notification.scanId));
    if (notification.findingId) assert.ok(findingIds.has(notification.findingId));
  }
});

test('el adaptador mock entrega una copia válida del contrato v1', async () => {
  const source = createCSPMDataSource('mock', '');
  const snapshot = await source.loadDashboard();

  assert.equal(source.kind, 'mock');
  assert.equal(snapshot.schemaVersion, 1);
  assert.notEqual(snapshot.projects, INITIAL_PROJECTS);
  assert.deepEqual(validateSnapshot(snapshot), snapshot);
});

test('el contrato rechaza respuestas incompletas o versiones desconocidas', () => {
  assert.throws(() => validateSnapshot({ schemaVersion: 2 }), CSPMDataSourceError);
  assert.throws(
    () => validateSnapshot({ ...createMockSnapshot(), projects: [] }),
    /proyecto o protocolo válido/,
  );
  assert.throws(() => createCSPMDataSource('desconocida', ''), /Fuente de datos no soportada/);
});

test('el adaptador API falla de forma explícita cuando falta su URL', async () => {
  const source = createCSPMDataSource('api', '', 'gcp');
  await assert.rejects(source.loadDashboard(), /VITE_CSPM_API_URL no está configurada/);
});

test('el adaptador API solicita únicamente el endpoint del backend y valida su respuesta', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    assert.equal(input, 'http://localhost:8000/api/v1/gcp/dashboard');
    assert.deepEqual(init?.headers, { Accept: 'application/json' });
    return new Response(JSON.stringify(createMockSnapshot()), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  try {
    const source = createCSPMDataSource('api', 'http://localhost:8000/api/v1/', 'gcp');
    const snapshot = await source.loadDashboard();
    assert.equal(source.kind, 'api');
    assert.equal(snapshot.projects[0].name, 'cinder-security-lab');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('la ejecución real utiliza POST y devuelve el snapshot producido', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    assert.equal(input, 'http://localhost:8000/api/v1/scans/run');
    assert.equal(init?.method, 'POST');
    return new Response(JSON.stringify(createMockSnapshot()), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  };
  try {
    const source = createCSPMDataSource('api', 'http://localhost:8000/api/v1/', 'gcp');
    const snapshot = await source.runScan();
    assert.equal(snapshot.schemaVersion, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('el flujo público y el dashboard tienen rutas estables y compatibles', () => {
  assert.deepEqual(parseProductRoute(''), { kind: 'landing' });
  assert.deepEqual(parseProductRoute('#/login'), { kind: 'login' });
  assert.deepEqual(parseProductRoute('#/onboarding'), { kind: 'onboarding' });
  assert.deepEqual(parseProductRoute('#/connect'), { kind: 'connect' });
  assert.deepEqual(parseProductRoute('#/app/findings'), { kind: 'dashboard', section: 'findings' });
  assert.deepEqual(parseProductRoute('#/findings'), { kind: 'dashboard', section: 'findings' });
  assert.deepEqual(parseProductRoute('#/app/unknown'), { kind: 'dashboard', section: 'overview' });
  assert.equal(productHash({ kind: 'landing' }), '#/');
  assert.equal(dashboardHash('resources'), '#/app/resources');
});

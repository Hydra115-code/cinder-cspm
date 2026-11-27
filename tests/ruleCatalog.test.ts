import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DetectionRuleConfigurationError,
  getEffectiveRuleCatalog,
  resolveEnabledRuleIds,
  RULE_CATALOG,
} from '../server/detection/ruleCatalog';

test('el catálogo contiene IDs únicos, versiones y referencias verificables', () => {
  assert.equal(new Set(RULE_CATALOG.map((rule) => rule.id)).size, RULE_CATALOG.length);
  assert.ok(RULE_CATALOG.every((rule) => /^\d+\.\d+\.\d+$/.test(rule.version)));
  assert.ok(RULE_CATALOG.every((rule) => rule.assetTypes.length > 0));
  assert.ok(RULE_CATALOG.every((rule) => rule.evidenceFields.length > 0));
  assert.ok(RULE_CATALOG.every((rule) => new URL(rule.control.referenceUrl).protocol === 'https:'));
});

test('todas las reglas predeterminadas quedan habilitadas sin configuración', () => {
  const catalog = getEffectiveRuleCatalog();
  assert.equal(catalog.length, 5);
  assert.equal(catalog.filter((rule) => rule.enabled).length, 4);
  assert.equal(catalog.find((rule) => rule.id === 'GCP-FIREWALL-002')?.enabled, false);
});

test('rechaza IDs desconocidos para evitar una falsa sensación de cobertura', () => {
  assert.throws(
    () => resolveEnabledRuleIds({ CINDER_ENABLED_RULES: 'GCP-NO-EXISTE-001' }),
    DetectionRuleConfigurationError,
  );
});

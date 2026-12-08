import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isArrayValidator,
  isObjectValidator,
  isAdvisoryAlertValidator,
} from './validators.ts';

const VALID_ADVISORY = {
  id: 'adv-1',
  title: 'Cost Optimization Opportunity',
  flavorName: 'Double Dark Cocoa',
  costIncreasePercent: 12,
  recommendedSupplier: 'Bulk Cocoa supplier "Natura"',
  potentialSavingsPerScoop: 0.45,
  body: 'Cocoa prices increased by 12%.',
  status: 'active' as const,
};

describe('isAdvisoryAlertValidator', () => {
  it('accepts valid AIAdvisoryAlert objects across all allowed statuses', () => {
    assert.equal(isAdvisoryAlertValidator(VALID_ADVISORY), true);
    assert.equal(isAdvisoryAlertValidator({ ...VALID_ADVISORY, status: 'dismissed' }), true);
    assert.equal(isAdvisoryAlertValidator({ ...VALID_ADVISORY, status: 'applied' }), true);
  });

  it('reproduces why isArrayValidator failed for advisory objects while isObjectValidator passes', () => {
    assert.equal(isArrayValidator(VALID_ADVISORY), false);
    assert.equal(isObjectValidator(VALID_ADVISORY), true);
  });

  it('rejects non-objects, arrays, and null', () => {
    assert.equal(isAdvisoryAlertValidator(null), false);
    assert.equal(isAdvisoryAlertValidator(undefined), false);
    assert.equal(isAdvisoryAlertValidator([]), false);
    assert.equal(isAdvisoryAlertValidator([VALID_ADVISORY]), false);
    assert.equal(isAdvisoryAlertValidator('active'), false);
  });

  it('rejects objects with missing fields, invalid status, or non-finite numbers', () => {
    assert.equal(isAdvisoryAlertValidator({}), false);
    assert.equal(isAdvisoryAlertValidator({ ...VALID_ADVISORY, status: 'unknown' }), false);
    assert.equal(isAdvisoryAlertValidator({ ...VALID_ADVISORY, title: 123 }), false);
    assert.equal(
      isAdvisoryAlertValidator({ ...VALID_ADVISORY, costIncreasePercent: Number.NaN }),
      false
    );
    assert.equal(
      isAdvisoryAlertValidator({ ...VALID_ADVISORY, potentialSavingsPerScoop: Number.POSITIVE_INFINITY }),
      false
    );
  });
});

import type { AIAdvisoryAlert } from '../types';

export function isArrayValidator<T>(value: any): value is T[] {
  return Array.isArray(value);
}

export function isObjectValidator<T extends object>(value: any): value is T {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isStringValidator(value: any): value is string {
  return typeof value === 'string';
}

export function isNumberValidator(value: any): value is number {
  return typeof value === 'number' && !isNaN(value);
}

const ADVISORY_STATUSES = new Set<AIAdvisoryAlert['status']>([
  'active',
  'dismissed',
  'applied',
]);

export function isAdvisoryAlertValidator(value: unknown): value is AIAdvisoryAlert {
  if (!isObjectValidator<Record<string, unknown>>(value)) {
    return false;
  }

  return (
    isStringValidator(value.id) &&
    isStringValidator(value.title) &&
    isStringValidator(value.flavorName) &&
    isNumberValidator(value.costIncreasePercent) &&
    Number.isFinite(value.costIncreasePercent) &&
    isStringValidator(value.recommendedSupplier) &&
    isNumberValidator(value.potentialSavingsPerScoop) &&
    Number.isFinite(value.potentialSavingsPerScoop) &&
    isStringValidator(value.body) &&
    isStringValidator(value.status) &&
    ADVISORY_STATUSES.has(value.status as AIAdvisoryAlert['status'])
  );
}

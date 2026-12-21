
# Consolidated AWS FOCUS Compliance Audit

## Dataset
- AWS FOCUS records: 163

## Investigation Results

- **EffectiveCost**: REVIEW_REQUIRED_NOT_FULLY_VALIDATED
  - Numerical equality established, but semantic compliance remains unverified.
- **PublisherName**: UNRESOLVED_NO_DIRECT_SOURCE_FIELD
  - No direct publisher source field identified. No unsupported fallback mapping introduced.
- **ServiceCategory**: SEMANTIC_APPROVAL_REQUIRED
  - 28 records missing; 16 candidate mappings require approval; 12 remain unresolved.

## Mandatory Field Completeness

- `BilledCost`: 100.0% complete; 0 missing.
- `BillingAccountId`: 100.0% complete; 0 missing.
- `BillingCurrency`: 100.0% complete; 0 missing.
- `BillingPeriodStart`: 100.0% complete; 0 missing.
- `BillingPeriodEnd`: 100.0% complete; 0 missing.
- `ChargeCategory`: 100.0% complete; 0 missing.
- `ChargePeriodStart`: 100.0% complete; 0 missing.
- `ChargePeriodEnd`: 100.0% complete; 0 missing.
- `EffectiveCost`: 100.0% complete; 0 missing.
- `InvoiceIssuerName`: 100.0% complete; 0 missing.
- `ProviderName`: 100.0% complete; 0 missing.
- `PublisherName`: 0.0% complete; 163 missing.
- `ServiceCategory`: 82.82% complete; 28 missing.
- `ServiceName`: 100.0% complete; 0 missing.

## Final Status

**DEVELOPMENT_COMPLETED_COMPLIANCE_PARTIALLY_PENDING**

## Outstanding Issues

1. EffectiveCost semantic validation remains pending.
2. PublisherName has no defensible source mapping.
3. ServiceCategory has 28 missing records.
4. 16 candidate mappings require semantic approval.
5. 12 records remain unresolved.

No unsupported mappings were introduced.
No source billing data was modified.

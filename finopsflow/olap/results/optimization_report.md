# Resource-wise query optimization

Table `focus_bench` (10,000,000 rows). Each variant: 1 warm-up run, then 5 timed runs (median shown).

| Variant | Median (s) | Min (s) | Max (s) | Speed-up vs A | Same result as B |
|---|---:|---:|---:|---:|:---:|
| A original | 1.178 | 1.117 | 1.449 | 1.0x | No |
| B single key | 1.055 | 0.984 | 1.170 | 1.1x | Yes |
| C top-N then join | 0.714 | 0.707 | 0.763 | 1.7x | Yes |
| D summary table | 0.037 | 0.036 | 0.040 | 31.6x | Yes |

**Correctness:** variant A groups by ResourceId, ResourceName, ResourceType and ProviderName, so a resource with a NULL name or type on some lines is split across rows and its cost is understated. Variant A differs from B in 4 of its top 15 rows. Variants B, C and D group by ResourceId and agree with each other: yes.

Variant D reads the pre-aggregated table `resource_cost_summary` (563,846 rows), which took 3.99 s to build. It must be rebuilt when the source data changes.

## Variant SQL

**A original**

```sql
SELECT ResourceId, ResourceName, ResourceType, ProviderName, ROUND(SUM(EffectiveCost), 2) AS effective_cost FROM focus_bench WHERE ResourceId IS NOT NULL GROUP BY ResourceId, ResourceName, ResourceType, ProviderName ORDER BY effective_cost DESC, ResourceId LIMIT 15
```

**B single key**

```sql
SELECT ResourceId, ANY_VALUE(ResourceName) AS ResourceName, ANY_VALUE(ResourceType) AS ResourceType, ANY_VALUE(ProviderName) AS ProviderName, ROUND(SUM(EffectiveCost), 2) AS effective_cost FROM focus_bench WHERE ResourceId IS NOT NULL GROUP BY ResourceId ORDER BY effective_cost DESC, ResourceId LIMIT 15
```

**C top-N then join**

```sql
WITH top AS ( SELECT ResourceId, SUM(EffectiveCost) AS cost FROM focus_bench WHERE ResourceId IS NOT NULL GROUP BY ResourceId ORDER BY cost DESC, ResourceId LIMIT 15) SELECT t.ResourceId, ANY_VALUE(t.ResourceName) AS ResourceName, ANY_VALUE(t.ResourceType) AS ResourceType, ANY_VALUE(t.ProviderName) AS ProviderName, ROUND(ANY_VALUE(top.cost), 2) AS effective_cost FROM focus_bench t JOIN top ON t.ResourceId = top.ResourceId GROUP BY t.ResourceId ORDER BY effective_cost DESC, t.ResourceId
```

**D summary table**

```sql
SELECT ResourceId, ResourceName, ResourceType, ProviderName, ROUND(effective_cost, 2) AS effective_cost FROM resource_cost_summary ORDER BY effective_cost DESC, ResourceId LIMIT 15
```

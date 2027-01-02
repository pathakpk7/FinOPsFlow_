SELECT
    source_provider,
    service_name,
    service_category,
    resource_id
FROM {{ ref('int_cloud_billing') }}
WHERE service_category IS NULL
   OR TRIM(service_category) = ''
   OR service_category NOT IN (
       'AI and Machine Learning',
       'Analytics',
       'Compute',
       'Databases',
       'Developer Tools',
       'Integration',
       'Management and Governance',
       'Networking',
       'Security',
       'Storage',
       'Web',
       'Other'
   )
   OR list_cost IS NULL
   OR billed_cost IS NULL
   OR effective_cost IS NULL
   OR billing_currency IS NULL
   OR charge_category IS NULL
   OR (resource_id IS NOT NULL AND resource_id <> LOWER(TRIM(resource_id)))

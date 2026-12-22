UPDATE "Field" AS f
SET "fieldMeta" = CASE f."type"
    WHEN 'SIGNATURE' THEN '{"type":"signature","fontSize":18,"required":true}'::jsonb
    WHEN 'INITIALS' THEN '{"type":"initials","fontSize":12,"textAlign":"left"}'::jsonb
    WHEN 'NAME' THEN '{"type":"name","fontSize":12,"textAlign":"left"}'::jsonb
    WHEN 'EMAIL' THEN '{"type":"email","fontSize":12,"textAlign":"left"}'::jsonb
    WHEN 'DATE' THEN '{"type":"date","fontSize":12,"textAlign":"left"}'::jsonb
    WHEN 'CALENDAR' THEN '{"type":"date","fontSize":12,"textAlign":"left"}'::jsonb
    WHEN 'RESIDENT_DOB' THEN '{"type":"date","fontSize":12,"textAlign":"left"}'::jsonb
    WHEN 'NUMBER' THEN '{"type":"number","fontSize":12,"textAlign":"left","label":"","placeholder":"","required":false,"readOnly":false}'::jsonb
    ELSE '{"type":"text","fontSize":12,"textAlign":"left","label":"","placeholder":"","text":"","required":false,"readOnly":false}'::jsonb
END
FROM "Envelope" AS e
WHERE e."id" = f."envelopeId"
  AND e."internalVersion" = 2
  AND f."fieldMeta" IS NULL
  AND f."type" IN (
    'SIGNATURE',
    'INITIALS',
    'NAME',
    'EMAIL',
    'DATE',
    'CALENDAR',
    'NUMBER',
    'TEXT',
    'RESIDENT_FIRST_NAME',
    'RESIDENT_LAST_NAME',
    'RESIDENT_DOB',
    'RESIDENT_GENDER_IDENTITY',
    'RESIDENT_LOCATION_NAME',
    'RESIDENT_LOCATION_STATE',
    'RESIDENT_LOCATION_ADDRESS',
    'RESIDENT_LOCATION_CITY',
    'RESIDENT_LOCATION_ZIP_CODE',
    'RESIDENT_LOCATION_COUNTRY',
    'RESIDENT_LOCATION_FAX',
    'RESIDENT_LOCATION_LICENSING',
    'RESIDENT_LOCATION_LICENSING_NAME',
    'RESIDENT_LOCATION_ADMINISTRATOR_NAME',
    'RESIDENT_LOCATION_ADMINISTRATOR_PHONE'
  );

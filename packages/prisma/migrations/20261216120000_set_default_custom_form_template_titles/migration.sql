UPDATE "Envelope"
SET "title" = 'Admission Agreement'
WHERE "type" = 'TEMPLATE' AND "formKey" = 'admission-agreement';

UPDATE "Envelope"
SET "title" = 'Hospice Agreement'
WHERE "type" = 'TEMPLATE' AND "formKey" = 'hospice-certificate';

UPDATE "Envelope"
SET "title" = 'Home Health Agreement'
WHERE "type" = 'TEMPLATE' AND "formKey" = 'home-health-agreement';

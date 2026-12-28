import { FieldType } from '@prisma/client';
import { DateTime } from 'luxon';

import { DEFAULT_DOCUMENT_DATE_FORMAT } from '../constants/date-formats';

export type TResidentFieldsContext = {
  resident?: {
    first_name?: string | null;
    last_name?: string | null;
    dob?: string | Date | null;
    gender_identity?: string | null;
  } | null;
  location?: {
    name?: string | null;
    address?: string | null;
    city?: string | null;
    zip?: string | null;
    location_fax?: string | null;
    licensing?: string | null;
    licensing_name?: string | null;
    admin?: string | null;
    phone_lic?: string | null;
    admin_email?: string | null;
    facility_type?: string | null;
    state?: { name?: string | null } | null;
    country?: { name?: string | null } | null;
  } | null;
};

const RESIDENT_FIELD_TYPES: readonly FieldType[] = [
  FieldType.RESIDENT_FIRST_NAME,
  FieldType.RESIDENT_LAST_NAME,
  FieldType.RESIDENT_DOB,
  FieldType.RESIDENT_GENDER_IDENTITY,
  FieldType.RESIDENT_LOCATION_NAME,
  FieldType.RESIDENT_LOCATION_STATE,
  FieldType.RESIDENT_LOCATION_ADDRESS,
  FieldType.RESIDENT_LOCATION_CITY,
  FieldType.RESIDENT_LOCATION_ZIP_CODE,
  FieldType.RESIDENT_LOCATION_COUNTRY,
  FieldType.RESIDENT_LOCATION_FAX,
  FieldType.RESIDENT_LOCATION_LICENSING,
  FieldType.RESIDENT_LOCATION_LICENSING_NAME,
  FieldType.RESIDENT_LOCATION_ADMINISTRATOR_NAME,
  FieldType.RESIDENT_LOCATION_ADMINISTRATOR_PHONE,
  FieldType.RESIDENT_LOCATION_TYPE,
  FieldType.RESIDENT_LOCATION_ADMINISTRATOR_EMAIL,
];

const toStr = (value: unknown): string => (typeof value === 'string' ? value : '');

const formatDob = (dob: unknown): string => {
  if (dob instanceof Date) {
    return DateTime.fromJSDate(dob, { zone: 'utc' }).toFormat(DEFAULT_DOCUMENT_DATE_FORMAT);
  }

  if (typeof dob === 'string' && dob) {
    return DateTime.fromISO(dob, { zone: 'utc' }).toFormat(DEFAULT_DOCUMENT_DATE_FORMAT);
  }

  return '';
};

export const isResidentFieldType = (fieldType: FieldType): boolean =>
  RESIDENT_FIELD_TYPES.includes(fieldType);

export const getResidentValue = (
  fieldType: FieldType,
  residentInfo?: TResidentFieldsContext | null,
): string => {
  if (!residentInfo) return '';

  const resident = residentInfo.resident ?? null;
  const location = residentInfo.location ?? null;

  switch (fieldType) {
    case FieldType.RESIDENT_FIRST_NAME:
      return toStr(resident?.first_name);
    case FieldType.RESIDENT_LAST_NAME:
      return toStr(resident?.last_name);
    case FieldType.RESIDENT_DOB:
      return formatDob(resident?.dob);
    case FieldType.RESIDENT_GENDER_IDENTITY:
      return toStr(resident?.gender_identity);
    case FieldType.RESIDENT_LOCATION_NAME:
      return toStr(location?.name);
    case FieldType.RESIDENT_LOCATION_STATE:
      return toStr(location?.state?.name);
    case FieldType.RESIDENT_LOCATION_ADDRESS:
      return toStr(location?.address);
    case FieldType.RESIDENT_LOCATION_CITY:
      return toStr(location?.city);
    case FieldType.RESIDENT_LOCATION_ZIP_CODE:
      return toStr(location?.zip);
    case FieldType.RESIDENT_LOCATION_COUNTRY:
      return toStr(location?.country?.name);
    case FieldType.RESIDENT_LOCATION_FAX:
      return toStr(location?.location_fax);
    case FieldType.RESIDENT_LOCATION_LICENSING:
      return toStr(location?.licensing);
    case FieldType.RESIDENT_LOCATION_LICENSING_NAME:
      return toStr(location?.licensing_name);
    case FieldType.RESIDENT_LOCATION_ADMINISTRATOR_NAME:
      return toStr(location?.admin);
    case FieldType.RESIDENT_LOCATION_ADMINISTRATOR_PHONE:
      return toStr(location?.phone_lic);
    case FieldType.RESIDENT_LOCATION_TYPE:
      return toStr(location?.facility_type);
    case FieldType.RESIDENT_LOCATION_ADMINISTRATOR_EMAIL:
      return toStr(location?.admin_email);
    default:
      return '';
  }
};

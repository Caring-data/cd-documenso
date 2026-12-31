import { PDFDocument } from '@cantoo/pdf-lib';
// 🆕 Cambio de librería
import type { DocumentData, Envelope, EnvelopeItem, Field } from '@prisma/client';

import { signPdf } from '@documenso/signing';

import { getFileServerSide } from '../../universal/upload/get-file.server';
import { compressPdfBuffer } from './compress-pdf';
import { flattenAnnotations } from './flatten-annotations';
import { flattenForm } from './flatten-form';
import { insertFieldsInPdf } from './insert-fields-in-pdf';
import { normalizeSignatureAppearances } from './normalize-signature-appearances';

export const generateSignedPdf = async ({
  envelope,
  envelopeItem,
  fields,
}: {
  envelope: Envelope & {
    internalVersion?: number;
    useLegacyFieldInsertion?: boolean;
  };
  envelopeItem: EnvelopeItem & { documentData: DocumentData };
  fields: Field[];
  certificateData?: Buffer | null;
}): Promise<Buffer> => {
  const pdfData = await getFileServerSide(envelopeItem.documentData);

  const pdfDoc = await PDFDocument.load(pdfData);

  normalizeSignatureAppearances(pdfDoc);
  await flattenForm(pdfDoc);
  flattenAnnotations(pdfDoc);

  await insertFieldsInPdf({ pdfDoc, envelope, fields });

  await flattenForm(pdfDoc);
  const signedPdfBytes = await pdfDoc.save();
  const signedPdf = await signPdf({ pdf: Buffer.from(signedPdfBytes) });
  const compressedPdf = await compressPdfBuffer(signedPdf, 'medium');

  return compressedPdf;
};

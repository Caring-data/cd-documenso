import { PDFDocument } from '@cantoo/pdf-lib';
import { EnvelopeType } from '@prisma/client';

import { prisma } from '@documenso/prisma';

import { AppError, AppErrorCode } from '../../errors/app-error';
import { getFileServerSide } from '../../universal/upload/get-file.server';
import { mapTemplateIdToSecondaryId } from '../../utils/envelope';
import type { TResidentFieldsContext } from '../../utils/resident-fields';
import { getResidentValue, isResidentFieldType } from '../../utils/resident-fields';
import { flattenAnnotations } from '../pdf/flatten-annotations';
import { flattenForm } from '../pdf/flatten-form';
import { insertFieldsInPdf } from '../pdf/insert-fields-in-pdf';
import { normalizeSignatureAppearances } from '../pdf/normalize-signature-appearances';

type GenerateTemplatePreviewPdfOptions = {
  templateId: number;
  teamId: number;
  context: TResidentFieldsContext;
};

export const generateTemplatePreviewPdf = async ({
  templateId,
  teamId,
  context,
}: GenerateTemplatePreviewPdfOptions): Promise<Uint8Array> => {
  const envelope = await prisma.envelope.findFirst({
    where: {
      secondaryId: mapTemplateIdToSecondaryId(templateId),
      type: EnvelopeType.TEMPLATE,
      teamId,
      deletedAt: null,
    },
    include: {
      envelopeItems: {
        include: { documentData: true },
        orderBy: { order: 'asc' },
      },
      fields: true,
    },
  });

  if (!envelope || envelope.envelopeItems.length === 0) {
    throw new AppError(AppErrorCode.NOT_FOUND, { message: 'Template not found' });
  }

  const previewFields = envelope.fields.flatMap((field) => {
    if (!isResidentFieldType(field.type)) {
      return [];
    }

    const customText = getResidentValue(field.type, context);

    return customText ? [{ ...field, customText, inserted: true }] : [];
  });

  const output = await PDFDocument.create();

  for (const envelopeItem of envelope.envelopeItems) {
    const pdfDoc = await PDFDocument.load(await getFileServerSide(envelopeItem.documentData));

    normalizeSignatureAppearances(pdfDoc);
    await flattenForm(pdfDoc);
    flattenAnnotations(pdfDoc);

    await insertFieldsInPdf({
      pdfDoc,
      envelope,
      fields: previewFields.filter((field) => field.envelopeItemId === envelopeItem.id),
    });

    await flattenForm(pdfDoc);

    const pages = await output.copyPages(pdfDoc, pdfDoc.getPageIndices());
    pages.forEach((page) => output.addPage(page));
  }

  return await output.save();
};

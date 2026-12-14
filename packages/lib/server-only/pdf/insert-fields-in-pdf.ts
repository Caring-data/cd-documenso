import type { PDFDocument } from '@cantoo/pdf-lib';
import {
  RotationTypes,
  popGraphicsState,
  pushGraphicsState,
  radiansToDegrees,
  rotateDegrees,
  translate,
} from '@cantoo/pdf-lib';
import type { Envelope } from '@prisma/client';
import { groupBy } from 'remeda';
import { match } from 'ts-pattern';

import type { FieldWithSignature } from '@documenso/prisma/types/field-with-signature';

import { getPageSize } from './get-page-size';
import { insertFieldInPDFV1 } from './insert-field-in-pdf-v1';
import { insertFieldInPDFV2 } from './insert-field-in-pdf-v2';
import { legacy_insertFieldInPDF } from './legacy-insert-field-in-pdf';

type InsertFieldsInPdfOptions = {
  pdfDoc: PDFDocument;
  envelope: Pick<Envelope, 'internalVersion' | 'useLegacyFieldInsertion'>;
  fields: FieldWithSignature[];
};

export const insertFieldsInPdf = async ({ pdfDoc, envelope, fields }: InsertFieldsInPdfOptions) => {
  if (envelope.internalVersion === 1) {
    for (const field of fields) {
      if (field.inserted) {
        if (envelope.useLegacyFieldInsertion) {
          await legacy_insertFieldInPDF(pdfDoc, field);
        } else {
          await insertFieldInPDFV1(pdfDoc, field);
        }
      }
    }

    return;
  }

  if (envelope.internalVersion !== 2) {
    console.warn(`Unknown internalVersion: ${envelope.internalVersion}, using V1`);
    return;
  }

  const fieldsGroupedByPage = groupBy(fields, (field) => field.page);

  for (const [pageNumber, pageFields] of Object.entries(fieldsGroupedByPage)) {
    const page = pdfDoc.getPage(Number(pageNumber) - 1);
    const pageRotation = page.getRotation();

    let { width: pageWidth, height: pageHeight } = getPageSize(page);

    let pageRotationInDegrees = match(pageRotation.type)
      .with(RotationTypes.Degrees, () => pageRotation.angle)
      .with(RotationTypes.Radians, () => radiansToDegrees(pageRotation.angle))
      .exhaustive();

    pageRotationInDegrees = Math.round(pageRotationInDegrees / 90) * 90;

    if (pageRotationInDegrees === 90 || pageRotationInDegrees === 270) {
      [pageWidth, pageHeight] = [pageHeight, pageWidth];
    }

    if (pageRotationInDegrees !== 0) {
      let translateX = 0;
      let translateY = 0;

      switch (pageRotationInDegrees) {
        case 90:
          translateX = pageHeight;
          break;
        case 180:
          translateX = pageWidth;
          translateY = pageHeight;
          break;
        case 270:
          translateY = pageWidth;
          break;
      }

      page.pushOperators(pushGraphicsState());
      page.pushOperators(translate(translateX, translateY), rotateDegrees(pageRotationInDegrees));
    }

    const renderedPdfOverlay = await insertFieldInPDFV2({
      pageWidth,
      pageHeight,
      fields: pageFields,
    });

    const [embeddedPage] = await pdfDoc.embedPdf(renderedPdfOverlay);

    page.drawPage(embeddedPage, {
      x: 0,
      y: 0,
      width: pageWidth,
      height: pageHeight,
    });

    if (pageRotationInDegrees !== 0) {
      page.pushOperators(popGraphicsState());
    }
  }
};

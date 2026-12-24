import { Suspense, lazy, startTransition, useCallback, useEffect, useRef, useState } from 'react';

import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { ReadStatus, RecipientRole, SendStatus, SigningStatus } from '@prisma/client';
import { useQueryClient } from '@tanstack/react-query';
import { useRevalidator } from 'react-router';

import { TEMPLATE_RECIPIENTS_QUERY_KEY } from '@documenso/lib/client-only/hooks/use-get-template-recipients';
import { EnvelopeRenderProvider } from '@documenso/lib/client-only/providers/envelope-render-provider';
import { AppError } from '@documenso/lib/errors/app-error';
import type { TRecipientActionAuthTypes } from '@documenso/lib/types/document-auth';
import type { TEnvelope } from '@documenso/lib/types/envelope';
import { generateRecipientPlaceholder } from '@documenso/lib/utils/templates';
import { trpc } from '@documenso/trpc/react';
import PDFViewerKonvaLazy from '@documenso/ui/components/pdf-viewer/pdf-viewer-konva-lazy';
import { Pulse, PulseToaster } from '@documenso/ui/components/pulse';
import { DocumentFlowFormContainer } from '@documenso/ui/primitives/document-flow/document-flow-root';
import type { DocumentFlowStep } from '@documenso/ui/primitives/document-flow/types';
import { Stepper } from '@documenso/ui/primitives/stepper';

import { useIntervalSave } from '../hooks/use-interval-save';
import { getEmbedOptions } from '../utils/get-embed-options';
import { useEmbedOptions } from './providers/embed-options-provider';
import {
  EmbedTemplateEditorProvider,
  useCurrentEmbedTemplateEditor,
} from './providers/embed-template-editor-provider';
import { EmbedAddTemplateFieldsFormPartial } from './template-flow/add-template-fields';
import { AddTemplateSettingsFormPartial } from './template-flow/add-template-settings';

const EmbedFieldsPageRenderer = lazy(
  async () => import('./template-flow/embed-fields-page-renderer'),
);

const AUTO_SAVE_INTERVAL_MS = 10 * 60 * 1000;

type TemplateStep = 'general' | 'fields';

// Inside the iframe there's no floating chat widget to clear, unlike the React app.
const PULSE_OFFSET = { right: 16, bottom: 16, top: 24, left: 24 };

export type ClientProps = {
  envelopeId: string;
  externalId: string;
  initialEnvelope: TEnvelope;
};

export function Client({ envelopeId, externalId, initialEnvelope }: ClientProps) {
  return (
    <EmbedTemplateEditorProvider initialEnvelope={initialEnvelope}>
      <EnvelopeRenderProvider
        envelope={initialEnvelope}
        token={undefined}
        externalId={externalId}
        fields={initialEnvelope.fields}
        recipients={initialEnvelope.recipients}
      >
        <ClientInner
          envelopeId={envelopeId}
          externalId={externalId}
          initialEnvelope={initialEnvelope}
        />

        <PulseToaster theme="light" offset={PULSE_OFFSET} />
      </EnvelopeRenderProvider>
    </EmbedTemplateEditorProvider>
  );
}

type ClientInnerProps = {
  envelopeId: string;
  externalId: string;
  initialEnvelope: TEnvelope;
};

function ClientInner({ envelopeId, externalId, initialEnvelope }: ClientInnerProps) {
  const { t } = useLingui();
  const { revalidate } = useRevalidator();
  const queryClient = useQueryClient();
  const [currentStep, setCurrentStep] = useState(1);
  const { isSystem } = useEmbedOptions();

  const { envelope, editorFields, setLocalEnvelope } = useCurrentEmbedTemplateEditor();

  const currentStepRef = useRef(currentStep);
  useEffect(() => {
    currentStepRef.current = currentStep;
  }, [currentStep]);

  const isManualSavingRef = useRef(false);
  const isAutoSavingRef = useRef(false);

  const postMessage = useCallback((action: string, data?: unknown) => {
    try {
      if (typeof window !== 'undefined' && window.parent) {
        window.parent.postMessage({ action, data }, '*');
      }
    } catch (error) {
      console.warn('Could not send message to parent window:', error);
    }
  }, []);

  const { mutateAsync: updateTemplateSettings, isPending: _isPending } =
    trpc.template.updateTemplateSettingsByExternalId.useMutation({
      onSuccess: async (data) => {
        await Promise.all([
          revalidate(),
          queryClient.invalidateQueries({ queryKey: [TEMPLATE_RECIPIENTS_QUERY_KEY] }),
        ]);

        // Update the envelope in the provider with the new recipients
        editorFields.setSelectedRecipient(null);
        setLocalEnvelope({
          recipients: data.recipients.map((recipient) => ({
            ...recipient,
            envelopeId: envelope.id,
            token: '',
            readStatus: ReadStatus.NOT_OPENED,
            signingStatus: SigningStatus.NOT_SIGNED,
            sendStatus: SendStatus.NOT_SENT,
            formKey: envelope.formKey,
            documentDeletedAt: null,
            expired: null,
            signedAt: null,
            authOptions: null,
            rejectionReason: null,
          })),
        });

        Pulse.success({
          title: t`Template settings updated successfully`,
        });
        setCurrentStep(2);
      },
      onError: (error) => {
        const appError = AppError.parseError(error);
        Pulse.error({
          title: t`Failed to update template settings`,
          description: appError.message,
        });
      },
    });

  const { mutateAsync: setEnvelopeFields } = trpc.envelope.field.setByExternalId.useMutation({
    onSuccess: () => {
      if (isAutoSavingRef.current) {
        Pulse.info({
          title: t`Auto-saved`,
          description: t`Your changes were saved automatically.`,
        });

        postMessage('template-auto-saved', null);
      } else {
        Pulse.success({
          title: t`Template fields saved successfully`,
        });
        postMessage('template-completed', null);
      }
    },
    onError: (error) => {
      const appError = AppError.parseError(error);
      Pulse.error({
        title: t`Failed to save template fields`,
        description: appError.message,
      });
    },
  });

  const templateFlow: Record<TemplateStep, DocumentFlowStep> = {
    general: {
      title: msg`General`,
      description: msg`Set up the basic details for your template. Add a title and define the recipients who will complete or sign this document.`,
      stepIndex: 1,
    },
    fields: {
      title: msg`Add Fields`,
      description: msg`Add all relevant fields for each recipient. Drag the fields you need and edit, duplicate, or delete them.`,
      stepIndex: 2,
    },
  };

  const onAddGeneralSettings = async (data: {
    title: string;
    recipients: Array<{
      id?: number;
      formId: string;
      name: string;
      email: string;
      role: RecipientRole;
      signingOrder?: number;
      contactCategoryKey?: string | null;
      actionAuth?: TRecipientActionAuthTypes[];
    }>;
  }) => {
    try {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      const mappedRecipients = data.recipients.map((recipient, index) => {
        const isValidEmail =
          recipient.email && emailRegex.test(recipient.email.trim().toLowerCase());
        const email = isValidEmail
          ? recipient.email.trim().toLowerCase()
          : generateRecipientPlaceholder(index + 1).email;

        return {
          id: recipient.id,
          email,
          name: recipient.name,
          role: recipient.role,
          signingOrder: recipient.signingOrder,
          actionAuth: recipient.actionAuth,
          contactCategoryKey: recipient.contactCategoryKey ?? null,
        };
      });

      await updateTemplateSettings({
        externalId,
        title: data.title,
        recipients: mappedRecipients,
        isSystem,
      });
    } catch (error) {
      console.error('Error updating template settings:', error);
      throw error;
    }
  };

  const onAddTemplateFields = useCallback(
    async ({ isAutoSave = false }: { isAutoSave?: boolean } = {}) => {
      try {
        isAutoSavingRef.current = isAutoSave;
        if (!isAutoSave) isManualSavingRef.current = true;

        const fields = editorFields.localFields.map((field) => {
          const safeNumber = (value: number) => {
            if (typeof value !== 'number' || isNaN(value) || !isFinite(value)) {
              return 0;
            }
            return value;
          };

          return {
            ...field,
            positionX: safeNumber(field.positionX),
            positionY: safeNumber(field.positionY),
            width: safeNumber(field.width),
            height: safeNumber(field.height),
          };
        });

        await setEnvelopeFields({
          externalId,
          fields,
        });
      } catch (error) {
        console.error('Error saving template fields:', error);
      } finally {
        isAutoSavingRef.current = false;
      }
    },
    [editorFields.localFields, externalId, setEnvelopeFields],
  );

  const handleAutoSave = useCallback(async () => {
    if (currentStepRef.current !== 2) return;
    if (editorFields.localFields.length === 0) return;
    if (isManualSavingRef.current) return;

    await onAddTemplateFields({ isAutoSave: true });
  }, [editorFields.localFields.length, onAddTemplateFields]);

  useIntervalSave({
    onSave: handleAutoSave,
    intervalMs: AUTO_SAVE_INTERVAL_MS,
    enabled: currentStep === 2,
  });

  const handleStepChange = (step: number) => {
    setCurrentStep(step);
  };

  useEffect(() => {
    const options = getEmbedOptions();
    const isSystem = options.isSystem === true;
    console.log('embed isSystem', isSystem);
  }, []);

  useEffect(() => {
    const firstSelectableRecipient = envelope.recipients.find(
      (recipient) =>
        recipient.role === RecipientRole.SIGNER || recipient.role === RecipientRole.APPROVER,
    );

    if (firstSelectableRecipient) {
      startTransition(() => {
        editorFields.setSelectedRecipient(firstSelectableRecipient.id);
      });
    }
  }, [envelope.recipients]);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-muted/10">
      <main className="relative flex-1 overflow-y-auto scroll-smooth p-4 lg:p-8">
        <div className="mx-auto flex min-h-full max-w-[800px] flex-col items-center justify-center">
          <Suspense
            fallback={<div className="flex h-[60vh] items-center justify-center">Loading...</div>}
          >
            <PDFViewerKonvaLazy
              renderer="editor"
              customPageRenderer={EmbedFieldsPageRenderer}
              className="w-full"
            />
          </Suspense>
        </div>
      </main>

      <aside className="flex w-full max-w-md flex-col border-l bg-background shadow-2xl lg:w-[550px] xl:max-w-lg 2xl:max-w-xl">
        <div className="flex h-full flex-col overflow-y-auto p-3">
          <DocumentFlowFormContainer asDiv className="flex flex-1 flex-col gap-6 py-4">
            <Stepper currentStep={currentStep} setCurrentStep={handleStepChange}>
              <AddTemplateSettingsFormPartial
                onSubmit={onAddGeneralSettings}
                envelope={envelope}
                isSystem={isSystem}
                flowStep={templateFlow.general}
              />
              <EmbedAddTemplateFieldsFormPartial
                onSubmit={onAddTemplateFields}
                flowStep={templateFlow.fields}
              />
            </Stepper>
          </DocumentFlowFormContainer>
        </div>
      </aside>
    </div>
  );
}

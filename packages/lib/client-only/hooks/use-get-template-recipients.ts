import { useQuery } from '@tanstack/react-query';

import { env } from '../../utils/env';

export type TemplateRecipient = {
  id: string;
  name: string;
  email: string;
  role: 'CC' | 'SIGNER' | 'VIEWER' | 'APPROVER' | 'ASSISTANT';
  signingOrder?: number | null;
  contactCategoryKey?: string | null;
};

export const TEMPLATE_RECIPIENTS_QUERY_KEY = 'template-recipients';

const getFormsSegment = (isSystem?: boolean) => (isSystem === true ? 'system-forms' : 'forms');

export const useGetTemplateRecipients = (
  templateKey?: string,
  documensoTemplateId?: number | null,
  isSystem?: boolean,
) => {
  const segment = getFormsSegment(isSystem);

  return useQuery<TemplateRecipient[]>({
    enabled: !!templateKey && !!documensoTemplateId,

    queryKey: [TEMPLATE_RECIPIENTS_QUERY_KEY, templateKey, documensoTemplateId, isSystem],

    queryFn: async () => {
      const baseUrl = env('NEXT_PUBLIC_CD_SERVICE_URL');
      const apiKey = env('NEXT_PUBLIC_CD_SERVICE_API_KEY');

      if (!baseUrl) {
        throw new Error('NEXT_PUBLIC_CD_SERVICE_URL is not configured');
      }

      if (!apiKey) {
        throw new Error('NEXT_PUBLIC_CD_SERVICE_API_KEY is not configured');
      }

      const response = await fetch(
        `${baseUrl}/v1/${segment}/templates/${templateKey}/${documensoTemplateId}/signers/basic`,
        {
          headers: {
            'x-api-key': apiKey,
          },
        },
      );

      if (!response.ok) {
        const error = await response
          .json()
          .catch(() => ({ message: 'Failed to fetch template recipients' }));

        throw new Error(error.message || `Failed to fetch template recipients: ${response.status}`);
      }

      const data = await response.json();
      return data.data;
    },

    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
  });
};

import { useEffect } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import type { z } from 'zod';

import {
  DEFAULT_FIELD_FONT_SIZE,
  type TDateFieldMeta as DateFieldMeta,
  FIELD_DEFAULT_GENERIC_ALIGN,
  ZDateFieldMeta,
} from '@documenso/lib/types/field-meta';
import { Form } from '@documenso/ui/primitives/form/form';

import {
  EditorGenericFontSizeField,
  EditorGenericRequiredField,
  EditorGenericTextAlignField,
} from './editor-field-generic-field-forms';

const ZCalendarFieldFormSchema = ZDateFieldMeta.pick({
  fontSize: true,
  textAlign: true,
  required: true,
});

type TCalendarFieldFormSchema = z.infer<typeof ZCalendarFieldFormSchema>;

type EditorFieldCalendarFormProps = {
  value: DateFieldMeta | undefined;
  onValueChange: (value: DateFieldMeta) => void;
};

export const EditorFieldCalendarForm = ({
  value = {
    type: 'date',
  },
  onValueChange,
}: EditorFieldCalendarFormProps) => {
  const form = useForm<TCalendarFieldFormSchema>({
    resolver: zodResolver(ZCalendarFieldFormSchema),
    mode: 'onChange',
    defaultValues: {
      fontSize: value.fontSize || DEFAULT_FIELD_FONT_SIZE,
      textAlign: value.textAlign ?? FIELD_DEFAULT_GENERIC_ALIGN,
      required: value.required ?? true,
    },
  });

  const { control } = form;

  const formValues = useWatch({
    control,
  });

  // Dupecode/Inefficient: Done because native isValid won't work for our usecase.
  useEffect(() => {
    const validatedFormValues = ZCalendarFieldFormSchema.safeParse(formValues);

    if (validatedFormValues.success) {
      onValueChange({
        type: 'date',
        ...validatedFormValues.data,
      });
    }
  }, [formValues]);

  return (
    <Form {...form}>
      <form>
        <fieldset className="flex flex-col gap-2">
          <EditorGenericFontSizeField formControl={form.control} />

          <EditorGenericTextAlignField formControl={form.control} />

          <div className="mt-1">
            <EditorGenericRequiredField formControl={form.control} />
          </div>
        </fieldset>
      </form>
    </Form>
  );
};

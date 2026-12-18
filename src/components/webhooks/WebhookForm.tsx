import React, { useState } from 'react';

export interface WebhookFormValues {
  url: string;
  secret?: string;
}

export interface WebhookFormProps {
  initialValues?: Partial<WebhookFormValues>;
  onSubmit: (values: WebhookFormValues) => Promise<void> | void;
}

interface ServerError {
  field?: keyof WebhookFormValues;
  message: string;
}

function parseServerError(error: unknown): ServerError {
  const err = error as { status?: number; response?: { status?: number; data?: any }; data?: any; message?: string };
  const status = err?.status ?? err?.response?.status;
  const data = err?.response?.data ?? err?.data;

  if (status === 422) {
    const field = (data?.field ?? data?.errors?.[0]?.field) as keyof WebhookFormValues | undefined;
    const message =
      data?.message ??
      data?.errors?.[0]?.message ??
      'Validation failed. Please check the highlighted field.';
    return { field, message };
  }

  if (status === 400) {
    const message = data?.message ?? data?.error ?? err?.message ?? 'Bad request.';
    return { message };
  }

  return { message: data?.message ?? err?.message ?? 'Something went wrong. Please try again.' };
}

export const WebhookForm: React.FC<WebhookFormProps> = ({ initialValues, onSubmit }) => {
  const [url, setUrl] = useState(initialValues?.url ?? '');
  const [secret, setSecret] = useState(initialValues?.secret ?? '');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof WebhookFormValues, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);
    setSubmitting(true);

    try {
      await onSubmit({ url, secret });
    } catch (error) {
      const { field, message } = parseServerError(error);
      if (field) {
        setFieldErrors({ [field]: message });
      } else {
        setFormError(message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const urlError = fieldErrors.url;

  return (
    <form onSubmit={handleSubmit} noValidate>
      {formError && (
        <div role="alert" data-testid="webhook-form-error">
          {formError}
        </div>
      )}

      <div>
        <label htmlFor="webhook-url">URL</label>
        <input
          id="webhook-url"
          name="url"
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          aria-invalid={urlError ? 'true' : undefined}
          aria-describedby={urlError ? 'webhook-url-error' : undefined}
          className={urlError ? 'input input--error' : 'input'}
        />
        {urlError && (
          <span id="webhook-url-error" role="alert" data-testid="webhook-url-error">
            {urlError}
          </span>
        )}
      </div>

      <div>
        <label htmlFor="webhook-secret">Secret</label>
        <input
          id="webhook-secret"
          name="secret"
          type="text"
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
        />
      </div>

      <button type="submit" disabled={submitting}>
        {submitting ? 'Saving...' : 'Create Webhook'}
      </button>
    </form>
  );
};

export default WebhookForm;

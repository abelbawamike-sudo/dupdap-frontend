import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { WebhookForm } from './WebhookForm';

const mockFetch = jest.fn();

describe('WebhookForm server-side validation', () => {
  beforeEach(() => {
    mockFetch.mockReset();
    (global as any).fetch = mockFetch;
  });

  const fillAndSubmit = (url: string) => {
    const urlInput = screen.getByLabelText(/url/i);
    fireEvent.change(urlInput, { target: { value: url } });
    fireEvent.click(screen.getByRole('button', { name: /create|save|submit/i }));
    return urlInput;
  };

  it('shows a field-level error message when the backend returns 422', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 422,
      json: async () => ({
        errors: { url: ['URL is not a valid webhook endpoint'] },
      }),
    });

    render(<WebhookForm />);
    fillAndSubmit('not-a-valid-url');

    expect(
      await screen.findByText(/url is not a valid webhook endpoint/i)
    ).toBeInTheDocument();
  });

  it('shows an appropriate message when the backend returns 400 URL already registered', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 400,
      json: async () => ({ message: 'URL already registered' }),
    });

    render(<WebhookForm />);
    fillAndSubmit('https://example.com/webhook');

    expect(
      await screen.findByText(/url already registered/i)
    ).toBeInTheDocument();
  });

  it('highlights the form field when server validation fails', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 422,
      json: async () => ({
        errors: { url: ['URL is not a valid webhook endpoint'] },
      }),
    });

    render(<WebhookForm />);
    const urlInput = fillAndSubmit('not-a-valid-url');

    await waitFor(() => {
      expect(urlInput).toHaveAttribute('aria-invalid', 'true');
    });
  });
});

'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { INTELLIGENCE_VERTICALS } from '@/config/verticals';
import { apiRequest } from '@/lib/api/client';
import { AppError } from '@/lib/api/errors';

interface BriefingSubmitResponse {
  accepted: boolean;
  persisted: boolean;
  supabaseConfigured: boolean;
  message: string;
}

interface FieldErrors {
  fullName?: string;
  email?: string;
  verticalSlug?: string;
  cadence?: string;
  consent?: string;
}

export function BriefingPreferencesForm() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [verticalSlug, setVerticalSlug] = useState<string>(INTELLIGENCE_VERTICALS[0]?.slug ?? 'business-startups');
  const [cadence, setCadence] = useState('daily-morning');
  const [notes, setNotes] = useState('');
  const [consent, setConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const validateClient = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (fullName.trim().length < 2) {
      errors.fullName = 'Enter at least 2 characters.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (!consent) {
      errors.consent = 'Please confirm briefing dispatch acknowledgment.';
    }
    return errors;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatusMessage(null);

    const clientErrors = validateClient();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      setStatusMessage({
        type: 'error',
        text: 'Please correct the highlighted fields before submitting.',
      });
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const result = await apiRequest<BriefingSubmitResponse>('/api/briefing-preferences', {
        method: 'POST',
        body: {
          fullName,
          email,
          verticalSlug,
          cadence,
          notes,
          consent,
        },
      });

      setStatusMessage({
        type: 'success',
        text: result.message,
      });
      setFullName('');
      setEmail('');
      setNotes('');
      setConsent(false);
    } catch (error) {
      if (error instanceof AppError && error.details?.fieldErrors) {
        setFieldErrors(error.details.fieldErrors as FieldErrors);
      }
      setStatusMessage({
        type: 'error',
        text:
          error instanceof Error
            ? error.message
            : 'Unable to validate briefing preferences right now.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="border-t-2 border-t-[var(--rp-accent)]">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2 py-3">
        <span className="font-display text-xs font-semibold tracking-[0.06em] text-[var(--rp-text-primary)] uppercase">
          Briefing Subscription Preferences
        </span>
        <span className="font-mono text-[10px] tracking-[0.1em] text-[var(--rp-text-muted)] uppercase">
          Editorial Desk Delivery
        </span>
      </CardHeader>

      <CardBody>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="briefing-name"
              label="Full Name"
              required
              error={fieldErrors.fullName}
            >
              <Input
                id="briefing-name"
                name="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Aarav Mehta"
                hasError={Boolean(fieldErrors.fullName)}
                aria-describedby={fieldErrors.fullName ? 'briefing-name-error' : undefined}
              />
            </FormField>

            <FormField
              id="briefing-email"
              label="Work Email"
              required
              error={fieldErrors.email}
            >
              <Input
                id="briefing-email"
                name="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="aarav@horizon-capital.in"
                hasError={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'briefing-email-error' : undefined}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="briefing-vertical"
              label="Primary Intelligence Vertical"
              required
              error={fieldErrors.verticalSlug}
            >
              <Select
                id="briefing-vertical"
                name="verticalSlug"
                value={verticalSlug}
                onChange={(e) => setVerticalSlug(e.target.value)}
                hasError={Boolean(fieldErrors.verticalSlug)}
              >
                {INTELLIGENCE_VERTICALS.map((vertical) => (
                  <option key={vertical.slug} value={vertical.slug}>
                    {vertical.code} · {vertical.name}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              id="briefing-cadence"
              label="Dispatch Cadence"
              required
              error={fieldErrors.cadence}
            >
              <Select
                id="briefing-cadence"
                name="cadence"
                value={cadence}
                onChange={(e) => setCadence(e.target.value)}
                hasError={Boolean(fieldErrors.cadence)}
              >
                <option value="daily-morning">Daily Morning Dispatch (07:30 IST)</option>
                <option value="market-close">NSE / BSE Market Close Summary</option>
                <option value="weekly-research">Weekly Deep Sector Research</option>
              </Select>
            </FormField>
          </div>

          <FormField
            id="briefing-notes"
            label="Focus Sectors or Watchlist Notes"
            hint="Optional — e.g., PLI electronics, fintech NBFCs, sovereign AI compute."
          >
            <Textarea
              id="briefing-notes"
              name="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Specify sectors, regulatory bodies, or companies to prioritize…"
            />
          </FormField>

          <div className="space-y-1.5">
            <Checkbox
              id="briefing-consent"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              label="Confirm REDIC PULSE briefing subscription preferences"
              description="Stores your selected coverage vertical and dispatch cadence in the subscriber registry."
            />
            {fieldErrors.consent ? (
              <p role="alert" className="font-mono text-xs text-[var(--rp-negative)]">
                {fieldErrors.consent}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <Button type="submit" variant="primary" size="lg" loading={submitting}>
              {submitting ? 'Validating Preferences…' : 'Save Briefing Preferences'}
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setFullName('');
                setEmail('');
                setNotes('');
                setConsent(false);
                setFieldErrors({});
                setStatusMessage(null);
              }}
            >
              Reset Form
            </Button>
          </div>

          {statusMessage ? (
            <div
              role="status"
              aria-live="polite"
              className={
                statusMessage.type === 'success'
                  ? 'rounded-[2px] border border-[var(--rp-positive)]/40 bg-[var(--rp-positive-soft)] px-3.5 py-2.5 font-mono text-xs text-[var(--rp-positive)]'
                  : 'rounded-[2px] border border-[var(--rp-negative)]/40 bg-[var(--rp-negative-soft)] px-3.5 py-2.5 font-mono text-xs text-[var(--rp-negative)]'
              }
            >
              {statusMessage.text}
            </div>
          ) : null}
        </form>
      </CardBody>
    </Card>
  );
}

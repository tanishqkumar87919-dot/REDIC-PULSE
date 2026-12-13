'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { apiRequest } from '@/lib/api/client';
import { AppError } from '@/lib/api/errors';

interface ContactApiResponse {
  received: boolean;
  referenceId: string;
  department: string;
  message: string;
}

interface ContactErrors {
  name?: string;
  email?: string;
  department?: string;
  subject?: string;
  message?: string;
}

export function ContactForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('editorial');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedback(null);

    const localErrors: ContactErrors = {};
    if (name.trim().length < 2) localErrors.name = 'Enter at least 2 characters.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      localErrors.email = 'Enter a valid email address.';
    }
    if (subject.trim().length < 4) localErrors.subject = 'Enter a subject (min 4 characters).';
    if (message.trim().length < 15) localErrors.message = 'Enter at least 15 characters.';

    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors);
      setFeedback({ type: 'error', text: 'Please fix the highlighted fields.' });
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const res = await apiRequest<ContactApiResponse>('/api/contact', {
        method: 'POST',
        body: { name, email, department, subject, message },
      });

      setFeedback({
        type: 'success',
        text: `${res.referenceId}: ${res.message}`,
      });
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (error) {
      if (error instanceof AppError && error.details?.fieldErrors) {
        setErrors(error.details.fieldErrors as ContactErrors);
      }
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to send inquiry.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="border-t-2 border-t-[var(--rp-accent)]">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2 py-3">
        <span className="font-display text-xs font-semibold tracking-[0.06em] text-[var(--rp-text-primary)] uppercase">
          Newsroom &amp; Enterprise Desk
        </span>
        <span className="font-mono text-[10px] tracking-[0.1em] text-[var(--rp-text-muted)] uppercase">
          Direct Editorial Routing
        </span>
      </CardHeader>
      <CardBody>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="contact-name" label="Your Name" required error={errors.name}>
              <Input
                id="contact-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Priya Sharma"
                hasError={Boolean(errors.name)}
              />
            </FormField>

            <FormField id="contact-email" label="Email Address" required error={errors.email}>
              <Input
                id="contact-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="priya@firm.in"
                hasError={Boolean(errors.email)}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="contact-dept" label="Desk / Department" required error={errors.department}>
              <Select
                id="contact-dept"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              >
                <option value="editorial">Editorial &amp; News Tips</option>
                <option value="markets-research">Markets &amp; Industry Research</option>
                <option value="partnerships">Enterprise &amp; Data Partnerships</option>
                <option value="press-corrections">Press &amp; Corrections</option>
              </Select>
            </FormField>

            <FormField id="contact-subject" label="Subject" required error={errors.subject}>
              <Input
                id="contact-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Research report licensing inquiry"
                hasError={Boolean(errors.subject)}
              />
            </FormField>
          </div>

          <FormField id="contact-message" label="Message" required error={errors.message}>
            <Textarea
              id="contact-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share details, sources, or partnership scope…"
              hasError={Boolean(errors.message)}
            />
          </FormField>

          <Button type="submit" variant="primary" size="lg" loading={submitting}>
            {submitting ? 'Submitting Inquiry…' : 'Send Message to Desk'}
          </Button>

          {feedback ? (
            <div
              role="status"
              aria-live="polite"
              className={
                feedback.type === 'success'
                  ? 'rounded-md border border-[var(--rp-positive)]/35 bg-[var(--rp-positive-soft)] px-3.5 py-2.5 font-mono text-xs text-[var(--rp-positive)]'
                  : 'rounded-md border border-[var(--rp-negative)]/35 bg-[var(--rp-negative-soft)] px-3.5 py-2.5 font-mono text-xs text-[var(--rp-negative)]'
              }
            >
              {feedback.text}
            </div>
          ) : null}
        </form>
      </CardBody>
    </Card>
  );
}

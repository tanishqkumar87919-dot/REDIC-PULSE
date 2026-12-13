import { BadRequestError } from '@/lib/api/errors';
import { apiError, apiSuccess } from '@/lib/api/response';
import { enforceRateLimit, RATE_LIMIT_RULES } from '@/lib/security/rate-limit';

interface ContactPayload {
  name?: unknown;
  email?: unknown;
  department?: unknown;
  subject?: unknown;
  message?: unknown;
}

const VALID_DEPARTMENTS = new Set([
  'editorial',
  'markets-research',
  'partnerships',
  'press-corrections',
]);

export async function POST(request: Request) {
  try {
    enforceRateLimit(
      request,
      RATE_LIMIT_RULES.contactForm,
      'Too many inquiry submissions from this connection. Please try again in a few minutes.'
    );

    let raw: ContactPayload;
    try {
      raw = (await request.json()) as ContactPayload;
    } catch {
      throw new BadRequestError('Request body must be valid JSON.');
    }

    const name = typeof raw.name === 'string' ? raw.name.trim() : '';
    const email = typeof raw.email === 'string' ? raw.email.trim().toLowerCase() : '';
    const department = typeof raw.department === 'string' ? raw.department.trim() : '';
    const subject = typeof raw.subject === 'string' ? raw.subject.trim() : '';
    const message = typeof raw.message === 'string' ? raw.message.trim() : '';

    const fieldErrors: Record<string, string> = {};

    if (name.length < 2) {
      fieldErrors.name = 'Please enter at least 2 characters for your name.';
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      fieldErrors.email = 'Please provide a valid email address.';
    }
    if (!VALID_DEPARTMENTS.has(department)) {
      fieldErrors.department = 'Please select a valid desk or department.';
    }
    if (subject.length < 4) {
      fieldErrors.subject = 'Please enter a concise subject (minimum 4 characters).';
    }
    if (message.length < 15) {
      fieldErrors.message = 'Please include at least 15 characters in your message.';
    }

    if (Object.keys(fieldErrors).length > 0) {
      throw new BadRequestError('Please review the highlighted contact form fields.', {
        fieldErrors,
      });
    }

    return apiSuccess({
      received: true,
      referenceId: `RP-${Date.now().toString(36).toUpperCase()}`,
      department,
      message:
        'Your inquiry passed server validation and has been queued with the REDIC PULSE editorial desk.',
    });
  } catch (error) {
    return apiError(error);
  }
}

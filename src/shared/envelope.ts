import { ODH_ENVELOPE_TAG } from './constants';
import type { OdhErrorKind, OdhReply, OdhReplyFail, OdhReplyOk } from './types';

export const ODH_ERROR_KINDS: readonly OdhErrorKind[] = [
  'not-found',
  'not-ready',
  'missing-data',
  'network',
  'handler-error',
  'timeout',
  'protocol-error',
  'unknown',
] as const;

export class OdhRequestError extends Error {
  readonly kind: OdhErrorKind;

  constructor(kind: OdhErrorKind, message: string) {
    super(message);
    this.name = 'OdhRequestError';
    this.kind = ODH_ERROR_KINDS.includes(kind) ? kind : 'unknown';
  }
}

export function odhErrorMessage(errorOrMessage: unknown): string {
  if (typeof errorOrMessage === 'string') return errorOrMessage;
  if (errorOrMessage && typeof (errorOrMessage as { message?: unknown }).message === 'string') {
    return (errorOrMessage as { message: string }).message;
  }
  return '';
}

export function odhError(kind: OdhErrorKind, detail: unknown): OdhRequestError {
  return new OdhRequestError(kind, odhErrorMessage(detail) || kind);
}

export function odhOk<T>(value: T): OdhReplyOk<T> {
  return { [ODH_ENVELOPE_TAG]: true, ok: true, value };
}

export function odhFail(kind: string, errorOrMessage: unknown): OdhReplyFail {
  let finalKind: OdhErrorKind = ODH_ERROR_KINDS.includes(kind as OdhErrorKind)
    ? (kind as OdhErrorKind)
    : 'unknown';
  if (finalKind !== kind) {
    console.warn('Unknown envelope error kind:', kind);
    finalKind = 'unknown';
  }
  return {
    [ODH_ENVELOPE_TAG]: true,
    ok: false,
    error: { kind: finalKind, message: odhErrorMessage(errorOrMessage) },
  };
}

export function odhIsEnvelope(value: unknown): value is OdhReply {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  if (candidate[ODH_ENVELOPE_TAG] !== true) return false;
  if (candidate.ok === true) return true;
  if (candidate.ok === false) {
    const error = candidate.error as Record<string, unknown> | undefined;
    return Boolean(error && typeof error.kind === 'string');
  }
  return false;
}

export function odhUnwrap<T>(envelope: unknown): T {
  if (!odhIsEnvelope(envelope)) {
    throw odhError('protocol-error', `Reply is not an envelope: ${typeof envelope}`);
  }
  if (envelope.ok) return envelope.value as T;
  throw odhError(envelope.error.kind, envelope.error.message);
}

export function odhLog(action: string, detail: unknown, kind?: string): string {
  const message = odhErrorMessage(detail) || kind || 'failed';
  const classification = kind ? ` (${kind})` : '';
  return `${action} ${message}${classification}`;
}

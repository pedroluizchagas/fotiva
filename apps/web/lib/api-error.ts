import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

/**
 * Erro de API tipado. Convertido para resposta JSON padronizada pelo
 * helper `toApiResponse`. Formato definido em
 * docs/spec/07-api-contracts.md.
 */

export type ApiErrorCode =
  | 'VALIDATION_FAILED'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'BUSINESS_RULE'
  | 'RATE_LIMITED'
  | 'INTERNAL';

const STATUS_BY_CODE: Record<ApiErrorCode, number> = {
  VALIDATION_FAILED: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  BUSINESS_RULE: 422,
  RATE_LIMITED: 429,
  INTERNAL: 500,
};

export class ApiError extends Error {
  public readonly code: ApiErrorCode;
  public readonly fields?: Record<string, string>;

  constructor(code: ApiErrorCode, message: string, fields?: Record<string, string>) {
    super(message);
    this.code = code;
    this.fields = fields;
  }

  static validation(error: ZodError): ApiError {
    const fields: Record<string, string> = {};
    for (const issue of error.issues) {
      fields[issue.path.join('.')] = issue.message;
    }
    return new ApiError('VALIDATION_FAILED', 'Dados inválidos.', fields);
  }
}

export function toApiResponse(err: unknown) {
  if (err instanceof ApiError) {
    return NextResponse.json(
      { error: { code: err.code, message: err.message, fields: err.fields } },
      { status: STATUS_BY_CODE[err.code] },
    );
  }
  if (err instanceof ZodError) {
    const apiErr = ApiError.validation(err);
    return NextResponse.json(
      { error: { code: apiErr.code, message: apiErr.message, fields: apiErr.fields } },
      { status: 400 },
    );
  }
  return NextResponse.json(
    { error: { code: 'INTERNAL', message: 'Erro interno.' } },
    { status: 500 },
  );
}

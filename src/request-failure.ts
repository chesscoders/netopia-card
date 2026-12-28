import type { AxiosError } from 'axios';

export type ErrorBody = { message?: string; error?: { code?: string; message?: string } };

/**
 * What went wrong with a request, without the request. The axios error also holds the card
 * number, the security code and the API key, and logging an error prints its cause.
 */
export class RequestFailure extends Error {
  readonly code?: string;
  readonly response?: { status: number; statusText: string; data: ErrorBody };

  constructor({ name, message, code, response }: AxiosError<ErrorBody>) {
    super(message);
    this.name = name;
    this.code = code;

    if (response) {
      const { status, statusText, data } = response;
      this.response = { status, statusText, data };
    }
  }
}

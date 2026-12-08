import type { Request, Response } from 'express';

export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance: string;
}

export class AppProblemError extends Error {
  readonly status: number;
  readonly title: string;
  readonly type: string;

  constructor(status: number, title: string, detail: string, type = 'about:blank') {
    super(detail);
    this.status = status;
    this.title = title;
    this.type = type;
  }
}

export function sendProblem(
  res: Response,
  req: Request,
  status: number,
  title: string,
  detail: string,
  type = 'about:blank'
): void {
  const body: ProblemDetails = {
    type,
    title,
    status,
    detail,
    instance: req.originalUrl,
  };
  res.status(status).type('application/problem+json').json(body);
}

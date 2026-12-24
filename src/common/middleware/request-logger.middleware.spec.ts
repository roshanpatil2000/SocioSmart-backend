import { EventEmitter } from 'node:events';
import type { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { RequestLoggerMiddleware } from './request-logger.middleware.js';

function createMockRes(statusCode: number) {
  const res = new EventEmitter() as Response;
  res.statusCode = statusCode;
  return res;
}

describe('RequestLoggerMiddleware', () => {
  it('logs 2xx responses with info level', () => {
    const middleware = new RequestLoggerMiddleware();
    const logSpy = vi
      .spyOn((middleware as unknown as { logger: { log: () => void } }).logger, 'log')
      .mockImplementation(() => {});
    const next = vi.fn() as unknown as NextFunction;
    const req = { method: 'GET', originalUrl: '/api/auth/me', ip: '127.0.0.1' } as Request;
    const res = createMockRes(200);

    middleware.use(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);

    res.emit('finish');
    expect(logSpy).toHaveBeenCalledTimes(1);
  });

  it('logs 4xx responses as warnings', () => {
    const middleware = new RequestLoggerMiddleware();
    const warnSpy = vi
      .spyOn((middleware as unknown as { logger: { warn: () => void } }).logger, 'warn')
      .mockImplementation(() => {});
    const next = vi.fn() as unknown as NextFunction;
    const req = { method: 'POST', originalUrl: '/api/auth/login', ip: '127.0.0.1' } as Request;
    const res = createMockRes(401);

    middleware.use(req, res, next);
    res.emit('finish');
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it('logs 5xx responses as errors', () => {
    const middleware = new RequestLoggerMiddleware();
    const errorSpy = vi
      .spyOn((middleware as unknown as { logger: { error: () => void } }).logger, 'error')
      .mockImplementation(() => {});
    const next = vi.fn() as unknown as NextFunction;
    const req = { method: 'GET', originalUrl: '/api/health', ip: '127.0.0.1' } as Request;
    const res = createMockRes(500);

    middleware.use(req, res, next);
    res.emit('finish');
    expect(errorSpy).toHaveBeenCalledTimes(1);
  });
});

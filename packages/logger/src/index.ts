import pino, { type Logger } from 'pino';

export interface CreateLoggerOptions {
  serviceName: string;
  level?: string;
}

/**
 * Creates a structured JSON logger with automatic PII & secret redaction.
 */
export function createServiceLogger(options: CreateLoggerOptions): Logger {
  return pino({
    name: options.serviceName,
    level: options.level ?? process.env.LOG_LEVEL ?? 'info',
    redact: {
      paths: [
        'req.headers.authorization',
        'req.headers.cookie',
        '*.password',
        '*.passwordHash',
        '*.token',
        '*.refreshToken',
        '*.razorpayKeySecret',
        '*.msg91AuthKey',
      ],
      censor: '[REDACTED]',
    },
    formatters: {
      level: (label) => ({ level: label }),
    },
    timestamp: pino.stdTimeFunctions.isoTime,
  });
}

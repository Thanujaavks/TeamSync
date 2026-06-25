import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Prisma } from '@prisma/client';

interface ErrorResponse {
  statusCode: number;
  error: string;
  message: string | string[];
  timestamp: string;
  path: string;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const { statusCode, error, message } = this.resolve(exception);

    const body: ErrorResponse = {
      statusCode,
      error,
      message,
      timestamp: new Date().toISOString(),
      path: request.url,
    };

    if (statusCode >= 500) {
      this.logger.error(`${request.method} ${request.url} → ${statusCode}`, exception instanceof Error ? exception.stack : String(exception));
    }

    response.status(statusCode).json(body);
  }

  private resolve(exception: unknown): { statusCode: number; error: string; message: string | string[] } {
    // NestJS HttpException (includes ValidationPipe errors)
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const resp = exceptionResponse as Record<string, unknown>;
        return {
          statusCode: status,
          error: (resp['error'] as string) ?? HttpStatus[status] ?? 'Error',
          message: (resp['message'] as string | string[]) ?? exception.message,
        };
      }

      return {
        statusCode: status,
        error: HttpStatus[status] ?? 'Error',
        message: exception.message,
      };
    }

    // Prisma known request errors
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return this.resolvePrismaError(exception);
    }

    // Fallback: 500 Internal Server Error
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'Internal Server Error',
      message: 'An unexpected error occurred',
    };
  }

  private resolvePrismaError(e: Prisma.PrismaClientKnownRequestError): {
    statusCode: number;
    error: string;
    message: string;
  } {
    switch (e.code) {
      case 'P2002': {
        const fields = (e.meta?.target as string[])?.join(', ') ?? 'field';
        return { statusCode: 409, error: 'Conflict', message: `A record with this ${fields} already exists` };
      }
      case 'P2025':
        return { statusCode: 404, error: 'Not Found', message: 'Record not found' };
      case 'P2003':
        return { statusCode: 400, error: 'Bad Request', message: 'Related record not found' };
      case 'P2014':
        return { statusCode: 400, error: 'Bad Request', message: 'Relation violation — check required fields' };
      default:
        return { statusCode: 500, error: 'Internal Server Error', message: 'Database error' };
    }
  }
}

import { SentryExceptionCaptured } from "@sentry/nestjs";
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  InternalServerErrorException,
  Logger,
} from "@nestjs/common";
import { FastifyRequest, FastifyReply } from "fastify";
import { ConfigService } from "@nestjs/config";

@Catch()
export class GlobalBadRequestFilter implements ExceptionFilter {
  private readonly corsEnv: string;
  private readonly logger = new Logger(GlobalBadRequestFilter.name);

  constructor(private readonly configService: ConfigService) {
    const corsEnvValue = this.configService.get<string>("CORS_ENV")?.trim();

    if (!corsEnvValue) {
      throw new InternalServerErrorException(
        "CORS_ENV is not defined in environment variables",
      );
    }
    this.corsEnv = corsEnvValue;
  }

  @SentryExceptionCaptured()
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<FastifyReply>();
    const request = ctx.getRequest<FastifyRequest>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const rawResponse = exception.getResponse();
      const payload: Record<string, unknown> =
        typeof rawResponse === "string"
          ? { statusCode: status, message: rawResponse }
          : rawResponse && typeof rawResponse === "object"
            ? {
                statusCode: status,
                ...(rawResponse as Record<string, unknown>),
              }
            : { statusCode: status, message: exception.message };

      if (this.corsEnv === "DEV") {
        response.status(status).send({
          ...payload,
          timestamp: new Date().toISOString(),
          path: request.url,
        });
      } else {
        response.status(status).send(payload);
      }
      return;
    }

    const status = 500;
    const errorMessage =
      exception instanceof Error ? exception.message : "Unknown error";
    const stack =
      exception instanceof Error ? exception.stack : "No stack trace available";

    this.logger.error(
      `Unhandled non-HTTP exception on ${request.method} ${request.url}: ${errorMessage}`,
      stack,
    );

    if (this.corsEnv === "DEV") {
      response.status(status).send({
        statusCode: status,
        message: "Internal Server Error",
        error: errorMessage,
        stack,
        timestamp: new Date().toISOString(),
        path: request.url,
      });
    } else {
      response.status(status).send({
        statusCode: status,
        message: "Internal Server Error",
      });
    }
  }
}

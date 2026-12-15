import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  OnModuleDestroy,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { FastifyRequest } from "fastify";
import {
  RATE_LIMIT_KEY,
  RateLimitOptions,
} from "src/decorators/rate-limit.decorator";

interface WindowBucket {
  count: number;
  resetAt: number;
}

@Injectable()
export class RateLimitGuard implements CanActivate, OnModuleDestroy {
  private readonly buckets = new Map<string, WindowBucket>();
  static readonly MAX_BUCKETS = 25_000;

  constructor(private readonly reflector: Reflector) {}

  onModuleDestroy(): void {
    this.buckets.clear();
  }

  private prune(now: number): void {
    for (const [key, bucket] of this.buckets.entries()) {
      if (bucket.resetAt <= now) {
        this.buckets.delete(key);
      }
    }
    if (this.buckets.size >= RateLimitGuard.MAX_BUCKETS) {
      const oldestKey = this.buckets.keys().next().value;
      if (oldestKey) {
        this.buckets.delete(oldestKey);
      }
    }
  }

  canActivate(context: ExecutionContext): boolean {
    const options = this.reflector.getAllAndOverride<
      RateLimitOptions | undefined
    >(RATE_LIMIT_KEY, [context.getHandler(), context.getClass()]);
    if (!options) {
      return true;
    }

    const request = context.switchToHttp().getRequest<FastifyRequest>();
    const ip = request.ip || "unknown";
    const routeKey = `${context.getClass().name}:${context.getHandler().name}:${ip}`;
    const now = Date.now();

    this.prune(now);

    const existing = this.buckets.get(routeKey);
    if (!existing || existing.resetAt <= now) {
      this.buckets.set(routeKey, {
        count: 1,
        resetAt: now + options.windowMs,
      });
      return true;
    }

    if (existing.count >= options.limit) {
      const retryAfterSec = Math.max(
        1,
        Math.ceil((existing.resetAt - now) / 1000),
      );
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message: `Too many requests. Please try again in ${retryAfterSec} seconds.`,
          retryAfterSeconds: retryAfterSec,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    existing.count += 1;
    return true;
  }
}

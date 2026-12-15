import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { FastifyRequest } from "fastify";
import { IS_PUBLIC_KEY } from "src/decorators/public.decorator";
import { ROLES_KEY } from "src/decorators/roles.decorator";
import { AuthService } from "./auth.service";
import { AuthRole, AuthUserPayload } from "./auth.types";

export interface AuthenticatedFastifyRequest extends FastifyRequest {
  user?: AuthUserPayload;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authService: AuthService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedFastifyRequest>();

    const authHeader = request.headers.authorization;
    if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
      const token = authHeader.slice(7).trim();
      const verified = this.authService.verifyAccessToken(token);
      if (verified) {
        request.user = verified;
      }
    }

    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    if (!request.user) {
      throw new UnauthorizedException(
        "Authentication required. Please sign in to continue.",
      );
    }

    const requiredRoles = this.reflector.getAllAndOverride<
      AuthRole[] | undefined
    >(ROLES_KEY, [context.getHandler(), context.getClass()]);
    if (
      requiredRoles &&
      requiredRoles.length > 0 &&
      !requiredRoles.includes(request.user.role)
    ) {
      throw new ForbiddenException(
        "You do not have permission to access this resource.",
      );
    }

    return true;
  }
}

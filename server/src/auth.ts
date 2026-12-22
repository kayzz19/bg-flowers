import { createHash, randomBytes } from "node:crypto";
import {
  BadRequestException,
  Body,
  CanActivate,
  Controller,
  ExecutionContext,
  ForbiddenException,
  Get,
  Header,
  HttpCode,
  HttpException,
  Inject,
  Injectable,
  Post,
  Req,
  Res,
  SetMetadata,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request, Response } from "express";
import { DataSource } from "typeorm";
import { normalizeLogin, validLogin, verifyPassword } from "./password";

export const siteOriginToken = Symbol("site origin");
const publicRoute = Symbol("public route");
export const PublicRoute = () => SetMetadata(publicRoute, true);
const sessionLifetime = 8 * 60 * 60 * 1000;
const secure = process.env.NODE_ENV === "production";
const cookieName = secure ? "__Host-flowers-session" : "flowers-session";
const cookieOptions = {
  httpOnly: true,
  secure,
  sameSite: "lax" as const,
  path: "/",
};
const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);

interface Account {
  id: string;
  login: string;
  role: "ADMIN" | "USER";
}

type SessionRequest = Request & { staff: Account };

export function sessionToken(request: Request) {
  const pair = request.headers.cookie
    ?.split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${cookieName}=`));
  const token = pair?.slice(cookieName.length + 1);
  return token && /^[a-f0-9]{64}$/.test(token) ? token : undefined;
}

function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function credentials(body: unknown) {
  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body) ||
    !("login" in body) ||
    !("password" in body) ||
    Object.keys(body).length !== 2 ||
    typeof body.login !== "string" ||
    typeof body.password !== "string" ||
    body.password.length === 0 ||
    body.password.length > 1024
  )
    throw new BadRequestException("Укажите логин и пароль.");

  const login = normalizeLogin(body.login);
  if (!validLogin(login))
    throw new BadRequestException("Проверьте формат логина.");
  return { login, password: body.password };
}

@Injectable()
export class AuthService {
  constructor(private readonly database: DataSource) {}

  async login(body: unknown, source: string, previousToken?: string) {
    const { login, password } = credentials(body);
    await this.database.query(
      "DELETE FROM staff_login_attempts WHERE expires_at <= now()",
    );
    const [attempt] = await this.database.query<{ attempts: number }[]>(
      `
      INSERT INTO staff_login_attempts AS bucket (source, attempts, expires_at)
      VALUES ($1, 1, now() + interval '1 minute')
      ON CONFLICT (source) DO UPDATE SET attempts = bucket.attempts + 1
      WHERE bucket.attempts < 8
      RETURNING attempts
    `,
      [source],
    );
    if (!attempt)
      throw new HttpException(
        "Слишком много попыток. Повторите через минуту.",
        429,
      );
    const [account] = await this.database.query<
      (Account & { password_hash: string })[]
    >(
      "SELECT id, login, role, password_hash FROM staff_accounts WHERE login = $1",
      [login],
    );
    if (!(await verifyPassword(password, account?.password_hash)) || !account) {
      throw new UnauthorizedException("Неверный логин или пароль.");
    }
    if (account.role !== "ADMIN")
      throw new ForbiddenException("Требуется роль администратора.");

    const token = randomBytes(32).toString("hex");
    await this.database.transaction(async (manager) => {
      await manager.query(
        "DELETE FROM staff_sessions WHERE expires_at <= now()",
      );
      if (previousToken) await this.revoke(previousToken, manager);
      await manager.query(
        "INSERT INTO staff_sessions (token_hash, account_id, expires_at) VALUES ($1, $2, now() + $3 * interval '1 millisecond')",
        [tokenHash(token), account.id, sessionLifetime],
      );
    });
    return {
      token,
      account: { id: account.id, login: account.login, role: account.role },
    };
  }

  async lookup(token?: string) {
    if (!token) return undefined;
    const [account] = await this.database.query<Account[]>(
      `
      SELECT a.id, a.login, a.role FROM staff_sessions s
      JOIN staff_accounts a ON a.id = s.account_id
      WHERE s.token_hash = $1 AND s.expires_at > now()
    `,
      [tokenHash(token)],
    );
    return account;
  }

  async revoke(token: string, database = this.database.manager) {
    await database.query("DELETE FROM staff_sessions WHERE token_hash = $1", [
      tokenHash(token),
    ]);
  }
}

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
    @Inject(siteOriginToken) private readonly siteOrigin: string,
  ) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<SessionRequest>();
    if (
      !safeMethods.has(request.method) &&
      (request.get("origin") !== this.siteOrigin ||
        request.get("x-flowers-request") !== "1")
    ) {
      throw new ForbiddenException("Запрос отклонён.");
    }
    if (
      this.reflector.getAllAndOverride<boolean>(publicRoute, [
        context.getHandler(),
        context.getClass(),
      ])
    ) {
      return true;
    }
    const account = await this.auth.lookup(sessionToken(request));
    if (!account)
      throw new UnauthorizedException("Войдите в административную панель.");
    if (account.role !== "ADMIN")
      throw new ForbiddenException("Требуется роль администратора.");
    request.staff = account;
    return true;
  }
}

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("login")
  @PublicRoute()
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  async login(
    @Body() body: unknown,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { token, account } = await this.auth.login(
      body,
      request.ip ?? "0.0.0.0",
      sessionToken(request),
    );
    response.cookie(cookieName, token, {
      ...cookieOptions,
      maxAge: sessionLifetime,
    });
    return account;
  }

  @Get("me")
  @Header("Cache-Control", "no-store")
  me(@Req() request: SessionRequest) {
    return request.staff;
  }

  @Post("logout")
  @HttpCode(204)
  @Header("Cache-Control", "no-store")
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const token = sessionToken(request);
    if (token) await this.auth.revoke(token);
    response.clearCookie(cookieName, cookieOptions);
  }
}

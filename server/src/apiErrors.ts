import {
  Catch,
  HttpException,
  type ArgumentsHost,
  type ExceptionFilter,
} from "@nestjs/common";
import type { Response } from "express";

@Catch()
export class ApiErrors implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    if (response.headersSent) return;
    if (error instanceof HttpException) {
      response.status(error.getStatus()).json({
        statusCode: error.getStatus(),
        message: error.message,
      });
      return;
    }
    console.error(
      "Internal API error",
      error instanceof Error ? error.name : "UnknownError",
    );
    response
      .status(500)
      .json({ statusCode: 500, message: "Внутренняя ошибка сервера." });
  }
}

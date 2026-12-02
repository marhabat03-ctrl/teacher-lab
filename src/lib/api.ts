import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthError } from "@/lib/auth/guards";
import { firstError } from "@/lib/validations";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** Wraps a route handler with consistent error handling. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof AuthError) return jsonError(err.message, err.status);
      if (err instanceof ZodError) return jsonError(firstError(err), 422);
      if (err instanceof SyntaxError) return jsonError("Сұраныс форматы қате.", 400);
      console.error("[api]", err);
      return jsonError("Сервер қатесі. Кейінірек қайталап көріңіз.", 500);
    }
  };
}

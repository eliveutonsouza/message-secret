import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Função para detectar o domínio automaticamente
function detectDomain(request: NextRequest): string {
  const host = request.headers.get("host");
  const protocol = request.headers.get("x-forwarded-proto") || "https";

  if (host) {
    return `${protocol}://${host}`;
  }

  // Fallback para variáveis de ambiente
  if (process.env.NEXTAUTH_URL) {
    return process.env.NEXTAUTH_URL;
  }

  if (process.env.NODE_ENV === "production") {
    // Detectar plataforma de deploy
    if (process.env.VERCEL_URL) {
      return `https://${process.env.VERCEL_URL}`;
    }
    if (process.env.URL) {
      return process.env.URL;
    }
    if (process.env.RAILWAY_STATIC_URL) {
      return process.env.RAILWAY_STATIC_URL;
    }
    if (process.env.RENDER_EXTERNAL_URL) {
      return process.env.RENDER_EXTERNAL_URL;
    }
    if (process.env.HEROKU_APP_NAME) {
      return `https://${process.env.HEROKU_APP_NAME}.herokuapp.com`;
    }
  }

  return "http://localhost:3000";
}

export async function middleware(request: NextRequest) {
  // Detectar domínio automaticamente
  const domain = detectDomain(request);

  // Adicionar headers úteis para detecção de domínio
  const response = NextResponse.next();
  response.headers.set("x-app-domain", domain);
  response.headers.set(
    "x-app-environment",
    process.env.NODE_ENV || "development"
  );

  // Adicionar headers de segurança
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "origin-when-cross-origin");

  // Adicionar CSP básico
  response.headers.set(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline' https://js.stripe.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https://api.stripe.com https://api.resend.com; frame-src https://js.stripe.com;"
  );

  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};

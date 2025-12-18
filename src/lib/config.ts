// Tipo para headers que podem ter o método get
type HeadersLike = {
  get(name: string): string | null;
};

// Configurações centralizadas da aplicação
export const config = {
  // URLs baseadas no ambiente
  baseUrl: getBaseUrl(),

  // Configurações de autenticação
  auth: {
    providers: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      },
      resend: {
        apiKey: process.env.RESEND_API_KEY!,
        fromEmail: process.env.RESEND_FROM_EMAIL!,
      },
    },
  },

  // Configurações de pagamento
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY!,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET!,
    priceId: process.env.STRIPE_PRICE_ID!,
    publicKey: process.env.NEXT_PUBLIC_STRIPE_PUB_KEY!,
    subscriptionPriceId: process.env.STRIPE_SUBSCRIPTION_PRICE_ID,
  },

  // Configurações de banco de dados
  database: {
    url: process.env.DATABASE_URL!,
    directUrl: process.env.DIRECT_URL!,
  },

  // Configurações de segurança
  security: {
    nextAuthSecret: process.env.NEXTAUTH_SECRET!,
    nodeEnv: process.env.NODE_ENV || "development",
  },
} as const;

// Função para obter a URL base baseada no ambiente
function getBaseUrl(): string {
  // Se NEXTAUTH_URL está definida, usa ela (prioridade máxima)
  if (process.env.NEXTAUTH_URL) {
    return process.env.NEXTAUTH_URL;
  }

  // Se está em produção, detecta automaticamente o domínio
  if (process.env.NODE_ENV === "production") {
    // Tenta detectar o domínio automaticamente
    const detectedUrl = detectProductionUrl();
    if (detectedUrl) {
      return detectedUrl;
    }

    // Fallback para Vercel se não conseguir detectar
    return "https://message-secret.vercel.app";
  }

  // URL de desenvolvimento
  return "http://localhost:3000";
}

// Função para detectar automaticamente a URL de produção
function detectProductionUrl(): string | null {
  // Verifica se estamos em um ambiente de produção conhecido
  if (typeof window !== "undefined") {
    // No lado do cliente, usa a URL atual
    return window.location.origin;
  }

  // No lado do servidor, tenta detectar através de headers
  if (typeof process !== "undefined" && process.env) {
    // Vercel
    if (process.env.VERCEL_URL) {
      return `https://${process.env.VERCEL_URL}`;
    }

    // Netlify
    if (process.env.URL) {
      return process.env.URL;
    }

    // Railway
    if (process.env.RAILWAY_STATIC_URL) {
      return process.env.RAILWAY_STATIC_URL;
    }

    // Render
    if (process.env.RENDER_EXTERNAL_URL) {
      return process.env.RENDER_EXTERNAL_URL;
    }

    // Heroku
    if (process.env.HEROKU_APP_NAME) {
      return `https://${process.env.HEROKU_APP_NAME}.herokuapp.com`;
    }
  }

  return null;
}

// Função para obter a URL base dinamicamente (para uso em server actions)
export function getDynamicBaseUrl(headers?: HeadersLike): string {
  // Se NEXTAUTH_URL está definida, usa ela
  if (process.env.NEXTAUTH_URL) {
    return process.env.NEXTAUTH_URL;
  }

  // Se está em produção, tenta detectar dinamicamente
  if (process.env.NODE_ENV === "production") {
    // Tenta detectar através de headers HTTP
    if (headers) {
      const host = headers.get("host");
      const protocol = headers.get("x-forwarded-proto") || "https";

      if (host) {
        return `${protocol}://${host}`;
      }
    }

    // Fallback para detecção automática
    const detectedUrl = detectProductionUrl();
    if (detectedUrl) {
      return detectedUrl;
    }

    // Último fallback
    return "https://message-secret.vercel.app";
  }

  return "http://localhost:3000";
}

// Exportar a função para uso em outros arquivos
export { getBaseUrl };

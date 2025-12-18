# 🚀 Configurações de Produção

Este documento descreve as configurações necessárias para deploy em produção.

## 🌐 Detecção Automática de Domínio

A aplicação agora detecta **automaticamente** o domínio de produção, sem necessidade de configuração manual!

### 🔍 Como Funciona

A aplicação usa múltiplas estratégias para detectar o domínio:

1. **Headers HTTP** - Detecta através de `host` e `x-forwarded-proto`
2. **Variáveis de Ambiente** - Usa `NEXTAUTH_URL` se definida
3. **Plataformas de Deploy** - Detecta automaticamente:
   - **Vercel**: `VERCEL_URL`
   - **Netlify**: `URL`
   - **Railway**: `RAILWAY_STATIC_URL`
   - **Render**: `RENDER_EXTERNAL_URL`
   - **Heroku**: `HEROKU_APP_NAME`

### 🎯 Prioridade de Detecção

```typescript
// 1. NEXTAUTH_URL (prioridade máxima)
if (process.env.NEXTAUTH_URL) {
  return process.env.NEXTAUTH_URL;
}

// 2. Headers HTTP (detecção dinâmica)
const host = headers.get("host");
const protocol = headers.get("x-forwarded-proto") || "https";
return `${protocol}://${host}`;

// 3. Variáveis de plataforma
if (process.env.VERCEL_URL) {
  return `https://${process.env.VERCEL_URL}`;
}

// 4. Fallback
return "https://message-secret.vercel.app";
```

## 🔐 Proteção de Rotas

A autenticação foi implementada usando **Server Components** em vez de middleware, pois o Auth.js não funciona no Edge Runtime.

### Componentes de Proteção

- `AuthGuard` - Protege rotas que precisam de autenticação
- `RedirectIfAuthenticated` - Redireciona usuários já autenticados

### Exemplo de Uso

```tsx
// Página protegida
export default function DashboardPage() {
  return (
    <AuthGuard>
      <DashboardContent />
    </AuthGuard>
  );
}

// Página de login (redireciona se já autenticado)
export default function LoginPage() {
  return (
    <RedirectIfAuthenticated>
      <LoginContent />
    </RedirectIfAuthenticated>
  );
}
```

## 🔧 Variáveis de Ambiente

### Obrigatórias para Produção

```bash
# Autenticação
NEXTAUTH_SECRET=seu_secret_aqui

# Banco de Dados
DATABASE_URL=sua_url_do_banco
DIRECT_URL=sua_url_direta_do_banco

# Google OAuth
GOOGLE_CLIENT_ID=seu_client_id
GOOGLE_CLIENT_SECRET=seu_client_secret

# Email (Resend)
RESEND_API_KEY=sua_api_key
RESEND_FROM_EMAIL=noreply@seudominio.com

# Stripe
STRIPE_SECRET_KEY=sua_stripe_secret_key
STRIPE_WEBHOOK_SECRET=sua_webhook_secret
STRIPE_PRICE_ID=seu_price_id
NEXT_PUBLIC_STRIPE_PUB_KEY=sua_stripe_public_key
```

### Opcionais

```bash
# NEXTAUTH_URL (opcional - detecta automaticamente)
NEXTAUTH_URL=https://seu-dominio.com

# Stripe Subscription (se usar)
STRIPE_SUBSCRIPTION_PRICE_ID=seu_subscription_price_id

# Google Site Verification
GOOGLE_SITE_VERIFICATION=seu_verification_code
```

## 🎯 Configuração Automática

A aplicação agora é **100% automática**:

- ✅ **Detecta domínio automaticamente**
- ✅ **Funciona em qualquer plataforma**
- ✅ **Não precisa de configuração manual**
- ✅ **Fallbacks seguros**
- ✅ **Proteção de rotas via Server Components**

### Arquivos de Configuração

- `src/lib/config.ts` - Configurações centralizadas
- `src/middleware.ts` - Detecção de domínio e headers de segurança
- `src/components/auth-guard.tsx` - Proteção de rotas
- `src/lib/actions/auth.ts` - Server actions com detecção dinâmica
- `src/lib/hooks/use-domain.ts` - Hook para cliente
- `src/app/layout.tsx` - Metadata dinâmica

## 🚀 Deploy em Qualquer Plataforma

### Vercel (Recomendado)

```bash
# Apenas conecte o repositório
# A aplicação detecta automaticamente o domínio
```

### Netlify

```bash
# Deploy automático
# Domínio detectado via variável URL
```

### Railway

```bash
# Deploy via Git
# Domínio detectado via RAILWAY_STATIC_URL
```

### Render

```bash
# Deploy automático
# Domínio detectado via RENDER_EXTERNAL_URL
```

### Heroku

```bash
# Deploy via Git
# Domínio detectado via HEROKU_APP_NAME
```

## 🔍 Verificação

Após o deploy, verifique se:

- ✅ Magic links funcionam corretamente
- ✅ Emails são enviados com URLs corretas
- ✅ OAuth do Google redireciona corretamente
- ✅ Metadata da aplicação está correta
- ✅ Webhooks do Stripe funcionam
- ✅ Rotas protegidas funcionam corretamente

### Headers de Debug

A aplicação adiciona headers úteis para debug:

```bash
x-app-domain: https://seu-dominio.vercel.app
x-app-environment: production
```

## 🛠️ Troubleshooting

### URLs incorretas em emails

- Verifique se `NEXTAUTH_URL` está configurada (opcional)
- Confirme se `NODE_ENV=production`

### Redirecionamentos quebrados

- Verifique as configurações do Google OAuth
- Confirme as URLs de callback no Google Console

### Webhooks não funcionam

- Verifique se `STRIPE_WEBHOOK_SECRET` está correto
- Confirme se a URL do webhook está correta no Stripe

### Problemas de autenticação

- Verifique se `NEXTAUTH_SECRET` está configurado
- Confirme se as variáveis do Google OAuth estão corretas

## 🎉 Benefícios da Detecção Automática

1. **Zero Configuração** - Funciona automaticamente
2. **Multiplataforma** - Suporte a todas as plataformas
3. **Flexível** - Aceita configuração manual se necessário
4. **Seguro** - Fallbacks em caso de falha
5. **Manutenível** - Código centralizado e limpo
6. **Compatível** - Funciona com Edge Runtime

import stripe from "@/lib/stripe";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { testeId, assinatura } = await req.json();

  try {
    let priceId = assinatura
      ? process.env.STRIPE_SUBSCRIPTION_PRICE_ID
      : process.env.STRIPE_PRICE_ID;

    // Se não há price ID configurado, criar um produto de teste
    if (!priceId) {
      console.log("Criando produto de teste no Stripe...");

      // Criar produto
      const product = await stripe.products.create({
        name: "Carta Cósmica",
        description:
          "Crie uma carta temporal que será liberada na data escolhida",
        images: ["https://message-secret.vercel.app/logo.svg"],
      });

      // Criar price
      const price = await stripe.prices.create({
        product: product.id,
        unit_amount: 1990, // R$ 19,90
        currency: "brl",
        recurring: assinatura ? { interval: "month" } : undefined,
      });

      priceId = price.id;
      console.log(`Price ID criado: ${priceId}`);
    }

    const session = await stripe.checkout.sessions.create({
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: assinatura ? "subscription" : "payment",
      payment_method_types: assinatura ? ["card"] : ["card", "boleto"],
      success_url: `${req.headers.get("origin")}/dashboard/preview-letter/${testeId}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${req.headers.get("origin")}/dashboard`,
      metadata: {
        testeId,
      },
    });

    return NextResponse.json({ sessionId: session.id });
  } catch (err) {
    console.error("Erro ao criar sessão do Stripe:", err);

    // Retornar erro mais específico
    if (err instanceof Error) {
      return NextResponse.json(
        { error: `Erro do Stripe: ${err.message}` },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}

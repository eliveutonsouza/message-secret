import stripe from "@/lib/stripe";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { PaymentService } from "@/lib/services/payment-service";
import type Stripe from "stripe";

const secret = process.env.STRIPE_WEBHOOK_SECRET;

async function activateLetter(session: Stripe.Checkout.Session) {
  const testeId = session.metadata?.testeId;
  if (!testeId) {
    console.error("testeId não encontrado no metadata:", session.id);
    return;
  }

  const activated = await PaymentService.activatePaidLetter(
    testeId,
    session.id
  );
  console.log(
    activated ? "Carta ativada:" : "Carta já ativa ou inexistente:",
    testeId
  );
}

export async function POST(req: Request) {
  let event: Stripe.Event;

  try {
    const body = await req.text();
    const headersList = await headers();
    const signature = headersList.get("stripe-signature");

    if (!secret || !signature) {
      throw new Error("Missing secret or signature");
    }

    event = stripe.webhooks.constructEvent(body, signature, secret);
  } catch (error) {
    console.error("Assinatura do webhook recusada:", error);
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  try {
    console.log("Webhook recebido:", event.type);

    switch (event.type) {
      case "checkout.session.completed":
        if (event.data.object.payment_status === "paid") {
          // pagagamento por cartão com sucesso
          await activateLetter(event.data.object);
        }

        if (
          event.data.object.payment_status === "unpaid" &&
          event.data.object.payment_intent
        ) {
          // Pagamento por boleto
          const paymentIntent = await stripe.paymentIntents.retrieve(
            event.data.object.payment_intent.toString()
          );

          const hostedVoucherUrl =
            paymentIntent.next_action?.boleto_display_details
              ?.hosted_voucher_url;

          if (hostedVoucherUrl) {
            // O cliente gerou um boleto, manda um email pra ele
            console.log("boleto gerado:", event.data.object.id);
          }
        }
        break;

      case "checkout.session.expired":
        if (event.data.object.payment_status === "unpaid") {
          // O cliente saiu do checkout e expirou :(
          const testeId = event.data.object.metadata?.testeId;
          console.log("checkout expirado", testeId);
        }
        break;

      case "checkout.session.async_payment_succeeded":
        if (event.data.object.payment_status === "paid") {
          // O cliente pagou o boleto e o pagamento foi confirmado
          await activateLetter(event.data.object);
        }
        break;

      case "checkout.session.async_payment_failed":
        if (event.data.object.payment_status === "unpaid") {
          // O cliente não pagou o boleto e ele venceu :(
          const testeId = event.data.object.metadata?.testeId;
          console.log("pagamento boleto falhou", testeId);
        }
        break;

      case "customer.subscription.deleted":
        // O cliente cancelou o plano :(
        break;
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    // O erro 500 faz o Stripe reenviar a notificação
    console.error("Erro ao processar webhook do Stripe:", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

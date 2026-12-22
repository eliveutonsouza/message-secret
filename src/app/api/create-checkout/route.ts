import { auth } from "@/auth";
import { getDynamicBaseUrl } from "@/lib/config";
import { LetterService } from "@/lib/services/letter-service";
import stripe from "@/lib/stripe";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const createCheckoutSchema = z.object({
  testeId: z.string().min(1),
});

const LETTER_PRICE_IN_CENTS = 1990; // R$ 19,90

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const body = createCheckoutSchema.safeParse(
      await req.json().catch(() => null)
    );
    if (!body.success) {
      return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
    }

    const { testeId } = body.data;
    const letter = await LetterService.getLetterById(testeId);
    if (!letter || letter.userId !== session.user.id) {
      return NextResponse.json(
        { error: "Carta não encontrada" },
        { status: 404 }
      );
    }
    if (letter.paymentStatus === "PAID") {
      return NextResponse.json(
        { error: "Esta carta já foi paga" },
        { status: 409 }
      );
    }

    const priceId = process.env.STRIPE_PRICE_ID;
    const baseUrl = getDynamicBaseUrl(req.headers);

    const checkoutSession = await stripe.checkout.sessions.create({
      line_items: [
        priceId
          ? { price: priceId, quantity: 1 }
          : {
              price_data: {
                currency: "brl",
                unit_amount: LETTER_PRICE_IN_CENTS,
                product_data: { name: "Carta Cósmica" },
              },
              quantity: 1,
            },
      ],
      mode: "payment",
      payment_method_types: ["card", "boleto"],
      success_url: `${baseUrl}/dashboard/preview-letter/${testeId}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/dashboard`,
      metadata: {
        testeId,
      },
    });

    return NextResponse.json({ sessionId: checkoutSession.id });
  } catch (error) {
    console.error("Erro ao criar sessão do Stripe:", error);
    return NextResponse.json(
      { error: "Erro ao iniciar o pagamento. Tente novamente." },
      { status: 500 }
    );
  }
}

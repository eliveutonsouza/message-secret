import "server-only";
import { prisma } from "@/lib/prisma";
import { PaymentStatus } from "@prisma/client";

export class PaymentService {
  // Ativa a carta depois do pagamento confirmado. Chamar apenas a partir de um
  // webhook com assinatura verificada, nunca de uma server action.
  // Repetir a mesma notificação não muda nada.
  static async activatePaidLetter(letterId: string, paymentId: string) {
    const { count } = await prisma.letter.updateMany({
      where: { id: letterId, paymentStatus: { not: PaymentStatus.PAID } },
      data: { paymentStatus: PaymentStatus.PAID, status: "ACTIVE", paymentId },
    });

    return count > 0;
  }
}

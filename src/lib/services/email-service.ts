// Só para uso interno do servidor. Não marcar com "use server": toda função
// exportada viraria um endpoint público de envio de email.
import "server-only";

import { Resend } from "resend";
import { render } from "@react-email/render";
import {
  magicLinkEmailSchema,
  letterNotificationEmailSchema,
  welcomeEmailSchema,
  type ContactFormInput,
  type LetterNotificationEmailInput,
  type MagicLinkEmailInput,
  type WelcomeEmailInput,
} from "@/lib/schemas";

// Email Templates
import { MagicLinkEmail } from "../../../emails/magic-link";
import { LetterNotificationEmail } from "../../../emails/letter-notification";
import { WelcomeEmail } from "../../../emails/welcome";
import { PaymentConfirmationEmail } from "../../../emails/payment-confirmation";
import { ContactFormEmail } from "../../../emails/contact-form";

// Criado só na hora do envio: sem a chave, falha o email e não o build inteiro
function getResend() {
  return new Resend(process.env.RESEND_API_KEY);
}

export async function sendMagicLinkEmail(data: MagicLinkEmailInput) {
  try {
    const validatedData = magicLinkEmailSchema.parse(data);

    const emailHtml = await render(
      MagicLinkEmail({
        url: validatedData.url,
        host: validatedData.host,
      })
    );

    const result = await getResend().emails.send({
      from: "Cartas Cósmicas <noreply@carmanage.tech>",
      to: validatedData.email,
      subject: "🌟 Seu link mágico chegou!",
      html: emailHtml,
    });

    return { success: true, id: result.data?.id };
  } catch (error) {
    console.error("Erro ao enviar magic link:", error);
    return { error: "Erro ao enviar email" };
  }
}

export async function sendLetterNotificationEmail(
  data: LetterNotificationEmailInput
) {
  try {
    const validatedData = letterNotificationEmailSchema.parse(data);

    const emailHtml = await render(
      LetterNotificationEmail({
        letterTitle: validatedData.letterTitle,
        letterUrl: validatedData.letterUrl,
        senderName: validatedData.senderName,
        releaseDate: validatedData.releaseDate,
      })
    );

    const result = await getResend().emails.send({
      from: "Cartas Cósmicas <noreply@carmanage.tech>",
      to: validatedData.recipientEmail,
      subject: `💌 Uma carta cósmica chegou para você!`,
      html: emailHtml,
    });

    return { success: true, id: result.data?.id };
  } catch (error) {
    console.error("Erro ao enviar notificação de carta:", error);
    return { error: "Erro ao enviar email" };
  }
}

export async function sendWelcomeEmail(data: WelcomeEmailInput) {
  try {
    const validatedData = welcomeEmailSchema.parse(data);

    const emailHtml = await render(
      WelcomeEmail({
        name: validatedData.name,
      })
    );

    const result = await getResend().emails.send({
      from: "Cartas Cósmicas <welcome@carmanage.tech>",
      to: validatedData.email,
      subject: "🚀 Bem-vindo à jornada cósmica!",
      html: emailHtml,
    });

    return { success: true, id: result.data?.id };
  } catch (error) {
    console.error("Erro ao enviar email de boas-vindas:", error);
    return { error: "Erro ao enviar email" };
  }
}

export async function sendPaymentConfirmationEmail(data: {
  email: string;
  letterTitle?: string;
  amount: number;
  paymentId: string;
  letterUrl: string;
}) {
  try {
    const emailHtml = await render(
      PaymentConfirmationEmail({
        letterTitle: data.letterTitle,
        amount: data.amount,
        paymentId: data.paymentId,
        letterUrl: data.letterUrl,
      })
    );

    const result = await getResend().emails.send({
      from: "Cartas Cósmicas <payments@carmanage.tech>",
      to: data.email,
      subject: "✅ Pagamento confirmado - Sua carta está ativa!",
      html: emailHtml,
    });

    return { success: true, id: result.data?.id };
  } catch (error) {
    console.error("Erro ao enviar confirmação de pagamento:", error);
    return { error: "Erro ao enviar email" };
  }
}

export async function sendContactFormEmail(data: ContactFormInput) {
  try {
    const emailHtml = await render(
      ContactFormEmail({
        name: data.name,
        email: data.email,
        subject: data.subject,
        message: data.message,
      })
    );

    const result = await getResend().emails.send({
      from: "Cartas Cósmicas <contact@carmanage.tech>",
      to: "suporte@carmanage.tech",
      subject: `📧 Novo contato: ${data.subject}`,
      html: emailHtml,
      replyTo: data.email,
    });

    return { success: true, id: result.data?.id };
  } catch (error) {
    console.error("Erro ao enviar formulário de contato:", error);
    return { error: "Erro ao enviar email" };
  }
}

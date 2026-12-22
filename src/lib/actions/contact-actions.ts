"use server";

import { contactFormSchema, type ContactFormInput } from "@/lib/schemas";
import { sendContactFormEmail } from "@/lib/services/email-service";

export async function sendContactFormAction(data: ContactFormInput) {
  const validatedData = contactFormSchema.safeParse(data);
  if (!validatedData.success) {
    return { error: "Dados inválidos" };
  }

  return await sendContactFormEmail(validatedData.data);
}

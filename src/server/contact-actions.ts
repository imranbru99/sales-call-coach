"use server";

import { prisma } from "@/lib/prisma";
import { CONTACT_TOPICS } from "@/lib/constants";
import { oneOf, parseEmail, requireText, text } from "@/lib/validators";
import { go } from "@/lib/redirects";
import { writeAudit } from "@/lib/audit";

export async function sendContact(formData: FormData) {
  if (text(formData.get("website"))) go("/contact", "notice", "Message received. We will reply from the desk.");
  const name = requireText(text(formData.get("name")), "Name", 2, 80);
  const email = parseEmail(text(formData.get("email")));
  const company = text(formData.get("company"));
  const topic = oneOf(text(formData.get("topic")) || "product", CONTACT_TOPICS, "topic");
  const message = requireText(text(formData.get("message")), "Message", 10, 4000);
  if (!name.ok) go("/contact", "error", name.error);
  if (!email.ok) go("/contact", "error", email.error);
  if (company.length > 120) go("/contact", "error", "Company must be 120 characters or fewer.");
  if (!topic.ok) go("/contact", "error", topic.error);
  if (!message.ok) go("/contact", "error", message.error);

  const row = await prisma.contactMessage.create({
    data: {
      name: name.value,
      email: email.value,
      company,
      topic: topic.value,
      message: message.value,
    },
  });
  await writeAudit({ action: "contact.create", entityType: "ContactMessage", entityId: row.id });
  go("/contact", "notice", "Message received. A person on the desk will read it.");
}

"use server";

import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { hasPerm, requireUser } from "@/lib/session";
import { CONTACT_STATUSES } from "@/lib/constants";
import { checked, oneOf, parseMoney, requireText, slugify, text } from "@/lib/validators";
import { go } from "@/lib/redirects";
import { writeAudit } from "@/lib/audit";
import { actionError } from "@/lib/errors";

const MIME_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

export async function createBlog(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "blog.write")) go("/admin/blog", "error", "You cannot edit the journal.");
  const title = requireText(text(formData.get("title")), "Title", 2, 140);
  const excerpt = requireText(text(formData.get("excerpt")), "Excerpt", 2, 240);
  const content = requireText(text(formData.get("content")), "Content", 2, 20000);
  if (!title.ok) go("/admin/blog/new", "error", title.error);
  if (!excerpt.ok) go("/admin/blog/new", "error", excerpt.error);
  if (!content.ok) go("/admin/blog/new", "error", content.error);
  const slugInput = text(formData.get("slug"));
  const slug = slugify(slugInput || title.value);
  const published = checked(formData.get("published"));
  try {
    const post = await prisma.blogPost.create({
      data: {
        title: title.value,
        excerpt: excerpt.value,
        content: content.value,
        slug,
        published,
        publishedAt: published ? new Date() : null,
        authorId: user.id,
      },
    });
    await writeAudit({ userId: user.id, action: "blog.create", entityType: "BlogPost", entityId: post.id });
  } catch (error) {
    go("/admin/blog/new", "error", actionError(error, "Could not publish that post."));
  }
  go("/admin/blog", "notice", "Post saved.");
}

export async function updateBlog(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "blog.write")) go("/admin/blog", "error", "You cannot edit the journal.");
  const id = text(formData.get("id"));
  const back = `/admin/blog/${id}`;
  const existing = await prisma.blogPost.findUnique({ where: { id } });
  if (!existing) go("/admin/blog", "error", "That post was not found.");
  const title = requireText(text(formData.get("title")), "Title", 2, 140);
  const excerpt = requireText(text(formData.get("excerpt")), "Excerpt", 2, 240);
  const content = requireText(text(formData.get("content")), "Content", 2, 20000);
  if (!title.ok) go(back, "error", title.error);
  if (!excerpt.ok) go(back, "error", excerpt.error);
  if (!content.ok) go(back, "error", content.error);
  const slug = slugify(text(formData.get("slug")) || title.value);
  const published = checked(formData.get("published"));
  try {
    await prisma.blogPost.update({
      where: { id },
      data: {
        title: title.value,
        excerpt: excerpt.value,
        content: content.value,
        slug,
        published,
        publishedAt: published ? existing.publishedAt || new Date() : null,
      },
    });
    await writeAudit({ userId: user.id, action: "blog.update", entityType: "BlogPost", entityId: id });
  } catch (error) {
    go(back, "error", actionError(error, "Could not update that post."));
  }
  go("/admin/blog", "notice", "Post updated.");
}

export async function deleteBlog(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "blog.write")) go("/admin/blog", "error", "You cannot edit the journal.");
  const id = text(formData.get("id"));
  await prisma.blogPost.delete({ where: { id } });
  await writeAudit({ userId: user.id, action: "blog.delete", entityType: "BlogPost", entityId: id });
  go("/admin/blog", "notice", "Post deleted.");
}

export async function saveTestimonial(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "testimonials.write")) go("/admin/testimonials", "error", "You cannot edit testimonials.");
  const id = text(formData.get("id"));
  const quote = requireText(text(formData.get("quote")), "Quote", 8, 400);
  const author = requireText(text(formData.get("author")), "Author", 2, 80);
  const role = requireText(text(formData.get("role")), "Role", 2, 80);
  const company = requireText(text(formData.get("company")), "Company", 2, 80);
  if (!quote.ok) go("/admin/testimonials", "error", quote.error);
  if (!author.ok) go("/admin/testimonials", "error", author.error);
  if (!role.ok) go("/admin/testimonials", "error", role.error);
  if (!company.ok) go("/admin/testimonials", "error", company.error);
  const published = checked(formData.get("published"));
  const data = { quote: quote.value, author: author.value, role: role.value, company: company.value, published };
  const row = id
    ? await prisma.testimonial.update({ where: { id }, data })
    : await prisma.testimonial.create({ data });
  await writeAudit({ userId: user.id, action: "testimonial.save", entityType: "Testimonial", entityId: row.id });
  go("/admin/testimonials", "notice", "Testimonial saved.");
}

export async function deleteTestimonial(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "testimonials.write")) go("/admin/testimonials", "error", "You cannot edit testimonials.");
  const id = text(formData.get("id"));
  await prisma.testimonial.delete({ where: { id } });
  await writeAudit({ userId: user.id, action: "testimonial.delete", entityType: "Testimonial", entityId: id });
  go("/admin/testimonials", "notice", "Testimonial deleted.");
}

export async function savePlan(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "pricing.write")) go("/admin/pricing", "error", "You cannot edit pricing.");
  const id = text(formData.get("id"));
  const name = requireText(text(formData.get("name")), "Name", 2, 60);
  const description = requireText(text(formData.get("description")), "Description", 2, 240);
  const price = parseMoney(text(formData.get("price")));
  const interval = text(formData.get("interval")) || "month";
  if (!name.ok) go("/admin/pricing", "error", name.error);
  if (!description.ok) go("/admin/pricing", "error", description.error);
  if (!price.ok) go("/admin/pricing", "error", price.error);
  if (interval !== "month" && interval !== "year") go("/admin/pricing", "error", "Interval must be month or year.");
  const features = text(formData.get("features"))
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 12);
  if (features.length === 0) go("/admin/pricing", "error", "Add at least one feature, one per line.");
  const sortOrder = Number(text(formData.get("sortOrder")) || "0");
  if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 20) {
    go("/admin/pricing", "error", "Sort order must be a whole number from 0 to 20.");
  }
  const slug = slugify(text(formData.get("slug")) || name.value);
  const data = {
    name: name.value,
    slug,
    description: description.value,
    priceCents: price.value,
    interval,
    features: JSON.stringify(features),
    highlighted: checked(formData.get("highlighted")),
    active: checked(formData.get("active")),
    sortOrder,
  };
  try {
    const row = id
      ? await prisma.pricingPlan.update({ where: { id }, data })
      : await prisma.pricingPlan.create({ data });
    await writeAudit({ userId: user.id, action: "pricing.save", entityType: "PricingPlan", entityId: row.id });
  } catch (error) {
    go("/admin/pricing", "error", actionError(error, "Could not save that plan."));
  }
  go("/admin/pricing", "notice", "Plan saved.");
}

export async function deletePlan(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "pricing.write")) go("/admin/pricing", "error", "You cannot edit pricing.");
  const id = text(formData.get("id"));
  await prisma.pricingPlan.delete({ where: { id } });
  await writeAudit({ userId: user.id, action: "pricing.delete", entityType: "PricingPlan", entityId: id });
  go("/admin/pricing", "notice", "Plan deleted.");
}

export async function updateContact(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "contacts.write")) go("/admin/contacts", "error", "You cannot update messages.");
  const id = text(formData.get("id"));
  const status = oneOf(text(formData.get("status")), CONTACT_STATUSES, "status");
  if (!status.ok) go("/admin/contacts", "error", status.error);
  const assigneeId = text(formData.get("assigneeId"));
  const assignee = assigneeId ? await prisma.user.findUnique({ where: { id: assigneeId } }) : null;
  if (assigneeId && !assignee) go("/admin/contacts", "error", "Choose a valid assignee.");
  await prisma.contactMessage.update({
    where: { id },
    data: { status: status.value, assigneeId: assignee?.id || null },
  });
  await writeAudit({ userId: user.id, action: "contact.update", entityType: "ContactMessage", entityId: id });
  go("/admin/contacts", "notice", "Message updated.");
}

export async function deleteContact(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "contacts.write")) go("/admin/contacts", "error", "You cannot delete messages.");
  const id = text(formData.get("id"));
  await prisma.contactMessage.delete({ where: { id } });
  await writeAudit({ userId: user.id, action: "contact.delete", entityType: "ContactMessage", entityId: id });
  go("/admin/contacts", "notice", "Message deleted.");
}

export async function uploadMedia(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "media.write")) go("/admin/media", "error", "You cannot upload media.");
  const alt = requireText(text(formData.get("alt")), "Alt text", 2, 140);
  if (!alt.ok) go("/admin/media", "error", alt.error);
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) go("/admin/media", "error", "Choose an image file.");
  if (file.size > 2_000_000) go("/admin/media", "error", "Images must be 2 MB or smaller.");
  const ext = MIME_EXT[file.type];
  if (!ext) go("/admin/media", "error", "Upload a PNG, JPEG, WebP, or GIF.");
  const filename = `${Date.now()}-${Math.random().toString(16).slice(2, 10)}.${ext}`;
  const directory = path.join(process.cwd(), "public", "uploads");
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, filename), Buffer.from(await file.arrayBuffer()));
  const asset = await prisma.mediaAsset.create({
    data: {
      filename,
      mimeType: file.type,
      sizeBytes: file.size,
      url: `/uploads/${filename}`,
      alt: alt.value,
      uploadedById: user.id,
    },
  });
  await writeAudit({ userId: user.id, action: "media.upload", entityType: "MediaAsset", entityId: asset.id });
  go("/admin/media", "notice", "Image uploaded.");
}

export async function deleteMedia(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "media.write")) go("/admin/media", "error", "You cannot delete media.");
  const id = text(formData.get("id"));
  const asset = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!asset) go("/admin/media", "error", "That file was not found.");
  if (asset.url.startsWith("/uploads/") && !asset.url.includes("..")) {
    const filename = path.basename(asset.url);
    await unlink(path.join(process.cwd(), "public", "uploads", filename)).catch(() => undefined);
  }
  await prisma.mediaAsset.delete({ where: { id } });
  await writeAudit({ userId: user.id, action: "media.delete", entityType: "MediaAsset", entityId: id });
  go("/admin/media", "notice", "File removed.");
}

export async function updateMediaAlt(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "media.write")) go("/admin/media", "error", "You cannot edit media.");
  const id = text(formData.get("id"));
  const alt = requireText(text(formData.get("alt")), "Alt text", 2, 140);
  if (!alt.ok) go("/admin/media", "error", alt.error);
  await prisma.mediaAsset.update({ where: { id }, data: { alt: alt.value } });
  await writeAudit({ userId: user.id, action: "media.update", entityType: "MediaAsset", entityId: id });
  go("/admin/media", "notice", "Alt text saved.");
}

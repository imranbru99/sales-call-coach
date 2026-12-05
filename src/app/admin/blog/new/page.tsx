import type { Metadata } from "next";
import { BlogForm } from "@/components/blog-form";
import { Flash, PageIntro } from "@/components/ui";
import { first } from "@/lib/query";
import { requireUser } from "@/lib/session";
import { createBlog } from "@/server/content-actions";

export const metadata: Metadata = { title: "New post" };

export default async function NewPostPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireUser();
  const query = await searchParams;
  return (
    <>
      <PageIntro kicker="Admin" title="New post" lede="Separate paragraphs with a blank line. Lines that start with a dash become a list." />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <BlogForm action={createBlog} submitLabel="Save post" />
    </>
  );
}

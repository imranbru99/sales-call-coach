import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { BlogForm } from "@/components/blog-form";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Flash, PageIntro } from "@/components/ui";
import { first } from "@/lib/query";
import { deleteBlog, updateBlog } from "@/server/content-actions";

export const metadata: Metadata = { title: "Edit post" };

export default async function EditPostPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const post = await prisma.blogPost.findUnique({ where: { id } });
  if (!post) notFound();
  return (
    <>
      <PageIntro kicker="Admin" title="Edit post" />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <BlogForm action={updateBlog} submitLabel="Update post" post={post} />
      <form action={deleteBlog} style={{ marginTop: "0.8rem" }}>
        <input type="hidden" name="id" value={post.id} />
        <ConfirmSubmit label="Delete post" message="Delete this post?" />
      </form>
    </>
  );
}

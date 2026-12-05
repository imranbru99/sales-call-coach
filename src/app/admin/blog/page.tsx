import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { Flash, PageIntro, StatusBadge } from "@/components/ui";
import { first } from "@/lib/query";

export const metadata: Metadata = { title: "Journal" };

export default async function AdminBlogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  const posts = await prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" }, include: { author: true } });
  return (
    <>
      <PageIntro kicker="Admin" title="Journal" lede="Published posts appear on the public journal.">
        {hasPerm(user, "blog.write") ? <Link className="btn btn-primary" href="/admin/blog/new">New post</Link> : null}
      </PageIntro>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <div className="table-wrap card">
        <table className="data">
          <thead><tr><th>Title</th><th>Author</th><th>State</th></tr></thead>
          <tbody>
            {posts.map((post) => (
              <tr key={post.id}>
                <td>{hasPerm(user, "blog.write") ? <Link href={`/admin/blog/${post.id}`}>{post.title}</Link> : post.title}</td>
                <td>{post.author?.name || "Callstead"}</td>
                <td><StatusBadge status={post.published ? "completed" : "pending"} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatDay } from "@/lib/format";

export const metadata: Metadata = { title: "Journal" };

export default async function BlogPage() {
  const posts = await prisma.blogPost.findMany({
    where: { published: true },
    orderBy: { publishedAt: "desc" },
    include: { author: true },
  });
  return (
    <div className="wrap section">
      <p className="kicker">Journal</p>
      <h1>Notes from the coaching desk.</h1>
      <div className="grid-2">
        {posts.map((post) => (
          <article className="card" key={post.id}>
            <p className="muted">{post.publishedAt ? formatDay(post.publishedAt) : "Draft"} · {post.author?.name || "Callstead"}</p>
            <h2><Link href={`/blog/${post.slug}`}>{post.title}</Link></h2>
            <p>{post.excerpt}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

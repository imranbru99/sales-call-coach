export function BlogForm({
  action,
  submitLabel,
  post,
}: {
  action: (formData: FormData) => Promise<void>;
  submitLabel: string;
  post?: { id: string; title: string; slug: string; excerpt: string; content: string; published: boolean };
}) {
  return (
    <form action={action} className="form-grid card">
      {post ? <input type="hidden" name="id" value={post.id} /> : null}
      <label className="field">
        Title
        <input className="input" name="title" required defaultValue={post?.title || ""} />
      </label>
      <label className="field">
        Slug
        <input className="input" name="slug" defaultValue={post?.slug || ""} placeholder="Filled from the title when left blank" />
      </label>
      <label className="field">
        Excerpt
        <textarea className="textarea" name="excerpt" required defaultValue={post?.excerpt || ""} />
      </label>
      <label className="field">
        Content
        <textarea className="textarea" name="content" required defaultValue={post?.content || ""} style={{ minHeight: "16rem" }} />
      </label>
      <label className="check-list">
        <span><input type="checkbox" name="published" defaultChecked={post?.published || false} /> Published</span>
      </label>
      <button className="btn btn-primary" type="submit">{submitLabel}</button>
    </form>
  );
}

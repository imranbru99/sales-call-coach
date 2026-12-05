import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Flash, PageIntro } from "@/components/ui";
import { first } from "@/lib/query";
import { deleteTestimonial, saveTestimonial } from "@/server/content-actions";

export const metadata: Metadata = { title: "Testimonials" };

export default async function TestimonialsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  const rows = await prisma.testimonial.findMany({ orderBy: { createdAt: "asc" } });
  const canWrite = hasPerm(user, "testimonials.write");
  return (
    <>
      <PageIntro kicker="Admin" title="Testimonials" lede="Published quotes appear on the home page." />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <div className="grid-2">
        {rows.map((row) => (
          <article className="card" key={row.id}>
            {canWrite ? (
              <form action={saveTestimonial} className="form-grid">
                <input type="hidden" name="id" value={row.id} />
                <label className="field">Quote<textarea className="textarea" name="quote" defaultValue={row.quote} required /></label>
                <label className="field">Author<input className="input" name="author" defaultValue={row.author} required /></label>
                <label className="field">Role<input className="input" name="role" defaultValue={row.role} required /></label>
                <label className="field">Company<input className="input" name="company" defaultValue={row.company} required /></label>
                <label className="check-list"><span><input type="checkbox" name="published" defaultChecked={row.published} /> Published</span></label>
                <button className="btn btn-primary" type="submit">Save</button>
              </form>
            ) : <p>{row.quote}</p>}
            {canWrite ? (
              <form action={deleteTestimonial}>
                <input type="hidden" name="id" value={row.id} />
                <ConfirmSubmit label="Delete" message="Delete this quote?" />
              </form>
            ) : null}
          </article>
        ))}
      </div>
      {canWrite ? (
        <form action={saveTestimonial} className="form-grid card" style={{ marginTop: "1rem" }}>
          <h2>New quote</h2>
          <label className="field">Quote<textarea className="textarea" name="quote" required /></label>
          <label className="field">Author<input className="input" name="author" required /></label>
          <label className="field">Role<input className="input" name="role" required /></label>
          <label className="field">Company<input className="input" name="company" required /></label>
          <label className="check-list"><span><input type="checkbox" name="published" defaultChecked /> Published</span></label>
          <button className="btn btn-secondary" type="submit">Add quote</button>
        </form>
      ) : null}
    </>
  );
}

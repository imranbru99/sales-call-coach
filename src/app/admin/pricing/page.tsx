import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Flash, PageIntro } from "@/components/ui";
import { first } from "@/lib/query";
import { dollars, parseFeatures } from "@/lib/format";
import { deletePlan, savePlan } from "@/server/content-actions";

export const metadata: Metadata = { title: "Pricing" };

export default async function PricingAdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  const plans = await prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } });
  const canWrite = hasPerm(user, "pricing.write");
  return (
    <>
      <PageIntro kicker="Admin" title="Pricing" lede="Prices are stored in cents and shown in dollars. Features are one line each." />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <div className="grid-2">
        {plans.map((plan) => (
          <article className="card" key={plan.id}>
            {canWrite ? (
              <form action={savePlan} className="form-grid">
                <input type="hidden" name="id" value={plan.id} />
                <label className="field">Name<input className="input" name="name" defaultValue={plan.name} required /></label>
                <label className="field">Slug<input className="input" name="slug" defaultValue={plan.slug} /></label>
                <label className="field">Price in dollars<input className="input" name="price" defaultValue={dollars(plan.priceCents)} required /></label>
                <label className="field">
                  Interval
                  <select className="select" name="interval" defaultValue={plan.interval}>
                    <option value="month">month</option>
                    <option value="year">year</option>
                  </select>
                </label>
                <label className="field">Sort<input className="input" name="sortOrder" type="number" defaultValue={plan.sortOrder} /></label>
                <label className="field">Description<textarea className="textarea" name="description" defaultValue={plan.description} required /></label>
                <label className="field">Features<textarea className="textarea" name="features" defaultValue={parseFeatures(plan.features).join("\n")} required /></label>
                <label className="check-list">
                  <span><input type="checkbox" name="highlighted" defaultChecked={plan.highlighted} /> Highlighted</span>
                  <span><input type="checkbox" name="active" defaultChecked={plan.active} /> Active</span>
                </label>
                <button className="btn btn-primary" type="submit">Save plan</button>
              </form>
            ) : <h2>{plan.name}</h2>}
            {canWrite ? (
              <form action={deletePlan}>
                <input type="hidden" name="id" value={plan.id} />
                <ConfirmSubmit label="Delete plan" message="Delete this plan?" />
              </form>
            ) : null}
          </article>
        ))}
      </div>
      {canWrite ? (
        <form action={savePlan} className="form-grid card" style={{ marginTop: "1rem" }}>
          <h2>New plan</h2>
          <label className="field">Name<input className="input" name="name" required /></label>
          <label className="field">Price in dollars<input className="input" name="price" required defaultValue="0" /></label>
          <label className="field">Description<textarea className="textarea" name="description" required /></label>
          <label className="field">Features<textarea className="textarea" name="features" required /></label>
          <label className="check-list"><span><input type="checkbox" name="active" defaultChecked /> Active</span></label>
          <button className="btn btn-secondary" type="submit">Add plan</button>
        </form>
      ) : null}
    </>
  );
}

import { MarketingHeader, SiteFooter } from "@/components/site-chrome";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function MarketingLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <>
      <MarketingHeader user={user} />
      <main id="main">{children}</main>
      <SiteFooter />
    </>
  );
}

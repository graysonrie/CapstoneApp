import SocialNav from "@/components/social/SocialNav";

export default function SocialLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <section className="pb-6">
      {children}
      <SocialNav />
    </section>
  );
}
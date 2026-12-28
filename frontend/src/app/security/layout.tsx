import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Security",
  description: "Review account access, AI processing and WhatsApp linked devices.",
};

export default function SecurityLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

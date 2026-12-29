import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Security",
  description: "Review account access, AI processing and WhatsApp Business permissions.",
};

export default function SecurityLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

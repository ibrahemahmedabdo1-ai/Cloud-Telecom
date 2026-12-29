import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Cloud Telecom | Operations",
  description: "Multi-tenant cloud contact center operations",
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}

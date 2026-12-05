import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MATI-LOTO VIP | Rejoignez la communauté",
  description: "Rejoignez MATI-LOTO VIP. Inscription et paiement sécurisés.",
  metadataBase: new URL("https://mati-loto-vip-psi.vercel.app"),
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body>{children}</body></html>;
}
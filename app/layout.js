import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PwaProvider from "@/components/PwaProvider";
import "./globals.css";

const appBasePath = process.env.NEXT_PUBLIC_APP_BASE_PATH || "";

export const metadata = {
  title: {
    default: "Business Record — Your Business, Clearly Recorded",
    template: "%s · Business Record",
  },
  description:
    "Business Record helps you save income and expense records, see your profit automatically, and keep your business records in one simple place.",
  applicationName: "Business Record",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Business Record",
  },
  icons: {
    icon: `${appBasePath}/icon.svg`,
    apple: `${appBasePath}/icons/business-record-180.png`,
  },
  keywords: [
    "profit calculator Nigeria",
    "business calculator",
    "Naira profit calculator",
    "profit margin calculator",
    "small business Nigeria",
    "cost calculator",
  ],
  authors: [{ name: "Business Record" }],
  creator: "Business Record",
  openGraph: {
    title: "Business Record — Your Business, Clearly Recorded",
    description:
      "Record income and expenses, see your profit automatically, and keep your business records safe.",
    siteName: "Business Record",
    locale: "en_NG",
    type: "website",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2699E6",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en-NG">
      <body>
        <PwaProvider>
          <a href="#main-content" className="skip-link">
            Skip to main content
          </a>
          <Navbar />
          <main id="main-content">{children}</main>
          <Footer />
        </PwaProvider>
      </body>
    </html>
  );
}

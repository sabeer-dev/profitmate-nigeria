import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import "./globals.css";

export const metadata = {
  title: {
    default: "ProfitMate Nigeria — Know Your Costs. Calculate Your Profit.",
    template: "%s · ProfitMate Nigeria",
  },
  description:
    "ProfitMate Nigeria is a free profit calculator for Nigerian businesses. Calculate revenue, expenses, profit, loss and profit margins in Naira, then save your calculations in your browser.",
  applicationName: "ProfitMate Nigeria",
  keywords: [
    "profit calculator Nigeria",
    "business calculator",
    "Naira profit calculator",
    "profit margin calculator",
    "small business Nigeria",
    "cost calculator",
  ],
  authors: [{ name: "ProfitMate Nigeria" }],
  creator: "ProfitMate Nigeria",
  openGraph: {
    title: "ProfitMate Nigeria — Know Your Costs. Calculate Your Profit.",
    description:
      "Calculate your business profit in seconds. Built for Nigerian businesses and priced in Naira.",
    siteName: "ProfitMate Nigeria",
    locale: "en_NG",
    type: "website",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b8a4b",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en-NG">
      <body>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <Navbar />
        <main id="main-content">{children}</main>
        <Footer />
      </body>
    </html>
  );
}

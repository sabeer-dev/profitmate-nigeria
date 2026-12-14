import { redirect } from "next/navigation";
import WelcomeScreen from "@/components/auth/WelcomeScreen";
import { getAuthContext } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Business Record",
  description:
    "Record income and expenses, see your profit automatically, and keep your business records in one simple place.",
};

function safeNext(value) {
  if (typeof value === "string" && value.startsWith("/") && !value.startsWith("//")) {
    return value;
  }
  return "/app";
}

export default async function HomePage({ searchParams }) {
  const { user } = await getAuthContext();

  if (user) {
    redirect("/app");
  }

  const params = await searchParams;

  return (
    <WelcomeScreen
      next={safeNext(params?.next)}
      error={typeof params?.error === "string" ? params.error : ""}
    />
  );
}

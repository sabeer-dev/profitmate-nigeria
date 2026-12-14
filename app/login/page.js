import { redirect } from "next/navigation";
import WelcomeScreen from "@/components/auth/WelcomeScreen";
import { getAuthContext } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Welcome",
  description:
    "Sign in with Google or email, or create a Business Record account.",
};

function safeNext(value) {
  if (typeof value === "string" && value.startsWith("/") && !value.startsWith("//")) {
    return value;
  }
  return "/app";
}

export default async function LoginPage({ searchParams }) {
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

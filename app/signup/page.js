import AuthForm from "@/components/auth/AuthForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Create account",
  description:
    "Create a secure Business Record Cloud account for your business.",
};

function safeNext(value) {
  if (typeof value === "string" && value.startsWith("/") && !value.startsWith("//")) {
    return value;
  }
  return "/app";
}

export default async function SignupPage({ searchParams }) {
  const params = await searchParams;
  return (
    <section className="page-section auth-page">
      <div className="container">
        <AuthForm mode="signup" next={safeNext(params?.next)} />
      </div>
    </section>
  );
}

import AuthForm from "@/components/auth/AuthForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Sign in",
  description:
    "Sign in to Business Record Cloud to manage inventory, sales, purchases, expenses and profit reports.",
};

function safeNext(value) {
  if (typeof value === "string" && value.startsWith("/") && !value.startsWith("//")) {
    return value;
  }
  return "/app";
}

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;
  return (
    <section className="page-section auth-page">
      <div className="container">
        <AuthForm mode="login" next={safeNext(params?.next)} />
      </div>
    </section>
  );
}

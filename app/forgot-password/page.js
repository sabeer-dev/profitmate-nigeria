import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";

export const metadata = {
  title: "Reset password",
  description: "Reset your Business Record Cloud password.",
};

export default function ForgotPasswordPage() {
  return (
    <section className="page-section auth-page">
      <div className="container">
        <ForgotPasswordForm />
      </div>
    </section>
  );
}

import Brand from "@/components/Brand";
import EmailAuthForm from "@/components/auth/EmailAuthForm";
import GoogleSignIn from "@/components/auth/GoogleSignIn";

export default function WelcomeScreen({ next = "/app", error = "" }) {
  const errorMessage =
    error === "auth_callback_failed"
      ? "Sign-in did not finish. Please try again."
      : "";

  return (
    <section className="welcome-page">
      <div className="welcome-glow welcome-glow-one" aria-hidden="true" />
      <div className="welcome-glow welcome-glow-two" aria-hidden="true" />

      <section className="welcome-card">
        <Brand />

        <div className="welcome-copy">
          <p className="welcome-kicker">Simple business records</p>
          <h1>Know your income, expenses and profit.</h1>
          <p>
            Record money coming in and going out. Business Record does the
            adding, so you always know where you stand.
          </p>
        </div>

        <GoogleSignIn next={next} />

        <div className="auth-divider">
          <span>or use email</span>
        </div>

        <EmailAuthForm next={next} />

        {errorMessage ? (
          <p className="welcome-error" role="alert">
            {errorMessage}
          </p>
        ) : null}

        <div className="welcome-points" aria-label="What you can do">
          <span>Income</span>
          <span>Expenses</span>
          <span>Profit</span>
        </div>

        <p className="welcome-privacy">
          Your records are private to your Google account.
        </p>
      </section>
    </section>
  );
}

import AppLink from "@/components/AppLink";
import {
  ArrowRightIcon,
  BoxIcon,
  ShieldIcon,
  SparklesIcon,
} from "@/components/cloud/CloudIcons";

export default function CloudPromo() {
  return (
    <section className="cloud-promo-wrap" aria-labelledby="cloud-promo-title">
      <div className="container">
        <div className="cloud-promo">
          <div className="cloud-promo-copy">
            <span className="eyebrow">
              <SparklesIcon />
              New · Business Record Cloud
            </span>
            <h2 id="cloud-promo-title">
              Keep your stock, sales and profit in one secure place.
            </h2>
            <p>
              Sign in to record products and purchases, capture sales, track
              expenses and see automatic Naira profit reports across your
              devices. Your offline calculator and local records stay exactly
              where they are.
            </p>
            <div className="cloud-promo-actions">
              <AppLink href="/signup" className="btn btn-primary">
                Create a free account <ArrowRightIcon />
              </AppLink>
              <AppLink href="/login" className="btn btn-ghost">
                Sign in
              </AppLink>
            </div>
          </div>
          <div className="cloud-promo-points">
            <span><BoxIcon /> Products &amp; live stock</span>
            <span><ShieldIcon /> Private, secure records</span>
            <span><SparklesIcon /> Automatic profit reports</span>
          </div>
        </div>
      </div>
    </section>
  );
}

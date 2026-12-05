import { Link } from 'react-router-dom';
import MarketingLayout from '../components/MarketingLayout.jsx';
import useDocumentTitle from '../lib/useDocumentTitle.js';

const PLANS = [
  {
    name: 'Free',
    price: '₹0',
    tagline: 'Everything the clone implements.',
    features: [
      'Unlimited boards, lists and cards',
      'Up to four roles per board',
      'Labels, checklists and comments',
      'Light and dark themes',
      'Full REST API access',
    ],
    cta: 'Create an account',
    to: '/register',
    featured: true,
  },
  {
    name: 'Team',
    price: '₹0',
    tagline: 'Same product, described the way a team plan usually is.',
    features: [
      'Everything in Free',
      'Invite by email once the account exists',
      'Role changes and removals',
      'Archived boards kept, not deleted',
      'Member count per board on the dashboard',
    ],
    cta: 'Invite your team',
    to: '/register',
  },
  {
    name: 'Enterprise',
    price: 'Not offered',
    tagline: 'Deliberately out of scope for this build.',
    features: [
      'SSO / SAML — not implemented',
      'Audit log — not implemented',
      'Billing and invoicing — not implemented',
      'Custom domains — not implemented',
      'Data residency controls — not implemented',
    ],
    cta: 'Read the source instead',
    to: '/resources',
  },
];

export default function Plans() {
  useDocumentTitle('Plans');

  return (
    <MarketingLayout>
      <section className="mk-page-head">
        <span className="mk-kicker">Plans</span>
        <h1>One plan, and it is free</h1>
        <p>
          This is a capstone clone, not a commercial product. There is no billing code in the
          repository, so nothing here can charge you. The three tiers below exist to show how the
          product would be positioned — and to be explicit about what was not built.
        </p>
      </section>

      <section className="mk-section">
        <div className="mk-cards">
          {PLANS.map((plan) => (
            <article className={'mk-plan' + (plan.featured ? ' is-featured' : '')} key={plan.name}>
              <h3>{plan.name}</h3>
              <p className="mk-plan-price">{plan.price}</p>
              <p className="mk-plan-tagline">{plan.tagline}</p>
              <ul className="mk-bullets">
                {plan.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
              <Link to={plan.to} className={'mk-submit mk-plan-cta'}>
                {plan.cta}
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="mk-section mk-section-tint">
        <h2>What "free" actually means here</h2>
        <div className="mk-prose">
          <p>
            The application runs on free tiers: Vercel for the frontend, Render for the API, Supabase
            for PostgreSQL and authentication. There is no payment provider integrated, no invoice
            table, and no subscription logic in the codebase.
          </p>
          <p>
            The practical consequence is that the API sleeps after fifteen minutes of inactivity. The
            first request afterwards can take up to a minute — the app now shows a "could not reach
            the server, try again" panel instead of pretending you were signed out.
          </p>
        </div>
      </section>

      <section className="mk-banner">
        <h2>No card, no trial clock</h2>
        <p>Create an account and you are on the only plan there is.</p>
        <Link to="/register" className="mk-submit" style={{ display: 'inline-flex', alignItems: 'center' }}>
          Sign up
        </Link>
      </section>
    </MarketingLayout>
  );
}

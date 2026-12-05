import { Link } from 'react-router-dom';
import MarketingLayout from '../components/MarketingLayout.jsx';
import useDocumentTitle from '../lib/useDocumentTitle.js';

const ROWS = [
  ['Boards, lists, cards', 'Unlimited', 'Unlimited'],
  ['Roles per board', 'Owner, admin, member, viewer', 'Same'],
  ['Labels and checklists', 'Included', 'Included'],
  ['Comments', 'Included', 'Included'],
  ['Drag and drop', 'Included', 'Included'],
  ['Dark mode', 'Included', 'Included'],
  ['REST API access', '41 endpoints', 'Same endpoints'],
  ['Postman collection', '47 requests', 'Same collection'],
  ['Billing', 'Not implemented', 'Not implemented'],
  ['SSO / SAML', 'Not implemented', 'Not implemented'],
];

const FAQ = [
  {
    q: 'Is there a paid tier?',
    a: 'No. There is no payment code in the repository. The Plans page describes tiers for positioning only.',
  },
  {
    q: 'What does it cost to run?',
    a: 'Nothing on the free tiers: Vercel, Render and Supabase all have free plans that this project fits inside.',
  },
  {
    q: 'Where is the data stored?',
    a: 'In Supabase PostgreSQL, in a project owned by the author. Deleting the project would delete the data, so it stays up while the capstone is being assessed.',
  },
  {
    q: 'Can I run it myself?',
    a: 'Yes. The README walks through creating a Supabase project, applying the two SQL migrations, and starting the API and frontend locally.',
  },
];

export default function Pricing() {
  useDocumentTitle('Pricing');

  return (
    <MarketingLayout>
      <section className="mk-page-head">
        <span className="mk-kicker">Pricing</span>
        <h1>Free, and honest about it</h1>
        <p>
          Every feature listed on this site is available to every account. The table below is the
          complete comparison — including the rows that say "not implemented", because a pricing page
          that hides those is not worth reading.
        </p>
      </section>

      <section className="mk-section">
        <table className="mk-table">
          <thead>
            <tr>
              <th scope="col">Feature</th>
              <th scope="col">FlowBoard</th>
              <th scope="col">A typical paid plan</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([feature, ours, theirs]) => (
              <tr key={feature}>
                <th scope="row">{feature}</th>
                <td>{ours}</td>
                <td>{theirs}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mk-section mk-section-tint">
        <h2>Questions people actually ask</h2>
        <dl className="mk-faq">
          {FAQ.map((item) => (
            <div key={item.q}>
              <dt>{item.q}</dt>
              <dd>{item.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mk-banner">
        <h2>₹0 forever, as far as this build goes</h2>
        <p>Create an account and check the claims yourself.</p>
        <Link to="/register" className="mk-submit" style={{ display: 'inline-flex', alignItems: 'center' }}>
          Get started
        </Link>
      </section>
    </MarketingLayout>
  );
}

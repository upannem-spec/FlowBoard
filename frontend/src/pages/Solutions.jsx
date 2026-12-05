import { Link } from 'react-router-dom';
import MarketingLayout from '../components/MarketingLayout.jsx';
import useDocumentTitle from '../lib/useDocumentTitle.js';

const AUDIENCES = [
  {
    title: 'Student project teams',
    body: 'Split a capstone into stages and see who is on what. Three columns are created for you, so the board is usable before you have thought about process.',
    points: ['Assign a card to a teammate', 'Due dates turn red when they pass', 'Comment on a card instead of a chat thread'],
  },
  {
    title: 'Freelancers',
    body: 'One board per client. Colours separate them in the dashboard, and archive keeps finished work out of the way without deleting it.',
    points: ['A board per client, six colours', 'Archive instead of delete', 'Personal account, no team setup'],
  },
  {
    title: 'Small teams with a shared backlog',
    body: 'Invite people with the role they actually need. A stakeholder gets viewer access: they can read every card and change nothing.',
    points: ['Owner / admin / member / viewer', 'Role changes take effect immediately', 'Removing someone revokes their access to that board only'],
  },
  {
    title: 'Anyone learning full stack',
    body: 'The repository is public and documented. Read the RLS policies next to the controllers to see the same rule enforced in two places.',
    points: ['41 endpoints in docs/API.md', '47-request Postman collection', 'Two SQL migrations you can read end to end'],
  },
];

export default function Solutions() {
  useDocumentTitle('Solutions');

  return (
    <MarketingLayout>
      <section className="mk-page-head">
        <span className="mk-kicker">Solutions</span>
        <h1>Built for small groups who need to see the work</h1>
        <p>
          A Kanban board is only useful if everyone can see the same state. FlowBoard keeps one board
          per project, one card per task, and one source of truth in PostgreSQL.
        </p>
      </section>

      <section className="mk-section">
        <div className="mk-cards mk-cards-2">
          {AUDIENCES.map((item) => (
            <article className="mk-card" key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
              <ul className="mk-bullets">
                {item.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section className="mk-section mk-section-tint">
        <h2>How a board moves through a week</h2>
        <ol className="mk-steps">
          <li>
            <strong>Monday</strong> — the owner creates the board and invites two people: one member,
            one viewer.
          </li>
          <li>
            <strong>Tuesday</strong> — cards are added to To Do, each with a priority and a due date.
          </li>
          <li>
            <strong>Wednesday</strong> — work in progress is dragged to the middle column. The move is
            a single PATCH and it survives a refresh.
          </li>
          <li>
            <strong>Friday</strong> — finished cards are ticked, checklists show 5 of 5, and the viewer
            can read the whole board without being able to change it.
          </li>
        </ol>
      </section>

      <section className="mk-banner">
        <h2>Start with one board</h2>
        <p>No setup, no credit card, no configuration.</p>
        <Link to="/register" className="mk-submit" style={{ display: 'inline-flex', alignItems: 'center' }}>
          Get started
        </Link>
      </section>
    </MarketingLayout>
  );
}

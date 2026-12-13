import { appPath } from '../lib/appPath'
import { useEffect, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { ROUTES } from '../routes'
import { CATEGORIES } from '../dashboard/data/categories'
import '../styles/info.css'

/** Shared frame for the two product pages reached from the onboarding navigation. */
function InfoShell({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} — Folio`
  }, [title])
  return (
    <div className="info">
      <a href="#info-main" className="info-skip">
        Skip to content
      </a>
      <header className="info-nav">
        <Link to={ROUTES.onboarding} className="info-mark" aria-label="Folio, back to the introduction">
          <img src={appPath(appPath('/brand/wordmark.png'))} alt="Folio" width={187} height={79} />
        </Link>
        <nav className="info-links" aria-label="Primary">
          <NavLink to={ROUTES.about}>About</NavLink>
          <NavLink to={ROUTES.how}>How It Works</NavLink>
        </nav>
        <Link to={ROUTES.credentials} className="info-cta">
          Get Started
        </Link>
      </header>
      <main id="info-main" className="info-main">
        {children}
      </main>
      <footer className="info-foot">
        <p>Every piece, builds your story.</p>
        <Link to={ROUTES.credentials} className="info-button">
          Get Started <ArrowRight aria-hidden="true" strokeWidth={1.75} />
        </Link>
      </footer>
    </div>
  )
}

/* ================================ About ================================ */

const SCATTERED = ['Certificates in a drawer', 'Projects in old folders', 'A CV that lists, but does not show', 'Photos on a phone', 'Profiles on five different sites', 'Application forms, filled in again each time']

export function AboutPage() {
  return (
    <InfoShell title="About">
      <section className="info-hero">
        <h1>
          You are more
          <br />
          than a list.
        </h1>
        <p className="info-lede">Folio exists because the things students do at school rarely end up in one place, and almost never in a form that shows who they are.</p>
      </section>

      <section className="info-row" aria-labelledby="about-problem">
        <h2 id="about-problem">The problem</h2>
        <div className="info-body">
          <p>
            Over a few years at school you build projects, win things, lead teams, join clubs, pick up skills and find out what you care about. Each of those ends up somewhere different.
          </p>
          <ul className="info-scatter">
            {SCATTERED.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          <p>
            When someone asks what you have done, you hand them a page of bullet points. The page is accurate, and it leaves out nearly everything that matters: what the work looked like, why you did it, and how the pieces connect.
          </p>
        </div>
      </section>

      <section className="info-row" aria-labelledby="about-answer">
        <h2 id="about-answer">What Folio does</h2>
        <div className="info-body">
          <p>
            Folio brings those pieces together into one digital identity: a single website, made by you, that tells your story from top to bottom. Seven pieces hold everything, and each piece has room for more than one entry.
          </p>
          <ul className="info-pieces">
            {CATEGORIES.map((c) => (
              <li key={c.id}>
                {c.pieceSrc && <img src={c.pieceSrc} alt="" />}
                <span>{c.name}</span>
              </li>
            ))}
          </ul>
          <p>You choose how it looks. Folio keeps it well designed, so the result reads as a real personal website and not a formatted CV.</p>
        </div>
      </section>

      <section className="info-row" aria-labelledby="about-founder">
        <h2 id="about-founder">Why I built it</h2>
        <div className="info-body info-letter">
          <p>I started Folio as a student, because I ran into this problem myself.</p>
          <p>
            By the time I needed to show people what I had been doing, I had built projects, entered competitions, helped run things and spent a lot of evenings on interests nobody had asked me to have. None of it lived in one place. Some was in documents, some was in certificates, some was only in my head.
          </p>
          <p>
            So I did what everyone does and wrote a CV. It fitted on a page and it was true. It also made everything I cared about look the same size, and it said nothing about how one thing had led to the next.
          </p>
          <p>
            I wanted something closer to how it had actually felt: separate pieces that slowly became a picture. That is where the puzzle comes from, and it is why Folio is a website you build piece by piece, in your own order, in your own style.
          </p>
          <p>Folio is made by a student, for students. I hope it helps you show your work the way you would describe it to a friend.</p>
          <p className="info-sign">The founder of Folio</p>
        </div>
      </section>
    </InfoShell>
  )
}

/* ============================= How It Works ============================= */

const STEPS: { title: string; body: string; note?: string }[] = [
  { title: 'Create your account', body: 'Get Started takes you straight to sign-up. You need a name, an email address and a password, and you land on your Dashboard as soon as you are in.' },
  { title: 'Build your story', body: 'Your Dashboard shows seven pieces, all empty to begin with. Open Edit My Folio and start with whichever piece you know best. There is no fixed order.' },
  { title: 'Add your entries', body: 'Fill each piece with your achievements, projects, skills, leadership, experiences, interests and extracurriculars. Every piece holds up to five entries, so choose the ones that matter most.' },
  { title: 'Choose a template', body: 'Pick one of five designs: Maison, Vertex, Linen, Monarch or Atelier. Each tells the same story in a different voice, and you can switch at any time without losing anything.' },
  { title: 'Make it yours', body: 'Change the colours and the font, reorder your sections by dragging them, and add optional sections such as a gallery, certifications or a contact section. The template keeps everything aligned and readable.' },
  { title: 'Preview your Folio', body: 'See your actual website at any point, on a desktop or a phone, and scroll it exactly as a visitor would. My Folio always shows the latest version you saved.' },
  { title: 'Publish your website', body: 'When you are ready, publishing puts your Folio online.', note: 'Publishing is being built and is not available yet. Until it is, your Folio stays private to you.' },
  { title: 'Share your digital identity', body: 'One link to everything: for applications, programmes, competitions, or anyone who asks what you have been working on.', note: 'Sharing arrives together with publishing.' },
]

export function HowItWorksPage() {
  return (
    <InfoShell title="How It Works">
      <section className="info-hero">
        <h1>
          From first piece
          <br />
          to finished website.
        </h1>
        <p className="info-lede">Here is exactly what happens after you press Get Started, step by step.</p>
      </section>

      <section className="info-row" aria-labelledby="how-pieces">
        <h2 id="how-pieces">Seven pieces, many entries</h2>
        <div className="info-body">
          <p>
            A Folio is built from seven puzzle pieces. Each piece is one part of your story, and there are always exactly seven. Inside a piece you can add up to five separate entries: five projects still make one Projects piece.
          </p>
          <ol className="info-pieces info-pieces-counted">
            {CATEGORIES.map((c) => (
              <li key={c.id}>
                {c.pieceSrc && <img src={c.pieceSrc} alt="" />}
                <span>{c.name}</span>
                <em>up to 5</em>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="info-row" aria-labelledby="how-steps">
        <h2 id="how-steps">The journey</h2>
        <ol className="info-steps">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <span className="info-step-n" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <div>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
                {s.note && <p className="info-note">{s.note}</p>}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="info-row" aria-labelledby="how-two">
        <h2 id="how-two">Two places you will use most</h2>
        <div className="info-body info-pair">
          <div>
            <h3>My Folio</h3>
            <p>Your actual website, exactly as a visitor sees it. Nothing to edit here: it is the result.</p>
          </div>
          <div>
            <h3>Edit My Folio</h3>
            <p>The editor. Add content, change the look, move sections, and watch your website change beside it as you work.</p>
          </div>
        </div>
      </section>
    </InfoShell>
  )
}

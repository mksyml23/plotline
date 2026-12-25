import Link from "next/link";
import { serverI18n } from "@/lib/locale";
import { TopicList } from "@/components/TopicList";
import { subjects } from "@/content/catalog";
import { BRAND } from "@/lib/brand";
import { ExponentialExplorer } from "@/viz/ExponentialExplorer";

const flow = [
  ["01", "Choose a question", "Start with a topic you care about and choose the level and language that suit you."],
  ["02", "Build a learning path", "Get a structured outline with clear objectives, short lessons, examples and checks."],
  ["03", "Learn by doing", "Read, explore, practise and ask for another explanation when you need one."],
  ["04", "See what stuck", "Keep your lesson progress here or sync it to an account across your devices."],
];

const features = [
  {
    number: "01",
    title: "Courses shaped around you",
    text: "Choose a topic, audience, difficulty, course language and learning style before creating a course.",
    href: "/create",
    link: "Explore course creation",
  },
  {
    number: "02",
    title: "Lessons that invite you in",
    text: "Try a live graph, reveal worked examples step by step and practise with feedback in the built-in lesson.",
    href: "/lessons/exponential-growth",
    link: "Try an interactive lesson",
  },
  {
    number: "03",
    title: "A tutor with lesson context",
    text: "Ask for a hint or a different explanation, with the current lesson and your recent mix-ups in context.",
    href: "/tutor",
    link: "Meet the tutor",
  },
  {
    number: "04",
    title: "Progress that stays yours",
    text: "Review completed lesson steps, practice and knowledge checks. Progress stays in this browser unless you sign in.",
    href: "/progress",
    link: "See progress tracking",
  },
];

export default async function Home() {
  const { t } = await serverI18n();

  return (
    <div className="landing">
      <section className="hero hero-premium">
        <div className="hero-copy">
          <p className="eyebrow"><span className="signal" aria-hidden="true" />{t("A more personal way to learn")}</p>
          <h1>{t(BRAND.tagline)}</h1>
          <p className="hero-lead">
            {t("Turn a question into a guided course, then learn in clear steps with examples, interactive practice and a tutor when you need one.")}
          </p>
          <div className="hero-actions">
            <Link className="button" href="/create">{t("Create your course")}<span aria-hidden="true">→</span></Link>
            <Link className="button secondary" href="#how-it-works">{t("How it works")}</Link>
          </div>
          <p className="hero-note">{t("Or jump straight into a hands-on maths lesson. No account needed.")}</p>
        </div>

        <div className="hero-preview" role="group" aria-label={t("Interactive lesson preview")}>
          <div className="preview-heading">
            <div>
              <p className="eyebrow">{t("A Plotline lesson")}</p>
              <h2>{t("Exponential growth")}</h2>
            </div>
            <span className="preview-index" aria-label={t("Lesson preview")}>01</span>
          </div>
          <p className="preview-intro">{t("Change the growth factor and see how the curve responds.")}</p>
          <ExponentialExplorer compact />
          <div className="preview-footer">
            <span>{t("Interactive graph · real lesson")}</span>
            <Link href="/lessons/exponential-growth">{t("Explore lesson")}<span aria-hidden="true">↗</span></Link>
          </div>
        </div>
      </section>

      <section className="availability-note" aria-label={t("What is available today")}>
        <span className="availability-mark" aria-hidden="true">i</span>
        <p>{t("Plotline is growing: one complete built-in maths lesson is ready today. Course generation can use AI when configured; demo mode is clearly labelled sample content.")}</p>
      </section>

      <section className="marketing-section" id="how-it-works">
        <div className="section-heading">
          <p className="eyebrow">{t("A clear path, not another chat")}</p>
          <h2>{t("From curiosity to understanding")}</h2>
          <p>{t("Plotline brings course structure, active practice and personal guidance into one learning flow.")}</p>
        </div>
        <ol className="journey">
          {flow.map(([number, title, description]) => (
            <li key={number}>
              <span className="journey-number">{number}</span>
              <h3>{t(title)}</h3>
              <p>{t(description)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="marketing-section feature-section">
        <div className="section-heading">
          <p className="eyebrow">{t("Made for active learning")}</p>
          <h2>{t("More than a place to read")}</h2>
          <p>{t("Every feature is connected to a real part of the learning experience.")}</p>
        </div>
        <div className="feature-grid">
          {features.map(({ number, title, text, href, link }) => (
            <article className="feature-card" key={number}>
              <span className="feature-number">{number}</span>
              <h3>{t(title)}</h3>
              <p>{t(text)}</p>
              <Link href={href}>{t(link)}<span aria-hidden="true">↗</span></Link>
            </article>
          ))}
        </div>
      </section>

      <section className="marketing-section topic-section" id="about">
        <div className="section-heading">
          <p className="eyebrow">{t("Start with what is here")}</p>
          <h2>{t("A growing library, starting with maths")}</h2>
          <p>{t("Browse the topics already mapped out. The complete interactive lesson is clearly marked; planned topics are not presented as finished courses.")}</p>
        </div>
        <TopicList subject={subjects[0]} />
      </section>

      <section className="closing-cta">
        <div>
          <p className="eyebrow">{t("Your next idea can be a lesson")}</p>
          <h2>{t("What would you like to understand?")}</h2>
          <p>{t("Start with a topic, set your learning preferences and take it one step at a time.")}</p>
        </div>
        <Link className="button" href="/create">{t("Create your course")}<span aria-hidden="true">→</span></Link>
      </section>
    </div>
  );
}

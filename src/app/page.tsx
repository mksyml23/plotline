import Link from "next/link";
import { serverI18n } from "@/lib/locale";
import { TopicList } from "@/components/TopicList";
import { subjects } from "@/content/catalog";
import { ExponentialExplorer } from "@/viz/ExponentialExplorer";

export default async function Home() {
  const { t } = await serverI18n();
  const flow = [
    [t("Understand"), t("Short steps in plain language, one idea at a time.")],
    [t("Explore"), t("Move a slider and see what each number in a formula does.")],
    [t("Follow"), t("Reveal worked examples one line at a time.")],
    [t("Practise"), t("Instant feedback that names the likely mix-up.")],
    [t("Check"), t("Five questions to find out what stuck.")],
  ];
  return (
    <div className="landing">
      <section className="hero">
        <div>
          <h1>{t("Change a number. Watch the curve answer.")}</h1>
          <p>
            {t("Plotline teaches maths through graphs you can move, practice that tells you where your thinking slipped, and a tutor that gives hints before answers.")}
          </p>
          <div className="question-actions">
            <Link className="button" href="/lessons/exponential-growth">
              {t("Start the first lesson")}
            </Link>
            <Link className="button secondary" href="/subjects/mathematics">
              {t("See all topics")}
            </Link>
          </div>
          <p className="note">{t("Free to try. No account needed.")}</p>
        </div>
        <div className="hero-graph">
          <ExponentialExplorer compact />
        </div>
      </section>

      <section className="band">
        <h2>{t("How a lesson works")}</h2>
        <ol className="flow">
          {flow.map(([title, text]) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="band">
        <h2>{t("Mathematics, to begin with")}</h2>
        <p>{t("One lesson is complete today. The other topics show what is coming.")}</p>
        <TopicList subject={subjects[0]} />
      </section>
    </div>
  );
}

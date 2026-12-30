import { isQA, readPublic } from "../lib/public-content";
import { SitePage } from "./site-page";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const draft = isQA && (await searchParams).draft === "1";
  try {
    const { content } = await readPublic(draft);
    return <>
      {draft && <div className="qa-notice">QA test copy · <a href="/">View the latest published content</a></div>}
      <SitePage content={content} />
    </>;
  } catch {
    return <main className="content-unavailable">
      <h1>{isQA && !draft ? "QA couldn’t load the published content." : "We couldn’t load this page."}</h1>
      <p>Please try again in a moment.</p>
      <a href={draft ? "/?draft=1" : "/"}>Try again</a>
    </main>;
  }
}

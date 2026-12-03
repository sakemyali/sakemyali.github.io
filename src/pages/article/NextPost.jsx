import { Plan } from "../../ui";
import { lowerFirst } from "../shared/format.js";
import EmailLink from "../shared/EmailLink.jsx";
import { ARTICLE_GRID } from "./layout.js";

export default function NextPost({ next }) {
  return (
    <div className={`${ARTICLE_GRID} mt-24`}>
      <Plan name="next" className="border-t-2 border-ink pt-8 lg:col-start-2">
        {next && (
          <p data-field-clear className="text-[15px] text-ink">
            The next post is about {lowerFirst(next.title)}.
          </p>
        )}
        <p data-field-clear className="mt-4 text-[14px] text-ink-soft">
          To hear when it is out,{" "}
          <EmailLink />
          .
        </p>
      </Plan>
    </div>
  );
}

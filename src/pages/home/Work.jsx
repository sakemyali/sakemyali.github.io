import { useLocation } from "react-router-dom";
import { projects } from "../../data/index.js";
import { morphKey } from "../../lib/morph.js";
import DrawRule from "./DrawRule.jsx";
import Heading from "./Heading.jsx";
import WorkRow from "./WorkRow.jsx";
import useOpenRow from "./useOpenRow.js";
import { WORK_COLS } from "./layout.js";
import { inWords } from "./words.js";

export default function Work({ still = false }) {
  const { key, state } = useLocation();
  const back = state?.returning ? projects.findIndex((project) => `project-${project.slug}` === morphKey()) : -1;
  const { open, openSoon, openNow, cancel } = useOpenRow(key, back);

  return (
    <div>
      <Heading title="Work" note={`${inWords(projects.length)} projects, strongest first.`} />
      <div className={`label mt-10 hidden pb-3 text-ink-faint lg:grid ${WORK_COLS}`}>
        <span>No.</span>
        <span>Project</span>
        <span>What it is</span>
        <span />
      </div>
      <div className="mt-8 lg:mt-0">
        <DrawRule still={still} />
      </div>
      <ul>
        {projects.map((project, index) => (
          <WorkRow
            key={project.slug}
            project={project}
            isOpen={open === index}
            onRest={() => openSoon(index)}
            onLeave={cancel}
            onOpen={() => openNow(index)}
          />
        ))}
      </ul>
    </div>
  );
}

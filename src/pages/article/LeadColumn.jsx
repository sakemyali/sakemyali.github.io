import { Plan } from "../../ui";
import MirroredPairs from "../writing/MirroredPairs";

export default function LeadColumn({ first }) {
  if (!first) return <div className="hidden lg:block" />;
  return (
    <div className="mb-8 max-w-[280px] lg:mb-0">
      <Plan name="figure">
        <MirroredPairs
          count={20}
          height={90}
          caption={
            <>
              Fig. 01 · Every draw and its mirror.
              <br />
              Hover a bar to see its pair.
            </>
          }
        />
      </Plan>
    </div>
  );
}

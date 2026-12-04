import DrawRule from "./DrawRule.jsx";
import Heading from "./Heading.jsx";
import { SPLIT } from "./layout.js";

export default function Rows({ title, note, children }) {
  return (
    <div className={SPLIT}>
      <Heading title={title} note={note} />
      <div>
        <DrawRule strong={false} />
        <ul>{children}</ul>
      </div>
    </div>
  );
}

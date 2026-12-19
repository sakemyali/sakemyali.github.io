import Code from "./blocks/Code.jsx";
import Numbers from "./blocks/Numbers.jsx";
import FileRows from "./blocks/FileRows.jsx";
import List from "./blocks/List.jsx";
import Table from "./blocks/Table.jsx";
import { Paragraph, Heading, Formula, MarginNote } from "./blocks/Text.jsx";

export default function Block({ block, source }) {
  switch (block.type) {
    case "p":
      return <Paragraph text={block.text} />;
    case "code":
      return <Code file={block.file} lines={block.lines} />;
    case "numbers":
      return <Numbers items={block.items} />;
    case "rows":
      return <FileRows rows={block.rows} source={source} />;
    case "h":
      return <Heading text={block.text} />;
    case "table":
      return <Table head={block.head} rows={block.rows} />;
    case "list":
      return <List items={block.items} />;
    case "formula":
      return <Formula text={block.text} />;
    case "margin":
      return <MarginNote text={block.text} />;
    default:
      return null;
  }
}

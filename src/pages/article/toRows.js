export default function toRows(blocks) {
  return blocks.reduce((rows, block) => {
    if (block.type === "margin" && rows.length) rows[rows.length - 1].notes.push(block);
    else rows.push({ block, notes: [] });
    return rows;
  }, []);
}

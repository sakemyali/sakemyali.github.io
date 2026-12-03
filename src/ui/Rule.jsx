export function Rule({ strong }) {
  return <hr className={strong ? 'm-0 h-[2px] border-0 bg-ink' : 'm-0 h-px border-0 bg-line'} />
}

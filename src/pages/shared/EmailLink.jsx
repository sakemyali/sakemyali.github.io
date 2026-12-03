import { person } from "../../data";

export default function EmailLink() {
  return (
    <a href={`mailto:${person.email}`} className="text-ink underline underline-offset-4 hover:decoration-accent">
      email me
    </a>
  );
}

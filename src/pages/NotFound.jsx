import { useEffect } from "react";
import { Plan, Notch, Footer } from "../ui";

export default function NotFound() {
  useEffect(() => {
    document.title = "Not found · Moulay Ali";
  }, []);
  return (
    <>
      <div className="mx-auto flex w-full max-w-[1440px] flex-col items-center px-5 pt-32 pb-40 md:px-20">
        <Plan name="message" className="text-center">
          <p data-field-clear className="label text-[12px] text-ink-soft">Error 404</p>
          <h1 data-field-clear className="mt-4 text-[32px] leading-tight text-ink md:text-[44px]">This page does not exist.</h1>
          <p data-field-clear className="mt-4 text-[15px] text-ink-soft">The address may be mistyped, or the page has moved.</p>
          <div className="mt-10">
            <Notch to="/" size="md" tone="ink">
              Back to home
            </Notch>
          </div>
        </Plan>
      </div>
      <Footer />
    </>
  );
}

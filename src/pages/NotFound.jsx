import { useEffect } from "react";
import { Plan, Notch, Footer } from "../ui";

export default function NotFound() {
  useEffect(() => {
    document.title = "Not found · Ali Sakurai El Idrissi";
  }, []);
  return (
    <>
      <div className="mx-auto flex w-full max-w-[1440px] flex-col items-center px-5 pt-32 pb-40 md:px-20">
        <Plan name="message" className="text-center">
          <p className="label text-[12px] text-ink-soft">Error 404</p>
          <h1 className="mt-4 text-[32px] leading-tight text-ink md:text-[44px]">I couldn&apos;t find this page.</h1>
          <p className="mt-4 text-[15px] text-ink-soft">The address might be mistyped, or I moved the page somewhere else.</p>
          <div className="mt-10">
            <Notch to="/" size="md" tone="ink">
              Back to home
            </Notch>
          </div>
        </Plan>
      </div>
      <div data-grid-zone="contact">
        <Footer />
      </div>
    </>
  );
}

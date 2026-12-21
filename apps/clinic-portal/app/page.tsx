import Image from 'next/image';
import vetoraLogo from './assets/vetora-logo.png';

export default function ClinicPortalHome() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f3f6fb] px-4 py-10 text-[#18264b]">
      <section className="w-full max-w-2xl rounded-[18px] border border-[#dce5ef] bg-white p-6 shadow-[0_3px_9px_rgba(32,57,87,.065)] sm:p-9">
        <p className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
          <Image src={vetoraLogo} alt="" width={32} height={36} unoptimized />
          Vetora
        </p>
        <h1 className="mt-5 text-[26px] leading-tight font-bold tracking-tight">
          Портал клиники
        </h1>
        <p className="mt-3 max-w-xl text-base leading-relaxed text-[#41536d]">
          Откройте ссылку своего филиала. Доступные разделы зависят от вашей роли в клинике.
        </p>
      </section>
    </main>
  );
}

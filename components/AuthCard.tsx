import { Navbar } from './Navbar';

export function AuthCard({
  title,
  subtitle,
  children,
  wide = false,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-slate-100 px-4 pt-16">
        <div className={`mx-auto mt-10 w-full ${wide ? 'max-w-[880px]' : 'max-w-[580px]'}`}>
          <div className="rounded-2xl bg-white px-10 py-10 shadow-sm">
            <h1 className="text-4xl font-bold leading-tight text-slate-900">{title}</h1>
            <p className="mt-2 text-[15px] text-slate-500">{subtitle}</p>
            <div className="mt-8">{children}</div>
          </div>
        </div>
      </main>
    </>
  );
}

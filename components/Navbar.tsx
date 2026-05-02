export function Navbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
        <span className="text-lg font-bold text-slate-900">2FA System</span>
        <span className="text-sm text-slate-400">React • Next.js • MongoDB</span>
      </div>
    </nav>
  );
}

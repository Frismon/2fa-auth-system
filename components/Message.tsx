export function Message({ type = 'info', children }: { type?: 'info' | 'error' | 'success'; children: React.ReactNode }) {
  const styles = {
    info: 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
    error: 'border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-200',
    success: 'border-green-200 bg-green-50 text-green-700 dark:border-green-900 dark:bg-green-950 dark:text-green-200'
  }[type];

  return <div className={`rounded-xl border p-3 text-sm ${styles}`}>{children}</div>;
}

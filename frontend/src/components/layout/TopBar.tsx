interface TopBarProps {
  title: string;
}

export default function TopBar({ title }: TopBarProps) {
  return (
    <header className="bg-bg-card px-6 py-3 border-b border-border flex items-center justify-between">
      <h1 className="text-base font-semibold text-text-primary">{title}</h1>
      <div className="flex items-center gap-3">
        <span className="text-[11px] text-text-secondary">
          Обновлено только что
        </span>
        <div className="w-8 h-8 bg-wb-purple-light rounded-full flex items-center justify-center text-[13px] font-semibold text-wb-purple">
          АК
        </div>
      </div>
    </header>
  );
}

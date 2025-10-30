interface AdPlaceholderProps {
  slot: string;
  size: 'leaderboard' | 'rectangle' | 'billboard' | 'skyscraper';
  label?: string;
}

export function AdPlaceholder({ slot, size, label = 'Advertisement' }: AdPlaceholderProps) {
  const dimensions = {
    leaderboard: 'h-[90px] max-w-[728px]',
    rectangle: 'h-[250px] max-w-[300px]',
    billboard: 'h-[250px] max-w-[970px]',
    skyscraper: 'h-[600px] max-w-[160px]',
  };

  return (
    <div className="flex justify-center">
      <div
        className={`${dimensions[size]} w-full mx-auto bg-gradient-to-br from-muted/30 to-muted/10 border border-dashed border-border/50 rounded-xl flex flex-col items-center justify-center gap-2 hover:border-primary/30 transition-colors group`}
        data-ad-slot={slot}
      >
        <p className="text-xs text-muted-foreground/60 uppercase tracking-wider">
          {label}
        </p>
        <p className="text-xs text-muted-foreground/40 font-mono">
          {size} • {slot}
        </p>
        {/* Replace this with your actual ad code */}
        <div className="text-xs text-muted-foreground/30 mt-2 px-4 text-center">
          {/* Google AdSense or your ad network code goes here */}
          Ad space available
        </div>
      </div>
    </div>
  );
}
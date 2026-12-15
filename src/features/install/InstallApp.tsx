import { CheckCircle2, Download, EllipsisVertical, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { toast } from '@/components/ui/Toast';
import { promptInstall, useInstall } from '@/lib/install';
import { cn } from '@/lib/cn';

async function install() {
  const accepted = await promptInstall();
  if (accepted) toast('FitTrack is being added to your home screen');
}

/** Compact header button. Only shows when the browser offers installation. */
export function InstallButton({ className }: { className?: string }) {
  const { canPrompt, installed } = useInstall();
  if (!canPrompt || installed) return null;
  return (
    <Button size="sm" variant="outline" className={className} onClick={install} icon={<Download className="h-3.5 w-3.5" />}>
      Install<span className="hidden sm:inline"> app</span>
    </Button>
  );
}

/** Settings panel: install button, or manual steps when the browser has not offered a prompt. */
export function InstallPanel() {
  const { canPrompt, installed } = useInstall();
  return (
    <div className="rounded-2xl border border-border bg-ink-800 p-4">
      <div className="flex items-start gap-3">
        <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl', installed ? 'bg-lime-400 text-on-accent' : 'bg-ink-700 text-fg-muted')}>
          {installed ? <CheckCircle2 className="h-5 w-5" /> : <Smartphone className="h-5 w-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{installed ? 'Installed on this device' : 'Install FitTrack'}</p>
          <p className="mt-0.5 text-xs text-fg-muted">
            {installed
              ? 'You are using the app version. Open it from your home screen any time, even offline.'
              : 'Add FitTrack to your home screen. It opens full screen like an app and works offline.'}
          </p>
        </div>
        {canPrompt && !installed && <Button size="sm" onClick={install} icon={<Download className="h-3.5 w-3.5" />}>Install</Button>}
      </div>
      {!canPrompt && !installed && (
        <ol className="mt-4 space-y-2 border-t border-border pt-4 text-xs text-fg-muted">
          <li className="flex gap-2"><span className="num grid h-5 w-5 shrink-0 place-items-center rounded-full bg-ink-700 text-[11px] font-bold text-fg">1</span>
            <span>Open this page in <b className="text-fg">Chrome</b> on your Android phone.</span></li>
          <li className="flex gap-2"><span className="num grid h-5 w-5 shrink-0 place-items-center rounded-full bg-ink-700 text-[11px] font-bold text-fg">2</span>
            <span className="flex flex-wrap items-center gap-1">Tap the menu <EllipsisVertical className="inline h-3.5 w-3.5" /> at the top right.</span></li>
          <li className="flex gap-2"><span className="num grid h-5 w-5 shrink-0 place-items-center rounded-full bg-ink-700 text-[11px] font-bold text-fg">3</span>
            <span>Choose <b className="text-fg">Install app</b> or <b className="text-fg">Add to Home screen</b>.</span></li>
        </ol>
      )}
    </div>
  );
}

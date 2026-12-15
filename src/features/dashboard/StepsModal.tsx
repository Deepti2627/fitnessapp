import { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Chip';
import { toast } from '@/components/ui/Toast';
import { useAppStore } from '@/store/useAppStore';
import { StepCounterPanel } from '@/features/steps/StepCounter';
import { todayKey } from '@/lib/date';

export function StepsModal({ open, onClose, date }: { open: boolean; onClose: () => void; date: string }) {
  const current = useAppStore((s) => s.activity[date]?.steps ?? 0);
  const addSteps = useAppStore((s) => s.addSteps);
  const setSteps = useAppStore((s) => s.setSteps);
  const [mode, setMode] = useState<'add' | 'set'>('add');
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { if (open) { setValue(''); setError(''); } }, [open]);

  const submit = () => {
    const n = Number(value);
    if (!value.trim() || !Number.isFinite(n) || n < 0 || !Number.isInteger(n)) return setError('Enter a whole number of steps.');
    if (n > 100000) return setError('That is more than 100,000 steps. Please check the number.');
    if (mode === 'add') addSteps(date, n); else setSteps(date, n);
    toast(mode === 'add' ? `Added ${n.toLocaleString()} steps` : `Steps set to ${n.toLocaleString()}`);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Log steps" description={`Current total: ${current.toLocaleString()} steps`} size="sm"
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={submit}>Save</Button></>}>
      {date === todayKey() && <div className="mb-5"><StepCounterPanel compact /></div>}
      <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-4">
        <Segmented value={mode} onChange={setMode} options={[{ value: 'add', label: 'Add steps' }, { value: 'set', label: 'Set total' }]} />
        <Input autoFocus label={mode === 'add' ? 'Steps to add' : 'Total steps today'} type="number" inputMode="numeric" min={0} value={value}
          onChange={(e) => { setValue(e.target.value); setError(''); }} error={error} placeholder="e.g. 2500" />
        {mode === 'add' && (
          <div className="flex gap-2">
            {[500, 1000, 2500, 5000].map((n) => (
              <button key={n} type="button" onClick={() => setValue(String(n))} className="num h-8 flex-1 rounded-lg bg-white/[0.05] text-xs font-semibold text-fg-muted hover:bg-white/10 hover:text-fg">+{n.toLocaleString()}</button>
            ))}
          </div>
        )}
        <p className="text-xs text-fg-subtle">Walked with the app closed? Add those steps here from your phone's health app or your watch.</p>
      </form>
    </Modal>
  );
}

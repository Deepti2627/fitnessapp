import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '@/components/ui/Feedback';
import { Segmented } from '@/components/ui/Chip';
import { LibraryTab } from '@/features/workouts/LibraryTab';
import { PlanTab } from '@/features/workouts/PlanTab';
import { GeneratorTab } from '@/features/workouts/GeneratorTab';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

type Tab = 'library' | 'plan' | 'generator';
const TABS: Tab[] = ['library', 'plan', 'generator'];

export default function Workouts() {
  useDocumentTitle('Workouts');
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab') as Tab | null;
  const tab: Tab = raw && TABS.includes(raw) ? raw : 'library';
  const go = (t: Tab) => setParams(t === 'library' ? {} : { tab: t }, { replace: true });

  return (
    <div>
      <PageHeader eyebrow="Train" title="Workouts" description="Browse guided workouts, follow your weekly plan or generate a new one tailored to you."
        actions={<Segmented value={tab} onChange={go} options={[{ value: 'library', label: 'Library' }, { value: 'plan', label: 'My plan' }, { value: 'generator', label: 'Smart generator' }]} />} />
      {tab === 'library' && <LibraryTab />}
      {tab === 'plan' && <PlanTab onGenerate={() => go('generator')} />}
      {tab === 'generator' && <GeneratorTab onPlanSaved={() => go('plan')} />}
    </div>
  );
}

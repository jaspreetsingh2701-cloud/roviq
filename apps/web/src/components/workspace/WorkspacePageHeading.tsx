import { GuestPreviewBanner } from '@/components/GuestPreviewBanner';
import { WorkspaceProgress } from './WorkspaceProgress';

interface WorkspacePageHeadingProps {
  currentStep: number;
  guestMode: boolean;
  onExitGuest: () => void;
}
const TITLES = ['Build your resume', 'Review your details', 'Improve your ATS match', 'Choose a template'];
const DESCRIPTIONS = [
  'Start with your existing resume. We’ll organise the content so you can review it.',
  'Check extracted details and make corrections before saving.',
  'See how edits may affect your resume’s ATS readiness.',
  'Choose a clean, readable layout and export your resume.',
];

export function WorkspacePageHeading({ currentStep, guestMode, onExitGuest }: WorkspacePageHeadingProps) {
  return <div className="workspace-page-heading mb-7">
    <p className="workspace-eyebrow">RESUME WORKSPACE</p>
    <h1 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">{TITLES[currentStep]}</h1>
    <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{DESCRIPTIONS[currentStep]}</p>
    <WorkspaceProgress currentStep={currentStep}/>
    {guestMode && <GuestPreviewBanner onExit={onExitGuest}/>}
  </div>;
}

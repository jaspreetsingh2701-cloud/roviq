interface WorkspaceProgressProps { currentStep: number; }
const STEPS = ['Upload', 'Review', 'Improve', 'Export'];

export function WorkspaceProgress({ currentStep }: WorkspaceProgressProps) {
  return <nav className="workspace-progress" aria-label={`Resume workflow: step ${currentStep + 1} of 4`}>
    {STEPS.map((label, index) => <div key={label} className={`workspace-progress-step ${index <= currentStep ? 'is-complete' : ''} ${index === currentStep ? 'is-current' : ''}`}>
      <span>{index < currentStep ? '✓' : index + 1}</span><small>{label}</small>
    </div>)}
  </nav>;
}

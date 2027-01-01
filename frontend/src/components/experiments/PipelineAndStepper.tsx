/**
 * Shared Reactive Pipeline Flow Bar & "How This Model Works" Collapsible Stepper
 */
import {
  PIPELINE_STAGES,
  MODEL_WORKING_STEPS,
  useExperimentPipelineStore,
  type ExperimentTopic,
} from '../../stores/experimentPipelineStore';

interface PipelineFlowBarProps {
  topic: ExperimentTopic;
  metricsLabel?: string;
}

export function PipelineFlowBar({ topic, metricsLabel }: PipelineFlowBarProps) {
  const { pipelineStage, isAnimating, schemaSummary, triggerPipeline } = useExperimentPipelineStore();
  const activeIdx = PIPELINE_STAGES.findIndex(s => s.id === pipelineStage);

  return (
    <div
      className="card"
      style={{
        padding: 'var(--space-3) var(--space-4)',
        marginBottom: 'var(--space-4)',
        background: 'var(--surface)',
        border: '1px solid var(--border-light)',
        borderRadius: 'var(--radius-lg)',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '8px',
          marginBottom: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span
            style={{
              fontSize: '10px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: 'var(--green-dark)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
            }}
          >
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: isAnimating ? '#E87545' : '#10B981',
                boxShadow: isAnimating ? '0 0 8px #E87545' : 'none',
                transition: 'all 0.2s ease',
              }}
            />
            Continuous Reactive Pipeline
          </span>
          <span className="badge badge-muted" style={{ fontSize: '10px' }}>
            {schemaSummary[topic]}
          </span>
          {metricsLabel && (
            <span className="badge badge-green" style={{ fontSize: '10px' }}>
              {metricsLabel}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => triggerPipeline(topic, 'input')}
          className="btn btn-secondary btn-sm"
          style={{ fontSize: '10px', padding: '2px 10px' }}
          title="Replay full end-to-end pipeline animation"
        >
          ↻ Replay Pipeline Flow
        </button>
      </div>

      {/* 5-Stage Connected Flow */}
      <div
        className="min-w-0"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
          gap: '6px',
          width: '100%',
        }}
      >
        {PIPELINE_STAGES.map((st, idx) => {
          const isCurrent = idx === activeIdx;
          const isPassed = idx < activeIdx;
          return (
            <div key={st.id} className="min-w-0" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <div
                className="min-w-0"
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '5px 8px',
                  borderRadius: 'var(--radius-md)',
                  border: isCurrent
                    ? '1.5px solid var(--accent)'
                    : isPassed
                      ? '1px solid var(--green-light)'
                      : '1px solid var(--border-light)',
                  background: isCurrent
                    ? 'var(--accent-pale)'
                    : isPassed
                      ? 'var(--green-pale)'
                      : 'var(--bg)',
                  transition: 'all 0.22s ease',
                }}
              >
                <span style={{ fontSize: '12px', flexShrink: 0 }}>{st.icon}</span>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: isCurrent || isPassed ? 700 : 500,
                    color: isCurrent
                      ? 'var(--accent-dark)'
                      : isPassed
                        ? 'var(--green-dark)'
                        : 'var(--text-muted)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {idx + 1}. {st.label}
                </span>
              </div>
              {idx < PIPELINE_STAGES.length - 1 && (
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    color: isPassed ? 'var(--green)' : 'var(--text-disabled)',
                    transition: 'color 0.2s ease',
                    flexShrink: 0,
                  }}
                >
                  →
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface HowModelWorksDrawerProps {
  selectedModel: ExperimentTopic;
  selectedDlModelName?: string;
}

export function HowModelWorksDrawer({ selectedModel, selectedDlModelName }: HowModelWorksDrawerProps) {
  const {
    activeAlgoStep,
    isStepperOpen,
    setStepperOpen,
    isAnimating,
    triggerPipeline,
  } = useExperimentPipelineStore();

  // Bound directly to active selectedModel state without stale memoized arrays or hardcoded defaults
  const steps = MODEL_WORKING_STEPS[selectedModel];

  return (
    <div
      className="min-w-0"
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg)',
        marginBottom: 'var(--space-3)',
        overflow: 'hidden',
      }}
    >
      {/* Collapsible Header */}
      <button
        type="button"
        onClick={() => setStepperOpen(!isStepperOpen)}
        aria-expanded={isStepperOpen}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '6px',
          padding: '8px 10px',
          background: 'rgba(40, 89, 76, 0.06)',
          border: 'none',
          borderBottom: isStepperOpen ? '1px solid var(--border-light)' : 'none',
          cursor: 'pointer',
          textAlign: 'left',
        }}
      >
        <div className="min-w-0" style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '12px' }}>🧭</span>
          <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--green-dark)' }}>
            How This Model Works
          </span>
          <span className="badge badge-muted" style={{ fontSize: '9px', padding: '1px 5px' }}>
            {steps.length} Steps
          </span>
          {selectedDlModelName && (
            <span className="badge badge-green" style={{ fontSize: '9px', padding: '1px 5px', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {selectedDlModelName}
            </span>
          )}
          {isAnimating && (
            <span className="badge badge-orange" style={{ fontSize: '9px', padding: '1px 5px' }}>
              Running…
            </span>
          )}
        </div>
        <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 600, flexShrink: 0 }}>
          {isStepperOpen ? '▲ Collapse' : '▼ Expand'}
        </span>
      </button>

      {/* Stepper Body */}
      {isStepperOpen && (
        <div style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
          {steps.map((step, idx) => {
            const isActive = idx === activeAlgoStep;
            const isCompleted = idx < activeAlgoStep;

            return (
              <div
                key={`${selectedModel}-step-${idx}`}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '7px',
                  padding: '5px 7px',
                  borderRadius: 'var(--radius-md)',
                  background: isActive
                    ? 'var(--accent-pale)'
                    : isCompleted
                      ? 'rgba(16, 185, 129, 0.07)'
                      : 'var(--bg)',
                  border: isActive
                    ? '1px solid rgba(232, 117, 69, 0.55)'
                    : isCompleted
                      ? '1px solid rgba(16, 185, 129, 0.25)'
                      : '1px solid var(--border-light)',
                  transition: 'all 0.22s ease',
                }}
              >
                <div
                  style={{
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '9px',
                    fontWeight: 700,
                    marginTop: '1px',
                    background: isActive
                      ? 'var(--accent)'
                      : isCompleted
                        ? 'var(--green)'
                        : 'var(--border)',
                    color: isActive || isCompleted ? '#fff' : 'var(--text-secondary)',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {isCompleted ? '✓' : idx + 1}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: '10.5px',
                      fontWeight: 700,
                      color: isActive ? 'var(--accent-dark)' : 'var(--text-primary)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <span>{step.title}</span>
                    {isActive && (
                      <span style={{ fontSize: '8.5px', textTransform: 'uppercase', color: 'var(--accent-dark)', flexShrink: 0 }}>
                        ● Active
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '9.5px', color: 'var(--text-secondary)', lineHeight: 1.35, marginTop: '1px' }}>
                    {step.detail}
                  </div>
                </div>
              </div>
            );
          })}

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '2px' }}>
            <button
              type="button"
              onClick={() => triggerPipeline(selectedModel, 'input')}
              className="btn btn-ghost btn-sm"
              style={{ fontSize: '9.5px', padding: '2px 8px', color: 'var(--green-dark)' }}
            >
              ▶ Trace Execution Steps
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

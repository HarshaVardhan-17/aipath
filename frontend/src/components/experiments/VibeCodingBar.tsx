/**
 * "Open in VS Code & Vibe Coding" Bar & Modal
 * Provides working VS Code Desktop / Web deep links and copies a live,
 * structured Vibe-Coding prompt containing the active model, dataset schema,
 * algorithm steps, and requested feature to the clipboard.
 */
import { useState, useEffect, useMemo } from 'react';
import {
  useExperimentPipelineStore,
  MODEL_WORKING_STEPS,
  type ExperimentTopic,
} from '../../stores/experimentPipelineStore';
import { DL_MODELS } from './dlModels';

const DEFAULT_REPO_SLUG = 'HarshaVardhan-17/aipath';

const TOPIC_DISPLAY_NAMES: Record<ExperimentTopic, string> = {
  'decision-tree': 'Decision Tree',
  'random-forest': 'Random Forest',
  'linear-regression': 'Linear Regression',
  'kmeans': 'K-Means Clustering',
  'knn': 'K-Nearest Neighbors (KNN)',
  'cnn': 'CNN Visual Filters',
  'nn-activations': 'Neural Network Activations',
  'nlp-sentiment': 'NLP Sentiment Analysis',
  'genai-sampling': 'Gen AI Sampling',
  'ai-agent': 'AI Agent (ReAct Loop)',
};

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function VibeCodingBar() {
  const { activeTopic, selectedDlModels, schemaSummary } = useExperimentPipelineStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [repoSlug, setRepoSlug] = useState<string>(() => {
    try {
      return localStorage.getItem('aipath_vscode_repo_slug') || DEFAULT_REPO_SLUG;
    } catch {
      return DEFAULT_REPO_SLUG;
    }
  });
  const [requestedFeature, setRequestedFeature] = useState<string>(
    'Build an interactive evaluation module with automated unit tests, real dataset preprocessing, and clean visualization.'
  );

  const cleanRepo = useMemo(() => {
    const trimmed = repoSlug.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '').replace(/^\/+|\/+$/g, '');
    return trimmed.includes('/') ? trimmed : DEFAULT_REPO_SLUG;
  }, [repoSlug]);

  const vsCodeDesktopHref = `vscode://vscode.git/clone?url=https://github.com/${cleanRepo}.git`;
  const vsCodeWebHref = `https://vscode.dev/github/${cleanRepo}`;

  const activeDlId = selectedDlModels[activeTopic];
  const dlModel = (DL_MODELS[activeTopic] || []).find(m => m.id === activeDlId) || (DL_MODELS[activeTopic] || [])[0];
  const modelDisplayName = TOPIC_DISPLAY_NAMES[activeTopic] || activeTopic;
  const currentSchema = schemaSummary[activeTopic] || 'Auto-detected input schema';
  const localWorkspaceHref = 'vscode://file/c:/Users/HP/OneDrive/Documents/internships/New%20folder/aipath';

  const structuredPrompt = useMemo(() => {
    const steps = MODEL_WORKING_STEPS[activeTopic] || [];
    const stepsList = steps.map((s, idx) => `${idx + 1}. ${s.title} — ${s.detail}`).join('\n');
    return [
      `# Vibe-Coding Task: ${modelDisplayName}${dlModel ? ` (${dlModel.name})` : ''}`,
      '',
      '## Selected Model',
      `- Experiment Model: ${modelDisplayName}`,
      dlModel ? `- Deep Learning Architecture: ${dlModel.name} (${dlModel.tag}, ${dlModel.parameterCount})` : '',
      dlModel ? `- Mechanism: ${dlModel.mechanism}` : '',
      '',
      '## Current Dataset / Input Schema',
      `- ${currentSchema}`,
      '',
      '## Working Algorithm Steps',
      stepsList,
      '',
      '## Requested Feature',
      requestedFeature.trim() || 'Implement and extend this experiment end-to-end with tests and clean UI.',
      '',
      '## Implementation Notes',
      '- Match existing repository patterns (`frontend/` React + TypeScript, `backend/` FastAPI).',
      '- Include clean input validation, edge-case handling, and verification tests.',
    ]
      .filter(Boolean)
      .join('\n');
  }, [activeTopic, modelDisplayName, dlModel, currentSchema, requestedFeature]);

  useEffect(() => {
    if (!toastVisible) return;
    const t = window.setTimeout(() => setToastVisible(false), 3200);
    return () => window.clearTimeout(t);
  }, [toastVisible]);

  const handleRepoChange = (val: string) => {
    setRepoSlug(val);
    try {
      localStorage.setItem('aipath_vscode_repo_slug', val);
    } catch {}
  };

  const handleCopyPrompt = async () => {
    const ok = await copyTextToClipboard(structuredPrompt);
    if (ok) {
      setToastVisible(true);
    }
  };

  return (
    <>
      {/* Inline Studio Bar */}
      <div
        className="card min-w-0"
        style={{
          padding: 'var(--space-3) var(--space-4)',
          marginBottom: 'var(--space-4)',
          background: 'linear-gradient(90deg, rgba(23, 42, 42, 0.96) 0%, rgba(40, 89, 76, 0.96) 100%)',
          color: '#FFFCF5',
          border: '1px solid #28594C',
          borderRadius: 'var(--radius-lg)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <div className="min-w-0" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '15px' }}>💻</span>
            <strong style={{ fontSize: '12px', color: '#FFFCF5', letterSpacing: '0.02em' }}>
              Open in VS Code &amp; Vibe Coding
            </strong>
            <span
              className="badge"
              style={{
                background: 'rgba(216, 223, 166, 0.18)',
                color: '#D8DFA6',
                fontSize: '10px',
                maxWidth: '100%',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {modelDisplayName}{dlModel ? ` • ${dlModel.name}` : ''}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <a
              href={localWorkspaceHref}
              className="btn btn-sm"
              style={{
                background: 'rgba(255, 252, 245, 0.14)',
                color: '#FFFCF5',
                border: '1px solid rgba(255, 252, 245, 0.28)',
                fontSize: '11px',
                fontWeight: 600,
                padding: '4px 10px',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
              title="Open your local AIPath workspace folder directly in VS Code"
            >
              <span>📂</span>
              <span>Open Local Folder</span>
            </a>
            <a
              href={vsCodeDesktopHref}
              className="btn btn-sm"
              style={{
                background: '#FFFCF5',
                color: '#172A2A',
                fontSize: '11px',
                fontWeight: 600,
                padding: '4px 10px',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
              title={`Clone ${cleanRepo} in VS Code Desktop`}
            >
              <span>🖥️</span>
              <span>Open in VS Code Desktop</span>
            </a>

            <a
              href={vsCodeWebHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-sm"
              style={{
                background: 'rgba(255, 255, 255, 0.14)',
                color: '#FFFCF5',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                fontSize: '11px',
                fontWeight: 600,
                padding: '4px 10px',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
              title={`Open ${cleanRepo} in vscode.dev`}
            >
              <span>🌐</span>
              <span>Open in VS Code Web ↗</span>
            </a>

            <button
              type="button"
              onClick={handleCopyPrompt}
              className="btn btn-primary btn-sm"
              style={{
                fontSize: '11px',
                fontWeight: 600,
                padding: '4px 10px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <span>📋</span>
              <span>Copy Current Experiment as Vibe-Coding Prompt</span>
            </button>

            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="btn btn-sm"
              style={{
                background: 'transparent',
                color: '#D8DFA6',
                border: '1px dashed rgba(216, 223, 166, 0.45)',
                fontSize: '11px',
                padding: '4px 8px',
              }}
              title="Customize feature request, GitHub repo, or preview prompt"
            >
              ⚙️ Prompt &amp; Repo
            </button>
          </div>
        </div>
      </div>

      {/* Modal for Customizing Feature Request, Repo URL, and Previewing Prompt */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Open in VS Code and Vibe Coding"
          onClick={() => setModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(17, 28, 28, 0.65)',
            backdropFilter: 'blur(4px)',
            zIndex: 2500,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 'var(--space-4)',
          }}
        >
          <div
            className="card min-w-0"
            onClick={e => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '680px',
              maxHeight: '90vh',
              overflowY: 'auto',
              background: 'var(--surface)',
              borderRadius: 'var(--radius-xl)',
              padding: 'var(--space-6)',
              boxShadow: 'var(--shadow-xl)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)', gap: '12px' }}>
              <div>
                <div className="section-label">IDE &amp; AI Pair Programming</div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', margin: '2px 0 0' }}>
                  💻 Open in VS Code &amp; Vibe Coding
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="btn btn-ghost btn-sm"
                aria-label="Close modal"
                style={{ fontSize: '16px' }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              <div>
                <label className="form-label" style={{ fontSize: '11px', fontWeight: 700 }}>
                  GitHub Repository (<code>owner/repo</code>)
                </label>
                <input
                  type="text"
                  value={repoSlug}
                  onChange={e => handleRepoChange(e.target.value)}
                  placeholder="HarshaVardhan-17/aipath"
                  className="form-input"
                  style={{ fontSize: '12px', fontFamily: 'var(--font-mono)' }}
                />
                <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  Desktop link: <code>{vsCodeDesktopHref}</code>
                </div>
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '11px', fontWeight: 700 }}>
                  Requested Feature (included in copied prompt)
                </label>
                <input
                  type="text"
                  value={requestedFeature}
                  onChange={e => setRequestedFeature(e.target.value)}
                  className="form-input"
                  style={{ fontSize: '12px' }}
                />
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '11px', fontWeight: 700 }}>
                  Generated Vibe-Coding Prompt Preview
                </label>
                <pre
                  style={{
                    background: '#132121',
                    color: '#E0EDE8',
                    padding: 'var(--space-3)',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '11px',
                    fontFamily: 'var(--font-mono)',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    maxHeight: '220px',
                    overflowY: 'auto',
                    margin: 0,
                  }}
                >
                  {structuredPrompt}
                </pre>
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', paddingTop: 'var(--space-2)' }}>
                <a
                  href={vsCodeDesktopHref}
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: '11px', textDecoration: 'none' }}
                >
                  🖥️ Open in VS Code Desktop
                </a>
                <a
                  href={vsCodeWebHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: '11px', textDecoration: 'none' }}
                >
                  🌐 Open in VS Code Web ↗
                </a>
                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="btn btn-primary btn-sm"
                  style={{ fontSize: '11px', marginLeft: 'auto' }}
                >
                  📋 Copy Current Experiment as Vibe-Coding Prompt
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastVisible && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            zIndex: 3000,
            background: '#172A2A',
            color: '#FFFCF5',
            border: '1.5px solid #10B981',
            borderRadius: 'var(--radius-lg)',
            padding: '10px 16px',
            boxShadow: 'var(--shadow-xl)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: 'var(--text-sm)',
            fontWeight: 600,
            animation: 'fadeInUp 0.2s ease',
          }}
        >
          <span>✅</span>
          <span>Prompt copied! Paste in VS Code.</span>
        </div>
      )}
    </>
  );
}

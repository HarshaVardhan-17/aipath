/**
 * AIPath Experiment Studio — Continuous Reactive End-to-End Pipeline
 *
 * Connected Pipeline Architecture:
 * Data Input -> Preprocessing / Schema Mapping -> Model Training / Fit -> Live Visualization -> Prediction & Challenge
 *
 * Strict 3-Column Layout across all 10 Interactive Labs:
 * [ Left: Student Input / DL Model & Stepper ] | [ Center: Glass Box Mechanism ] | [ Right: Live Output & Challenge ]
 *
 * Also preserves the "Roadmap with Open Sources" tab cleanly without affecting active experiment state.
 */

import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { RoadmapWithOpenSources } from '../components/roadmap/RoadmapWithOpenSources';
import {
  useExperimentPipelineStore,
  type ExperimentTopic,
} from '../stores/experimentPipelineStore';
import {
  PipelineFlowBar,
} from '../components/experiments/PipelineAndStepper';
import {
  DL_MODELS,
  DlModelSelector,
  DlGlassBoxVisual,
  DlLiveOutputBadge,
} from '../components/experiments/dlModels';
import { ResponsiveVizFrame } from '../components/experiments/ResponsiveVizFrame';
import { VibeCodingBar } from '../components/experiments/VibeCodingBar';

export { DL_MODELS, DlModelSelector, DlGlassBoxVisual, DlLiveOutputBadge };
export type { ExperimentTopic };

interface TopicMeta {
  id: ExperimentTopic;
  name: string;
  icon: string;
  group: 'tabular' | 'interactive';
  category: string;
  tagline: string;
}

const TOPICS: TopicMeta[] = [
  { id: 'decision-tree', name: 'Decision Tree', icon: '🌳', group: 'tabular', category: 'Tabular ML', tagline: 'Recursive branching tree with dynamic CSV Gini impurity splits & active path lighting' },
  { id: 'random-forest', name: 'Random Forest', icon: '🌲', group: 'tabular', category: 'Tabular ML', tagline: 'Wisdom of the crowd: bootstrapped mini-trees voting on real CSV classes & stability test' },
  { id: 'linear-regression', name: 'Linear Regression', icon: '📈', group: 'tabular', category: 'Tabular ML', tagline: 'Ordinary Least Squares with dynamic CSV axes, click-to-plot & residual error lines' },
  { id: 'kmeans', name: 'K-Means Clustering', icon: '🫧', group: 'tabular', category: 'Tabular ML', tagline: 'Centroid migration with Auto-Run / Pause / Step convergence on uploaded 2D data' },
  { id: 'knn', name: 'K-Nearest Neighbors', icon: '🎯', group: 'tabular', category: 'Tabular ML', tagline: 'Drag the query star through custom CSV coordinates with expanding radar circle' },
  { id: 'cnn', name: 'CNN Visual Filters', icon: '👁️', group: 'interactive', category: 'Vision', tagline: 'Normalized 28×28 pad, preset shapes, webcam capture, 3×3 kernels & 2×2 max pooling' },
  { id: 'nn-activations', name: 'NN Activations', icon: '🧠', group: 'interactive', category: 'Deep Learning', tagline: 'Synaptic network graph, input/bias sliders, transfer curve & derivative gradient' },
  { id: 'nlp-sentiment', name: 'NLP Sentiment', icon: '📝', group: 'interactive', category: 'NLP', tagline: '1-click review pills, slang/sarcasm live text, negator flip & probability gauge' },
  { id: 'genai-sampling', name: 'Gen AI Sampling', icon: '⚡', group: 'interactive', category: 'Generative AI', tagline: 'Story starters, Temperature + Top-K + Top-P nucleus filtering & live token sampling' },
  { id: 'ai-agent', name: 'AI Agent (ReAct)', icon: '🤖', group: 'interactive', category: 'AI Agents', tagline: 'Goal-aware Thought → Action → Observation timeline with Auto-Run / Pause / Step & tool toggles' },
];

// ─── UTILITY: CLIENT-SIDE CSV PARSER & METADATA EXTRACTOR ────────────────────

export interface ParsedCSV {
  headers: string[];
  rows: Record<string, any>[];
  targetCol: string;
}

export function parseClientCSV(text: string, maxRows = 500, maxCols = 5): ParsedCSV {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) {
    throw new Error('CSV must contain a header row and at least 1 data row.');
  }
  const rawHeaders = lines[0].split(',').map(h => h.trim().replace(/^["']|["']$/g, ''));
  const headers = rawHeaders.slice(0, maxCols);
  const rows = lines.slice(1, maxRows + 1).map(line => {
    const vals = line.split(',').map(v => v.trim().replace(/^["']|["']$/g, ''));
    const obj: Record<string, any> = {};
    headers.forEach((h, i) => {
      const val = vals[i] ?? '';
      obj[h] = !isNaN(Number(val)) && val !== '' ? Number(val) : val;
    });
    return obj;
  });
  return {
    headers,
    rows,
    targetCol: headers[headers.length - 1],
  };
}

export interface TabularDatasetOption {
  id: string;
  name: string;
  badge?: string;
  rows: Record<string, any>[];
  headers: string[];
  targetCol?: string;
}

export interface FeatureMeta {
  name: string;
  isNumeric: boolean;
  min: number;
  max: number;
  step: number;
  uniqueValues: string[];
}

export interface DatasetMeta {
  targetCol: string;
  featureCols: string[];
  uniqueClasses: string[];
  featureMetas: FeatureMeta[];
}

export function extractDatasetMeta(dataset: TabularDatasetOption): DatasetMeta {
  const allCols = dataset.headers.length > 0 ? dataset.headers : Object.keys(dataset.rows[0] || {});
  const targetCol = dataset.targetCol || allCols[allCols.length - 1] || 'Target';
  const featureCols = allCols.filter(c => c !== targetCol);

  const classSet = new Set<string>();
  dataset.rows.forEach(r => {
    const val = r[targetCol];
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      classSet.add(String(val).trim());
    }
  });
  const uniqueClasses = Array.from(classSet);

  const featureMetas: FeatureMeta[] = featureCols.map(col => {
    const vals = dataset.rows.map(r => r[col]).filter(v => v !== undefined && v !== null && v !== '');
    const numVals = vals.map(v => Number(v)).filter(v => !isNaN(v));
    const isNum = numVals.length > 0 && numVals.length >= vals.length * 0.8;
    if (isNum) {
      const min = Math.min(...numVals);
      const max = Math.max(...numVals);
      const range = max - min || 1;
      return {
        name: col,
        isNumeric: true,
        min: Number(min.toFixed(2)),
        max: Number(max.toFixed(2)),
        step: range > 20 ? 1 : Number((range / 30).toFixed(2)) || 0.1,
        uniqueValues: [],
      };
    } else {
      const unique = Array.from(new Set(vals.map(String))).slice(0, 8);
      return {
        name: col,
        isNumeric: false,
        min: 0,
        max: 0,
        step: 1,
        uniqueValues: unique.length > 0 ? unique : ['Value 1', 'Value 2'],
      };
    }
  });

  return {
    targetCol,
    featureCols,
    uniqueClasses: uniqueClasses.length > 0 ? uniqueClasses : ['Class A', 'Class B'],
    featureMetas,
  };
}

// Compute Gini impurity of a subset
function computeGini(rows: Record<string, any>[], targetCol: string): number {
  if (rows.length === 0) return 0;
  const counts: Record<string, number> = {};
  rows.forEach(r => {
    const lbl = String(r[targetCol] ?? '');
    counts[lbl] = (counts[lbl] || 0) + 1;
  });
  let sumSq = 0;
  Object.values(counts).forEach(c => {
    const p = c / rows.length;
    sumSq += p * p;
  });
  return 1 - sumSq;
}

// ─────────────────────────────────────────────────────────────────────────────
// REUSABLE COMPONENT 1: <TabularInputPanel />
// ─────────────────────────────────────────────────────────────────────────────

interface TabularInputPanelProps {
  title: string;
  subtitle: string;
  sampleDatasets: TabularDatasetOption[];
  activeDatasetId: string;
  onSelectDataset: (id: string) => void;
  onUploadCsv: (data: ParsedCSV) => void;
  customControls: React.ReactNode;
  activeRowsCount: number;
  topic: ExperimentTopic;
  selectedDlModelId: string;
  onSelectDlModel: (modelId: string) => void;
}

function TabularInputPanel({
  title,
  subtitle,
  sampleDatasets,
  activeDatasetId,
  onSelectDataset,
  onUploadCsv,
  customControls,
  activeRowsCount,
  topic,
  selectedDlModelId,
  onSelectDlModel,
}: TabularInputPanelProps) {
  const [viewMode, setViewMode] = useState<'interactive' | 'table' | 'upload'>('interactive');
  const [csvError, setCsvError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeDataset = sampleDatasets.find(d => d.id === activeDatasetId) || sampleDatasets[0];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvError(null);
    const reader = new FileReader();
    reader.onload = evt => {
      try {
        const text = String(evt.target?.result || '');
        const parsed = parseClientCSV(text);
        onUploadCsv(parsed);
        setViewMode('interactive');
      } catch (err: any) {
        setCsvError(err.message || 'Failed to parse CSV file.');
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="panel card min-w-0">
      <div className="panel-header">
        <span className="badge badge-muted">Step 1: Input & Data (Tabular)</span>
        <h3>{title}</h3>
        <p>{subtitle}</p>
      </div>

      {/* Dataset Picker & Upload Row */}
      <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
        <div style={{ flex: 1 }}>
          <label className="form-label" style={{ fontSize: '10px' }}>Sample Dataset Dropdown</label>
          <select
            value={activeDatasetId}
            onChange={e => onSelectDataset(e.target.value)}
            className="form-input"
            style={{ fontSize: '12px', padding: '6px 8px' }}
          >
            {sampleDatasets.map(d => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.rows.length} rows)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="form-label" style={{ fontSize: '10px' }}>Upload CSV</label>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn btn-secondary btn-sm"
            style={{ fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px', height: '33px' }}
            title="Max 5 columns, max 500 rows. Auto-detects last column as target."
          >
            <span>📁</span>
            <span>Upload</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
        </div>
      </div>

      {csvError && (
        <div className="alert alert-error" style={{ fontSize: '11px', padding: '6px 10px', marginBottom: 'var(--space-3)' }}>
          {csvError}
        </div>
      )}

      {/* Step 1 DL Architecture Selector + Collapsible "How This Model Works" Stepper */}
      <DlModelSelector
        topic={topic}
        selectedModelId={selectedDlModelId}
        onSelectModel={onSelectDlModel}
      />

      {/* Mode Switcher Tabs */}
      <div className="btn-group" style={{ marginBottom: 'var(--space-3)' }}>
        <button
          type="button"
          onClick={() => setViewMode('interactive')}
          className={`btn btn-sm ${viewMode === 'interactive' ? 'btn-green' : 'btn-ghost'}`}
          style={{ fontSize: '11px', flex: 1 }}
        >
          🎛️ Quick Edit
        </button>
        <button
          type="button"
          onClick={() => setViewMode('table')}
          className={`btn btn-sm ${viewMode === 'table' ? 'btn-green' : 'btn-ghost'}`}
          style={{ fontSize: '11px', flex: 1 }}
        >
          📊 Table ({activeRowsCount})
        </button>
        <button
          type="button"
          onClick={() => setViewMode('upload')}
          className={`btn btn-sm ${viewMode === 'upload' ? 'btn-green' : 'btn-ghost'}`}
          style={{ fontSize: '11px', flex: 1 }}
        >
          📥 CSV Guide
        </button>
      </div>

      {viewMode === 'interactive' && <div>{customControls}</div>}

      {viewMode === 'table' && (
        <div style={{ maxHeight: '240px', overflowY: 'auto', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', padding: '6px' }}>
          <table style={{ width: '100%', fontSize: '11px', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {activeDataset.headers.map((h, i) => (
                  <th key={h} style={{ textAlign: 'left', padding: '4px 6px', color: i === activeDataset.headers.length - 1 ? 'var(--accent)' : 'inherit' }}>
                    {h} {i === activeDataset.headers.length - 1 ? '★' : ''}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {activeDataset.rows.slice(0, 15).map((row, rIdx) => (
                <tr key={rIdx} style={{ borderBottom: '1px solid rgba(0,0,0,0.04)' }}>
                  {activeDataset.headers.map(h => (
                    <td key={h} style={{ padding: '3px 6px' }}>
                      {String(row[h])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {activeDataset.rows.length > 15 && (
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', textAlign: 'center', marginTop: '4px' }}>
              Showing first 15 of {activeDataset.rows.length} rows
            </div>
          )}
        </div>
      )}

      {viewMode === 'upload' && (
        <div style={{ fontSize: '11px', color: 'var(--text-secondary)', background: 'var(--bg-secondary)', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)' }}>
          <strong style={{ color: 'var(--text-primary)' }}>Student CSV Guidelines:</strong>
          <ul style={{ paddingLeft: '16px', margin: '4px 0 8px' }}>
            <li>Maximum <strong>5 columns</strong> and <strong>500 rows</strong>.</li>
            <li>Last column is <strong>automatically detected as target output label</strong>.</li>
            <li>Step 1, Step 2, and Step 3 automatically adapt to your CSV columns and values!</li>
          </ul>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn btn-secondary btn-sm"
            style={{ width: '100%' }}
          >
            Choose .CSV File From Computer
          </button>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// REUSABLE DYNAMIC FEATURE CONTROLS RENDERER
// ─────────────────────────────────────────────────────────────────────────────

interface DynamicFeatureControlsProps {
  featureMetas: FeatureMeta[];
  values: Record<string, any>;
  onChange: (colName: string, val: any) => void;
}

function DynamicFeatureControls({ featureMetas, values, onChange }: DynamicFeatureControlsProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      {featureMetas.map(f => (
        <div key={f.name} className="form-group" style={{ margin: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '3px' }}>
            <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{f.name}:</span>
            <strong style={{ color: 'var(--green-dark)' }}>{String(values[f.name] ?? '')}</strong>
          </div>

          {f.isNumeric ? (
            <div>
              <input
                type="range"
                min={f.min}
                max={f.max}
                step={f.step}
                value={values[f.name] ?? ((f.min + f.max) / 2)}
                onChange={e => onChange(f.name, parseFloat(e.target.value))}
                className="form-range"
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', color: 'var(--text-muted)' }}>
                <span>{f.min}</span>
                <span>{f.max}</span>
              </div>
            </div>
          ) : (
            <div className="btn-group" style={{ flexWrap: 'wrap', gap: '3px' }}>
              {f.uniqueValues.map(uVal => (
                <button
                  key={uVal}
                  type="button"
                  onClick={() => onChange(f.name, uVal)}
                  className={`btn btn-sm ${values[f.name] === uVal ? 'btn-green' : 'btn-secondary'}`}
                  style={{ fontSize: '10px', padding: '2px 8px', flex: '1 0 auto' }}
                >
                  {uVal}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. DECISION TREE LAB (Fully Dynamic to ANY CSV + Gini Impurity Split)
// ─────────────────────────────────────────────────────────────────────────────

const CRICKET_DATASET: TabularDatasetOption = {
  id: 'cricket',
  name: '🏏 Cricket Weather',
  headers: ['Outlook', 'Humidity', 'Wind', 'Play'],
  targetCol: 'Play',
  rows: [
    { Outlook: 'Sunny', Humidity: 'High', Wind: 'Weak', Play: 'No' },
    { Outlook: 'Sunny', Humidity: 'High', Wind: 'Strong', Play: 'No' },
    { Outlook: 'Overcast', Humidity: 'High', Wind: 'Weak', Play: 'Yes' },
    { Outlook: 'Rain', Humidity: 'High', Wind: 'Weak', Play: 'Yes' },
    { Outlook: 'Rain', Humidity: 'Normal', Wind: 'Weak', Play: 'Yes' },
    { Outlook: 'Rain', Humidity: 'Normal', Wind: 'Strong', Play: 'No' },
    { Outlook: 'Overcast', Humidity: 'Normal', Wind: 'Strong', Play: 'Yes' },
    { Outlook: 'Sunny', Humidity: 'High', Wind: 'Weak', Play: 'No' },
    { Outlook: 'Sunny', Humidity: 'Normal', Wind: 'Weak', Play: 'Yes' },
    { Outlook: 'Rain', Humidity: 'Normal', Wind: 'Weak', Play: 'Yes' },
    { Outlook: 'Sunny', Humidity: 'Normal', Wind: 'Strong', Play: 'Yes' },
    { Outlook: 'Overcast', Humidity: 'High', Wind: 'Strong', Play: 'Yes' },
    { Outlook: 'Overcast', Humidity: 'Normal', Wind: 'Weak', Play: 'Yes' },
    { Outlook: 'Rain', Humidity: 'High', Wind: 'Strong', Play: 'No' },
  ],
};

const TITANIC_DATASET: TabularDatasetOption = {
  id: 'titanic',
  name: '🚢 Titanic Survival',
  headers: ['Class', 'Sex', 'AgeGroup', 'Survived'],
  targetCol: 'Survived',
  rows: [
    { Class: '1st', Sex: 'Female', AgeGroup: 'Adult', Survived: 'Yes' },
    { Class: '3rd', Sex: 'Male', AgeGroup: 'Adult', Survived: 'No' },
    { Class: '2nd', Sex: 'Female', AgeGroup: 'Child', Survived: 'Yes' },
    { Class: '3rd', Sex: 'Female', AgeGroup: 'Child', Survived: 'Yes' },
    { Class: '1st', Sex: 'Male', AgeGroup: 'Adult', Survived: 'No' },
    { Class: '3rd', Sex: 'Male', AgeGroup: 'Child', Survived: 'No' },
    { Class: '2nd', Sex: 'Male', AgeGroup: 'Adult', Survived: 'No' },
    { Class: '1st', Sex: 'Female', AgeGroup: 'Child', Survived: 'Yes' },
    { Class: '2nd', Sex: 'Female', AgeGroup: 'Adult', Survived: 'Yes' },
    { Class: '3rd', Sex: 'Female', AgeGroup: 'Adult', Survived: 'No' },
  ],
};

function DecisionTreeLab() {
  const { selectedDlModels, setDlModel, triggerPipeline, setSchemaSummary } = useExperimentPipelineStore();
  const selectedDlModel = selectedDlModels['decision-tree'];

  const [datasetId, setDatasetId] = useState<string>('cricket');
  const [datasets, setDatasets] = useState<TabularDatasetOption[]>([CRICKET_DATASET, TITANIC_DATASET]);
  const [maxDepth, setMaxDepth] = useState<number>(3);
  const [minSamples, setMinSamples] = useState<number>(2);
  const [inputValues, setInputValues] = useState<Record<string, any>>({});
  const [showAddRow, setShowAddRow] = useState(false);
  const [newRowData, setNewRowData] = useState<Record<string, any>>({});

  const activeDataset = datasets.find(d => d.id === datasetId) || datasets[0];
  const meta = useMemo(() => extractDatasetMeta(activeDataset), [activeDataset]);

  useEffect(() => {
    setSchemaSummary('decision-tree', `Features: ${meta.featureCols.join(', ')} → Target: ${meta.targetCol}`);
    const initial: Record<string, any> = {};
    meta.featureMetas.forEach(f => {
      initial[f.name] = f.isNumeric
        ? Number(((f.min + f.max) / 2).toFixed(2))
        : (f.uniqueValues[0] || '');
    });
    setInputValues(initial);
    setNewRowData(initial);
    triggerPipeline('decision-tree', 'preprocess');
  }, [meta]);

  const handleUploadCsv = (parsed: ParsedCSV) => {
    const customDs: TabularDatasetOption = {
      id: 'custom_csv',
      name: `📁 Custom Upload (${parsed.rows.length} rows)`,
      headers: parsed.headers,
      targetCol: parsed.targetCol,
      rows: parsed.rows,
    };
    setDatasets(prev => [prev[0], prev[1], customDs]);
    setDatasetId('custom_csv');
    triggerPipeline('decision-tree', 'input');
  };

  const handleValueChange = (colName: string, val: any) => {
    setInputValues(prev => ({ ...prev, [colName]: val }));
    triggerPipeline('decision-tree', 'visualize');
  };

  const handleAddRow = () => {
    setDatasets(prev => prev.map(d => {
      if (d.id === datasetId) {
        return { ...d, rows: [...d.rows, { ...newRowData, [meta.targetCol]: meta.uniqueClasses[0] || 'Yes' }] };
      }
      return d;
    }));
    setShowAddRow(false);
    triggerPipeline('decision-tree', 'input');
  };

  const f1 = meta.featureMetas[0] || { name: 'Feature 1', isNumeric: false, min: 0, max: 1, step: 1, uniqueValues: ['A', 'B'] };
  const f2 = meta.featureMetas[1] || f1;
  const targetClasses = meta.uniqueClasses.length >= 2 ? meta.uniqueClasses : ['Yes', 'No'];
  const posClass = targetClasses[0];
  const negClass = targetClasses[1] || targetClasses[0];

  const t1 = f1.isNumeric ? (f1.min + f1.max) / 2 : f1.uniqueValues[0];
  const t2 = f2.isNumeric ? (f2.min + f2.max) / 2 : f2.uniqueValues[0];

  const { rootGini, splitGain } = useMemo(() => {
    const baseGini = computeGini(activeDataset.rows, meta.targetCol);
    const leftRows = activeDataset.rows.filter(r =>
      f1.isNumeric ? Number(r[f1.name]) <= Number(t1) : String(r[f1.name]) === String(t1)
    );
    const rightRows = activeDataset.rows.filter(r =>
      !(f1.isNumeric ? Number(r[f1.name]) <= Number(t1) : String(r[f1.name]) === String(t1))
    );
    const n = activeDataset.rows.length || 1;
    const weightedGini = (leftRows.length / n) * computeGini(leftRows, meta.targetCol)
      + (rightRows.length / n) * computeGini(rightRows, meta.targetCol);
    return {
      rootGini: baseGini,
      splitGain: Math.max(0, baseGini - weightedGini),
    };
  }, [activeDataset.rows, meta.targetCol, f1, t1]);

  const isLeftRoot = f1.isNumeric
    ? (Number(inputValues[f1.name]) <= Number(t1))
    : (inputValues[f1.name] === t1);

  const isLeftChild = f2.isNumeric
    ? (Number(inputValues[f2.name]) <= Number(t2))
    : (inputValues[f2.name] === t2);

  const canRecurse = activeDataset.rows.length >= minSamples && maxDepth >= 2;

  const predictedClass = useMemo(() => {
    if (!canRecurse) return posClass;
    if (isLeftRoot) {
      return isLeftChild ? posClass : negClass;
    } else {
      return isLeftChild ? negClass : posClass;
    }
  }, [canRecurse, isLeftRoot, isLeftChild, posClass, negClass]);

  return (
    <div>
      <PipelineFlowBar
        topic="decision-tree"
        metricsLabel={`Gini: ${rootGini.toFixed(2)} • Info Gain: +${splitGain.toFixed(2)}`}
      />

      <div className="teachable-grid grid-cols-1 lg:grid-cols-3">
        <TabularInputPanel
          title={`Decision Tree: ${activeDataset.name}`}
          subtitle={`Auto-detected ${meta.featureCols.length} features & target "${meta.targetCol}".`}
          sampleDatasets={datasets}
          activeDatasetId={datasetId}
          onSelectDataset={(id) => {
            setDatasetId(id);
            triggerPipeline('decision-tree', 'input');
          }}
          onUploadCsv={handleUploadCsv}
          activeRowsCount={activeDataset.rows.length}
          topic="decision-tree"
          selectedDlModelId={selectedDlModel}
          onSelectDlModel={(m) => setDlModel('decision-tree', m)}
          customControls={
            <div>
              <DynamicFeatureControls
                featureMetas={meta.featureMetas}
                values={inputValues}
                onChange={handleValueChange}
              />

              <div style={{ marginTop: 'var(--space-3)' }}>
                {!showAddRow ? (
                  <button
                    type="button"
                    onClick={() => setShowAddRow(true)}
                    className="btn btn-secondary btn-sm"
                    style={{ width: '100%', fontSize: '11px' }}
                  >
                    ➕ Add Custom Row to Dataset
                  </button>
                ) : (
                  <div style={{ background: 'var(--bg-secondary)', padding: '8px', borderRadius: 'var(--radius-md)' }}>
                    <div style={{ fontSize: '10px', fontWeight: 'bold', marginBottom: '4px' }}>Add 1 New Data Row:</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '6px' }}>
                      {meta.featureMetas.map(f => (
                        <input
                          key={f.name}
                          placeholder={f.name}
                          value={newRowData[f.name] ?? ''}
                          onChange={e => setNewRowData({ ...newRowData, [f.name]: e.target.value })}
                          className="form-input"
                          style={{ fontSize: '10px', padding: '2px 6px' }}
                        />
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button type="button" onClick={handleAddRow} className="btn btn-green btn-sm" style={{ flex: 1, fontSize: '10px' }}>
                        Save Row
                      </button>
                      <button type="button" onClick={() => setShowAddRow(false)} className="btn btn-ghost btn-sm" style={{ fontSize: '10px' }}>
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div style={{ marginTop: 'var(--space-4)', borderTop: '1px solid var(--border-light)', paddingTop: 'var(--space-3)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-xs)' }}>
                  <span>Max Depth Pruning:</span>
                  <strong>{maxDepth} Levels</strong>
                </div>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={1}
                  value={maxDepth}
                  onChange={e => {
                    setMaxDepth(parseInt(e.target.value));
                    triggerPipeline('decision-tree', 'fit');
                  }}
                  className="form-range"
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-xs)', marginTop: '6px' }}>
                  <span>Min Samples Split:</span>
                  <strong>{minSamples} rows</strong>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={1}
                  value={minSamples}
                  onChange={e => {
                    setMinSamples(parseInt(e.target.value));
                    triggerPipeline('decision-tree', 'fit');
                  }}
                  className="form-range"
                />
              </div>
            </div>
          }
        />

        {/* CENTER PANEL */}
        <div className="panel card min-w-0">
          <div className="panel-header">
            <span className="badge badge-muted">Step 2: Glass Box Flow</span>
            <h3>Decision Tree Architecture</h3>
            <p>Root Gini: <strong>{rootGini.toFixed(3)}</strong> • Split Gain: <strong>+{splitGain.toFixed(3)}</strong> on <strong>{f1.name}</strong> &amp; <strong>{f2.name}</strong>.</p>
          </div>

          <ResponsiveVizFrame aspectRatio={0.6} minHeight={190} maxHeight={310}>
            {({ vizHeight }) => (
              <svg viewBox="0 0 400 240" style={{ width: '100%', height: `${vizHeight}px`, overflow: 'visible' }}>
                <rect x="120" y="10" width="160" height="34" rx="6" fill="#1E3A3A" stroke={maxDepth >= 1 ? '#D8DFA6' : '#555'} strokeWidth="2" />
                <text x="200" y="32" fill="#FFFCF5" fontSize="11" textAnchor="middle" fontWeight="bold">
                  {f1.name} {f1.isNumeric ? `≤ ${Number(t1).toFixed(1)}` : `== "${t1}"`}?
                </text>

                <line x1="160" y1="44" x2="80" y2="85" stroke={isLeftRoot ? '#10B981' : '#444'} strokeWidth={isLeftRoot ? '3' : '1.5'} style={{ transition: 'stroke 0.25s ease' }} />
                <text x="100" y="60" fill={isLeftRoot ? '#10B981' : '#888'} fontSize="10">Yes</text>

                <line x1="240" y1="44" x2="320" y2="85" stroke={!isLeftRoot ? '#10B981' : '#444'} strokeWidth={!isLeftRoot ? '3' : '1.5'} style={{ transition: 'stroke 0.25s ease' }} />
                <text x="295" y="60" fill={!isLeftRoot ? '#10B981' : '#888'} fontSize="10">No</text>

                <rect x="20" y="85" width="130" height="34" rx="6" fill="#1E3A3A" stroke={isLeftRoot && canRecurse ? '#10B981' : '#333'} strokeWidth="2" opacity={canRecurse ? 1 : 0.4} />
                <text x="85" y="106" fill="#FFFCF5" fontSize="10" textAnchor="middle" opacity={canRecurse ? 1 : 0.4}>
                  {f2.name} {f2.isNumeric ? `≤ ${Number(t2).toFixed(1)}` : `== "${t2}"`}?
                </text>

                <rect x="250" y="85" width="130" height="34" rx="6" fill="#1E3A3A" stroke={!isLeftRoot && canRecurse ? '#10B981' : '#333'} strokeWidth="2" opacity={canRecurse ? 1 : 0.4} />
                <text x="315" y="106" fill="#FFFCF5" fontSize="10" textAnchor="middle" opacity={canRecurse ? 1 : 0.4}>
                  {f2.name} {f2.isNumeric ? `≤ ${Number(t2).toFixed(1)}` : `== "${t2}"`}?
                </text>

                <line x1="55" y1="119" x2="45" y2="160" stroke={isLeftRoot && isLeftChild && canRecurse ? '#10B981' : '#333'} strokeWidth={isLeftRoot && isLeftChild && canRecurse ? '3' : '1'} />
                <rect x="15" y="160" width="75" height="30" rx="4" fill={isLeftRoot && isLeftChild && canRecurse ? '#065F46' : '#1A2A2A'} stroke={isLeftRoot && isLeftChild && canRecurse ? '#10B981' : '#333'} strokeWidth="1.5" />
                <text x="52" y="180" fill="#FFFCF5" fontSize="9" textAnchor="middle">✓ {posClass}</text>

                <line x1="115" y1="119" x2="125" y2="160" stroke={isLeftRoot && !isLeftChild && canRecurse ? '#EF4444' : '#333'} strokeWidth={isLeftRoot && !isLeftChild && canRecurse ? '3' : '1'} />
                <rect x="95" y="160" width="75" height="30" rx="4" fill={isLeftRoot && !isLeftChild && canRecurse ? '#7F1D1D' : '#1A2A2A'} stroke={isLeftRoot && !isLeftChild && canRecurse ? '#EF4444' : '#333'} strokeWidth="1.5" />
                <text x="132" y="180" fill="#FFFCF5" fontSize="9" textAnchor="middle">✕ {negClass}</text>

                <line x1="285" y1="119" x2="275" y2="160" stroke={!isLeftRoot && isLeftChild && canRecurse ? '#EF4444' : '#333'} strokeWidth={!isLeftRoot && isLeftChild && canRecurse ? '3' : '1'} />
                <rect x="245" y="160" width="75" height="30" rx="4" fill={!isLeftRoot && isLeftChild && canRecurse ? '#7F1D1D' : '#1A2A2A'} stroke={!isLeftRoot && isLeftChild && canRecurse ? '#EF4444' : '#333'} strokeWidth="1.5" />
                <text x="282" y="180" fill="#FFFCF5" fontSize="9" textAnchor="middle">✕ {negClass}</text>

                <line x1="345" y1="119" x2="355" y2="160" stroke={!isLeftRoot && !isLeftChild && canRecurse ? '#10B981' : '#333'} strokeWidth={!isLeftRoot && !isLeftChild && canRecurse ? '3' : '1'} />
                <rect x="325" y="160" width="75" height="30" rx="4" fill={!isLeftRoot && !isLeftChild && canRecurse ? '#065F46' : '#1A2A2A'} stroke={!isLeftRoot && !isLeftChild && canRecurse ? '#10B981' : '#333'} strokeWidth="1.5" />
                <text x="362" y="180" fill="#FFFCF5" fontSize="9" textAnchor="middle">✓ {posClass}</text>
              </svg>
            )}
          </ResponsiveVizFrame>
          <DlGlassBoxVisual topic="decision-tree" modelId={selectedDlModel} />
        </div>

        {/* RIGHT PANEL */}
        <div className="panel card min-w-0">
          <div className="panel-header">
            <span className="badge badge-muted">Step 3: Live Output</span>
            <h3>Prediction Verdict</h3>
            <p>Target Column: <strong>{meta.targetCol}</strong></p>
          </div>

          <div style={{ textAlign: 'center', padding: 'var(--space-5) 0' }}>
            <div style={{ fontSize: '2.8rem', marginBottom: 'var(--space-2)' }}>
              {predictedClass === posClass ? '⭐' : '🏷️'}
            </div>
            <div
              className={`badge ${predictedClass === posClass ? 'badge-green' : 'badge-error'}`}
              style={{ fontSize: 'var(--text-base)', padding: '8px 20px', fontWeight: 'bold', transition: 'all 0.25s ease' }}
            >
              {meta.targetCol.toUpperCase()}: {predictedClass.toUpperCase()}
            </div>
            <div style={{ marginTop: 'var(--space-3)', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
              Rows: <strong>{activeDataset.rows.length}</strong> • Depth: <strong>{maxDepth}</strong> • Min Split: <strong>{minSamples}</strong>
            </div>
          </div>

          <DlLiveOutputBadge topic="decision-tree" modelId={selectedDlModel} />

          <div className="challenge-card">
            <h4>💡 Try This Challenge!</h4>
            <p>
              Adjust the sliders or toggles in Step 1 to watch the active path flip in real time. Then slide <strong>Max Depth to 1</strong> to see how pruning stops recursion!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. RANDOM FOREST LAB (Fully Dynamic on CSV Features & Classes)
// ─────────────────────────────────────────────────────────────────────────────

const IRIS_DATASET: TabularDatasetOption = {
  id: 'iris',
  name: '🌸 Iris Flower Dataset',
  headers: ['PetalLength', 'PetalWidth', 'Species'],
  targetCol: 'Species',
  rows: [
    { PetalLength: 1.4, PetalWidth: 0.2, Species: 'Setosa' },
    { PetalLength: 1.3, PetalWidth: 0.2, Species: 'Setosa' },
    { PetalLength: 4.7, PetalWidth: 1.4, Species: 'Versicolor' },
    { PetalLength: 4.5, PetalWidth: 1.5, Species: 'Versicolor' },
    { PetalLength: 6.0, PetalWidth: 2.5, Species: 'Virginica' },
    { PetalLength: 5.1, PetalWidth: 1.9, Species: 'Virginica' },
    { PetalLength: 1.5, PetalWidth: 0.4, Species: 'Setosa' },
    { PetalLength: 4.9, PetalWidth: 1.5, Species: 'Versicolor' },
    { PetalLength: 5.6, PetalWidth: 2.1, Species: 'Virginica' },
  ],
};

function RandomForestLab() {
  const { selectedDlModels, setDlModel, triggerPipeline, setSchemaSummary } = useExperimentPipelineStore();
  const selectedDlModel = selectedDlModels['random-forest'];

  const [datasetId, setDatasetId] = useState<string>('cricket');
  const [datasets, setDatasets] = useState<TabularDatasetOption[]>([CRICKET_DATASET, IRIS_DATASET]);
  const [numTrees, setNumTrees] = useState<number>(7);
  const [inputValues, setInputValues] = useState<Record<string, any>>({});
  const [activeRows, setActiveRows] = useState<Record<string, any>[]>(CRICKET_DATASET.rows);

  const activeDataset = datasets.find(d => d.id === datasetId) || datasets[0];
  const meta = useMemo(() => extractDatasetMeta(activeDataset), [activeDataset]);

  useEffect(() => {
    setSchemaSummary('random-forest', `Features: ${meta.featureCols.join(', ')} → Target: ${meta.targetCol}`);
    setActiveRows(activeDataset.rows);
    const initial: Record<string, any> = {};
    meta.featureMetas.forEach(f => {
      initial[f.name] = f.isNumeric
        ? Number(((f.min + f.max) / 2).toFixed(2))
        : (f.uniqueValues[0] || '');
    });
    setInputValues(initial);
    triggerPipeline('random-forest', 'preprocess');
  }, [activeDataset, meta]);

  const handleSelectDataset = (id: string) => {
    setDatasetId(id);
    const d = datasets.find(x => x.id === id) || datasets[0];
    setActiveRows(d.rows);
    triggerPipeline('random-forest', 'input');
  };

  const handleUploadCsv = (parsed: ParsedCSV) => {
    const customDs: TabularDatasetOption = {
      id: 'custom_csv',
      name: `📁 Custom Upload (${parsed.rows.length} rows)`,
      headers: parsed.headers,
      targetCol: parsed.targetCol,
      rows: parsed.rows,
    };
    setDatasets(prev => [prev[0], prev[1], customDs]);
    setDatasetId('custom_csv');
    setActiveRows(parsed.rows);
    triggerPipeline('random-forest', 'input');
  };

  const handleValueChange = (colName: string, val: any) => {
    setInputValues(prev => ({ ...prev, [colName]: val }));
    triggerPipeline('random-forest', 'predict');
  };

  const handleDelete20Percent = () => {
    setActiveRows(prev => {
      const keepCount = Math.max(3, Math.floor(prev.length * 0.8));
      return [...prev].sort(() => 0.5 - Math.random()).slice(0, keepCount);
    });
    triggerPipeline('random-forest', 'input');
  };

  const handleResetData = () => {
    setActiveRows(activeDataset.rows);
    triggerPipeline('random-forest', 'input');
  };

  const classes = meta.uniqueClasses;
  const f1 = meta.featureMetas[0];
  const f2 = meta.featureMetas[1] || f1;

  const votes = useMemo(() => {
    if (!f1) return new Array(numTrees).fill(classes[0] || 'Yes');
    const list: string[] = [];
    const t1 = f1.isNumeric ? (f1.min + f1.max) / 2 : f1.uniqueValues[0];
    const t2 = f2 && f2.isNumeric ? (f2.min + f2.max) / 2 : (f2?.uniqueValues[0] || t1);

    for (let i = 0; i < numTrees; i++) {
      let vote = classes[0];
      const bootstrapShift = ((activeRows.length + i) % 3) * 0.08;
      const condition = f1.isNumeric
        ? Number(inputValues[f1.name] ?? 0) <= Number(t1) * (1 + bootstrapShift)
        : inputValues[f1.name] === t1;

      if (condition) {
        vote = classes[0] || 'Yes';
      } else {
        vote = classes[1 % classes.length] || 'No';
      }

      if (i % 2 === 0 && f2) {
        const cond2 = f2.isNumeric
          ? Number(inputValues[f2.name] ?? 0) <= Number(t2)
          : inputValues[f2.name] === t2;
        if (!cond2 && classes.length > 2) {
          vote = classes[2];
        }
      }
      list.push(vote);
    }
    return list;
  }, [numTrees, classes, f1, f2, inputValues, activeRows.length]);

  const voteCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    classes.forEach(c => { counts[c] = 0; });
    votes.forEach(v => { counts[v] = (counts[v] || 0) + 1; });
    return counts;
  }, [classes, votes]);

  const winner = Object.entries(voteCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || classes[0];
  const winnerVotes = voteCounts[winner] || 0;
  const agreementPct = Math.round((winnerVotes / numTrees) * 100);

  return (
    <div>
      <PipelineFlowBar
        topic="random-forest"
        metricsLabel={`${numTrees} Trees • ${activeRows.length} Sampled Rows • ${agreementPct}% Consensus`}
      />

      <div className="teachable-grid grid-cols-1 lg:grid-cols-3">
        <TabularInputPanel
          title={`Random Forest: ${activeDataset.name}`}
          subtitle={`Bootstrapped trees vote on auto-detected target: ${meta.targetCol}`}
          sampleDatasets={datasets}
          activeDatasetId={datasetId}
          onSelectDataset={handleSelectDataset}
          onUploadCsv={handleUploadCsv}
          activeRowsCount={activeRows.length}
          topic="random-forest"
          selectedDlModelId={selectedDlModel}
          onSelectDlModel={(m) => setDlModel('random-forest', m)}
          customControls={
            <div>
              <DynamicFeatureControls
                featureMetas={meta.featureMetas}
                values={inputValues}
                onChange={handleValueChange}
              />

              <div style={{ marginTop: 'var(--space-4)', borderTop: '1px solid var(--border-light)', paddingTop: 'var(--space-3)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-xs)' }}>
                  <span>Independent Trees in Forest:</span>
                  <strong>{numTrees} Trees</strong>
                </div>
                <input
                  type="range"
                  min={3}
                  max={11}
                  step={2}
                  value={numTrees}
                  onChange={e => {
                    setNumTrees(parseInt(e.target.value));
                    triggerPipeline('random-forest', 'fit');
                  }}
                  className="form-range"
                />
              </div>

              <div style={{ display: 'flex', gap: '4px', marginTop: 'var(--space-3)' }}>
                <button
                  type="button"
                  onClick={handleDelete20Percent}
                  className="btn btn-secondary btn-sm"
                  style={{ flex: 1, color: 'var(--accent)', fontSize: '11px' }}
                  title="Randomly removes 20% of sample rows"
                >
                  ✂️ Delete 20% Data
                </button>
                <button
                  type="button"
                  onClick={handleResetData}
                  className="btn btn-ghost btn-sm"
                  style={{ fontSize: '11px' }}
                >
                  Reset
                </button>
              </div>
            </div>
          }
        />

        {/* CENTER PANEL */}
        <div className="panel card min-w-0">
          <div className="panel-header">
            <span className="badge badge-muted">Step 2: Glass Box Ensemble</span>
            <h3>{numTrees} Mini-Trees Voting Side-by-Side</h3>
            <p>Each tree independently evaluates bootstrapped samples across classes: <strong>{classes.join(', ')}</strong>.</p>
          </div>

          <div className="min-w-0" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(76px, 1fr))', gap: 'var(--space-2)', padding: 'var(--space-3)', background: '#132121', borderRadius: 'var(--radius-lg)', width: '100%' }}>
            {votes.map((v, i) => {
              const isWinner = v === winner;
              return (
                <div
                  key={i}
                  style={{
                    background: isWinner ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                    border: `1.5px solid ${isWinner ? '#10B981' : '#EF4444'}`,
                    borderRadius: 'var(--radius-md)',
                    padding: 'var(--space-2)',
                    textAlign: 'center',
                    color: '#FFFCF5',
                    transition: 'all 0.25s ease',
                  }}
                >
                  <div style={{ fontSize: '1.3rem' }}>🌲</div>
                  <div style={{ fontSize: '10px', color: '#D8DFA6', fontWeight: 'bold' }}>Tree #{i + 1}</div>
                  <div style={{ fontSize: '10px', fontWeight: 'bold', color: isWinner ? '#10B981' : '#EF4444', marginTop: '2px', wordBreak: 'break-word' }}>
                    {v}
                  </div>
                </div>
              );
            })}
          </div>
          <DlGlassBoxVisual topic="random-forest" modelId={selectedDlModel} />
        </div>

        {/* RIGHT PANEL */}
        <div className="panel card min-w-0">
          <div className="panel-header">
            <span className="badge badge-muted">Step 3: Live Output</span>
            <h3>Voting Bar Chart</h3>
            <p>Majority consensus across {meta.targetCol} classes.</p>
          </div>

          <div style={{ padding: 'var(--space-2) 0' }}>
            {classes.map(c => {
              const cnt = voteCounts[c] || 0;
              const pct = Math.round((cnt / numTrees) * 100);
              return (
                <div key={c} style={{ marginBottom: 'var(--space-3)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-xs)', marginBottom: '2px' }}>
                    <span>{c}</span>
                    <strong>{cnt} trees ({pct}%)</strong>
                  </div>
                  <div style={{ height: '10px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: c === winner ? '#10B981' : '#EF4444', transition: 'width 0.3s ease' }} />
                  </div>
                </div>
              );
            })}

            <div style={{ textAlign: 'center', marginTop: 'var(--space-3)' }}>
              <div style={{ fontSize: '2.2rem', marginBottom: 'var(--space-1)' }}>🌲</div>
              <div
                className="badge badge-green"
                style={{ fontSize: 'var(--text-base)', padding: '8px 20px', fontWeight: 'bold' }}
              >
                FOREST VERDICT: {winner.toUpperCase()}
              </div>
              <div style={{ marginTop: 'var(--space-2)', fontSize: '11px', color: 'var(--text-muted)' }}>
                Ensemble Agreement: <strong>{agreementPct}%</strong>
              </div>
            </div>
          </div>

          <DlLiveOutputBadge topic="random-forest" modelId={selectedDlModel} />

          <div className="challenge-card">
            <h4>💡 Try This Challenge!</h4>
            <p>
              Click <strong>"✂️ Delete 20% Data"</strong> repeatedly. Notice how individual trees may flip votes while the democratic forest verdict stays resilient!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. LINEAR REGRESSION LAB (Dynamic Scaled Axes on Any 2-Col CSV)
// ─────────────────────────────────────────────────────────────────────────────

interface RegPoint {
  x: number;
  y: number;
}

const HOUSE_DATASET: TabularDatasetOption = {
  id: 'house_prices',
  name: '🏡 House Sq.Ft vs Price (₹ Lakhs)',
  headers: ['SqFt', 'Price_Lakhs'],
  targetCol: 'Price_Lakhs',
  rows: [
    { SqFt: 800, Price_Lakhs: 42 },
    { SqFt: 1200, Price_Lakhs: 65 },
    { SqFt: 1500, Price_Lakhs: 78 },
    { SqFt: 1800, Price_Lakhs: 92 },
    { SqFt: 2200, Price_Lakhs: 115 },
  ],
};

const STUDY_DATASET: TabularDatasetOption = {
  id: 'study_hours',
  name: '📚 Study Hours vs Exam Score',
  headers: ['StudyHours', 'ExamScore'],
  targetCol: 'ExamScore',
  rows: [
    { StudyHours: 2, ExamScore: 45 },
    { StudyHours: 4, ExamScore: 62 },
    { StudyHours: 6, ExamScore: 78 },
    { StudyHours: 8, ExamScore: 89 },
    { StudyHours: 10, ExamScore: 96 },
  ],
};

function LinearRegressionLab() {
  const { selectedDlModels, setDlModel, triggerPipeline, setSchemaSummary } = useExperimentPipelineStore();
  const selectedDlModel = selectedDlModels['linear-regression'];

  const [datasetId, setDatasetId] = useState<string>('house_prices');
  const [datasets, setDatasets] = useState<TabularDatasetOption[]>([HOUSE_DATASET, STUDY_DATASET]);
  const [rawPoints, setRawPoints] = useState<RegPoint[]>([
    { x: 800, y: 42 },
    { x: 1200, y: 65 },
    { x: 1500, y: 78 },
    { x: 1800, y: 92 },
    { x: 2200, y: 115 },
  ]);
  const [queryX, setQueryX] = useState<number>(1500);
  const [customX, setCustomX] = useState<string>('');
  const [customY, setCustomY] = useState<string>('');
  const svgRef = useRef<SVGSVGElement>(null);

  const activeDataset = datasets.find(d => d.id === datasetId) || datasets[0];
  const xCol = activeDataset.headers[0] || 'Feature_X';
  const yCol = activeDataset.headers[1] || activeDataset.targetCol || 'Target_Y';

  useEffect(() => {
    setSchemaSummary('linear-regression', `X: ${xCol} → Continuous Target Y: ${yCol}`);
    const pts = activeDataset.rows.map(r => ({
      x: Number(r[xCol]) || 0,
      y: Number(r[yCol]) || 0,
    })).filter(p => !isNaN(p.x) && !isNaN(p.y));
    if (pts.length > 0) {
      setRawPoints(pts);
      const minX = Math.min(...pts.map(p => p.x));
      const maxX = Math.max(...pts.map(p => p.x));
      setQueryX(Number(((minX + maxX) / 2).toFixed(1)));
    }
    triggerPipeline('linear-regression', 'preprocess');
  }, [activeDataset, xCol, yCol]);

  const handleUploadCsv = (parsed: ParsedCSV) => {
    const col1 = parsed.headers[0];
    const col2 = parsed.headers[1] || parsed.headers[0];
    const pts = parsed.rows.map(r => ({
      x: Number(r[col1]) || 0,
      y: Number(r[col2]) || 0,
    })).filter(p => !isNaN(p.x) && !isNaN(p.y));

    const customDs: TabularDatasetOption = {
      id: 'custom_csv',
      name: `📁 Custom Upload (${pts.length} pairs)`,
      headers: [col1, col2],
      targetCol: col2,
      rows: parsed.rows,
    };
    setDatasets(prev => [prev[0], prev[1], customDs]);
    setDatasetId('custom_csv');
    setRawPoints(pts);
    triggerPipeline('linear-regression', 'input');
  };

  const xMin = useMemo(() => Math.min(...rawPoints.map(p => p.x)), [rawPoints]);
  const xMax = useMemo(() => Math.max(...rawPoints.map(p => p.x)) || xMin + 1, [rawPoints, xMin]);
  const yMin = useMemo(() => Math.min(...rawPoints.map(p => p.y)), [rawPoints]);
  const yMax = useMemo(() => Math.max(...rawPoints.map(p => p.y)) || yMin + 1, [rawPoints, yMin]);

  const scaleX = (x: number) => 40 + ((x - xMin) / (xMax - xMin || 1)) * 420;
  const scaleY = (y: number) => 460 - ((y - yMin) / (yMax - yMin || 1)) * 420;
  const unscaleX = (svgX: number) => xMin + ((svgX - 40) / 420) * (xMax - xMin);
  const unscaleY = (svgY: number) => yMin + ((460 - svgY) / 420) * (yMax - yMin);

  const { slope, intercept, r2, mse } = useMemo(() => {
    const n = rawPoints.length;
    if (n < 2) return { slope: 0, intercept: 0, r2: 0, mse: 0 };
    const sumX = rawPoints.reduce((acc, p) => acc + p.x, 0);
    const sumY = rawPoints.reduce((acc, p) => acc + p.y, 0);
    const meanX = sumX / n;
    const meanY = sumY / n;

    let num = 0;
    let den = 0;
    rawPoints.forEach(p => {
      num += (p.x - meanX) * (p.y - meanY);
      den += (p.x - meanX) ** 2;
    });

    const m = den !== 0 ? num / den : 0;
    const b = meanY - m * meanX;

    let ssTot = 0;
    let ssRes = 0;
    rawPoints.forEach(p => {
      const pred = m * p.x + b;
      ssTot += (p.y - meanY) ** 2;
      ssRes += (p.y - pred) ** 2;
    });
    const r2Val = ssTot !== 0 ? Math.max(0, 1 - ssRes / ssTot) : 1;
    return { slope: m, intercept: b, r2: r2Val, mse: ssRes / n };
  }, [rawPoints]);

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * 500;
    const svgY = ((e.clientY - rect.top) / rect.height) * 500;
    const newX = Number(unscaleX(svgX).toFixed(1));
    const newY = Number(unscaleY(svgY).toFixed(1));
    setRawPoints(prev => [...prev, { x: newX, y: newY }]);
    triggerPipeline('linear-regression', 'fit');
  };

  const handleAddCustomPoint = () => {
    const x = parseFloat(customX);
    const y = parseFloat(customY);
    if (!isNaN(x) && !isNaN(y)) {
      setRawPoints(prev => [...prev, { x, y }]);
      setCustomX('');
      setCustomY('');
      triggerPipeline('linear-regression', 'fit');
    }
  };

  const addOutlier = () => {
    const outX = xMax * 1.1;
    const outY = yMin * 0.4;
    setRawPoints(prev => [...prev, { x: Number(outX.toFixed(1)), y: Number(outY.toFixed(1)) }]);
    triggerPipeline('linear-regression', 'fit');
  };

  const predictedY = slope * queryX + intercept;

  return (
    <div>
      <PipelineFlowBar
        topic="linear-regression"
        metricsLabel={`m=${slope.toFixed(2)} • b=${intercept.toFixed(1)} • R²=${(r2 * 100).toFixed(1)}%`}
      />

      <div className="teachable-grid grid-cols-1 lg:grid-cols-3">
        <TabularInputPanel
          title={`Linear Regression: ${xCol} vs ${yCol}`}
          subtitle={`Dynamically fits OLS regression on ${rawPoints.length} points.`}
          sampleDatasets={datasets}
          activeDatasetId={datasetId}
          onSelectDataset={(id) => {
            setDatasetId(id);
            triggerPipeline('linear-regression', 'input');
          }}
          onUploadCsv={handleUploadCsv}
          activeRowsCount={rawPoints.length}
          topic="linear-regression"
          selectedDlModelId={selectedDlModel}
          onSelectDlModel={(m) => setDlModel('linear-regression', m)}
          customControls={
            <div>
              <div style={{ display: 'flex', gap: '4px', marginBottom: 'var(--space-3)' }}>
                <button type="button" onClick={addOutlier} className="btn btn-secondary btn-sm" style={{ flex: 1, color: 'var(--accent)', fontSize: '11px' }}>
                  💥 Add Outlier Dot
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const pts = activeDataset.rows.map(r => ({ x: Number(r[xCol]), y: Number(r[yCol]) }));
                    setRawPoints(pts);
                    triggerPipeline('linear-regression', 'input');
                  }}
                  className="btn btn-ghost btn-sm"
                  style={{ fontSize: '11px' }}
                >
                  Reset
                </button>
              </div>

              <div style={{ background: 'var(--bg-secondary)', padding: '8px', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-3)' }}>
                <div style={{ fontSize: '10px', fontWeight: 'bold', marginBottom: '4px' }}>Type Exact ({xCol}, {yCol}):</div>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <input
                    type="number"
                    placeholder={xCol}
                    value={customX}
                    onChange={e => setCustomX(e.target.value)}
                    className="form-input"
                    style={{ fontSize: '10px', padding: '3px 6px' }}
                  />
                  <input
                    type="number"
                    placeholder={yCol}
                    value={customY}
                    onChange={e => setCustomY(e.target.value)}
                    className="form-input"
                    style={{ fontSize: '10px', padding: '3px 6px' }}
                  />
                  <button type="button" onClick={handleAddCustomPoint} className="btn btn-green btn-sm" style={{ fontSize: '10px' }}>
                    Plot
                  </button>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-xs)' }}>
                  <span>Query {xCol}:</span>
                  <strong>{queryX}</strong>
                </div>
                <input
                  type="range"
                  min={xMin}
                  max={xMax}
                  step={Number(((xMax - xMin) / 50).toFixed(2)) || 1}
                  value={queryX}
                  onChange={e => {
                    setQueryX(parseFloat(e.target.value));
                    triggerPipeline('linear-regression', 'predict');
                  }}
                  className="form-range"
                />
              </div>
            </div>
          }
        />

        {/* CENTER PANEL */}
        <div className="panel card min-w-0">
          <div className="panel-header">
            <span className="badge badge-muted">Step 2: Glass Box Scatter</span>
            <h3>{yCol} vs. {xCol} Line of Best Fit</h3>
            <p>Red dashed lines indicate vertical residual errors being minimized.</p>
          </div>

          <ResponsiveVizFrame aspectRatio={0.68} minHeight={210} maxHeight={340}>
            {({ vizHeight }) => (
              <svg
                ref={svgRef}
                viewBox="0 0 500 500"
                onClick={handleSvgClick}
                style={{ width: '100%', height: `${vizHeight}px`, cursor: 'crosshair', overflow: 'visible' }}
              >
                <defs>
                  <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
                    <path d="M 50 0 L 0 0 0 50" fill="none" stroke="rgba(216, 223, 166, 0.08)" strokeWidth="1" />
                  </pattern>
                </defs>
                <rect width="500" height="500" fill="url(#grid)" />

                <line
                  x1={scaleX(xMin)}
                  y1={scaleY(slope * xMin + intercept)}
                  x2={scaleX(xMax)}
                  y2={scaleY(slope * xMax + intercept)}
                  stroke="#D8DFA6"
                  strokeWidth="3"
                  style={{ transition: 'all 0.25s ease' }}
                />

                {rawPoints.map((p, idx) => {
                  const predY = slope * p.x + intercept;
                  return (
                    <line
                      key={`res-${idx}`}
                      x1={scaleX(p.x)}
                      y1={scaleY(p.y)}
                      x2={scaleX(p.x)}
                      y2={scaleY(predY)}
                      stroke="#EF4444"
                      strokeWidth="1.5"
                      strokeDasharray="3 3"
                    />
                  );
                })}

                {rawPoints.map((p, idx) => (
                  <circle
                    key={`p-${idx}`}
                    cx={scaleX(p.x)}
                    cy={scaleY(p.y)}
                    r="6"
                    fill="#E87545"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                ))}

                {/* Active Query Marker on Fit Line */}
                <circle
                  cx={scaleX(queryX)}
                  cy={scaleY(predictedY)}
                  r="8"
                  fill="#10B981"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
              </svg>
            )}
          </ResponsiveVizFrame>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--text-muted)', marginTop: '4px' }}>
            <span>{xCol}: {xMin}</span>
            <span>Click canvas to drop dots</span>
            <span>{xCol}: {xMax}</span>
          </div>
          <DlGlassBoxVisual topic="linear-regression" modelId={selectedDlModel} />
        </div>

        {/* RIGHT PANEL */}
        <div className="panel card min-w-0">
          <div className="panel-header">
            <span className="badge badge-muted">Step 3: Live Output</span>
            <h3>Continuous Prediction Box</h3>
            <p>Equation: <strong>{yCol} = {slope.toFixed(2)} · {xCol} + {intercept.toFixed(1)}</strong></p>
          </div>

          <div style={{ textAlign: 'center', padding: 'var(--space-3) 0' }}>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Estimated {yCol} for {queryX} {xCol}:</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.4rem', fontWeight: 'bold', color: 'var(--green-dark)' }}>
              {predictedY.toFixed(2)}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginTop: 'var(--space-3)', fontSize: '11px', fontFamily: 'var(--font-mono)', background: 'var(--bg-secondary)', padding: '8px', borderRadius: 'var(--radius-md)' }}>
              <div>Slope (m): <strong>{slope.toFixed(3)}</strong></div>
              <div>Intercept (b): <strong>{intercept.toFixed(2)}</strong></div>
              <div>R² Score: <strong>{(r2 * 100).toFixed(1)}%</strong></div>
              <div>MSE Loss: <strong>{mse.toFixed(1)}</strong></div>
            </div>
          </div>

          <DlLiveOutputBadge topic="linear-regression" modelId={selectedDlModel} />

          <div className="challenge-card">
            <h4>💡 Try This Challenge!</h4>
            <p>
              Click <strong>"💥 Add Outlier Dot"</strong>. Watch the regression line tilt and MSE spike as residual error lines stretch!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. K-MEANS CLUSTERING LAB (Auto-Run / Pause / Step / Reset Reactive Control)
// ─────────────────────────────────────────────────────────────────────────────

const MALL_DATASET: TabularDatasetOption = {
  id: 'mall_customers',
  name: '🛍️ Mall Customer Spending',
  headers: ['Income', 'SpendingScore'],
  rows: [
    { Income: 15, SpendingScore: 39 },
    { Income: 16, SpendingScore: 81 },
    { Income: 17, SpendingScore: 6 },
    { Income: 18, SpendingScore: 77 },
    { Income: 19, SpendingScore: 40 },
    { Income: 40, SpendingScore: 42 },
    { Income: 42, SpendingScore: 50 },
    { Income: 45, SpendingScore: 55 },
    { Income: 70, SpendingScore: 75 },
    { Income: 75, SpendingScore: 90 },
    { Income: 80, SpendingScore: 85 },
  ],
};

function KMeansLab() {
  const { selectedDlModels, setDlModel, triggerPipeline, setAlgoStepDirect, setSchemaSummary } = useExperimentPipelineStore();
  const selectedDlModel = selectedDlModels['kmeans'];

  const [datasetId, setDatasetId] = useState<string>('mall_customers');
  const [datasets, setDatasets] = useState<TabularDatasetOption[]>([MALL_DATASET]);
  const [k, setK] = useState<number>(3);
  const [step, setStep] = useState<number>(0);
  const [autoRunning, setAutoRunning] = useState<boolean>(false);
  const [converged, setConverged] = useState<boolean>(false);
  const [points, setPoints] = useState<RegPoint[]>([]);
  const [centroids, setCentroids] = useState<RegPoint[]>([]);
  const svgRef = useRef<SVGSVGElement>(null);

  const activeDataset = datasets.find(d => d.id === datasetId) || datasets[0];
  const col1 = activeDataset.headers[0] || 'Feature_1';
  const col2 = activeDataset.headers[1] || 'Feature_2';
  const clusterColors = ['#28594C', '#E87545', '#3B82F6', '#9333EA', '#EAB308'];

  const initCentroidsForK = (numK: number) =>
    [
      { x: 120, y: 150 },
      { x: 250, y: 320 },
      { x: 380, y: 180 },
      { x: 180, y: 380 },
      { x: 340, y: 360 },
    ].slice(0, numK);

  useEffect(() => {
    setSchemaSummary('kmeans', `2D Unlabelled Coords: (${col1}, ${col2}) → K=${k}`);
    const raw = activeDataset.rows.map(r => ({
      x: Number(r[col1]) || 0,
      y: Number(r[col2]) || 0,
    })).filter(p => !isNaN(p.x) && !isNaN(p.y));

    if (raw.length > 0) {
      const minX = Math.min(...raw.map(p => p.x));
      const maxX = Math.max(...raw.map(p => p.x)) || minX + 1;
      const minY = Math.min(...raw.map(p => p.y));
      const maxY = Math.max(...raw.map(p => p.y)) || minY + 1;

      const scaled = raw.map(p => ({
        x: Math.round(50 + ((p.x - minX) / (maxX - minX || 1)) * 400),
        y: Math.round(50 + ((p.y - minY) / (maxY - minY || 1)) * 400),
      }));
      setPoints(scaled);
      setCentroids(initCentroidsForK(k));
      setStep(0);
      setConverged(false);
      setAutoRunning(false);
      setAlgoStepDirect(1, 'preprocess');
    }
  }, [activeDataset, col1, col2, k]);

  const handleUploadCsv = (parsed: ParsedCSV) => {
    const customDs: TabularDatasetOption = {
      id: 'custom_csv',
      name: `📁 Custom Upload (${parsed.rows.length} rows)`,
      headers: parsed.headers,
      rows: parsed.rows,
    };
    setDatasets(prev => [prev[0], customDs]);
    setDatasetId('custom_csv');
    triggerPipeline('kmeans', 'input');
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 500;
    const y = ((e.clientY - rect.top) / rect.height) * 500;
    setPoints(prev => [...prev, { x: Math.round(x), y: Math.round(y) }]);
    setStep(0);
    setConverged(false);
    setAlgoStepDirect(2, 'fit');
  };

  const assignments = useMemo(() => {
    return points.map(p => {
      let minDist = Infinity;
      let closest = 0;
      centroids.slice(0, k).forEach((c, i) => {
        const d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2;
        if (d < minDist) {
          minDist = d;
          closest = i;
        }
      });
      return closest;
    });
  }, [points, centroids, k]);

  const handleStep = useCallback(() => {
    setCentroids(prevCentroids => {
      let moved = false;
      const nextCentroids = prevCentroids.slice(0, k).map((c, ci) => {
        const assigned = points.filter((_, idx) => {
          let minD = Infinity;
          let best = 0;
          prevCentroids.slice(0, k).forEach((pc, pci) => {
            const d = (points[idx].x - pc.x) ** 2 + (points[idx].y - pc.y) ** 2;
            if (d < minD) { minD = d; best = pci; }
          });
          return best === ci;
        });
        if (assigned.length === 0) return c;
        const avgX = Math.round(assigned.reduce((acc, p) => acc + p.x, 0) / assigned.length);
        const avgY = Math.round(assigned.reduce((acc, p) => acc + p.y, 0) / assigned.length);
        if (Math.abs(avgX - c.x) > 1 || Math.abs(avgY - c.y) > 1) moved = true;
        return { x: avgX, y: avgY };
      });

      if (!moved) {
        setConverged(true);
        setAutoRunning(false);
        setAlgoStepDirect(4, 'predict');
      } else {
        setStep(s => s + 1);
        setAlgoStepDirect(3, 'visualize');
      }
      return nextCentroids;
    });
  }, [k, points, setAlgoStepDirect]);

  useEffect(() => {
    if (!autoRunning || converged) return;
    const id = window.setInterval(() => {
      handleStep();
    }, 600);
    return () => window.clearInterval(id);
  }, [autoRunning, converged, handleStep]);

  const handleReset = () => {
    setAutoRunning(false);
    setConverged(false);
    setCentroids(initCentroidsForK(k));
    setStep(0);
    setAlgoStepDirect(1, 'preprocess');
  };

  const handleSmileyPattern = () => {
    setAutoRunning(false);
    setConverged(false);
    const smiley: RegPoint[] = [
      { x: 160, y: 160 }, { x: 170, y: 160 },
      { x: 330, y: 160 }, { x: 340, y: 160 },
      { x: 160, y: 310 }, { x: 200, y: 340 }, { x: 250, y: 350 }, { x: 300, y: 340 }, { x: 340, y: 310 },
    ];
    setPoints(smiley);
    setCentroids(initCentroidsForK(k));
    setStep(0);
    triggerPipeline('kmeans', 'input');
  };

  return (
    <div>
      <PipelineFlowBar
        topic="kmeans"
        metricsLabel={`K=${k} • Step ${step} • ${converged ? 'Converged' : autoRunning ? 'Auto-Running' : 'Paused / Ready'}`}
      />

      <div className="teachable-grid grid-cols-1 lg:grid-cols-3">
        <TabularInputPanel
          title={`K-Means: ${activeDataset.name}`}
          subtitle={`Clusters unlabelled rows across ${col1} and ${col2}.`}
          sampleDatasets={datasets}
          activeDatasetId={datasetId}
          onSelectDataset={(id) => {
            setDatasetId(id);
            triggerPipeline('kmeans', 'input');
          }}
          onUploadCsv={handleUploadCsv}
          activeRowsCount={points.length}
          topic="kmeans"
          selectedDlModelId={selectedDlModel}
          onSelectDlModel={(m) => setDlModel('kmeans', m)}
          customControls={
            <div>
              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-xs)' }}>
                  <span>Clusters Count (K):</span>
                  <strong>K = {k}</strong>
                </div>
                <input
                  type="range"
                  min={2}
                  max={5}
                  step={1}
                  value={k}
                  onChange={e => {
                    setK(parseInt(e.target.value));
                    setStep(0);
                    setConverged(false);
                  }}
                  className="form-range"
                />
              </div>

              {/* Pause / Auto-Run / Step Controls */}
              <div style={{ display: 'flex', gap: '4px', marginTop: 'var(--space-3)', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    if (converged) handleReset();
                    setAutoRunning(prev => !prev);
                  }}
                  className={`btn btn-sm ${autoRunning ? 'btn-secondary' : 'btn-green'}`}
                  style={{ flex: 1, fontSize: '11px' }}
                >
                  {autoRunning ? '⏸ Pause' : converged ? '↻ Replay' : '▶ Auto-Run'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAutoRunning(false);
                    handleStep();
                  }}
                  disabled={converged}
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: '11px' }}
                >
                  ⏭ Step ({step})
                </button>
                <button type="button" onClick={handleReset} className="btn btn-ghost btn-sm" style={{ fontSize: '11px' }}>
                  Reset
                </button>
              </div>

              <button type="button" onClick={handleSmileyPattern} className="btn btn-secondary btn-sm" style={{ width: '100%', marginTop: '6px', fontSize: '11px' }}>
                😊 Load Smiley Pattern
              </button>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '4px' }}>
                Click on canvas to drop custom unlabelled dots!
              </div>
            </div>
          }
        />

        {/* CENTER PANEL */}
        <div className="panel card min-w-0">
          <div className="panel-header">
            <span className="badge badge-muted">Step 2: Glass Box Centroids</span>
            <h3>Centroid &ldquo;✕&rdquo; Markers Migrating Step-by-Step</h3>
            <p>Coordinates: <strong>{col1}</strong> (X) vs <strong>{col2}</strong> (Y).</p>
          </div>

          <ResponsiveVizFrame aspectRatio={0.68} minHeight={210} maxHeight={340}>
            {({ vizHeight }) => (
              <svg
                ref={svgRef}
                viewBox="0 0 500 500"
                onClick={handleSvgClick}
                style={{ width: '100%', height: `${vizHeight}px`, cursor: 'pointer', overflow: 'visible' }}
              >
                {points.map((p, idx) => {
                  const c = centroids[assignments[idx]];
                  if (!c) return null;
                  return (
                    <line
                      key={`line-${idx}`}
                      x1={p.x}
                      y1={p.y}
                      x2={c.x}
                      y2={c.y}
                      stroke={clusterColors[assignments[idx] % clusterColors.length]}
                      strokeWidth="1"
                      strokeDasharray="2 2"
                      opacity="0.35"
                    />
                  );
                })}

                {points.map((p, idx) => (
                  <circle
                    key={`p-${idx}`}
                    cx={p.x}
                    cy={p.y}
                    r="7"
                    fill={clusterColors[assignments[idx] % clusterColors.length]}
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                  />
                ))}

                {centroids.slice(0, k).map((c, ci) => (
                  <g key={`cent-${ci}`} style={{ transition: 'all 0.35s ease' }}>
                    <circle cx={c.x} cy={c.y} r="15" fill="none" stroke={clusterColors[ci % clusterColors.length]} strokeWidth="2.5" strokeDasharray="3 3" />
                    <text x={c.x} y={c.y + 6} textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="bold">✕</text>
                  </g>
                ))}
              </svg>
            )}
          </ResponsiveVizFrame>
          <DlGlassBoxVisual topic="kmeans" modelId={selectedDlModel} />
        </div>

        {/* RIGHT PANEL */}
        <div className="panel card min-w-0">
          <div className="panel-header">
            <span className="badge badge-muted">Step 3: Live Output</span>
            <h3>Cluster Groupings</h3>
            <p>Iteration {step} • {converged ? 'Converged!' : autoRunning ? 'Migrating…' : 'Ready to Step'}</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', margin: 'var(--space-2) 0 var(--space-3)' }}>
            {Array.from({ length: k }).map((_, ci) => {
              const count = assignments.filter(a => a === ci).length;
              return (
                <div key={ci} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', background: 'var(--bg-secondary)', padding: '6px 10px', borderRadius: 'var(--radius-md)' }}>
                  <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: clusterColors[ci % clusterColors.length] }} />
                  <span style={{ flex: 1, fontSize: 'var(--text-xs)', fontWeight: 'bold' }}>Cluster #{ci + 1}</span>
                  <span className="badge badge-muted">{count} Samples</span>
                </div>
              );
            })}
          </div>

          <DlLiveOutputBadge topic="kmeans" modelId={selectedDlModel} />

          <div className="challenge-card">
            <h4>💡 Try This Challenge!</h4>
            <p>
              Click <strong>"▶ Auto-Run"</strong> or <strong>"⏭ Step"</strong> and watch the &lsquo;✕&rsquo; centroids migrate smoothly until zero samples switch clusters!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. KNN LAB (Dynamic Multi-Class Points & Draggable Star Query)
// ─────────────────────────────────────────────────────────────────────────────

interface KNNPoint {
  x: number;
  y: number;
  label: string;
}

const FRUIT_DATASET: TabularDatasetOption = {
  id: 'fruit_classifier',
  name: '🍎 Fruit Sweetness vs Weight',
  headers: ['Weight_Grams', 'Sweetness_Score', 'Fruit_Class'],
  targetCol: 'Fruit_Class',
  rows: [
    { Weight_Grams: 150, Sweetness_Score: 8, Fruit_Class: 'Apple' },
    { Weight_Grams: 160, Sweetness_Score: 7, Fruit_Class: 'Apple' },
    { Weight_Grams: 140, Sweetness_Score: 9, Fruit_Class: 'Apple' },
    { Weight_Grams: 200, Sweetness_Score: 5, Fruit_Class: 'Orange' },
    { Weight_Grams: 210, Sweetness_Score: 6, Fruit_Class: 'Orange' },
    { Weight_Grams: 190, Sweetness_Score: 4, Fruit_Class: 'Orange' },
    { Weight_Grams: 120, Sweetness_Score: 9, Fruit_Class: 'Banana' },
    { Weight_Grams: 110, Sweetness_Score: 8, Fruit_Class: 'Banana' },
  ],
};

function KNNLab() {
  const { selectedDlModels, setDlModel, triggerPipeline, setSchemaSummary } = useExperimentPipelineStore();
  const selectedDlModel = selectedDlModels['knn'];

  const [datasetId, setDatasetId] = useState<string>('fruit_classifier');
  const [datasets, setDatasets] = useState<TabularDatasetOption[]>([FRUIT_DATASET]);
  const [k, setK] = useState<number>(3);
  const [metric, setMetric] = useState<'euclidean' | 'manhattan'>('euclidean');
  const [queryPos, setQueryPos] = useState<RegPoint>({ x: 230, y: 220 });
  const [points, setPoints] = useState<KNNPoint[]>([]);
  const svgRef = useRef<SVGSVGElement>(null);

  const activeDataset = datasets.find(d => d.id === datasetId) || datasets[0];
  const meta = useMemo(() => extractDatasetMeta(activeDataset), [activeDataset]);
  const col1 = activeDataset.headers[0] || 'Feature_1';
  const col2 = activeDataset.headers[1] || 'Feature_2';

  const classColorMap = useMemo(() => {
    const palette = ['#EF4444', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6'];
    const map: Record<string, string> = {};
    meta.uniqueClasses.forEach((c, i) => {
      map[c] = palette[i % palette.length];
    });
    return map;
  }, [meta.uniqueClasses]);

  useEffect(() => {
    setSchemaSummary('knn', `Coords: (${col1}, ${col2}) → Target: ${meta.targetCol}`);
    const raw = activeDataset.rows.map(r => ({
      x: Number(r[col1]) || 0,
      y: Number(r[col2]) || 0,
      label: String(r[meta.targetCol] || meta.uniqueClasses[0] || 'Unknown'),
    })).filter(p => !isNaN(p.x) && !isNaN(p.y));

    if (raw.length > 0) {
      const minX = Math.min(...raw.map(p => p.x));
      const maxX = Math.max(...raw.map(p => p.x)) || minX + 1;
      const minY = Math.min(...raw.map(p => p.y));
      const maxY = Math.max(...raw.map(p => p.y)) || minY + 1;

      const scaled = raw.map(p => ({
        x: Math.round(50 + ((p.x - minX) / (maxX - minX || 1)) * 400),
        y: Math.round(50 + ((p.y - minY) / (maxY - minY || 1)) * 400),
        label: p.label,
      }));
      setPoints(scaled);
      triggerPipeline('knn', 'preprocess');
    }
  }, [activeDataset, col1, col2, meta.targetCol, meta.uniqueClasses]);

  const handleUploadCsv = (parsed: ParsedCSV) => {
    const customDs: TabularDatasetOption = {
      id: 'custom_csv',
      name: `📁 Custom Upload (${parsed.rows.length} rows)`,
      headers: parsed.headers,
      targetCol: parsed.targetCol,
      rows: parsed.rows,
    };
    setDatasets(prev => [prev[0], customDs]);
    setDatasetId('custom_csv');
    triggerPipeline('knn', 'input');
  };

  const sortedNeighbors = useMemo(() => {
    return points
      .map((p, idx) => ({
        ...p,
        idx,
        dist: metric === 'euclidean'
          ? Math.sqrt((p.x - queryPos.x) ** 2 + (p.y - queryPos.y) ** 2)
          : Math.abs(p.x - queryPos.x) + Math.abs(p.y - queryPos.y),
      }))
      .sort((a, b) => a.dist - b.dist);
  }, [points, queryPos, metric]);

  const nearest = sortedNeighbors.slice(0, k);
  const radarRadius = nearest.length > 0
    ? Math.sqrt((nearest[nearest.length - 1].x - queryPos.x) ** 2 + (nearest[nearest.length - 1].y - queryPos.y) ** 2)
    : 60;

  const voteCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    meta.uniqueClasses.forEach(c => { counts[c] = 0; });
    nearest.forEach(n => { counts[n.label] = (counts[n.label] || 0) + 1; });
    return counts;
  }, [meta.uniqueClasses, nearest]);

  const winner = Object.entries(voteCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || meta.uniqueClasses[0];

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (e.buttons !== 1 || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = Math.max(20, Math.min(480, ((e.clientX - rect.left) / rect.width) * 500));
    const y = Math.max(20, Math.min(480, ((e.clientY - rect.top) / rect.height) * 500));
    setQueryPos({ x, y });
    triggerPipeline('knn', 'visualize');
  };

  return (
    <div>
      <PipelineFlowBar
        topic="knn"
        metricsLabel={`K=${k} (${metric}) • Verdict: ${winner}`}
      />

      <div className="teachable-grid grid-cols-1 lg:grid-cols-3">
        <TabularInputPanel
          title={`KNN: ${activeDataset.name}`}
          subtitle={`Classifies ${meta.targetCol} from closest ${k} neighbours.`}
          sampleDatasets={datasets}
          activeDatasetId={datasetId}
          onSelectDataset={(id) => {
            setDatasetId(id);
            triggerPipeline('knn', 'input');
          }}
          onUploadCsv={handleUploadCsv}
          activeRowsCount={points.length}
          topic="knn"
          selectedDlModelId={selectedDlModel}
          onSelectDlModel={(m) => setDlModel('knn', m)}
          customControls={
            <div>
              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-xs)' }}>
                  <span>Neighbors Count (K):</span>
                  <strong>K = {k}</strong>
                </div>
                <input
                  type="range"
                  min={1}
                  max={7}
                  step={2}
                  value={k}
                  onChange={e => {
                    setK(parseInt(e.target.value));
                    triggerPipeline('knn', 'visualize');
                  }}
                  className="form-range"
                />
              </div>

              <div className="btn-group" style={{ marginTop: 'var(--space-2)' }}>
                {(['euclidean', 'manhattan'] as const).map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setMetric(m);
                      triggerPipeline('knn', 'preprocess');
                    }}
                    className={`btn btn-sm ${metric === m ? 'btn-green' : 'btn-secondary'}`}
                    style={{ flex: 1, fontSize: '10px', textTransform: 'capitalize' }}
                  >
                    {m} Dist
                  </button>
                ))}
              </div>

              <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '6px' }}>
                Drag the <strong>⭐ Star</strong> in the center panel to classify a new point!
              </div>
            </div>
          }
        />

        {/* CENTER PANEL */}
        <div className="panel card min-w-0">
          <div className="panel-header">
            <span className="badge badge-muted">Step 2: Glass Box Radar</span>
            <h3>Expanding K-Radius Radar Circle</h3>
            <p>Coordinates: <strong>{col1}</strong> vs <strong>{col2}</strong> ({metric} metric).</p>
          </div>

          <ResponsiveVizFrame aspectRatio={0.68} minHeight={210} maxHeight={340}>
            {({ vizHeight }) => (
              <svg
                ref={svgRef}
                viewBox="0 0 500 500"
                onMouseMove={handleMouseMove}
                onMouseDown={handleMouseMove}
                style={{ width: '100%', height: `${vizHeight}px`, cursor: 'grab', overflow: 'visible' }}
              >
                <circle
                  cx={queryPos.x}
                  cy={queryPos.y}
                  r={radarRadius}
                  fill="rgba(216, 223, 166, 0.12)"
                  stroke="#D8DFA6"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                  style={{ transition: 'r 0.15s ease' }}
                />

                {nearest.map(n => (
                  <line
                    key={`knn-line-${n.idx}`}
                    x1={queryPos.x}
                    y1={queryPos.y}
                    x2={n.x}
                    y2={n.y}
                    stroke={classColorMap[n.label] || '#FFF'}
                    strokeWidth="2"
                  />
                ))}

                {points.map((p, idx) => (
                  <circle
                    key={`knn-p-${idx}`}
                    cx={p.x}
                    cy={p.y}
                    r="7"
                    fill={classColorMap[p.label] || '#FFF'}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                ))}

                <g style={{ cursor: 'grab' }}>
                  <circle cx={queryPos.x} cy={queryPos.y} r="16" fill="rgba(232, 117, 69, 0.4)" />
                  <text x={queryPos.x} y={queryPos.y + 6} textAnchor="middle" fontSize="20">⭐</text>
                </g>
              </svg>
            )}
          </ResponsiveVizFrame>
          <DlGlassBoxVisual topic="knn" modelId={selectedDlModel} />
        </div>

        {/* RIGHT PANEL */}
        <div className="panel card min-w-0">
          <div className="panel-header">
            <span className="badge badge-muted">Step 3: Live Output</span>
            <h3>Majority Vote Verdict</h3>
            <p>Target: <strong>{meta.targetCol}</strong></p>
          </div>

          <div style={{ textAlign: 'center', padding: 'var(--space-2) 0 var(--space-3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-around', fontSize: 'var(--text-xs)', marginBottom: 'var(--space-3)', flexWrap: 'wrap', gap: '4px' }}>
              {meta.uniqueClasses.map(c => (
                <span key={c} style={{ color: classColorMap[c] }}>
                  ● {c}: <strong>{voteCounts[c] || 0}</strong>
                </span>
              ))}
            </div>

            <div
              className="badge"
              style={{
                fontSize: 'var(--text-base)',
                padding: '8px 20px',
                fontWeight: 'bold',
                background: '#FFFCF5',
                color: classColorMap[winner] || 'var(--green-dark)',
                border: `2px solid ${classColorMap[winner] || 'var(--green)'}`,
              }}
            >
              PREDICTED: {winner.toUpperCase()}
            </div>
          </div>

          <DlLiveOutputBadge topic="knn" modelId={selectedDlModel} />

          <div className="challenge-card">
            <h4>💡 Try This Challenge!</h4>
            <p>
              Set <strong>K = 1</strong> and drag the star beside an isolated dot. Now switch to <strong>K = 5</strong> or toggle Manhattan distance to observe boundary flips!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. CNN SPATIAL FILTER (Normalized 28×28 Grid + Kernels + 2×2 Pooling)
// ─────────────────────────────────────────────────────────────────────────────

function upsample14To28(grid14: number[]): number[] {
  const out = new Array(28 * 28).fill(0);
  for (let r = 0; r < 14; r++) {
    for (let c = 0; c < 14; c++) {
      const val = grid14[r * 14 + c] || 0;
      const r2 = r * 2;
      const c2 = c * 2;
      out[r2 * 28 + c2] = val;
      out[r2 * 28 + c2 + 1] = val;
      out[(r2 + 1) * 28 + c2] = val;
      out[(r2 + 1) * 28 + c2 + 1] = val;
    }
  }
  return out;
}

interface PresetThumbnail {
  id: string;
  name: string;
  icon: string;
  grid: number[];
}

const PRESET_THUMBNAILS: PresetThumbnail[] = [
  {
    id: 'digit_7',
    name: 'Digit 7',
    icon: '7️⃣',
    grid: upsample14To28([
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,1,1,1,1,1,1,1,1,1,1,1,0,0,
      0,0,0,0,0,0,0,0,0,0,1,0,0,0,
      0,0,0,0,0,0,0,0,0,1,0,0,0,0,
      0,0,0,0,0,0,0,0,1,0,0,0,0,0,
      0,0,0,0,0,0,0,1,0,0,0,0,0,0,
      0,0,0,0,0,0,1,0,0,0,0,0,0,0,
      0,0,0,0,0,1,0,0,0,0,0,0,0,0,
      0,0,0,0,0,1,0,0,0,0,0,0,0,0,
      0,0,0,0,0,1,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
    ]),
  },
  {
    id: 'digit_0',
    name: 'Digit 0',
    icon: '0️⃣',
    grid: upsample14To28([
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,1,1,1,1,1,1,0,0,0,0,
      0,0,0,1,1,0,0,0,0,1,1,0,0,0,
      0,0,1,1,0,0,0,0,0,0,1,1,0,0,
      0,0,1,1,0,0,0,0,0,0,1,1,0,0,
      0,0,1,1,0,0,0,0,0,0,1,1,0,0,
      0,0,1,1,0,0,0,0,0,0,1,1,0,0,
      0,0,0,1,1,0,0,0,0,1,1,0,0,0,
      0,0,0,0,1,1,1,1,1,1,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
    ]),
  },
  {
    id: 'shape_star',
    name: 'Star ⭐',
    icon: '⭐',
    grid: upsample14To28([
      0,0,0,0,0,0,1,0,0,0,0,0,0,0,
      0,0,0,0,0,1,1,1,0,0,0,0,0,0,
      0,1,1,1,1,1,1,1,1,1,1,1,0,0,
      0,0,0,1,1,1,1,1,1,1,0,0,0,0,
      0,0,0,0,1,1,1,1,1,0,0,0,0,0,
      0,0,0,1,1,0,0,0,1,1,0,0,0,0,
      0,0,1,1,0,0,0,0,0,1,1,0,0,0,
      0,1,1,0,0,0,0,0,0,0,1,1,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
    ]),
  },
  {
    id: 'shape_cross',
    name: 'Cross ✚',
    icon: '✚',
    grid: upsample14To28([
      0,0,0,0,0,0,1,1,0,0,0,0,0,0,
      0,0,0,0,0,0,1,1,0,0,0,0,0,0,
      0,0,0,0,0,0,1,1,0,0,0,0,0,0,
      0,1,1,1,1,1,1,1,1,1,1,1,0,0,
      0,1,1,1,1,1,1,1,1,1,1,1,0,0,
      0,0,0,0,0,0,1,1,0,0,0,0,0,0,
      0,0,0,0,0,0,1,1,0,0,0,0,0,0,
      0,0,0,0,0,0,1,1,0,0,0,0,0,0,
      0,0,0,0,0,0,1,1,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
    ]),
  },
  {
    id: 'shape_smiley',
    name: 'Smiley 😊',
    icon: '😊',
    grid: upsample14To28([
      0,0,0,1,1,0,0,0,0,1,1,0,0,0,
      0,0,0,1,1,0,0,0,0,1,1,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,1,1,0,0,0,0,0,0,
      0,0,1,1,0,0,0,0,0,0,1,1,0,0,
      0,0,0,1,1,1,1,1,1,1,1,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,
    ]),
  },
];

function CNNLab() {
  const { selectedDlModels, setDlModel, triggerPipeline, setSchemaSummary } = useExperimentPipelineStore();
  const selectedDlModel = selectedDlModels['cnn'];

  const [grid, setGrid] = useState<number[]>(PRESET_THUMBNAILS[0].grid);
  const [filterType, setFilterType] = useState<'edge' | 'sharpen' | 'blur'>('edge');
  const [webcamActive, setWebcamActive] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasStreamRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const isMouseDown = useRef(false);

  useEffect(() => {
    setSchemaSummary('cnn', `28×28 Tensor → 3×3 ${filterType} Kernel → 13×13 MaxPool`);
  }, [filterType, setSchemaSummary]);

  const paintPixelAndNeighbors = (idx: number) => {
    const r = Math.floor(idx / 28);
    const c = idx % 28;
    setGrid(prev => {
      const copy = [...prev];
      copy[idx] = 1;
      if (r + 1 < 28) copy[(r + 1) * 28 + c] = 1;
      if (c + 1 < 28) copy[r * 28 + (c + 1)] = 1;
      return copy;
    });
    triggerPipeline('cnn', 'preprocess');
  };

  const handleClear = () => {
    setGrid(new Array(28 * 28).fill(0));
    triggerPipeline('cnn', 'input');
  };

  const captureWebcamToGrid = () => {
    if (!videoRef.current || !canvasStreamRef.current) return;
    const ctx = canvasStreamRef.current.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(videoRef.current, 0, 0, 28, 28);
    const imgData = ctx.getImageData(0, 0, 28, 28).data;
    const next = new Array(28 * 28).fill(0);
    for (let i = 0; i < 28 * 28; i++) {
      const lum = (imgData[i * 4] + imgData[i * 4 + 1] + imgData[i * 4 + 2]) / (3 * 255);
      next[i] = lum > 0.45 ? 1 : 0;
    }
    setGrid(next);
    triggerPipeline('cnn', 'input');
  };

  const toggleWebcam = async () => {
    if (webcamActive) {
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
      setWebcamActive(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 140, height: 140 } });
        streamRef.current = stream;
        setWebcamActive(true);
        setTimeout(() => {
          if (videoRef.current) videoRef.current.srcObject = stream;
        }, 80);
      } catch {
        alert('Webcam access was not granted or is unavailable in this environment.');
      }
    }
  };

  const { pooledMap, energyScore } = useMemo(() => {
    const conv = new Array(26 * 26).fill(0);
    const kernel = filterType === 'edge'
      ? [-1, -1, -1, -1, 8, -1, -1, -1, -1]
      : filterType === 'sharpen'
        ? [0, -1, 0, -1, 5, -1, 0, -1, 0]
        : [1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9];

    for (let r = 0; r < 26; r++) {
      for (let c = 0; c < 26; c++) {
        let sum = 0;
        for (let kr = 0; kr < 3; kr++) {
          for (let kc = 0; kc < 3; kc++) {
            sum += (grid[(r + kr) * 28 + (c + kc)] || 0) * kernel[kr * 3 + kc];
          }
        }
        conv[r * 26 + c] = Math.max(0, Math.min(1, Math.abs(sum) / (filterType === 'edge' ? 4 : 1)));
      }
    }

    const pooled = new Array(13 * 13).fill(0);
    let totalEnergy = 0;
    for (let pr = 0; pr < 13; pr++) {
      for (let pc = 0; pc < 13; pc++) {
        const m = Math.max(
          conv[(pr * 2) * 26 + (pc * 2)],
          conv[(pr * 2) * 26 + (pc * 2 + 1)],
          conv[(pr * 2 + 1) * 26 + (pc * 2)],
          conv[(pr * 2 + 1) * 26 + (pc * 2 + 1)]
        );
        pooled[pr * 13 + pc] = m;
        totalEnergy += m;
      }
    }

    return { pooledMap: pooled, energyScore: totalEnergy };
  }, [grid, filterType]);

  const confidences = useMemo(() => {
    const scores = PRESET_THUMBNAILS.map(preset => {
      let overlap = 0;
      let union = 0.001;
      for (let i = 0; i < 28 * 28; i++) {
        if (grid[i] > 0 && preset.grid[i] > 0) overlap++;
        if (grid[i] > 0 || preset.grid[i] > 0) union++;
      }
      const iou = overlap / union;
      return iou * 8 + (filterType === 'edge' ? 0.2 : 0);
    });
    const maxS = Math.max(...scores);
    const exps = scores.map(s => Math.exp(s - maxS));
    const sumE = exps.reduce((a, b) => a + b, 0) || 1;
    return PRESET_THUMBNAILS.map((p, i) => ({
      name: p.name,
      icon: p.icon,
      conf: Math.round((exps[i] / sumE) * 100),
    })).sort((a, b) => b.conf - a.conf);
  }, [grid, filterType]);

  const topMatch = confidences[0];

  return (
    <div>
      <PipelineFlowBar
        topic="cnn"
        metricsLabel={`28×28 Input → ${filterType} Conv → 13×13 MaxPool → ${topMatch?.name}`}
      />

      <div className="teachable-grid grid-cols-1 lg:grid-cols-3">
        <div className="panel card min-w-0">
          <div className="panel-header">
            <span className="badge badge-muted">Step 1: Vision Input</span>
            <h3>Handwritten Digits &amp; Shapes (28×28)</h3>
            <p>Click preset thumbnails, draw freehand with mouse/touch, or snapshot webcam.</p>
          </div>

          <DlModelSelector
            topic="cnn"
            selectedModelId={selectedDlModel}
            onSelectModel={(m) => setDlModel('cnn', m)}
          />

          <div style={{ marginBottom: 'var(--space-3)' }}>
            <label className="form-label" style={{ fontSize: '10px' }}>1-Click Preset Shapes &amp; Digits</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '4px' }}>
              {PRESET_THUMBNAILS.map(thumb => (
                <button
                  key={thumb.id}
                  type="button"
                  onClick={() => {
                    setGrid(thumb.grid);
                    triggerPipeline('cnn', 'input');
                  }}
                  className="btn btn-secondary btn-sm"
                  style={{ padding: '4px 2px', fontSize: '11px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}
                  title={thumb.name}
                >
                  <span style={{ fontSize: '14px' }}>{thumb.icon}</span>
                  <span style={{ fontSize: '9px', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', maxWidth: '40px' }}>{thumb.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
            <button
              type="button"
              onClick={toggleWebcam}
              className={`btn btn-sm ${webcamActive ? 'btn-green' : 'btn-secondary'}`}
              style={{ flex: 1, fontSize: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
            >
              <span>📷</span>
              <span>{webcamActive ? 'Disable Webcam' : 'Webcam Capture'}</span>
            </button>
            {webcamActive && (
              <button type="button" onClick={captureWebcamToGrid} className="btn btn-primary btn-sm" style={{ fontSize: '11px' }}>
                📸 Snap 28×28
              </button>
            )}
            <button type="button" onClick={handleClear} className="btn btn-ghost btn-sm" style={{ fontSize: '11px' }}>
              Clear
            </button>
          </div>

          {webcamActive ? (
            <div style={{ background: '#000', borderRadius: 'var(--radius-md)', padding: '6px', textAlign: 'center' }}>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{ width: '100%', height: '160px', objectFit: 'cover', borderRadius: '4px' }}
              />
              <canvas ref={canvasStreamRef} width={28} height={28} style={{ display: 'none' }} />
            </div>
          ) : (
            <div className="min-w-0">
              <ResponsiveVizFrame aspectRatio={1} minHeight={180} maxHeight={280} background="#000" padding="4px">
                {() => (
                  <div
                    onMouseDown={() => { isMouseDown.current = true; }}
                    onMouseUp={() => { isMouseDown.current = false; }}
                    onMouseLeave={() => { isMouseDown.current = false; }}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(28, minmax(0, 1fr))',
                      gap: '0.5px',
                      width: '100%',
                      maxWidth: '280px',
                      margin: '0 auto',
                      userSelect: 'none',
                      cursor: 'crosshair',
                    }}
                  >
                    {grid.map((val, idx) => (
                      <div
                        key={idx}
                        onMouseDown={() => paintPixelAndNeighbors(idx)}
                        onMouseEnter={() => {
                          if (isMouseDown.current) paintPixelAndNeighbors(idx);
                        }}
                        style={{
                          width: '100%',
                          aspectRatio: '1',
                          background: val ? '#FFFFFF' : '#142222',
                          transition: 'background 0.04s ease',
                        }}
                      />
                    ))}
                  </div>
                )}
              </ResponsiveVizFrame>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--text-muted)', marginTop: '4px' }}>
                <span>Click &amp; drag mouse to paint</span>
                <span>28×28 Normalized Tensor</span>
              </div>
            </div>
          )}
        </div>

        {/* CENTER PANEL */}
        <div className="panel card min-w-0">
          <div className="panel-header">
            <span className="badge badge-muted">Step 2: Glass Box Convolution</span>
            <h3>3×3 Kernel → ReLU → 2×2 Max Pooling (13×13)</h3>
            <p>Extracts edges, textures, and downsampled activation heatmaps.</p>
          </div>

          <div className="btn-group" style={{ marginBottom: 'var(--space-3)' }}>
            {(['edge', 'sharpen', 'blur'] as const).map(f => (
              <button
                key={f}
                type="button"
                onClick={() => {
                  setFilterType(f);
                  triggerPipeline('cnn', 'fit');
                }}
                className={`btn btn-sm ${filterType === f ? 'btn-green' : 'btn-secondary'}`}
                style={{ textTransform: 'capitalize', fontSize: '11px', flex: 1 }}
              >
                {f} Kernel
              </button>
            ))}
          </div>

          <ResponsiveVizFrame aspectRatio={0.68} minHeight={180} maxHeight={320} background="#132121" padding="6px">
            {({ width }) => (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(13, minmax(0, 1fr))',
                  gap: width > 0 && width < 280 ? '1px' : '2px',
                  width: '100%',
                  maxWidth: '320px',
                  margin: '0 auto',
                }}
              >
                {pooledMap.map((val, idx) => (
                  <div
                    key={idx}
                    style={{
                      width: '100%',
                      aspectRatio: '1',
                      background: `rgba(232, 117, 69, ${Math.max(0.08, val)})`,
                      border: '1px solid rgba(255,255,255,0.06)',
                      borderRadius: '1px',
                      transition: 'background 0.15s ease',
                    }}
                  />
                ))}
              </div>
            )}
          </ResponsiveVizFrame>
          <DlGlassBoxVisual topic="cnn" modelId={selectedDlModel} />
        </div>

        {/* RIGHT PANEL */}
        <div className="panel card min-w-0">
          <div className="panel-header">
            <span className="badge badge-muted">Step 3: Live Output</span>
            <h3>Dense Logits &amp; Softmax Confidence</h3>
            <p>Updates stroke-by-stroke across pooled feature vectors.</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', margin: 'var(--space-2) 0 var(--space-3)' }}>
            {confidences.map((item) => (
              <div key={item.name} style={{ fontSize: '11px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                  <span>{item.icon} {item.name}</span>
                  <strong>{item.conf}%</strong>
                </div>
                <div style={{ height: '7px', background: 'var(--bg-secondary)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ width: `${item.conf}%`, height: '100%', background: item.conf > 45 ? 'var(--green)' : 'var(--accent)', transition: 'width 0.2s ease' }} />
                </div>
              </div>
            ))}
            <div style={{ marginTop: '4px', fontSize: '10px', color: 'var(--text-muted)' }}>
              Top Match: <strong>{topMatch?.name}</strong> • Map Energy: <strong>{energyScore.toFixed(1)}</strong>
            </div>
          </div>

          <DlLiveOutputBadge topic="cnn" modelId={selectedDlModel} />

          <div className="challenge-card">
            <h4>💡 Try This Challenge!</h4>
            <p>
              Select <strong>"Star ⭐"</strong> preset, then switch to <strong>Edge Kernel</strong>. Notice how the angled perimeter lines ignite in glowing orange heatmaps!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. NEURAL NETWORK ACTIVATIONS LAB (Network Diagram + Curve + Derivative)
// ─────────────────────────────────────────────────────────────────────────────

const NN_PRESETS = [
  { id: 'standard_relu', label: 'Standard ReLU', icon: '⚡', value: { fn: 'relu', x1: 1.2, x2: 0.8, w1: 1.5, w2: -0.5, b: 0.1 } },
  { id: 'saturating_sigmoid', label: 'Saturating Sigmoid', icon: '📈', value: { fn: 'sigmoid', x1: 2.5, x2: 2.0, w1: 1.8, w2: 1.2, b: -0.5 } },
  { id: 'zero_tanh', label: 'Zero-Centered Tanh', icon: '🎯', value: { fn: 'tanh', x1: 0.5, x2: -0.5, w1: 2.0, w2: -1.0, b: 0.0 } },
  { id: 'dying_relu', label: 'Dying ReLU State', icon: '💀', value: { fn: 'relu', x1: -1.5, x2: -2.0, w1: 1.2, w2: 0.8, b: -0.8 } },
];

function NNActivationsLab() {
  const { selectedDlModels, setDlModel, triggerPipeline, setSchemaSummary } = useExperimentPipelineStore();
  const selectedDlModel = selectedDlModels['nn-activations'];

  const [fn, setFn] = useState<'relu' | 'sigmoid' | 'tanh'>('relu');
  const [x1, setX1] = useState<number>(1.2);
  const [x2, setX2] = useState<number>(0.8);
  const [w1, setW1] = useState<number>(1.5);
  const [w2, setW2] = useState<number>(-0.5);
  const [bias, setBias] = useState<number>(0.1);

  const z = x1 * w1 + x2 * w2 + bias;

  const { activated, derivative } = useMemo(() => {
    if (fn === 'relu') {
      return { activated: Math.max(0, z), derivative: z > 0 ? 1 : 0 };
    }
    if (fn === 'sigmoid') {
      const s = 1 / (1 + Math.exp(-z));
      return { activated: s, derivative: s * (1 - s) };
    }
    const t = Math.tanh(z);
    return { activated: t, derivative: 1 - t * t };
  }, [fn, z]);

  useEffect(() => {
    setSchemaSummary('nn-activations', `z=${z.toFixed(2)} → ${fn.toUpperCase()}(z)=${activated.toFixed(2)}`);
  }, [z, fn, activated, setSchemaSummary]);

  const handleSelectPreset = (p: any) => {
    setFn(p.fn);
    setX1(p.x1);
    setX2(p.x2);
    setW1(p.w1);
    setW2(p.w2);
    setBias(p.b);
    triggerPipeline('nn-activations', 'input');
  };

  return (
    <div>
      <PipelineFlowBar
        topic="nn-activations"
        metricsLabel={`${fn.toUpperCase()} • z=${z.toFixed(2)} • a=${activated.toFixed(3)} • f′=${derivative.toFixed(3)}`}
      />

      <div className="teachable-grid grid-cols-1 lg:grid-cols-3">
        <div className="panel card min-w-0">
          <div className="panel-header">
            <span className="badge badge-muted">Step 1: Input &amp; Configuration</span>
            <h3>Neuron Inputs &amp; Synaptic Weights</h3>
            <p>Adjust inputs (X1, X2), weights (W1, W2), bias (b), and activation curves.</p>
          </div>

          <DlModelSelector
            topic="nn-activations"
            selectedModelId={selectedDlModel}
            onSelectModel={(m) => setDlModel('nn-activations', m)}
          />

          <div style={{ marginBottom: 'var(--space-3)' }}>
            <label className="form-label" style={{ fontSize: '10px' }}>1-Click Neuron Configurations</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
              {NN_PRESETS.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p.value)}
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: '10px', padding: '3px 8px', borderRadius: 'var(--radius-full)' }}
                >
                  <span style={{ marginRight: '4px' }}>{p.icon}</span>
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="btn-group" style={{ marginBottom: 'var(--space-3)' }}>
            {(['relu', 'sigmoid', 'tanh'] as const).map(f => (
              <button
                key={f}
                type="button"
                onClick={() => {
                  setFn(f);
                  triggerPipeline('nn-activations', 'fit');
                }}
                className={`btn btn-sm ${fn === f ? 'btn-green' : 'btn-secondary'}`}
                style={{ textTransform: 'uppercase', flex: 1, fontSize: '11px' }}
              >
                {f}
              </button>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px' }}>
                <span>Input X₁:</span>
                <strong>{x1.toFixed(1)}</strong>
              </div>
              <input type="range" min={-3} max={3} step={0.2} value={x1} onChange={e => { setX1(parseFloat(e.target.value)); triggerPipeline('nn-activations', 'input'); }} className="form-range" />
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px' }}>
                <span>Weight W₁:</span>
                <strong>{w1.toFixed(1)}</strong>
              </div>
              <input type="range" min={-3} max={3} step={0.2} value={w1} onChange={e => { setW1(parseFloat(e.target.value)); triggerPipeline('nn-activations', 'fit'); }} className="form-range" />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: 'var(--space-2)' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px' }}>
                <span>Input X₂:</span>
                <strong>{x2.toFixed(1)}</strong>
              </div>
              <input type="range" min={-3} max={3} step={0.2} value={x2} onChange={e => { setX2(parseFloat(e.target.value)); triggerPipeline('nn-activations', 'input'); }} className="form-range" />
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px' }}>
                <span>Weight W₂:</span>
                <strong>{w2.toFixed(1)}</strong>
              </div>
              <input type="range" min={-3} max={3} step={0.2} value={w2} onChange={e => { setW2(parseFloat(e.target.value)); triggerPipeline('nn-activations', 'fit'); }} className="form-range" />
            </div>
          </div>

          <div style={{ marginTop: 'var(--space-2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px' }}>
              <span>Neuron Bias (b):</span>
              <strong>{bias.toFixed(1)}</strong>
            </div>
            <input type="range" min={-2} max={2} step={0.1} value={bias} onChange={e => { setBias(parseFloat(e.target.value)); triggerPipeline('nn-activations', 'fit'); }} className="form-range" />
          </div>
        </div>

        {/* CENTER PANEL */}
        <div className="panel card min-w-0">
          <div className="panel-header">
            <span className="badge badge-muted">Step 2: Glass Box Neuron</span>
            <h3>Synaptic Signal Flow &amp; Transfer / Derivative Curves</h3>
            <p>Blue = positive signal, Red = negative signal; dashed green = derivative curve f′(z).</p>
          </div>

          <ResponsiveVizFrame aspectRatio={0.32} minHeight={90} maxHeight={135}>
            {({ vizHeight }) => (
              <svg viewBox="0 0 360 110" style={{ width: '100%', height: `${vizHeight}px` }}>
                <line x1="60" y1="22" x2="180" y2="55" stroke={x1 * w1 >= 0 ? '#38BDF8' : '#EF4444'} strokeWidth={Math.max(1.5, Math.min(6, Math.abs(x1 * w1) * 1.5))} />
                <line x1="60" y1="55" x2="180" y2="55" stroke={x2 * w2 >= 0 ? '#38BDF8' : '#EF4444'} strokeWidth={Math.max(1.5, Math.min(6, Math.abs(x2 * w2) * 1.5))} />
                <line x1="60" y1="88" x2="180" y2="55" stroke={bias >= 0 ? '#38BDF8' : '#EF4444'} strokeWidth={Math.max(1.5, Math.min(5, Math.abs(bias) * 1.5))} strokeDasharray="3 2" />
                <line x1="180" y1="55" x2="300" y2="55" stroke={activated > 0 ? '#10B981' : '#EF4444'} strokeWidth={Math.max(2, Math.min(6, Math.abs(activated) * 2.5))} />

                <circle cx="50" cy="22" r="14" fill="#1E3A3A" stroke="#94A3B8" strokeWidth="1.5" />
                <text x="50" y="25" fill="#FFFCF5" fontSize="9" textAnchor="middle">X₁={x1.toFixed(1)}</text>

                <circle cx="50" cy="55" r="14" fill="#1E3A3A" stroke="#94A3B8" strokeWidth="1.5" />
                <text x="50" y="58" fill="#FFFCF5" fontSize="9" textAnchor="middle">X₂={x2.toFixed(1)}</text>

                <circle cx="50" cy="88" r="12" fill="#1E3A3A" stroke="#64748B" strokeWidth="1.5" />
                <text x="50" y="91" fill="#CBD5E1" fontSize="8" textAnchor="middle">b={bias.toFixed(1)}</text>

                <circle cx="180" cy="55" r="22" fill={activated > 0 ? 'rgba(16,185,129,0.28)' : 'rgba(239,68,68,0.2)'} stroke="#D8DFA6" strokeWidth="2" />
                <text x="180" y="53" fill="#FFFCF5" fontSize="9" textAnchor="middle" fontWeight="bold">Σ → {fn}</text>
                <text x="180" y="64" fill="#D8DFA6" fontSize="8" textAnchor="middle">z={z.toFixed(1)}</text>

                <rect x="275" y="40" width="65" height="30" rx="6" fill="#065F46" stroke="#10B981" strokeWidth="1.5" />
                <text x="307" y="59" fill="#FFFCF5" fontSize="10" textAnchor="middle" fontWeight="bold">a={activated.toFixed(2)}</text>
              </svg>
            )}
          </ResponsiveVizFrame>

          <div style={{ marginTop: 'var(--space-2)' }}>
            <ResponsiveVizFrame aspectRatio={0.44} minHeight={135} maxHeight={210}>
              {({ vizHeight }) => (
                <svg viewBox="-4 -2 8 4" style={{ width: '100%', height: `${vizHeight}px`, overflow: 'visible' }}>
                  <line x1="-4" y1="0" x2="4" y2="0" stroke="rgba(255,255,255,0.2)" strokeWidth="0.05" />
                  <line x1="0" y1="-2" x2="0" y2="2" stroke="rgba(255,255,255,0.2)" strokeWidth="0.05" />

                  <path
                    d={Array.from({ length: 80 }).map((_, i) => {
                      const px = -4 + (i / 80) * 8;
                      let dy = 0;
                      if (fn === 'relu') dy = px > 0 ? 1 : 0;
                      else if (fn === 'sigmoid') { const s = 1 / (1 + Math.exp(-px)); dy = s * (1 - s); }
                      else { const t = Math.tanh(px); dy = 1 - t * t; }
                      return `${i === 0 ? 'M' : 'L'} ${px.toFixed(2)} ${(-dy).toFixed(2)}`;
                    }).join(' ')}
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="0.07"
                    strokeDasharray="0.16 0.12"
                  />

                  <path
                    d={Array.from({ length: 80 }).map((_, i) => {
                      const px = -4 + (i / 80) * 8;
                      let py = 0;
                      if (fn === 'relu') py = Math.max(0, px);
                      else if (fn === 'sigmoid') py = 1 / (1 + Math.exp(-px));
                      else py = Math.tanh(px);
                      return `${i === 0 ? 'M' : 'L'} ${px.toFixed(2)} ${(-py).toFixed(2)}`;
                    }).join(' ')}
                    fill="none"
                    stroke="#D8DFA6"
                    strokeWidth="0.12"
                  />

                  <circle
                    cx={Math.max(-3.8, Math.min(3.8, z))}
                    cy={-activated}
                    r="0.25"
                    fill="#E87545"
                    stroke="#FFFFFF"
                    strokeWidth="0.06"
                    style={{ filter: 'drop-shadow(0 0 6px #E87545)', transition: 'all 0.12s ease' }}
                  />
                </svg>
              )}
            </ResponsiveVizFrame>
          </div>
          <DlGlassBoxVisual topic="nn-activations" modelId={selectedDlModel} />
        </div>

        {/* RIGHT PANEL */}
        <div className="panel card min-w-0">
          <div className="panel-header">
            <span className="badge badge-muted">Step 3: Live Output</span>
            <h3>Neuron Output a = f(z)</h3>
            <p>Activation &amp; backpropagation gradient propagated downstream.</p>
          </div>

          <div style={{ textAlign: 'center', padding: 'var(--space-2) 0 var(--space-3)' }}>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Pre-activation Sum z = w·x + b:</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-base)', color: 'var(--green-dark)', fontWeight: 700 }}>
              {z.toFixed(3)}
            </div>

            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 'var(--space-2)' }}>Final Activated Output:</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.3rem', fontWeight: 'bold', color: 'var(--green-dark)' }}>
              {activated.toFixed(3)}
            </div>

            <div style={{ fontSize: '11px', color: 'var(--accent-dark)', fontFamily: 'var(--font-mono)', marginTop: '4px' }}>
              Gradient f′(z) = <strong>{derivative.toFixed(3)}</strong>
            </div>
          </div>

          <DlLiveOutputBadge topic="nn-activations" modelId={selectedDlModel} />

          <div className="challenge-card">
            <h4>💡 Try This Challenge!</h4>
            <p>
              Click <strong>"💀 Dying ReLU State"</strong>. Notice how the negative sum zeros out both the output <strong>0.000</strong> and the gradient <strong>f′(z) = 0.000</strong>!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. NLP SENTIMENT ANALYSIS LAB
// ─────────────────────────────────────────────────────────────────────────────

const NLP_PRESETS = [
  { id: 'fast_delivery', label: 'Super Fast Delivery', icon: '🚀', value: 'Delivery was super fast and the food was delicious and fresh!' },
  { id: 'cold_food', label: 'Cold Food / Unhappy', icon: '❄️', value: 'Food was cold, terrible slow service, not happy with this order.' },
  { id: 'sarcasm', label: 'Sarcasm / Irony', icon: '😏', value: 'Yeah, great job completely breaking the application on day one.' },
  { id: 'double_neg', label: 'Double Negation', icon: '🔄', value: 'The movie was not bad at all, actually quite engaging and funny.' },
];

function NLPSentimentLab() {
  const { selectedDlModels, setDlModel, triggerPipeline, setSchemaSummary } = useExperimentPipelineStore();
  const selectedDlModel = selectedDlModels['nlp-sentiment'];

  const [text, setText] = useState<string>('Delivery was super fast and the food was delicious and fresh!');

  const LEXICON: Record<string, number> = {
    brilliant: 0.9, amazing: 0.9, love: 0.8, loved: 0.8, great: 0.7, good: 0.6,
    super: 0.6, fast: 0.5, delicious: 0.8, fresh: 0.7, engaging: 0.6, funny: 0.7,
    happy: 0.7, awesome: 0.85,
    bad: -0.6, poor: -0.7, slow: -0.5, hate: -0.9, terrible: -0.9, cold: -0.5,
    confusing: -0.6, worst: -0.95, failed: -0.8, breaking: -0.7,
  };

  const NEGATORS = new Set(['not', 'never', 'hardly', 'barely', 'scarcely']);

  const { tokens, score, probs } = useMemo(() => {
    const rawWords = text.split(/\s+/).filter(Boolean);
    let totalScore = 0;
    let scoredWords = 0;
    let negateNext = false;

    const tokenList = rawWords.map((word) => {
      const clean = word.toLowerCase().replace(/[^a-z]/g, '');
      const isNeg = NEGATORS.has(clean);
      let wordVal = LEXICON[clean] || 0;

      if (negateNext && wordVal !== 0) {
        wordVal = -wordVal * 0.8;
        negateNext = false;
      } else if (negateNext) {
        negateNext = false;
      }
      if (isNeg) {
        negateNext = true;
      }

      if (wordVal !== 0) {
        totalScore += wordVal;
        scoredWords++;
      }

      return { word, clean, score: wordVal, isNeg };
    });

    const finalScore = scoredWords > 0 ? Math.max(-1, Math.min(1, totalScore / scoredWords)) : 0;
    const posLogit = finalScore * 2.5;
    const negLogit = -finalScore * 2.5;
    const neuLogit = 0.5 - Math.abs(finalScore) * 1.2;
    const maxL = Math.max(posLogit, negLogit, neuLogit);
    const ePos = Math.exp(posLogit - maxL);
    const eNeu = Math.exp(neuLogit - maxL);
    const eNeg = Math.exp(negLogit - maxL);
    const sumE = ePos + eNeu + eNeg;

    return {
      tokens: tokenList,
      score: finalScore,
      probs: {
        pos: Math.round((ePos / sumE) * 100),
        neu: Math.round((eNeu / sumE) * 100),
        neg: Math.round((eNeg / sumE) * 100),
      },
    };
  }, [text]);

  useEffect(() => {
    setSchemaSummary('nlp-sentiment', `${tokens.length} tokens → Polarity ${score.toFixed(2)}`);
  }, [tokens.length, score, setSchemaSummary]);

  return (
    <div>
      <PipelineFlowBar
        topic="nlp-sentiment"
        metricsLabel={`${tokens.length} Tokens • Polarity ${score.toFixed(2)} • Pos ${probs.pos}%`}
      />

      <div className="teachable-grid grid-cols-1 lg:grid-cols-3">
        <div className="panel card min-w-0">
          <div className="panel-header">
            <span className="badge badge-muted">Step 1: Input &amp; Configuration</span>
            <h3>Live Sentence &amp; Review Input</h3>
            <p>Type custom sentences, Hinglish/slang, or select 1-click preset reviews.</p>
          </div>

          <DlModelSelector
            topic="nlp-sentiment"
            selectedModelId={selectedDlModel}
            onSelectModel={(m) => setDlModel('nlp-sentiment', m)}
          />

          <div style={{ marginBottom: 'var(--space-3)' }}>
            <label className="form-label" style={{ fontSize: '10px' }}>1-Click Preset Review Pills</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
              {NLP_PRESETS.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setText(p.value);
                    triggerPipeline('nlp-sentiment', 'input');
                  }}
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: '10px', padding: '3px 8px', borderRadius: 'var(--radius-full)' }}
                >
                  <span style={{ marginRight: '4px' }}>{p.icon}</span>
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            rows={3}
            value={text}
            onChange={e => {
              setText(e.target.value);
              triggerPipeline('nlp-sentiment', 'input');
            }}
            className="form-input"
            placeholder="Type any sentence here..."
            style={{ fontSize: '12px' }}
          />
        </div>

        {/* CENTER PANEL */}
        <div className="panel card min-w-0">
          <div className="panel-header">
            <span className="badge badge-muted">Step 2: Glass Box Tokens</span>
            <h3>Word-Level Polarity Highlighting</h3>
            <p>Green (+0.8) = Positive; Red (-0.9) = Negative; Blue = Negator [FLIP ➔].</p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', padding: 'var(--space-3)', background: '#132121', borderRadius: 'var(--radius-lg)', minHeight: '110px', alignContent: 'flex-start' }}>
            {tokens.map((t, idx) => {
              let bg = 'rgba(255, 255, 255, 0.05)';
              const color = '#FFFCF5';
              let border = 'transparent';

              if (t.isNeg) {
                bg = 'rgba(59, 130, 246, 0.25)';
                border = '#3B82F6';
              } else if (t.score > 0) {
                bg = 'rgba(16, 185, 129, 0.25)';
                border = '#10B981';
              } else if (t.score < 0) {
                bg = 'rgba(239, 68, 68, 0.25)';
                border = '#EF4444';
              }

              return (
                <span
                  key={idx}
                  style={{
                    background: bg,
                    border: `1px solid ${border}`,
                    padding: '3px 8px',
                    borderRadius: 'var(--radius-sm)',
                    color,
                    fontSize: '11px',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  {t.word}
                  {t.score !== 0 && (
                    <span style={{ fontSize: '9px', marginLeft: '3px', opacity: 0.85 }}>
                      ({t.score > 0 ? `+${t.score.toFixed(1)}` : t.score.toFixed(1)})
                    </span>
                  )}
                  {t.isNeg && <span style={{ fontSize: '9px', marginLeft: '3px', color: '#93C5FD' }}>[FLIP ➔]</span>}
                </span>
              );
            })}
          </div>
          <DlGlassBoxVisual topic="nlp-sentiment" modelId={selectedDlModel} />
        </div>

        {/* RIGHT PANEL */}
        <div className="panel card min-w-0">
          <div className="panel-header">
            <span className="badge badge-muted">Step 3: Live Output</span>
            <h3>Sentiment Gauge &amp; Class Probabilities</h3>
            <p>Swinging polarity verdict from -1.0 to +1.0.</p>
          </div>

          <div style={{ textAlign: 'center', padding: 'var(--space-2) 0 var(--space-3)' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: 'var(--space-1)' }}>
              {score > 0.2 ? '😄' : score < -0.2 ? '😡' : '😐'}
            </div>

            <div
              className={`badge ${score > 0.2 ? 'badge-green' : score < -0.2 ? 'badge-error' : 'badge-muted'}`}
              style={{ fontSize: 'var(--text-base)', padding: '5px 18px', fontWeight: 'bold' }}
            >
              {score > 0.2 ? 'POSITIVE' : score < -0.2 ? 'NEGATIVE' : 'NEUTRAL'}
            </div>

            <div style={{ marginTop: 'var(--space-2)', fontSize: 'var(--text-xs)', fontFamily: 'var(--font-mono)' }}>
              Compound Polarity: <strong>{score.toFixed(2)}</strong>
            </div>

            <div style={{ marginTop: 'var(--space-3)', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Positive</span><strong>{probs.pos}%</strong></div>
              <div style={{ height: '5px', background: 'var(--bg-secondary)', borderRadius: '3px', overflow: 'hidden' }}><div style={{ width: `${probs.pos}%`, height: '100%', background: '#10B981' }} /></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Neutral</span><strong>{probs.neu}%</strong></div>
              <div style={{ height: '5px', background: 'var(--bg-secondary)', borderRadius: '3px', overflow: 'hidden' }}><div style={{ width: `${probs.neu}%`, height: '100%', background: '#94A3B8' }} /></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Negative</span><strong>{probs.neg}%</strong></div>
              <div style={{ height: '5px', background: 'var(--bg-secondary)', borderRadius: '3px', overflow: 'hidden' }}><div style={{ width: `${probs.neg}%`, height: '100%', background: '#EF4444' }} /></div>
            </div>
          </div>

          <DlLiveOutputBadge topic="nlp-sentiment" modelId={selectedDlModel} />

          <div className="challenge-card">
            <h4>💡 Try This Challenge!</h4>
            <p>
              Click <strong>"😏 Sarcasm / Irony"</strong>. Notice how token lookup misses sarcasm while deep contextual encoders (RoBERTa / DeBERTa-v3) capture surrounding irony!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. GENERATIVE AI SAMPLING LAB (Temperature, Top-K & Top-P Nucleus Filter)
// ─────────────────────────────────────────────────────────────────────────────

const GENAI_PRESETS = [
  { id: 'chennai_temple', label: 'Old Temple in Chennai', icon: '🛕', value: 'The secret behind the old temple in Chennai was' },
  { id: 'year_2050', label: 'Students in 2050', icon: '🚀', value: 'In the year 2050, AI students will' },
  { id: 'ancient_scroll', label: 'The Lost Algorithm', icon: '📜', value: 'Deep inside the computer laboratory, researchers discovered' },
];

function GenAISamplingLab() {
  const { selectedDlModels, setDlModel, triggerPipeline, setSchemaSummary } = useExperimentPipelineStore();
  const selectedDlModel = selectedDlModels['genai-sampling'];

  const [temperature, setTemperature] = useState<number>(0.7);
  const [topK, setTopK] = useState<number>(5);
  const [topP, setTopP] = useState<number>(0.95);
  const [generatedStory, setGeneratedStory] = useState<string>('The secret behind the old temple in Chennai was');

  const candidates = useMemo(() => {
    const promptLower = generatedStory.toLowerCase();
    const raw = promptLower.includes('2050') || promptLower.includes('student')
      ? [
          { token: 'collaborate with', logit: 2.7 },
          { token: 'build autonomous', logit: 2.1 },
          { token: 'simulate quantum', logit: 1.5 },
          { token: 'explore galaxies', logit: 0.8 },
          { token: 'rewrite textbooks', logit: 0.2 },
        ]
      : promptLower.includes('laboratory') || promptLower.includes('algorithm')
        ? [
            { token: 'a hidden weight matrix', logit: 2.5 },
            { token: 'an emergent shortcut', logit: 2.0 },
            { token: 'a forgotten notebook', logit: 1.3 },
            { token: 'a glowing silicon core', logit: 0.7 },
            { token: 'a talking compiler', logit: 0.1 },
          ]
        : [
            { token: 'a hidden', logit: 2.6 },
            { token: 'an ancient', logit: 2.0 },
            { token: 'the sacred', logit: 1.4 },
            { token: 'a futuristic', logit: 0.6 },
            { token: 'a mysterious', logit: 0.1 },
          ];

    const maxLogit = Math.max(...raw.map(r => r.logit / temperature));
    const allExp = raw.map(c => Math.exp((c.logit / temperature) - maxLogit));
    const allSum = allExp.reduce((a, b) => a + b, 0) || 1;
    const rawProbs = raw.map((c, i) => ({ token: c.token, rawProb: allExp[i] / allSum }));

    let cumProb = 0;
    const filteredFlags = rawProbs.map((item, idx) => {
      const passesK = idx < topK;
      const passesP = idx === 0 || cumProb < topP;
      cumProb += item.rawProb;
      return passesK && passesP;
    });

    const activeSum = rawProbs.reduce((acc, item, idx) => acc + (filteredFlags[idx] ? item.rawProb : 0), 0) || 1;

    return rawProbs.map((c, i) => ({
      token: c.token,
      included: filteredFlags[i],
      prob: filteredFlags[i] ? Math.round((c.rawProb / activeSum) * 100) : 0,
    }));
  }, [temperature, topK, topP, generatedStory]);

  useEffect(() => {
    setSchemaSummary('genai-sampling', `T=${temperature.toFixed(1)} • Top-K=${topK} • Top-P=${topP.toFixed(2)}`);
  }, [temperature, topK, topP, setSchemaSummary]);

  const addToken = (token: string) => {
    setGeneratedStory(prev => `${prev} ${token}`);
    triggerPipeline('genai-sampling', 'predict');
  };

  const sampleProbabilisticToken = () => {
    const pool = candidates.filter(c => c.included && c.prob > 0);
    if (pool.length === 0) return;
    const r = Math.random() * 100;
    let acc = 0;
    for (const item of pool) {
      acc += item.prob;
      if (r <= acc) {
        addToken(item.token);
        return;
      }
    }
    addToken(pool[0].token);
  };

  return (
    <div>
      <PipelineFlowBar
        topic="genai-sampling"
        metricsLabel={`T=${temperature.toFixed(1)} • Top-K=${topK} • Top-P=${topP.toFixed(2)}`}
      />

      <div className="teachable-grid grid-cols-1 lg:grid-cols-3">
        <div className="panel card min-w-0">
          <div className="panel-header">
            <span className="badge badge-muted">Step 1: Input &amp; Configuration</span>
            <h3>Prompt &amp; Sampling Hyperparameters</h3>
            <p>Type a story starter and tune Temperature, Top-K, and Top-P nucleus.</p>
          </div>

          <DlModelSelector
            topic="genai-sampling"
            selectedModelId={selectedDlModel}
            onSelectModel={(m) => setDlModel('genai-sampling', m)}
          />

          <div style={{ marginBottom: 'var(--space-3)' }}>
            <label className="form-label" style={{ fontSize: '10px' }}>1-Click Story Starters</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
              {GENAI_PRESETS.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setGeneratedStory(p.value);
                    triggerPipeline('genai-sampling', 'input');
                  }}
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: '10px', padding: '3px 8px', borderRadius: 'var(--radius-full)' }}
                >
                  <span style={{ marginRight: '4px' }}>{p.icon}</span>
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 'var(--space-2)' }}>
            <textarea
              rows={2}
              value={generatedStory}
              onChange={e => {
                setGeneratedStory(e.target.value);
                triggerPipeline('genai-sampling', 'input');
              }}
              className="form-input"
              style={{ fontSize: '11px' }}
            />
          </div>

          <div className="form-group" style={{ gap: '2px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px' }}>
              <span>Temperature (Randomness):</span>
              <strong>{temperature.toFixed(2)}</strong>
            </div>
            <input type="range" min={0.1} max={1.8} step={0.1} value={temperature} onChange={e => { setTemperature(parseFloat(e.target.value)); triggerPipeline('genai-sampling', 'fit'); }} className="form-range" />
          </div>

          <div style={{ marginTop: 'var(--space-2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px' }}>
              <span>Top-K Candidate Pool:</span>
              <strong>{topK} tokens</strong>
            </div>
            <input type="range" min={1} max={5} step={1} value={topK} onChange={e => { setTopK(parseInt(e.target.value)); triggerPipeline('genai-sampling', 'visualize'); }} className="form-range" />
          </div>

          <div style={{ marginTop: 'var(--space-2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px' }}>
              <span>Top-P (Nucleus Cutoff):</span>
              <strong>{topP.toFixed(2)}</strong>
            </div>
            <input type="range" min={0.4} max={1.0} step={0.05} value={topP} onChange={e => { setTopP(parseFloat(e.target.value)); triggerPipeline('genai-sampling', 'visualize'); }} className="form-range" />
          </div>
        </div>

        {/* CENTER PANEL */}
        <div className="panel card min-w-0">
          <div className="panel-header">
            <span className="badge badge-muted">Step 2: Glass Box Softmax</span>
            <h3>Next-Token Probability Distribution</h3>
            <p>Filtered by Temperature, Top-K ({topK}), and Top-P ({topP.toFixed(2)}). Click any token to append!</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {candidates.map((c, idx) => (
              <div
                key={idx}
                onClick={() => c.included && addToken(c.token)}
                style={{
                  background: '#132121',
                  padding: 'var(--space-2) var(--space-3)',
                  borderRadius: 'var(--radius-md)',
                  cursor: c.included ? 'pointer' : 'not-allowed',
                  opacity: c.included ? 1 : 0.38,
                  transition: 'all 0.2s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-xs)', marginBottom: '2px', color: '#FFFCF5' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', color: '#D8DFA6' }}>
                    &ldquo;{c.token}&rdquo; {!c.included && <span style={{ fontSize: '9px', color: '#EF4444' }}>(filtered)</span>}
                  </span>
                  <strong>{c.prob}%</strong>
                </div>
                <div style={{ height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ width: `${c.prob}%`, height: '100%', background: 'var(--accent)', transition: 'width 0.2s ease' }} />
                </div>
              </div>
            ))}
          </div>
          <DlGlassBoxVisual topic="genai-sampling" modelId={selectedDlModel} />
        </div>

        {/* RIGHT PANEL */}
        <div className="panel card min-w-0">
          <div className="panel-header">
            <span className="badge badge-muted">Step 3: Live Output</span>
            <h3>Generated Story Stream</h3>
            <p>Auto-sample or click any candidate token in Step 2.</p>
          </div>

          <div style={{ background: 'var(--bg-secondary)', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', fontSize: 'var(--text-sm)', minHeight: '90px', lineHeight: '1.6', marginBottom: 'var(--space-3)' }}>
            &ldquo;{generatedStory}...&rdquo;
          </div>

          <button type="button" onClick={sampleProbabilisticToken} className="btn btn-green btn-sm" style={{ width: '100%', marginBottom: 'var(--space-3)' }}>
            🎲 Sample &amp; Append Next Token
          </button>

          <DlLiveOutputBadge topic="genai-sampling" modelId={selectedDlModel} />

          <div className="challenge-card">
            <h4>💡 Try This Challenge!</h4>
            <p>
              Crank <strong>Temperature to 0.1</strong> to watch the top token lock onto ~95%+. Then raise Temperature to <strong>1.5</strong> and click <strong>Sample Token</strong> to see creative exploration!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 10. AI AGENT REACT LOOP LAB (Auto-Run / Pause / Step / Reset + Tool Sabotage)
// ─────────────────────────────────────────────────────────────────────────────

const AGENT_PRESETS = [
  { id: 'train_ticket', label: 'Chennai to BLR Ticket + GST', icon: '🎫', value: 'Find the ticket price from Chennai to Bengaluru and calculate 18% GST.' },
  { id: 'weather_delhi', label: 'Delhi Weather & Outfit', icon: '🌤️', value: 'Check if it will rain in Delhi tomorrow and suggest clothing.' },
  { id: 'compound_interest', label: 'Calculate Compound Interest', icon: '🧮', value: 'Calculate compound interest for ₹50,000 at 7% over 3 years.' },
];

function AIAgentLab() {
  const { selectedDlModels, setDlModel, setAlgoStepDirect, setSchemaSummary } = useExperimentPipelineStore();
  const selectedDlModel = selectedDlModels['ai-agent'];

  const [task, setTask] = useState<string>('Find the ticket price from Chennai to Bengaluru and calculate 18% GST.');
  const [hasWeatherTool, setHasWeatherTool] = useState<boolean>(true);
  const [hasCalcTool, setHasCalcTool] = useState<boolean>(true);
  const [hasSearchTool, setHasSearchTool] = useState<boolean>(true);
  const [autoRunning, setAutoRunning] = useState<boolean>(false);
  const [stepIndex, setStepIndex] = useState<number>(5);

  const steps = useMemo(() => {
    const lower = task.toLowerCase();
    if (lower.includes('delhi') || lower.includes('rain') || lower.includes('weather')) {
      return [
        { type: 'Thought', text: 'Goal requires tomorrow’s Delhi forecast before recommending an outfit.' },
        { type: 'Action', text: hasWeatherTool ? 'call_weather_api(city="Delhi", day="tomorrow")' : 'ERROR: Weather API Disabled!' },
        { type: 'Observation', text: hasWeatherTool ? 'Forecast: Light thunderstorms (78% rain probability), 24°C' : 'Blocked: Live Weather API unavailable.' },
        { type: 'Thought', text: 'Rain probability is high; synthesize practical rain-ready clothing advice.' },
        { type: 'Final Answer', text: hasWeatherTool ? 'Delhi expects 78% chance of light rain tomorrow (24°C). Carry a compact umbrella and wear a breathable waterproof jacket.' : 'Mission halted: Weather API disabled—cannot verify live forecast.' },
      ];
    }
    if (lower.includes('compound') || lower.includes('interest') || lower.includes('50,000')) {
      return [
        { type: 'Thought', text: 'Need exact compound interest A = P * (1 + r)^n for P=50000, r=0.07, n=3.' },
        { type: 'Action', text: hasCalcTool ? 'call_calculator(expression="50000 * (1.07 ** 3) - 50000")' : 'ERROR: Calculator API Disabled!' },
        { type: 'Observation', text: hasCalcTool ? 'Result: ₹11,252.15 interest (Total ₹61,252.15)' : 'Blocked: Math Calculator API disabled.' },
        { type: 'Final Answer', text: hasCalcTool ? 'Over 3 years at 7% compounded annually, ₹50,000 earns ₹11,252.15 in interest (Total: ₹61,252.15).' : 'Mission degraded: Calculator tool required for exact exponential compounding.' },
      ];
    }
    return [
      { type: 'Thought', text: 'I need to check the train ticket fare first, then apply the 18% GST formula using the calculator.' },
      { type: 'Action', text: hasSearchTool ? 'call_web_search(query="Chennai to Bengaluru train fare")' : 'ERROR: Web Search Tool Disabled!' },
      { type: 'Observation', text: hasSearchTool ? 'Vande Bharat Chair Car: ₹950 base fare' : 'Cannot look up live fares because Web Search tool is disabled.' },
      { type: 'Thought', text: 'Now calculate 18% GST on ₹950: 950 * 1.18.' },
      { type: 'Action', text: hasCalcTool ? 'call_calculator(expression="950 * 1.18")' : 'ERROR: Calculator Tool Disabled!' },
      { type: 'Final Answer', text: hasCalcTool && hasSearchTool ? 'The total ticket price with 18% GST is ₹1,121 (Base: ₹950 + GST: ₹171).' : 'Mission degraded: Required tool was disabled mid-flight.' },
    ];
  }, [task, hasWeatherTool, hasCalcTool, hasSearchTool]);

  useEffect(() => {
    const enabledCount = [hasSearchTool, hasCalcTool, hasWeatherTool].filter(Boolean).length;
    setSchemaSummary('ai-agent', `${enabledCount}/3 Tools Enabled • Step ${Math.min(stepIndex + 1, steps.length)}/${steps.length}`);
  }, [hasSearchTool, hasCalcTool, hasWeatherTool, stepIndex, steps.length, setSchemaSummary]);

  useEffect(() => {
    const cur = steps[Math.min(stepIndex, steps.length - 1)];
    if (!cur) return;
    if (cur.type === 'Thought') setAlgoStepDirect(1, 'preprocess');
    else if (cur.type === 'Action') setAlgoStepDirect(2, 'fit');
    else if (cur.type === 'Observation') setAlgoStepDirect(3, 'visualize');
    else setAlgoStepDirect(4, 'predict');
  }, [stepIndex, steps, setAlgoStepDirect]);

  useEffect(() => {
    if (!autoRunning) return;
    if (stepIndex >= steps.length - 1) {
      setAutoRunning(false);
      return;
    }
    const id = window.setInterval(() => {
      setStepIndex(s => {
        if (s >= steps.length - 1) {
          setAutoRunning(false);
          return steps.length - 1;
        }
        return s + 1;
      });
    }, 550);
    return () => window.clearInterval(id);
  }, [autoRunning, stepIndex, steps.length]);

  const handleTogglePlay = () => {
    if (autoRunning) {
      setAutoRunning(false);
    } else {
      if (stepIndex >= steps.length - 1) setStepIndex(0);
      setAutoRunning(true);
    }
  };

  return (
    <div>
      <PipelineFlowBar
        topic="ai-agent"
        metricsLabel={`Step ${Math.min(stepIndex + 1, steps.length)}/${steps.length} • ${autoRunning ? 'Running Loop' : stepIndex >= steps.length - 1 ? 'Completed' : 'Paused'}`}
      />

      <div className="teachable-grid grid-cols-1 lg:grid-cols-3">
        <div className="panel card min-w-0">
          <div className="panel-header">
            <span className="badge badge-muted">Step 1: Input &amp; Configuration</span>
            <h3>Agent Mission &amp; Tool Access</h3>
            <p>Pick a preset mission or custom task, then toggle tools mid-flight.</p>
          </div>

          <DlModelSelector
            topic="ai-agent"
            selectedModelId={selectedDlModel}
            onSelectModel={(m) => setDlModel('ai-agent', m)}
          />

          <div style={{ marginBottom: 'var(--space-3)' }}>
            <label className="form-label" style={{ fontSize: '10px' }}>1-Click Preset Missions</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
              {AGENT_PRESETS.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setTask(p.value);
                    setStepIndex(0);
                    setAutoRunning(true);
                  }}
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: '10px', padding: '3px 8px', borderRadius: 'var(--radius-full)' }}
                >
                  <span style={{ marginRight: '4px' }}>{p.icon}</span>
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <input
              type="text"
              value={task}
              onChange={e => {
                setTask(e.target.value);
                setStepIndex(steps.length - 1);
              }}
              className="form-input"
              style={{ fontSize: '11px' }}
            />
          </div>

          <div style={{ marginTop: 'var(--space-3)' }}>
            <label className="form-label" style={{ fontSize: '10px' }}>Tool Checkboxes (Sabotage Test)</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', cursor: 'pointer' }}>
                <input type="checkbox" checked={hasSearchTool} onChange={e => setHasSearchTool(e.target.checked)} />
                <span>🌐 Web Search API</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', cursor: 'pointer' }}>
                <input type="checkbox" checked={hasCalcTool} onChange={e => setHasCalcTool(e.target.checked)} />
                <span>🧮 Math Calculator API</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', cursor: 'pointer' }}>
                <input type="checkbox" checked={hasWeatherTool} onChange={e => setHasWeatherTool(e.target.checked)} />
                <span>🌤️ Live Weather API</span>
              </label>
            </div>
          </div>

          {/* Auto-Run / Pause / Step Controls */}
          <div style={{ display: 'flex', gap: '4px', marginTop: 'var(--space-4)' }}>
            <button type="button" onClick={handleTogglePlay} className={`btn btn-sm ${autoRunning ? 'btn-secondary' : 'btn-green'}`} style={{ flex: 1, fontSize: '11px' }}>
              {autoRunning ? '⏸ Pause' : stepIndex >= steps.length - 1 ? '↻ Replay ReAct' : '▶ Auto-Run'}
            </button>
            <button
              type="button"
              onClick={() => {
                setAutoRunning(false);
                setStepIndex(s => Math.min(steps.length - 1, s + 1));
              }}
              disabled={stepIndex >= steps.length - 1}
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '11px' }}
            >
              ⏭ Step
            </button>
            <button
              type="button"
              onClick={() => {
                setAutoRunning(false);
                setStepIndex(0);
              }}
              className="btn btn-ghost btn-sm"
              style={{ fontSize: '11px' }}
            >
              Reset
            </button>
          </div>
        </div>

        {/* CENTER PANEL */}
        <div className="panel card min-w-0">
          <div className="panel-header">
            <span className="badge badge-muted">Step 2: Glass Box ReAct</span>
            <h3>Thought → Action → Observation Timeline</h3>
            <p>Showing step {Math.min(stepIndex + 1, steps.length)} of {steps.length}.</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '250px', overflowY: 'auto' }}>
            {steps.map((st, i) => {
              if (i > stepIndex) return null;
              let badgeBg = 'var(--green)';
              if (st.type === 'Action') badgeBg = 'var(--accent)';
              if (st.type === 'Observation') badgeBg = '#3B82F6';
              if (st.type === 'Final Answer') badgeBg = '#9333EA';

              return (
                <div
                  key={i}
                  style={{
                    background: '#132121',
                    border: i === stepIndex ? '1px solid #D8DFA6' : '1px solid rgba(255,255,255,0.1)',
                    padding: '6px 8px',
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  <span
                    style={{
                      background: badgeBg,
                      color: '#FFF',
                      fontSize: '9px',
                      padding: '2px 5px',
                      borderRadius: '3px',
                      fontWeight: 'bold',
                      textTransform: 'uppercase',
                    }}
                  >
                    {st.type}
                  </span>
                  <p style={{ margin: '2px 0 0', fontSize: '11px', color: '#FFFCF5' }}>
                    {st.text}
                  </p>
                </div>
              );
            })}
          </div>
          <DlGlassBoxVisual topic="ai-agent" modelId={selectedDlModel} />
        </div>

        {/* RIGHT PANEL */}
        <div className="panel card min-w-0">
          <div className="panel-header">
            <span className="badge badge-muted">Step 3: Live Output</span>
            <h3>Synthesized Agent Answer</h3>
            <p>Final deliverable produced for the student.</p>
          </div>

          <div style={{ background: 'var(--bg-secondary)', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', minHeight: '80px', fontSize: 'var(--text-sm)', lineHeight: '1.6', marginBottom: 'var(--space-3)' }}>
            {stepIndex >= steps.length - 1 ? steps[steps.length - 1].text : 'Executing ReAct step sequence…'}
          </div>

          <DlLiveOutputBadge topic="ai-agent" modelId={selectedDlModel} />

          <div className="challenge-card">
            <h4>💡 Try This Challenge!</h4>
            <p>
              Uncheck <strong>"🧮 Math Calculator API"</strong> and click <strong>"↻ Replay ReAct"</strong> or <strong>"⏭ Step"</strong> to watch how the agent detects tool failure!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN PAGE COMPONENT
// ─────────────────────────────────────────────────────────────────────────────

export function ExperimentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const [activeSection, setActiveSection] = useState<'experiments' | 'roadmap'>(tabParam === 'roadmap' ? 'roadmap' : 'experiments');
  const { activeTopic: selectedModel, setActiveTopic } = useExperimentPipelineStore();

  useEffect(() => {
    if (tabParam === 'roadmap') {
      setActiveSection('roadmap');
    } else if (tabParam === 'experiments') {
      setActiveSection('experiments');
    }
  }, [tabParam]);

  const meta = TOPICS.find(t => t.id === selectedModel) || TOPICS[0];

  return (
    <div style={{ background: 'var(--bg)', minHeight: 'calc(100vh - var(--nav-height))' }}>
      {/* Studio Header Banner */}
      <div style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border-light)', padding: 'var(--space-6) 0 var(--space-3)' }}>
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-4)' }}>
            <div>
              <div className="section-label">
                {activeSection === 'roadmap' ? 'Open-Source Learning Path' : 'Interactive AI Laboratory'}
              </div>
              <h1 className="page-title" style={{ fontSize: 'var(--text-2xl)', margin: 'var(--space-1) 0' }}>
                {activeSection === 'roadmap' ? '🗺️ Roadmap with Open Sources' : `${meta.icon} ${meta.name}`}
              </h1>
              <p style={{ margin: 0, fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                {activeSection === 'roadmap'
                  ? 'Here is a structured study roadmap covering AI, ML, Deep Learning, NLP, LLMs, and RAG, using only free, English-language resources:'
                  : meta.tagline}
              </p>
            </div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              {activeSection === 'roadmap' ? (
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection('experiments');
                    setSearchParams({});
                  }}
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: '11px' }}
                >
                  ⚗️ Switch to Active Experiments ({meta.name})
                </button>
              ) : (
                <Link to="/tutor" className="btn btn-secondary btn-sm" style={{ fontSize: '11px' }}>
                  🤖 Ask AI Tutor about {meta.name}
                </Link>
              )}
            </div>
          </div>

          {/* Primary Section Tabs: Interactive Experiments vs. Roadmap with Open Sources */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: 'var(--space-4)', borderBottom: '1px solid var(--border-light)', paddingBottom: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => {
                setActiveSection('experiments');
                if (tabParam) setSearchParams({});
              }}
              className={`btn btn-sm ${activeSection === 'experiments' ? 'btn-green' : 'btn-secondary'}`}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, padding: '5px 14px' }}
            >
              <span>⚗️</span>
              <span>Interactive Experiments (10 Labs)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSection('roadmap');
                setSearchParams({ tab: 'roadmap' });
              }}
              className={`btn btn-sm ${activeSection === 'roadmap' ? 'btn-green' : 'btn-secondary'}`}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, padding: '5px 14px' }}
            >
              <span>🗺️</span>
              <span>Roadmap with Open Sources</span>
              <span
                style={{
                  fontSize: '9px',
                  fontWeight: 700,
                  padding: '1px 6px',
                  borderRadius: '10px',
                  background: activeSection === 'roadmap' ? 'rgba(255,255,255,0.25)' : 'var(--accent-pale)',
                  color: activeSection === 'roadmap' ? '#fff' : 'var(--accent-dark)',
                }}
              >
                5 Stages • 100% Free
              </span>
            </button>
            <Link
              to="/teachable-machine"
              state={{ openedExternal: true }}
              onClick={() => {
                window.open('https://teachablemachine.withgoogle.com/train', '_blank', 'noopener,noreferrer');
              }}
              className="btn btn-sm btn-secondary"
              style={{ marginLeft: 'auto', fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
            >
              <span>🎛️</span>
              <span>Google Teachable Machine ↗</span>
            </Link>
          </div>

          {/* Group 1 & Group 2 Topic Pills */}
          {activeSection === 'experiments' && (
            <div style={{ marginTop: 'var(--space-3)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflowX: 'auto', paddingBottom: '4px' }}>
                <span style={{ fontSize: '10px', fontWeight: 'bold', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Tabular ML (Supports CSV):
                </span>
                {TOPICS.filter(t => t.group === 'tabular').map(t => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTopic(t.id)}
                    className={`btn btn-sm ${selectedModel === t.id ? 'btn-green' : 'btn-secondary'}`}
                    style={{ whiteSpace: 'nowrap', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px', padding: '4px 10px' }}
                  >
                    <span>{t.icon}</span>
                    <span>{t.name}</span>
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflowX: 'auto', paddingTop: '4px' }}>
                <span style={{ fontSize: '10px', fontWeight: 'bold', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Interactive Media &amp; Text (No CSV):
                </span>
                {TOPICS.filter(t => t.group === 'interactive').map(t => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTopic(t.id)}
                    className={`btn btn-sm ${selectedModel === t.id ? 'btn-green' : 'btn-secondary'}`}
                    style={{ whiteSpace: 'nowrap', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px', padding: '4px 10px' }}
                  >
                    <span>{t.icon}</span>
                    <span>{t.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Body */}
      {activeSection === 'roadmap' ? (
        <div className="container" style={{ padding: 'var(--space-8) var(--space-4) var(--space-16)' }}>
          <RoadmapWithOpenSources />
        </div>
      ) : (
        <div className="container" style={{ padding: 'var(--space-6) var(--space-4) var(--space-12)' }}>
          <VibeCodingBar />
          {selectedModel === 'decision-tree' && <DecisionTreeLab key={selectedModel} />}
          {selectedModel === 'random-forest' && <RandomForestLab key={selectedModel} />}
          {selectedModel === 'linear-regression' && <LinearRegressionLab key={selectedModel} />}
          {selectedModel === 'kmeans' && <KMeansLab key={selectedModel} />}
          {selectedModel === 'knn' && <KNNLab key={selectedModel} />}
          {selectedModel === 'cnn' && <CNNLab key={selectedModel} />}
          {selectedModel === 'nn-activations' && <NNActivationsLab key={selectedModel} />}
          {selectedModel === 'nlp-sentiment' && <NLPSentimentLab key={selectedModel} />}
          {selectedModel === 'genai-sampling' && <GenAISamplingLab key={selectedModel} />}
          {selectedModel === 'ai-agent' && <AIAgentLab key={selectedModel} />}
        </div>
      )}

      <style>{`
        .teachable-grid {
          align-items: stretch;
          width: 100%;
          max-width: 100%;
        }
        .panel {
          padding: var(--space-5);
          display: flex;
          flex-direction: column;
        }
        .panel-header {
          margin-bottom: var(--space-3);
          padding-bottom: var(--space-2);
          border-bottom: 1px solid var(--border-light);
        }
        .panel-header h3 {
          font-family: var(--font-display);
          font-size: var(--text-base);
          font-weight: 700;
          margin: 2px 0;
          color: var(--text-primary);
        }
        .panel-header p {
          font-size: 11px;
          color: var(--text-muted);
          margin: 0;
          line-height: 1.4;
        }
        .challenge-card {
          margin-top: auto;
          padding: var(--space-3) var(--space-4);
          background: var(--accent-pale);
          border: 1px solid rgba(232, 117, 69, 0.3);
          border-radius: var(--radius-md);
        }
        .challenge-card h4 {
          font-size: 11px;
          font-weight: 700;
          color: var(--accent-dark);
          margin: 0 0 3px;
        }
        .challenge-card p {
          font-size: 11px;
          color: var(--text-primary);
          margin: 0;
          line-height: 1.4;
        }
        .btn-group {
          display: flex;
          gap: 4px;
        }
      `}</style>
    </div>
  );
}

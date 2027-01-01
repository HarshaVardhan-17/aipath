/**
 * Unified Reactive Pipeline Store (Zustand)
 * Connects: Data Input -> Preprocessing / Schema Mapping -> Model Training / Fit -> Live Visualization -> Prediction & Challenge
 */
import { create } from 'zustand';

export type ExperimentTopic =
  | 'decision-tree'
  | 'random-forest'
  | 'linear-regression'
  | 'kmeans'
  | 'knn'
  | 'cnn'
  | 'nn-activations'
  | 'nlp-sentiment'
  | 'genai-sampling'
  | 'ai-agent';

export type PipelineStageId = 'input' | 'preprocess' | 'fit' | 'visualize' | 'predict';

export interface ModelWorkingStep {
  title: string;
  detail: string;
  stage: PipelineStageId;
}

export const PIPELINE_STAGES: { id: PipelineStageId; label: string; short: string; icon: string }[] = [
  { id: 'input', label: 'Data Input', short: 'Input', icon: '📥' },
  { id: 'preprocess', label: 'Preprocessing & Schema', short: 'Schema/Prep', icon: '⚙️' },
  { id: 'fit', label: 'Model Training / Fit', short: 'Train/Fit', icon: '🧠' },
  { id: 'visualize', label: 'Live Visualization', short: 'Glass Box', icon: '🔬' },
  { id: 'predict', label: 'Prediction & Challenge', short: 'Output', icon: '🎯' },
];

export const MODEL_WORKING_STEPS: Record<ExperimentTopic, ModelWorkingStep[]> = {
  'decision-tree': [
    { title: 'Validate features & labels', detail: 'Inspect tabular columns, numeric/categorical types, and target label column.', stage: 'input' },
    { title: 'Compute impurity (Gini/entropy) per split', detail: 'Measure node class purity across candidate feature partitions.', stage: 'preprocess' },
    { title: 'Pick best threshold', detail: 'Select the feature split that maximizes information gain / Gini reduction.', stage: 'fit' },
    { title: 'Recurse to max depth / min samples', detail: 'Expand child nodes while respecting Max Depth pruning limits.', stage: 'visualize' },
    { title: 'Traverse branches for prediction', detail: 'Route your live query inputs from root to matching leaf verdict.', stage: 'predict' },
  ],
  'random-forest': [
    { title: 'Bootstrap N samples', detail: 'Draw random row subsamples with replacement from the active dataset.', stage: 'input' },
    { title: 'Sample random feature subsets', detail: 'Restrict each tree split to a randomized feature subspace for diversity.', stage: 'preprocess' },
    { title: 'Fit independent trees in parallel', detail: 'Build K decorrelated decision trees concurrently across bootstrapped subsets.', stage: 'fit' },
    { title: 'Aggregate votes (classification) or mean (regression)', detail: 'Combine individual tree predictions into a democratic ensemble verdict.', stage: 'predict' },
  ],
  'linear-regression': [
    { title: 'Standardize / map (X, Y)', detail: 'Detect numeric feature X and continuous target Y and compute coordinate bounds.', stage: 'input' },
    { title: 'Initialize slope (m) and intercept (b)', detail: 'Set up linear projection hypothesis Y_hat = m·X + b.', stage: 'preprocess' },
    { title: 'Compute residuals', detail: 'Measure vertical error distances (Y - Y_hat) for every data point.', stage: 'fit' },
    { title: 'Update via gradient descent / least squares', detail: 'Solve closed-form OLS / minimize squared residual loss.', stage: 'visualize' },
    { title: 'Evaluate MSE / R²', detail: 'Compute variance explained (R²), MSE, and predict Y for the query X.', stage: 'predict' },
  ],
  'kmeans': [
    { title: 'Choose K', detail: 'Set target number of clusters K and scale 2D feature coordinates.', stage: 'input' },
    { title: 'Initialize centroids', detail: 'Place K initial centroid ✕ markers across the 2D feature plane.', stage: 'preprocess' },
    { title: 'Assign points to nearest centroid', detail: 'Partition every point to the closest centroid via Euclidean distance.', stage: 'fit' },
    { title: 'Recompute centroid means', detail: 'Shift each centroid ✕ marker to the geometric mean of its assigned points.', stage: 'visualize' },
    { title: 'Repeat until convergence', detail: 'Iterate assignment and mean updates until centroids stop moving.', stage: 'predict' },
  ],
  'knn': [
    { title: 'Store training vectors & labels', detail: 'Index scaled 2D coordinates and auto-detected class labels in memory.', stage: 'input' },
    { title: 'Compute distance from query point', detail: 'Measure Euclidean distance from the draggable query star ⭐ to all samples.', stage: 'preprocess' },
    { title: 'Sort neighbours', detail: 'Rank all stored training vectors from closest to farthest.', stage: 'fit' },
    { title: 'Select top K', detail: 'Expand the radar circle around ⭐ until it encloses exactly K nearest neighbours.', stage: 'visualize' },
    { title: 'Majority vote / average', detail: 'Tally class labels inside the K-radius to emit the final verdict.', stage: 'predict' },
  ],
  'cnn': [
    { title: 'Normalize 28×28 grid / frame', detail: 'Map canvas strokes, presets, or webcam capture to a [0, 1] 28×28 tensor.', stage: 'input' },
    { title: 'Apply conv kernels', detail: 'Slide 3×3 filter matrices (Edge / Sharpen / Blur) over spatial pixels.', stage: 'preprocess' },
    { title: 'Compute activation maps', detail: 'Pass raw convolution responses through ReLU non-linearity.', stage: 'fit' },
    { title: 'Apply 2×2 pooling & flatten', detail: 'Downsample spatial activation maps into a compact feature representation.', stage: 'visualize' },
    { title: 'Dense logits & softmax', detail: 'Project flattened features to class logits and normalize into confidence bars.', stage: 'predict' },
  ],
  'nn-activations': [
    { title: 'Compute weighted sum z = w·x + b', detail: 'Multiply inputs X1, X2 by weights W1, W2 and add neuron bias b.', stage: 'input' },
    { title: 'Apply selected activation (ReLU / Sigmoid / Tanh)', detail: 'Transform linear sum z through the chosen non-linear transfer function.', stage: 'fit' },
    { title: 'Propagate output & derivative curve', detail: 'Plot operating point on f(z), compute gradient f′(z), and emit output a.', stage: 'predict' },
  ],
  'nlp-sentiment': [
    { title: 'Tokenize / normalize text', detail: 'Split input text into normalized lowercase word tokens.', stage: 'input' },
    { title: 'Look up sentiment weights & negation rules', detail: 'Assign lexicon polarity scores and invert following negators (not, never).', stage: 'preprocess' },
    { title: 'Aggregate polarity score', detail: 'Compute normalized compound polarity across all scored tokens in [-1, +1].', stage: 'fit' },
    { title: 'Map to class probabilities', detail: 'Convert compound score into Positive / Neutral / Negative probabilities & gauge.', stage: 'predict' },
  ],
  'genai-sampling': [
    { title: 'Encode prompt', detail: 'Tokenize current story starter / prompt context into model input IDs.', stage: 'input' },
    { title: 'Compute next-token logits', detail: 'Evaluate decoder forward pass for candidate next-token scores z_i.', stage: 'preprocess' },
    { title: 'Scale by Temperature', detail: 'Divide logits by Temperature T before exponentiation to sharpen or flatten.', stage: 'fit' },
    { title: 'Apply Top-K / Top-P filter', detail: 'Truncate candidate tail beyond Top-K rank and Top-P cumulative probability.', stage: 'visualize' },
    { title: 'Sample token & append', detail: 'Draw from filtered softmax distribution and append the chosen token to text.', stage: 'predict' },
  ],
  'ai-agent': [
    { title: 'Parse goal & enabled tools', detail: 'Read user objective and inspect enabled API tool permissions.', stage: 'input' },
    { title: 'Emit Thought', detail: 'Formulate explicit reasoning step deciding what information is needed next.', stage: 'preprocess' },
    { title: 'Invoke Action', detail: 'Dispatch structured tool call (Search / Calculator / Weather) or detect disablement.', stage: 'fit' },
    { title: 'Capture Observation', detail: 'Ingest returned tool output or error trace back into working memory.', stage: 'visualize' },
    { title: 'Repeat until Final Answer or step cap', detail: 'Loop Thought → Action → Observation until mission completion or halt.', stage: 'predict' },
  ],
};

const DEFAULT_DL_MODELS: Record<ExperimentTopic, string> = {
  'decision-tree': 'tabnet',
  'random-forest': 'bagged-mlps',
  'linear-regression': 'single-dense',
  'kmeans': 'dec',
  'knn': 'siamese-net',
  'cnn': 'resnet-18',
  'nn-activations': 'relu-mlp',
  'nlp-sentiment': 'distilbert',
  'genai-sampling': 'llama-3',
  'ai-agent': 'llama-agent',
};

interface ExperimentPipelineState {
  activeTopic: ExperimentTopic;
  selectedDlModels: Record<ExperimentTopic, string>;
  pipelineStage: PipelineStageId;
  activeAlgoStep: number;
  pipelineVersion: number;
  isAnimating: boolean;
  isStepperOpen: boolean;
  schemaSummary: Record<ExperimentTopic, string>;

  // Actions
  setActiveTopic: (topic: ExperimentTopic) => void;
  setDlModel: (topic: ExperimentTopic, modelId: string) => void;
  setStepperOpen: (open: boolean) => void;
  setSchemaSummary: (topic: ExperimentTopic, summary: string) => void;
  setAlgoStepDirect: (stepIdx: number, stage?: PipelineStageId) => void;
  triggerPipeline: (topic: ExperimentTopic, startFromStage?: PipelineStageId) => void;
}

let activeTimerIds: number[] = [];

function clearPipelineTimers() {
  activeTimerIds.forEach(id => window.clearTimeout(id));
  activeTimerIds = [];
}

export const useExperimentPipelineStore = create<ExperimentPipelineState>((set, get) => ({
  activeTopic: 'decision-tree',
  selectedDlModels: { ...DEFAULT_DL_MODELS },
  pipelineStage: 'predict',
  activeAlgoStep: MODEL_WORKING_STEPS['decision-tree'].length - 1,
  pipelineVersion: 1,
  isAnimating: false,
  isStepperOpen: true,
  schemaSummary: {
    'decision-tree': '3 features → Target: Play',
    'random-forest': 'Features → Target: Play (Ensemble)',
    'linear-regression': 'Numeric X → Continuous Y',
    'kmeans': '2 numeric dims → K clusters',
    'knn': '2 numeric dims → Class label',
    'cnn': '28×28 normalized tensor → 10 classes',
    'nn-activations': 'X1, X2, W1, W2, b → a = f(z)',
    'nlp-sentiment': 'Text tokens → Polarity [-1, +1]',
    'genai-sampling': 'Prompt tokens → Top-K/P softmax',
    'ai-agent': 'Goal + Tools → ReAct Trace',
  },

  setActiveTopic: (topic) => {
    clearPipelineTimers();
    const steps = MODEL_WORKING_STEPS[topic] || [];
    set({
      activeTopic: topic,
      pipelineStage: 'predict',
      activeAlgoStep: Math.max(0, steps.length - 1),
      isAnimating: false,
    });
  },

  setDlModel: (topic, modelId) => {
    set(state => ({
      selectedDlModels: { ...state.selectedDlModels, [topic]: modelId },
    }));
    get().triggerPipeline(topic, 'fit');
  },

  setStepperOpen: (open) => set({ isStepperOpen: open }),

  setSchemaSummary: (topic, summary) =>
    set(state => ({
      schemaSummary: { ...state.schemaSummary, [topic]: summary },
    })),

  setAlgoStepDirect: (stepIdx, stage) => {
    clearPipelineTimers();
    const topic = get().activeTopic;
    const steps = MODEL_WORKING_STEPS[topic] || [];
    const bounded = Math.max(0, Math.min(steps.length - 1, stepIdx));
    const derivedStage = stage || steps[bounded]?.stage || 'predict';
    set(state => ({
      activeAlgoStep: bounded,
      pipelineStage: derivedStage,
      isAnimating: false,
      pipelineVersion: state.pipelineVersion + 1,
    }));
  },

  triggerPipeline: (topic, startFromStage = 'input') => {
    clearPipelineTimers();
    const steps = MODEL_WORKING_STEPS[topic] || [];
    if (steps.length === 0) return;

    const stageOrder: PipelineStageId[] = ['input', 'preprocess', 'fit', 'visualize', 'predict'];
    const startIdx = Math.max(0, stageOrder.indexOf(startFromStage));
    const startAlgoIdx = Math.max(
      0,
      steps.findIndex(s => stageOrder.indexOf(s.stage) >= startIdx)
    );

    set(state => ({
      pipelineVersion: state.pipelineVersion + 1,
      isAnimating: true,
      activeAlgoStep: startAlgoIdx,
      pipelineStage: steps[startAlgoIdx]?.stage || startFromStage,
    }));

    // Schedule smooth non-blocking transitions through remaining steps
    let delay = 90;
    for (let i = startAlgoIdx + 1; i < steps.length; i++) {
      const stepIdx = i;
      const timerId = window.setTimeout(() => {
        if (get().activeTopic !== topic) return;
        const isLast = stepIdx === steps.length - 1;
        set({
          activeAlgoStep: stepIdx,
          pipelineStage: steps[stepIdx].stage,
          isAnimating: !isLast,
        });
      }, delay);
      activeTimerIds.push(timerId);
      delay += 95;
    }
  },
}));

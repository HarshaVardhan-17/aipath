/**
 * Deep Learning (DL) Architectures Metadata, Step 1 Selector,
 * Step 2 Glass-Box Visuals, and Step 3 Output Badges for all 10 Experiments.
 */
import type { ExperimentTopic } from '../../stores/experimentPipelineStore';
import { HowModelWorksDrawer } from './PipelineAndStepper';

export interface DLModelOption {
  id: string;
  name: string;
  tag: string;
  description: string;
  mechanism: string;
  parameterCount: string;
  keyFeature: string;
  visualHighlight: string;
}

export const DL_MODELS: Record<ExperimentTopic, DLModelOption[]> = {
  'decision-tree': [
    {
      id: 'tabnet',
      name: 'TabNet',
      tag: 'Attention-Based Tabular Network',
      description: 'Attention-based tabular neural network that performs sequential feature selection similar to tree splits.',
      mechanism: 'Sequential multi-step attention masks (sparsemax) selectively route features step-by-step.',
      parameterCount: '240K params',
      keyFeature: 'Sparsemax Feature Masking',
      visualHighlight: 'Step-Wise Sparse Attention Mask Matrix',
    },
    {
      id: 'node',
      name: 'NODE',
      tag: 'Neural Oblivious Decision Ensembles',
      description: 'Differentiable ensemble of oblivious decision trees built with neural layers.',
      mechanism: 'Differentiable oblivious trees where all nodes at depth d share the same split feature and soft threshold.',
      parameterCount: '410K params',
      keyFeature: 'Shared Soft Split Thresholds',
      visualHighlight: 'Oblivious Differentiable Tree Layers',
    },
    {
      id: 'saint',
      name: 'SAINT',
      tag: 'Self & Intersample Attention Transformer',
      description: 'Hybrid tabular Transformer using self-attention across features and intersample attention across rows.',
      mechanism: 'Applies self-attention across columns and inter-sample attention across batch rows.',
      parameterCount: '1.2M params',
      keyFeature: 'Intersample Multi-Head Attention',
      visualHighlight: 'Cross-Sample & Column Dual Attention Matrix',
    },
    {
      id: 'ft-transformer',
      name: 'FT-Transformer',
      tag: 'Feature Tokenizer + Transformer',
      description: 'Converts numerical and categorical table columns into embeddings for a Transformer backbone.',
      mechanism: 'Transforms each feature into a token embedding vector followed by standard multi-head Transformer layers.',
      parameterCount: '890K params',
      keyFeature: 'Feature-to-Token Embeddings',
      visualHighlight: 'Numerical & Categorical Embedding Projections',
    },
    {
      id: 'dcn-v2',
      name: 'Deep & Cross Network (DCN v2)',
      tag: 'Explicit High-Order Feature Crosser',
      description: 'Explicitly models bounded-degree feature crosses alongside a deep MLP branch.',
      mechanism: 'Cross-layers compute x_{l+1} = x_0 * (W_l * x_l + b_l) + x_l to capture non-linear feature interactions.',
      parameterCount: '320K params',
      keyFeature: 'Degree-d Explicit Crossing',
      visualHighlight: 'Explicit Polynomial Feature Cross Tensors',
    },
  ],
  'random-forest': [
    {
      id: 'bagged-mlps',
      name: 'Multi-Head MLP Ensemble (Bagged MLPs)',
      tag: 'Bootstrapped MLP Ensemble',
      description: 'Multiple independent MLPs trained on bootstrapped subsets with averaged softmax probabilities.',
      mechanism: 'Bootstraps training rows and feature subspaces into 5 parallel MLPs whose output logits are averaged.',
      parameterCount: '5x 120K params',
      keyFeature: 'Softmax Probability Averaging',
      visualHighlight: 'Parallel Neural Head Voting Distributions',
    },
    {
      id: 'node-forest',
      name: 'NODE (Neural Forest)',
      tag: 'Multi-Tree Differentiable Forest',
      description: 'Multi-tree differentiable neural forest architecture with generalized entmax activation.',
      mechanism: 'Ensemble of differentiable oblivious decision trees trained end-to-end via gradient descent.',
      parameterCount: '780K params',
      keyFeature: 'Entmax Neural Tree Blending',
      visualHighlight: 'Entmax Soft Multi-Tree Forest Ensemble',
    },
    {
      id: 'tabnet-ensemble',
      name: 'TabNet Multi-Mask Ensemble',
      tag: 'Sparse-Mask Subspace Net',
      description: 'Multi-step sparse-mask tabular architecture suited for ensembling across feature subsets.',
      mechanism: 'Sequential decision steps apply learnable masks to zero out features dynamically per sample.',
      parameterCount: '450K params',
      keyFeature: 'Dynamic Feature Masking',
      visualHighlight: 'Sequential Dynamic Feature Mask Routing',
    },
    {
      id: 'saint-ensemble',
      name: 'SAINT Ensembled Attention',
      tag: 'Cross-Row/Column Interactions',
      description: 'Captures cross-row and cross-column interactions across tabular samples.',
      mechanism: 'Transformer layers alternate between feature attention and sample attention across batch rows.',
      parameterCount: '1.4M params',
      keyFeature: 'Dual Cross-Attention Layers',
      visualHighlight: 'Row-Column Dual Interaction Heatmap',
    },
    {
      id: 'resnet-tabular',
      name: 'ResNet-Like Tabular Network',
      tag: 'Residual Skip-Connection MLP',
      description: 'Residual skip-connection MLP block ensemble for tabular classification.',
      mechanism: 'Dense residual blocks with LayerNorm and Dropout allowing deep representation without vanishing gradients.',
      parameterCount: '620K params',
      keyFeature: 'Identity Residual Shortcuts',
      visualHighlight: 'Residual Skip-Connection Gradient Flow',
    },
  ],
  'linear-regression': [
    {
      id: 'single-dense',
      name: 'Single-Layer Dense Regressor',
      tag: 'Direct Linear Projection',
      description: 'Direct linear projection layer (W * x + b) without hidden non-linearity, trained with MSE/Huber loss.',
      mechanism: 'Single weight vector and bias term updated via Adam/SGD gradient descent on mean squared error.',
      parameterCount: '2 params (W, b)',
      keyFeature: 'MSE Gradient Descent Convergence',
      visualHighlight: 'Direct Weight Projection & MSE Gradient Vector',
    },
    {
      id: 'mlp-regressor',
      name: 'Multi-Layer Perceptron (MLP Regressor)',
      tag: 'Deep Non-Linear Regressor',
      description: 'Stacked dense layers with GELU activations for smooth non-linear continuous regression.',
      mechanism: 'Input -> Dense(64, GELU) -> Dense(32, GELU) -> Linear Output with residual skip.',
      parameterCount: '4.2K params',
      keyFeature: 'Piecewise Smooth Curve Fitting',
      visualHighlight: 'Deep Hidden Layer Activation Surface',
    },
    {
      id: 'resnet-regressor',
      name: 'ResNet-Tabular Regressor',
      tag: 'Residual Tabular Regressor',
      description: 'Residual blocks with LayerNorm to prevent gradient saturation on continuous numerical targets.',
      mechanism: 'LayerNorm -> Linear -> Swish -> Linear -> Add Residual, producing stable continuous predictions.',
      parameterCount: '18K params',
      keyFeature: 'LayerNorm Gradient Regularization',
      visualHighlight: 'Residual Identity Regularization Bridge',
    },
    {
      id: 'ft-transformer-reg',
      name: 'FT-Transformer Regressor',
      tag: 'Attention Continuous Tokenizer',
      description: 'Continuous scalar tokenizer with cross-feature multi-head attention for continuous value regression.',
      mechanism: 'Projects each scalar coordinate into continuous embedding tokens fed into Multi-Head Self-Attention.',
      parameterCount: '120K params',
      keyFeature: 'Self-Attention Coordinate Weighting',
      visualHighlight: 'Coordinate Multi-Head Attention Alignment',
    },
    {
      id: 'dcn-regressor',
      name: 'Deep & Cross Network (DCN v2 Regressor)',
      tag: 'High-Order Feature Crosser',
      description: 'Cross-layers that compute high-order degree feature interactions for regression curves.',
      mechanism: 'Parallel explicit cross-network and deep MLP combined at final linear projection layer.',
      parameterCount: '36K params',
      keyFeature: 'Polynomial Feature Crossing',
      visualHighlight: 'High-Order Polynomial Interaction Terms',
    },
  ],
  'kmeans': [
    {
      id: 'dec',
      name: 'Deep Embedded Clustering (DEC)',
      tag: 'Latent Space Clustering',
      description: 'Autoencoder mapping data to a low-dimensional latent space with Student-t distribution clustering loss.',
      mechanism: 'Calculates soft cluster assignments using Student-t kernel q_{ij} and optimizes KL divergence with target distribution p_{ij}.',
      parameterCount: '86K params',
      keyFeature: 'Student-t Kernel Soft Assignment',
      visualHighlight: 'Student-t Kernel Latent Distribution Curve',
    },
    {
      id: 'idec',
      name: 'Improved DEC (IDEC)',
      tag: 'Reconstruction + Cluster Loss',
      description: 'Jointly optimizes clustering loss while preserving autoencoder reconstruction loss to avoid latent distortion.',
      mechanism: 'L = L_reconstruction + gamma * L_clustering preserves original geometric data manifold.',
      parameterCount: '86K params',
      keyFeature: 'Manifold-Preserving Reconstruction',
      visualHighlight: 'Joint Latent Cluster & Manifold Decoder Flow',
    },
    {
      id: 'gmvae',
      name: 'Variational Autoencoder + GMVAE',
      tag: 'Probabilistic Mixture Latent',
      description: 'Generative network that models multi-modal latent clusters probabilistically using Gaussian mixtures.',
      mechanism: 'Samples latent z from a mixture of K Gaussian priors p(z|c) with ELBO maximization.',
      parameterCount: '140K params',
      keyFeature: 'K-Component Gaussian Prior',
      visualHighlight: 'Multi-Modal Gaussian Latent Density Contours',
    },
    {
      id: 'simclr-clustering',
      name: 'SimCLR / Contrastive Representation',
      tag: 'Self-Supervised Contrastive',
      description: 'Learns clusterable feature embeddings by maximizing positive sample agreement under augmentations.',
      mechanism: 'NT-Xent contrastive loss pushes augmented views of same point together and other points apart.',
      parameterCount: '210K params',
      keyFeature: 'Normalized Temperature Cross Entropy',
      visualHighlight: 'Hypersphere Contrastive Attraction & Repulsion',
    },
    {
      id: 'swav-cluster',
      name: 'DeepCluster / SwAV',
      tag: 'Online Sinkhorn Prototype Assignment',
      description: 'Unsupervised cluster-assignment representations using online Sinkhorn-Knopp transport.',
      mechanism: 'Assigns latent vectors to trainable prototype vectors with equipartition constraints.',
      parameterCount: '190K params',
      keyFeature: 'Optimal Transport Prototype Alignment',
      visualHighlight: 'Sinkhorn Equipartition Prototype Allocation',
    },
  ],
  'knn': [
    {
      id: 'siamese-net',
      name: 'Siamese Neural Network',
      tag: 'Twin Tower Metric Learning',
      description: 'Twin parameter-sharing towers that map inputs into metric distance space where Euclidean distance reflects class similarity.',
      mechanism: 'Trained with contrastive loss: L = (1-Y)*0.5*D^2 + Y*0.5*max(0, m - D)^2 to contract identical classes.',
      parameterCount: '64K params',
      keyFeature: 'Euclidean Margin Contrastive Loss',
      visualHighlight: 'Twin Weight-Sharing Parameter Towers',
    },
    {
      id: 'triplet-net',
      name: 'Triplet Network',
      tag: 'Anchor-Positive-Negative Loss',
      description: 'Anchor, Positive, and Negative metric learning that pushes different classes apart by margin alpha.',
      mechanism: 'Minimizes ||f(a) - f(p)||^2 - ||f(a) - f(n)||^2 + alpha across sampled data triplets.',
      parameterCount: '64K params',
      keyFeature: 'Triplet Relative Margin Push',
      visualHighlight: 'Anchor-Positive-Negative Margin Separation',
    },
    {
      id: 'proto-net',
      name: 'Prototypical Network',
      tag: 'Few-Shot Class Centroids',
      description: 'Computes mean metric centroids (prototypes) in latent embedding space for nearest-neighbor classification.',
      mechanism: 'Computes c_k = (1/|S_k|) sum(f(x_i)) and classifies query points via softmax over negative distances.',
      parameterCount: '92K params',
      keyFeature: 'Latent Metric Class Prototypes',
      visualHighlight: 'Latent Embedding Prototype Centroids',
    },
    {
      id: 'supcon-mlp',
      name: 'Metric / Contrastive MLP (SupCon)',
      tag: 'Supervised Hypersphere Projection',
      description: 'Supervised contrastive embedding head mapping feature vectors onto a unit hypersphere.',
      mechanism: 'Pulls all samples from the same class together on the unit hypersphere while repelling other classes.',
      parameterCount: '110K params',
      keyFeature: 'Unit Hypersphere Projection',
      visualHighlight: 'Hypersphere Supervised Class Clusters',
    },
    {
      id: 'backbone-knn',
      name: 'k-NN over Pretrained Embeddings',
      tag: 'Dense Backbone + Cosine k-NN',
      description: 'Deep feature extraction backbone combined with cosine/exact nearest-neighbor search.',
      mechanism: 'Passes coordinates through frozen dense embedding trunk, followed by sub-millisecond vector indexing.',
      parameterCount: '340K params',
      keyFeature: 'Dense Vector Cosine Index',
      visualHighlight: 'Pretrained Dense Embedding Space Lookup',
    },
  ],
  'cnn': [
    {
      id: 'resnet-18',
      name: 'ResNet-18 / ResNet-50',
      tag: 'Residual Skip Connections',
      description: 'Identity shortcut connections solving degradation and vanishing gradients in deep convolutional pyramids.',
      mechanism: 'Computes y = F(x, {W_i}) + x, allowing gradients to flow directly back through identity paths.',
      parameterCount: '11.7M params',
      keyFeature: 'Identity Residual Shortcuts F(x) + x',
      visualHighlight: 'Identity Residual Shortcut Gradient Channel',
    },
    {
      id: 'vgg-16',
      name: 'VGG-16',
      tag: 'Deep 3x3 Conv Stacks',
      description: 'Uniform small 3x3 receptive fields creating effective larger receptive fields with non-linear rectifiers.',
      mechanism: 'Stacks multiple 3x3 convolutions (two 3x3 have 5x5 receptive field) with 2x2 max pooling stages.',
      parameterCount: '138M params',
      keyFeature: 'Homogeneous 3x3 Stacks',
      visualHighlight: 'Cascaded 3x3 Effective Receptive Fields',
    },
    {
      id: 'convnext',
      name: 'ConvNeXt (Tiny/Small)',
      tag: 'Modern Pure 7x7 ConvNet',
      description: 'Modernized convolutional architecture incorporating 7x7 depthwise convolutions and inverted bottlenecks.',
      mechanism: 'Uses 7x7 depthwise convolutions, LayerNorm instead of BatchNorm, and GELU activations in 1:6:1 stages.',
      parameterCount: '28M params',
      keyFeature: '7x7 Depthwise Inverted Bottlenecks',
      visualHighlight: '7x7 Depthwise Kernel & Inverted Channel Expansion',
    },
    {
      id: 'mobilenet-v3',
      name: 'MobileNetV3',
      tag: 'Inverted Residuals + SE',
      description: 'Lightweight mobile convolution with hard-swish activations and Squeeze-and-Excitation channel attention.',
      mechanism: 'Depthwise separable convs with 1x1 expansions and channel-wise attention scaling (SE blocks).',
      parameterCount: '5.4M params',
      keyFeature: 'Squeeze-and-Excitation Attention',
      visualHighlight: 'Channel-Wise Squeeze-and-Excitation Weights',
    },
    {
      id: 'efficientnet-b0',
      name: 'EfficientNet-B0',
      tag: 'Compound Scaling ConvNet',
      description: 'Balanced depth, width, and resolution scaling for optimal feature maps using MBConv blocks.',
      mechanism: 'Compound coefficient phi uniformly scales network width, depth, and input resolution.',
      parameterCount: '5.3M params',
      keyFeature: 'Compound Multi-Dimension Scaling',
      visualHighlight: 'Unified Depth-Width-Resolution Scaling Ratio',
    },
  ],
  'nn-activations': [
    {
      id: 'relu-mlp',
      name: 'ReLU MLP',
      tag: 'Rectified Linear Unit',
      description: 'Piecewise linear f(x) = max(0, x), the foundational activation of modern deep learning.',
      mechanism: 'Zeroes out negative inputs, outputs identity for positive inputs. Derivative is 1 for x > 0 and 0 for x < 0.',
      parameterCount: 'Non-saturating piecewise',
      keyFeature: 'Formula: f(x) = max(0, x)',
      visualHighlight: 'f(x) = max(0, x) | d/dx = 1 (x>0)',
    },
    {
      id: 'gelu-mlp',
      name: 'GELU MLP / Transformer FFN',
      tag: 'Gaussian Error Linear Unit',
      description: 'Probabilistic smooth non-linearity f(x) = x * Phi(x), standard in BERT, GPT, and ViT.',
      mechanism: 'Weights inputs by the cumulative normal distribution Phi(x), allowing smooth negative gradients for small negative values.',
      parameterCount: 'Smooth curvature',
      keyFeature: 'Formula: f(x) = x * Phi(x)',
      visualHighlight: 'f(x) = 0.5x * (1 + tanh(sqrt(2/pi)*(x + 0.044715x^3)))',
    },
    {
      id: 'swiglu-ffn',
      name: 'SwiGLU Feed-Forward Network',
      tag: 'Gated Linear Unit (LLaMA)',
      description: 'Modern gated activation (xW * Swish(xV)) powering LLaMA 3, PaLM, and modern LLMs.',
      mechanism: 'Computes element-wise product between a linear projection and a SiLU-activated projection: SwiGLU(x) = (xW) * SiLU(xV).',
      parameterCount: 'Dual projection gates',
      keyFeature: 'Formula: (xW) . SiLU(xV)',
      visualHighlight: 'SwiGLU(x) = (x * W) . SiLU(x * V)',
    },
    {
      id: 'tanh-sigmoid',
      name: 'Tanh / Sigmoid MLP',
      tag: 'Saturating Non-Linearities',
      description: 'Classic S-shaped squashing functions mapping activations to (-1, 1) and (0, 1).',
      mechanism: 'Smooth bounded s-curves historically used in MLPs; prone to vanishing gradients at extreme values.',
      parameterCount: 'Saturating bounds',
      keyFeature: 'Formula: sigmoid(x) = 1/(1+e^-x)',
      visualHighlight: 'Sigmoid: 1/(1+e^-x) | Tanh: (e^x - e^-x)/(e^x + e^-x)',
    },
    {
      id: 'leaky-relu-silu',
      name: 'Leaky ReLU / SiLU (Swish) MLP',
      tag: 'Non-Saturating Continuous Curves',
      description: 'Non-saturating curves f(x) = x * sigmoid(beta * x) preventing dead neuron states.',
      mechanism: 'Leaky ReLU retains small slope alpha=0.01 for x < 0; SiLU (Swish) smoothly transitions with a slight negative dip.',
      parameterCount: 'Non-zero negative gradient',
      keyFeature: 'Formula: SiLU(x) = x / (1 + e^-x)',
      visualHighlight: 'SiLU(x) = x * sigmoid(x) | Leaky: max(0.01x, x)',
    },
  ],
  'nlp-sentiment': [
    {
      id: 'distilbert',
      name: 'DistilBERT',
      tag: 'Distilled Bidirectional Transformer',
      description: 'Compact, distilled bidirectional Transformer with multi-head self-attention token representations.',
      mechanism: '6 Transformer encoder layers with 40% fewer parameters than BERT-base while retaining 97% language understanding.',
      parameterCount: '66M params',
      keyFeature: 'Triple Loss Knowledge Distillation',
      visualHighlight: 'Bidirectional Multi-Head Self-Attention Heatmap',
    },
    {
      id: 'roberta',
      name: 'RoBERTa',
      tag: 'Robustly Optimized BERT',
      description: 'Dynamically masked bidirectional Transformer for robust sentence and sentiment representations.',
      mechanism: 'Trained without Next Sentence Prediction (NSP) with dynamic masking patterns and larger batch sizes.',
      parameterCount: '125M params',
      keyFeature: 'Dynamic Masking Patterns',
      visualHighlight: 'Dynamic Masking Byte-Pair Representations',
    },
    {
      id: 'deberta-v3',
      name: 'DeBERTa-v3',
      tag: 'Disentangled Attention Transformer',
      description: 'Separates token content and relative position vectors for state-of-the-art text classification.',
      mechanism: 'Uses disentangled attention matrices A = Content-to-Content + Content-to-Position + Position-to-Content.',
      parameterCount: '86M params',
      keyFeature: 'Disentangled Content-Position Vectors',
      visualHighlight: 'Disentangled Content & Relative Position Matrices',
    },
    {
      id: 'bilstm-attention',
      name: 'BiLSTM with Attention',
      tag: 'Recurrent Sequence + Attention Pooling',
      description: 'Forward and backward LSTM sequence processing with a learned token attention pooling layer.',
      mechanism: 'Processes tokens sequentially in both directions [h_fwd; h_bwd] then applies softmax attention weights alpha_t.',
      parameterCount: '14M params',
      keyFeature: 'Bidirectional Temporal Gates',
      visualHighlight: 'Forward/Backward Recurrent Flow & Attention Pooling',
    },
    {
      id: 'cnn-1d-text',
      name: '1D-CNN Text Classifier (Kim CNN)',
      tag: 'Multi-Kernel N-Gram Convolutions',
      description: 'Parallel 1D temporal convolutions extracting multi-size n-gram sentiment feature maps.',
      mechanism: 'Applies parallel 1D conv filters of widths k=2,3,4 followed by 1-max pooling over time to capture key phrases.',
      parameterCount: '3.8M params',
      keyFeature: 'Parallel 1D Temporal Filters',
      visualHighlight: 'Multi-Width N-Gram Convolutions & Max-Over-Time',
    },
  ],
  'genai-sampling': [
    {
      id: 'llama-3',
      name: 'Llama-3 (8B/70B Instruct)',
      tag: 'GQA + RoPE Autoregressive',
      description: 'Modern decoder-only Transformer with Grouped-Query Attention (GQA) and Rotary Position Embeddings (RoPE).',
      mechanism: 'Applies 128K vocabulary with RoPE for rotary coordinate shifts, producing next-token logit distribution z_i.',
      parameterCount: '8B / 70B params',
      keyFeature: 'Grouped-Query Attention (GQA)',
      visualHighlight: 'Rotary Position Embeddings & GQA Key-Value Cache',
    },
    {
      id: 'mistral-mixtral',
      name: 'Mistral / Mixtral (MoE)',
      tag: 'Sparse Mixture of Experts',
      description: 'Top-2 routed expert feed-forward layers achieving high generation efficiency.',
      mechanism: 'Router gate chooses 2 out of 8 feed-forward experts per token: y = sum_{i in Top2} Softmax(x*W_g)_i * Expert_i(x).',
      parameterCount: '8x 7B sparse params',
      keyFeature: 'Top-2 Sparse Router Gating',
      visualHighlight: 'Top-2 Dynamic Expert Routing Probability Bars',
    },
    {
      id: 'qwen-2.5',
      name: 'Qwen 2.5',
      tag: 'High-Capacity Decoder',
      description: 'Advanced multi-lingual decoder-only Transformer with fine-grained attention weighting.',
      mechanism: 'SwiGLU feed-forward networks, RMSNorm, and deep causal attention mask optimizing next-token sampling.',
      parameterCount: '7B / 14B params',
      keyFeature: 'Fine-Grained Attention Weighting',
      visualHighlight: 'Deep Causal Self-Attention Triangular Mask',
    },
    {
      id: 'gemma-2',
      name: 'Gemma 2',
      tag: 'GeGLU + Sliding Window Attention',
      description: 'Compact high-performance open model architecture by Google DeepMind.',
      mechanism: 'Alternates local sliding window attention with global attention layers, paired with GeGLU non-linear activations.',
      parameterCount: '9B / 27B params',
      keyFeature: 'Alternating Local/Global Attention',
      visualHighlight: 'Sliding Window Local Attention Cache & GeGLU',
    },
    {
      id: 'gpt-2',
      name: 'GPT-2',
      tag: 'Classic Causal Transformer',
      description: 'Foundational causal self-attention autoregressive model for token probability distributions.',
      mechanism: 'Generates token probabilities sequentially: p(w_t | w_1...w_{t-1}) = Softmax(z_t / Temperature).',
      parameterCount: '124M / 1.5B params',
      keyFeature: 'Causal Masked Self-Attention',
      visualHighlight: 'Causal Autoregressive Next-Token Distribution',
    },
  ],
  'ai-agent': [
    {
      id: 'llama-agent',
      name: 'Llama-3.1 / 3.3 Instruct (Tool Calling)',
      tag: 'Native Function-Calling Agent',
      description: 'Open-weights model trained specifically on function call schemas and execution traces.',
      mechanism: 'Parses system prompts and generates structured JSON tool calls, handling schema validation in a single pass.',
      parameterCount: '8B / 70B params',
      keyFeature: 'Deterministic Schema Emitting',
      visualHighlight: 'Structured Function-Call JSON Schema Validator',
    },
    {
      id: 'qwen-agent',
      name: 'Qwen 2.5 Instruct',
      tag: 'Multi-Step Agentic Reasoner',
      description: 'High-accuracy agentic model capable of complex multi-turn reasoning and tool invocation.',
      mechanism: 'Maintains long-horizon dependency graphs between tool observations and subsequent query resolutions.',
      parameterCount: '14B / 32B params',
      keyFeature: 'Multi-Turn Dependency Graph',
      visualHighlight: 'Long-Horizon Multi-Tool Dependency Directed Graph',
    },
    {
      id: 'mistral-agent',
      name: 'Mistral / Mixtral Instruct',
      tag: 'Fast Function-Calling Router',
      description: 'Fast JSON-mode function routing and multi-tool argument parsing.',
      mechanism: 'Sparse MoE gating routes specialized query steps to mathematical and search tool APIs with minimal latency.',
      parameterCount: '8x 7B params',
      keyFeature: 'Low-Latency JSON-Mode Tool Routing',
      visualHighlight: 'Sparse Router Tool-Call API Gateway',
    },
    {
      id: 'deepseek-r1',
      name: 'DeepSeek-R1',
      tag: 'Reasoning-Tuned Chain-of-Thought',
      description: 'Specialized reasoning model producing explicit <thought> deliberation before tool execution.',
      mechanism: 'Generates rigorous verifiable internal chain-of-thought traces, checking intermediate results before invoking tools.',
      parameterCount: '671B MoE (37B active)',
      keyFeature: 'Explicit <thought> Self-Verification Traces',
      visualHighlight: 'Verifiable <thought> Self-Verification Execution Trace',
    },
    {
      id: 'claude-gemini-agent',
      name: 'Claude / Gemini-Class Tool-Use Agent',
      tag: 'Self-Reflective Planner',
      description: 'High-capability agent model with iterative self-correction and plan replanning upon tool failure.',
      mechanism: 'Re-evaluates remaining plan steps if tool execution returns errors or unexpected observation states.',
      parameterCount: 'Frontier Agent Scale',
      keyFeature: 'Iterative Self-Correction & Replanning',
      visualHighlight: 'Closed-Loop Reflection & Error-Recovery Replanner',
    },
  ],
};

interface DlModelSelectorProps {
  topic: ExperimentTopic;
  selectedModelId: string;
  onSelectModel: (id: string) => void;
}

export function DlModelSelector({ topic, selectedModelId, onSelectModel }: DlModelSelectorProps) {
  const models = DL_MODELS[topic] || [];
  const activeModel = models.find(m => m.id === selectedModelId) || models[0];

  return (
    <div>
      <div
        style={{
          background: 'rgba(30, 58, 58, 0.04)',
          border: '1px solid var(--border-light)',
          borderRadius: 'var(--radius-lg)',
          padding: 'var(--space-3)',
          marginBottom: 'var(--space-3)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
          <label className="form-label" style={{ fontSize: '11px', fontWeight: 700, margin: 0, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span>🧠</span> Choose DL Architecture (Step 1):
          </label>
          <span className="badge badge-muted" style={{ fontSize: '9px', padding: '1px 6px' }}>
            {activeModel?.parameterCount}
          </span>
        </div>

        <select
          value={selectedModelId}
          onChange={e => onSelectModel(e.target.value)}
          className="form-input"
          style={{
            fontSize: '11px',
            fontWeight: 600,
            padding: '6px 8px',
            marginBottom: '8px',
            background: 'var(--surface)',
            borderColor: 'var(--green-light)',
            color: 'var(--text-primary)',
          }}
        >
          {models.map(m => (
            <option key={m.id} value={m.id}>
              {m.name} — ({m.tag})
            </option>
          ))}
        </select>

        {activeModel && (
          <div
            style={{
              background: 'var(--surface)',
              borderRadius: 'var(--radius-md)',
              padding: '8px',
              border: '1px solid var(--border-light)',
              fontSize: '10px',
              lineHeight: '1.45',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <span style={{ fontWeight: 700, color: 'var(--green-dark)' }}>{activeModel.tag}</span>
              <span style={{ color: 'var(--text-muted)', fontSize: '9px' }}>{activeModel.parameterCount}</span>
            </div>
            <p style={{ margin: '0 0 5px 0', color: 'var(--text-secondary)' }}>
              {activeModel.description}
            </p>
            <div style={{ borderTop: '1px dashed var(--border-light)', paddingTop: '4px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <div>
                <strong style={{ color: 'var(--text-primary)' }}>⚙️ Under the Hood: </strong>
                <span style={{ color: 'var(--text-secondary)' }}>{activeModel.mechanism}</span>
              </div>
              <div>
                <strong style={{ color: 'var(--accent-dark)' }}>⚡ Key DL Feature: </strong>
                <span style={{ color: 'var(--text-secondary)' }}>{activeModel.keyFeature}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Collapsible Step-by-Step "How This Model Works" Drawer bound directly to selectedModel */}
      <HowModelWorksDrawer
        key={topic}
        selectedModel={topic}
        selectedDlModelName={activeModel?.name}
      />
    </div>
  );
}

interface DlGlassBoxVisualProps {
  topic: ExperimentTopic;
  modelId: string;
}

export function DlGlassBoxVisual({ topic, modelId }: DlGlassBoxVisualProps) {
  const models = DL_MODELS[topic] || [];
  const model = models.find(m => m.id === modelId) || models[0];

  return (
    <div
      style={{
        marginTop: 'var(--space-3)',
        background: '#111C1C',
        border: '1px solid #1E3A3A',
        borderRadius: 'var(--radius-md)',
        padding: '10px 12px',
        color: '#E0EDE8',
        fontSize: '11px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '12px' }}>⚡</span>
          <strong style={{ color: '#A3E635', fontSize: '11px' }}>Deep Learning Engine Internals:</strong>
          <span style={{ color: '#F1F5F9', fontWeight: 600 }}>{model.name}</span>
        </div>
        <span style={{ background: '#1E3A3A', padding: '1px 6px', borderRadius: '4px', fontSize: '9px', color: '#94A3B8' }}>
          {model.tag}
        </span>
      </div>

      <div style={{ background: 'rgba(0,0,0,0.3)', borderRadius: '6px', padding: '8px', marginBottom: '6px', borderLeft: '3px solid #10B981' }}>
        <div style={{ fontSize: '10px', color: '#94A3B8', marginBottom: '2px' }}>Active Mechanics in Step 2:</div>
        <div style={{ color: '#E2E8F0', fontWeight: 500, fontSize: '11px' }}>{model.visualHighlight}</div>
        <div style={{ fontSize: '10px', color: '#CBD5E1', marginTop: '3px', opacity: 0.9 }}>{model.mechanism}</div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', color: '#64748B' }}>
        <span>Architectural Advantage: <strong style={{ color: '#F59E0B' }}>{model.keyFeature}</strong></span>
        <span>Parameters: <strong style={{ color: '#38BDF8' }}>{model.parameterCount}</strong></span>
      </div>
    </div>
  );
}

interface DlLiveOutputBadgeProps {
  topic: ExperimentTopic;
  modelId: string;
}

export function DlLiveOutputBadge({ topic, modelId }: DlLiveOutputBadgeProps) {
  const models = DL_MODELS[topic] || [];
  const model = models.find(m => m.id === modelId) || models[0];

  return (
    <div
      style={{
        background: 'rgba(16, 185, 129, 0.06)',
        border: '1px solid rgba(16, 185, 129, 0.25)',
        borderRadius: 'var(--radius-md)',
        padding: '10px',
        marginBottom: 'var(--space-3)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <span>🧠</span>
          <strong style={{ fontSize: '11px', color: 'var(--green-dark)' }}>Active DL Architecture:</strong>
        </div>
        <span className="badge badge-green" style={{ fontSize: '9px', padding: '1px 6px' }}>
          Client-Accelerated
        </span>
      </div>

      <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '3px' }}>
        {model.name}
      </div>

      <div style={{ fontSize: '10px', color: 'var(--text-secondary)', marginBottom: '6px' }}>
        {model.tag} • <strong style={{ color: 'var(--accent-dark)' }}>{model.parameterCount}</strong>
      </div>

      <div style={{ fontSize: '10px', background: 'var(--surface)', padding: '6px 8px', borderRadius: '4px', border: '1px solid var(--border-light)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
          <span>Inference Latency:</span>
          <strong style={{ color: 'var(--green-dark)' }}>&lt; 1.8 ms</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', marginTop: '2px' }}>
          <span>Key DL Advantage:</span>
          <strong style={{ color: 'var(--text-primary)' }}>{model.keyFeature}</strong>
        </div>
      </div>
    </div>
  );
}

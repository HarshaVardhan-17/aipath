/**
 * Google Teachable Machine — Dedicated Top-Level Section
 * Separate from the 10-Experiment Glass Box Lab and Roadmap with Open Sources.
 * Includes Launch Card, 3-Step Quick Guide (Gather -> Train -> Export),
 * Browser Camera/Mic Permission Notes, and an optional Load Exported Model URL Sandbox.
 */
import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';

const TEACHABLE_TRAIN_URL = 'https://teachablemachine.withgoogle.com/train';
let lastAutoRedirectTimestamp = 0;

interface TeachableMetadata {
  tfjsVersion?: string;
  tmVersion?: string;
  packageVersion?: string;
  packageName?: string;
  modelName?: string;
  labels?: string[];
  imageSize?: number;
}

interface PredictionResult {
  label: string;
  probability: number;
}

declare global {
  interface Window {
    tf?: any;
  }
}

function loadTfjsFromCdn(): Promise<any> {
  if (window.tf) return Promise.resolve(window.tf);
  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-tfjs-cdn="true"]') as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(window.tf));
      existing.addEventListener('error', () => reject(new Error('Failed to load TensorFlow.js runtime from CDN.')));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js';
    script.async = true;
    script.dataset.tfjsCdn = 'true';
    script.onload = () => {
      if (window.tf) resolve(window.tf);
      else reject(new Error('TensorFlow.js loaded but window.tf was not initialized.'));
    };
    script.onerror = () => reject(new Error('Could not reach jsDelivr CDN to load TensorFlow.js. Check network access.'));
    document.head.appendChild(script);
  });
}

function normalizeModelUrls(rawUrl: string): { baseUrl: string; modelJsonUrl: string; metadataUrl: string } {
  let clean = rawUrl.trim();
  if (!clean) throw new Error('Please paste a Teachable Machine or TensorFlow.js model URL.');
  if (!/^https?:\/\//i.test(clean)) {
    throw new Error('Model URL must start with https:// or http://');
  }
  if (clean.endsWith('model.json')) {
    clean = clean.slice(0, -'model.json'.length);
  }
  if (!clean.endsWith('/')) {
    clean += '/';
  }
  return {
    baseUrl: clean,
    modelJsonUrl: `${clean}model.json`,
    metadataUrl: `${clean}metadata.json`,
  };
}

import { ResponsiveVizFrame } from '../components/experiments/ResponsiveVizFrame';

export function TeachableMachinePage() {
  const location = useLocation();
  const [redirectStatus, setRedirectStatus] = useState<'opened' | 'blocked' | 'idle'>('idle');
  const [modelUrlInput, setModelUrlInput] = useState<string>('');
  const [loadingModel, setLoadingModel] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<TeachableMetadata | null>(null);
  const [loadedBaseUrl, setLoadedBaseUrl] = useState<string | null>(null);
  const [predictions, setPredictions] = useState<PredictionResult[]>([]);
  const [inferenceMs, setInferenceMs] = useState<number | null>(null);
  const [webcamOn, setWebcamOn] = useState<boolean>(false);
  const [webcamError, setWebcamError] = useState<string | null>(null);
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string | null>(null);

  const tfModelRef = useRef<any>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const testImgRef = useRef<HTMLImageElement | null>(null);

  // Trigger redirect to Google Teachable Machine training studio in a new tab by default
  useEffect(() => {
    const navState = (location.state as { openedExternal?: boolean } | null);
    if (navState?.openedExternal) {
      setRedirectStatus('opened');
      return;
    }
    const now = Date.now();
    if (now - lastAutoRedirectTimestamp < 1500) {
      return;
    }
    lastAutoRedirectTimestamp = now;
    const win = window.open(TEACHABLE_TRAIN_URL, '_blank', 'noopener,noreferrer');
    setRedirectStatus(win ? 'opened' : 'blocked');
  }, [location.state]);

  // Stop webcam cleanly on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    };
  }, []);

  const runInferenceOnElement = async (el: HTMLImageElement | HTMLVideoElement) => {
    const model = tfModelRef.current;
    const tf = window.tf;
    if (!model || !tf) return;

    const imageSize = metadata?.imageSize || 224;
    const t0 = performance.now();

    const probs: number[] = tf.tidy(() => {
      const imgTensor = tf.browser.fromPixels(el).toFloat();
      const resized = tf.image.resizeBilinear(imgTensor, [imageSize, imageSize]);
      // Teachable Machine standard normalization: (pixel / 127.5) - 1
      const normalized = resized.div(127.5).sub(1).expandDims(0);
      const output = model.predict(normalized);
      const data = Array.from(output.dataSync() as Float32Array);
      return data;
    });

    const elapsed = performance.now() - t0;
    setInferenceMs(Number(elapsed.toFixed(1)));

    const labels = metadata?.labels && metadata.labels.length === probs.length
      ? metadata.labels
      : probs.map((_, i) => `Class ${i + 1}`);

    const sorted = probs
      .map((p, i) => ({ label: labels[i], probability: Math.round(p * 1000) / 10 }))
      .sort((a, b) => b.probability - a.probability);
    setPredictions(sorted);
  };

  const handleLoadModel = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadError(null);
    setPredictions([]);
    setLoadingModel(true);

    try {
      const { baseUrl, modelJsonUrl, metadataUrl } = normalizeModelUrls(modelUrlInput);

      // 1. Fetch metadata.json
      const metaRes = await fetch(metadataUrl);
      if (!metaRes.ok) {
        throw new Error(`Could not fetch metadata.json (HTTP ${metaRes.status}). Make sure the Teachable Machine link was uploaded & shared.`);
      }
      const metaJson: TeachableMetadata = await metaRes.json();

      if (metaJson.packageName && !metaJson.packageName.includes('image')) {
        setMetadata(metaJson);
        setLoadedBaseUrl(baseUrl);
        throw new Error(
          `Detected "${metaJson.packageName}" model (${metaJson.labels?.join(', ') || 'classes'}). Live browser sandbox currently runs Image Models (imageSize ${metaJson.imageSize || 224}px).`
        );
      }

      // 2. Load TensorFlow.js & LayersModel
      const tf = await loadTfjsFromCdn();
      const loadedModel = await tf.loadLayersModel(modelJsonUrl);
      tfModelRef.current = loadedModel;
      setMetadata(metaJson);
      setLoadedBaseUrl(baseUrl);
    } catch (err: any) {
      setLoadError(err.message || 'Failed to load exported model.');
    } finally {
      setLoadingModel(false);
    }
  };

  const stopWebcam = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setWebcamOn(false);
  };

  const toggleWebcam = async () => {
    setWebcamError(null);
    if (webcamOn) {
      stopWebcam();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } });
      streamRef.current = stream;
      setWebcamOn(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          const loop = async () => {
            if (videoRef.current && videoRef.current.readyState >= 2 && tfModelRef.current) {
              await runInferenceOnElement(videoRef.current);
            }
            if (streamRef.current) {
              rafRef.current = requestAnimationFrame(loop);
            }
          };
          rafRef.current = requestAnimationFrame(loop);
        }
      }, 100);
    } catch (err: any) {
      setWebcamError(
        err?.name === 'NotAllowedError'
          ? 'Camera permission was blocked by the browser. Click the camera/lock icon in your address bar to Allow access, or upload a test image below.'
          : 'Could not access webcam (unavailable or in use by another app). You can still test with Image Upload!'
      );
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopWebcam();
    const url = URL.createObjectURL(file);
    setUploadedPreviewUrl(url);
  };

  return (
    <div style={{ background: 'var(--bg)', minHeight: 'calc(100vh - var(--nav-height))' }}>
      {/* Top Editorial Banner */}
      <div style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border-light)', padding: 'var(--space-10) 0 var(--space-8)' }}>
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 'var(--space-6)' }}>
            <div style={{ maxWidth: '720px' }}>
              <div className="section-label">External Studio & Live Model Tester</div>
              <h1 className="page-title" style={{ fontSize: 'var(--text-3xl)', margin: 'var(--space-1) 0 var(--space-2)' }}>
                🎛️ Google Teachable Machine
              </h1>
              <p className="page-subtitle" style={{ margin: 0, maxWidth: '660px' }}>
                Train fast, zero-code Image, Audio, and Pose classification models directly in your browser using Google&apos;s Teachable Machine, then bring your exported TensorFlow.js link back here to test live predictions.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <Link to="/experiments" className="btn btn-secondary btn-sm" style={{ fontSize: '11px' }}>
                ⚗️ 10 Glass-Box Labs
              </Link>
              <Link to="/roadmap" className="btn btn-secondary btn-sm" style={{ fontSize: '11px' }}>
                🗺️ Roadmap with Open Sources
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container" style={{ padding: 'var(--space-8) var(--space-4) var(--space-16)' }}>
        {redirectStatus === 'blocked' && (
          <div className="alert alert-info" style={{ fontSize: 'var(--text-xs)', marginBottom: 'var(--space-5)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <span>
              Your browser blocked opening <code>{TEACHABLE_TRAIN_URL}</code> automatically in a new tab. Use the Launch button or &ldquo;Redirect Current Tab&rdquo; below.
            </span>
            <a
              href={TEACHABLE_TRAIN_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-sm"
              style={{ fontSize: '11px' }}
            >
              Open Training Studio ↗
            </a>
          </div>
        )}

        <div className="grid-cols-1 lg:grid-cols-2" style={{ marginBottom: 'var(--space-8)' }}>
          {/* Launch Card */}
          <div
            className="card min-w-0"
            style={{
              background: 'linear-gradient(135deg, #172A2A 0%, #28594C 100%)',
              color: '#FFFCF5',
              borderRadius: 'var(--radius-xl)',
              padding: 'var(--space-6)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 'var(--space-4)',
            }}
          >
            <div>
              <span className="badge" style={{ background: 'rgba(216, 223, 166, 0.2)', color: '#D8DFA6', marginBottom: 'var(--space-3)' }}>
                External Tool Launch Card
              </span>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', color: '#FFFCF5', margin: '0 0 var(--space-2)' }}>
                Launch Google Teachable Machine
              </h2>
              <p style={{ fontSize: 'var(--text-sm)', color: 'rgba(255, 252, 245, 0.85)', lineHeight: 1.6, margin: 0 }}>
                Create Image, Audio, or Pose projects with transfer learning (MobileNet / Speech Commands / PoseNet) in seconds—no coding required.
              </p>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: 'var(--space-2)' }}>
              <a
                href="https://teachablemachine.withgoogle.com/train"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                style={{ fontSize: 'var(--text-sm)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <span>Open Training Studio (New Tab)</span>
                <span>↗</span>
              </a>
              <button
                type="button"
                onClick={() => window.location.assign('https://teachablemachine.withgoogle.com/train')}
                className="btn btn-secondary btn-sm"
                style={{
                  background: 'rgba(232, 117, 69, 0.22)',
                  color: '#FFFCF5',
                  border: '1px solid rgba(232, 117, 69, 0.6)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                <span>Redirect Current Tab</span>
                <span>→</span>
              </button>
              <a
                href="https://teachablemachine.withgoogle.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
                style={{
                  background: 'rgba(255,255,255,0.12)',
                  color: '#FFFCF5',
                  border: '1px solid rgba(255,255,255,0.3)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                <span>Home</span>
                <span>↗</span>
              </a>
              <a
                href="https://teachablemachine.withgoogle.com/v1/"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
                style={{
                  background: 'rgba(255,255,255,0.12)',
                  color: '#FFFCF5',
                  border: '1px solid rgba(255,255,255,0.3)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                <span>Classic v1</span>
                <span>↗</span>
              </a>
            </div>
          </div>

          {/* Camera & Mic Permission Notes Card */}
          <div
            className="card min-w-0"
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-xl)',
              padding: 'var(--space-6)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: 'var(--space-3)' }}>
              <span style={{ fontSize: '1.35rem' }}>🎥</span>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', margin: 0 }}>
                Browser Camera & Mic Permission Notes
              </h3>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              <div style={{ background: 'var(--warning-pale)', border: '1px solid rgba(230, 168, 23, 0.35)', borderRadius: 'var(--radius-md)', padding: '10px 12px', color: 'var(--text-primary)' }}>
                <strong>Secure Origin Required:</strong> Browsers only allow live webcam and microphone capture on <code>https://</code> sites or <code>http://localhost</code>.
              </div>
              <ul style={{ paddingLeft: '18px', margin: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <li>
                  <strong>Click &ldquo;Allow&rdquo; when prompted:</strong> Both Teachable Machine and our sandbox below ask permission before reading video or audio streams.
                </li>
                <li>
                  <strong>Close competing camera apps:</strong> On Windows, Zoom/Teams or another browser tab may lock the webcam—switch them off if capture shows a blank frame.
                </li>
                <li>
                  <strong>Privacy-first local inference:</strong> Your webcam frames stay inside browser memory during training and TensorFlow.js prediction; no video is stored on our server.
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* 3-Step Quick Guide: Gather -> Train -> Export */}
        <div className="card" style={{ marginBottom: 'var(--space-8)', padding: 'var(--space-6)' }}>
          <div style={{ marginBottom: 'var(--space-4)' }}>
            <div className="section-label">3-Step Workflow</div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', margin: '2px 0' }}>
              Quick Guide: Gather → Train → Export
            </h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 'var(--space-4)' }}>
            <div style={{ background: 'var(--bg)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-4)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <span className="badge badge-green">Step 1</span>
                <strong style={{ fontSize: 'var(--text-base)' }}>1. Gather</strong>
              </div>
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.55 }}>
                Create 2+ classes (e.g., <em>&ldquo;Book&rdquo;</em> vs <em>&ldquo;Pen&rdquo;</em> or <em>&ldquo;Thumbs Up&rdquo;</em> vs <em>&ldquo;Wave&rdquo;</em>) and record webcam/mic samples or upload files for each class.
              </p>
            </div>

            <div style={{ background: 'var(--bg)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-4)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <span className="badge badge-orange">Step 2</span>
                <strong style={{ fontSize: 'var(--text-base)' }}>2. Train</strong>
              </div>
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.55 }}>
                Click <strong>Train Model</strong>. Teachable Machine fine-tunes a lightweight TensorFlow.js classification head in your browser and previews confidence bars live.
              </p>
            </div>

            <div style={{ background: 'var(--bg)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-4)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <span className="badge badge-info">Step 3</span>
                <strong style={{ fontSize: 'var(--text-base)' }}>3. Export</strong>
              </div>
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.55 }}>
                Click <strong>Export Model → TensorFlow.js → Upload my model</strong> to generate a shareable URL (like <code>https://teachablemachine.withgoogle.com/models/.../</code>), then paste it below!
              </p>
            </div>
          </div>
        </div>

        {/* Optional Load Exported Model URL Sandbox */}
        <div className="card" style={{ padding: 'var(--space-6)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: 'var(--space-4)' }}>
            <div>
              <div className="section-label">Live TensorFlow.js Sandbox</div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', margin: '2px 0' }}>
                Load Exported Model URL
              </h2>
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', margin: 0 }}>
                Paste any exported Teachable Machine Image model share URL (or <code>model.json</code> directory URL) to test live predictions inside AIPath.
              </p>
            </div>
            {loadedBaseUrl && (
              <span className="badge badge-green" style={{ fontSize: '11px' }}>
                ✓ Model Loaded {metadata?.modelName ? `(${metadata.modelName})` : ''}
              </span>
            )}
          </div>

          <form onSubmit={handleLoadModel} style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', marginBottom: 'var(--space-4)' }}>
            <input
              type="url"
              value={modelUrlInput}
              onChange={e => setModelUrlInput(e.target.value)}
              placeholder="https://teachablemachine.withgoogle.com/models/YOUR_MODEL_ID/"
              className="form-input min-w-0"
              style={{ flex: '1 1 240px', width: '100%', fontSize: 'var(--text-sm)', fontFamily: 'var(--font-mono)' }}
            />
            <button
              type="submit"
              disabled={loadingModel}
              className="btn btn-green"
              style={{ whiteSpace: 'nowrap' }}
            >
              {loadingModel ? 'Loading TF.js Model…' : 'Load Model'}
            </button>
          </form>

          {loadError && (
            <div className="alert alert-error" style={{ fontSize: 'var(--text-xs)', marginBottom: 'var(--space-4)' }}>
              {loadError}
            </div>
          )}

          {webcamError && (
            <div className="alert alert-warning" style={{ fontSize: 'var(--text-xs)', marginBottom: 'var(--space-4)' }}>
              {webcamError}
            </div>
          )}

          {/* Sandbox Grid: Left Input Source | Right Live Predictions */}
          <div className="grid-cols-1 lg:grid-cols-2">
            <div className="min-w-0" style={{ background: 'var(--bg)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-4)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-3)', gap: '8px', flexWrap: 'wrap' }}>
                <strong style={{ fontSize: 'var(--text-sm)' }}>Test Input Source</strong>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={toggleWebcam}
                    disabled={!loadedBaseUrl}
                    className={`btn btn-sm ${webcamOn ? 'btn-green' : 'btn-secondary'}`}
                    style={{ fontSize: '11px' }}
                  >
                    {webcamOn ? '⏹ Stop Webcam' : '📷 Use Webcam'}
                  </button>
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    disabled={!loadedBaseUrl}
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '11px' }}
                  >
                    🖼️ Upload Image
                  </button>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handleImageUpload}
                  />
                </div>
              </div>

              <ResponsiveVizFrame aspectRatio={0.62} minHeight={200} maxHeight={300}>
                {({ vizHeight }) => (
                  <div
                    style={{
                      width: '100%',
                      height: `${vizHeight}px`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      textAlign: 'center',
                      color: '#9AB2B2',
                      fontSize: 'var(--text-xs)',
                    }}
                  >
                    {webcamOn ? (
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        style={{ width: '100%', height: '100%', borderRadius: 'var(--radius-sm)', objectFit: 'contain' }}
                      />
                    ) : uploadedPreviewUrl ? (
                      <img
                        ref={testImgRef}
                        src={uploadedPreviewUrl}
                        alt="Uploaded test frame"
                        onLoad={() => {
                          if (testImgRef.current && tfModelRef.current) {
                            runInferenceOnElement(testImgRef.current);
                          }
                        }}
                        style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: 'var(--radius-sm)', objectFit: 'contain' }}
                      />
                    ) : (
                      <div style={{ maxWidth: '280px', lineHeight: 1.5 }}>
                        {loadedBaseUrl
                          ? 'Model ready! Click "Use Webcam" or "Upload Image" above to run live TensorFlow.js inference.'
                          : 'Paste and load a Teachable Machine Image model URL above to activate webcam or image testing.'}
                      </div>
                    )}
                  </div>
                )}
              </ResponsiveVizFrame>
            </div>

            <div className="min-w-0" style={{ background: 'var(--bg)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-4)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-3)' }}>
                  <strong style={{ fontSize: 'var(--text-sm)' }}>Live Predictions & Confidence</strong>
                  {inferenceMs !== null && (
                    <span className="badge badge-muted" style={{ fontSize: '10px' }}>
                      {inferenceMs} ms / frame
                    </span>
                  )}
                </div>

                {metadata?.labels && predictions.length === 0 && (
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', marginBottom: 'var(--space-3)' }}>
                    Detected classes from <code>metadata.json</code>:{' '}
                    <strong>{metadata.labels.join(', ')}</strong>
                  </div>
                )}

                {predictions.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {predictions.map((pred, idx) => (
                      <div key={pred.label}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-xs)', marginBottom: '3px' }}>
                          <span style={{ fontWeight: idx === 0 ? 700 : 500, color: idx === 0 ? 'var(--green-dark)' : 'var(--text-primary)' }}>
                            {idx === 0 ? '★ ' : ''}{pred.label}
                          </span>
                          <strong>{pred.probability.toFixed(1)}%</strong>
                        </div>
                        <div style={{ height: '9px', background: 'var(--border-light)', borderRadius: '5px', overflow: 'hidden' }}>
                          <div
                            style={{
                              width: `${Math.min(100, Math.max(0, pred.probability))}%`,
                              height: '100%',
                              background: idx === 0 ? 'var(--green)' : 'var(--accent-light)',
                              transition: 'width 0.15s ease',
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ padding: 'var(--space-8) 0', textAlign: 'center', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                    Waiting for model URL &amp; input image/webcam frame…
                  </div>
                )}
              </div>

              {metadata && (
                <div style={{ marginTop: 'var(--space-4)', paddingTop: 'var(--space-3)', borderTop: '1px solid var(--border-light)', fontSize: '11px', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                  <span>Input Size: <strong>{metadata.imageSize || 224}×{metadata.imageSize || 224}px</strong></span>
                  <span>TF.js v{metadata.tfjsVersion || '4.x'}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

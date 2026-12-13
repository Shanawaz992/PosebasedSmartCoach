import type { NormalizedLandmark, PoseLandmarker as PoseLandmarkerTask } from '@mediapipe/tasks-vision'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { analyzePose, type PoseAnalysis, type PoseSample } from './poseAnalysis'

type PoseConnection = { start: number; end: number }

type Props = {
  videoRef: RefObject<HTMLVideoElement | null>
  exercise: string
}

type ModelState = 'loading' | 'ready' | 'error'

function drawPose(
  canvas: HTMLCanvasElement,
  video: HTMLVideoElement,
  landmarks: NormalizedLandmark[] | undefined,
  connections: PoseConnection[],
) {
  const context = canvas.getContext('2d')
  if (!context) return

  const width = canvas.clientWidth
  const height = canvas.clientHeight
  const pixelRatio = window.devicePixelRatio || 1
  const pixelWidth = Math.round(width * pixelRatio)
  const pixelHeight = Math.round(height * pixelRatio)
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth
    canvas.height = pixelHeight
  }
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  context.clearRect(0, 0, width, height)
  if (!landmarks?.length || !video.videoWidth || !video.videoHeight) return

  const scale = Math.min(width / video.videoWidth, height / video.videoHeight)
  const offsetX = (width - video.videoWidth * scale) / 2
  const offsetY = (height - video.videoHeight * scale) / 2
  const point = (landmark: NormalizedLandmark) => ({
    x: offsetX + landmark.x * video.videoWidth * scale,
    y: offsetY + landmark.y * video.videoHeight * scale,
  })

  context.lineWidth = 3
  context.lineCap = 'round'
  context.strokeStyle = '#c1f17a'
  for (const connection of connections) {
    const start = landmarks[connection.start]
    const end = landmarks[connection.end]
    if (!start || !end || start.visibility < 0.45 || end.visibility < 0.45) continue
    const from = point(start)
    const to = point(end)
    context.beginPath()
    context.moveTo(from.x, from.y)
    context.lineTo(to.x, to.y)
    context.stroke()
  }

  context.fillStyle = '#f4ffd9'
  for (const landmark of landmarks) {
    if (landmark.visibility < 0.45) continue
    const position = point(landmark)
    context.beginPath()
    context.arc(position.x, position.y, 3.5, 0, Math.PI * 2)
    context.fill()
  }
}

export default function PoseCoach({ videoRef, exercise }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const exerciseRef = useRef(exercise)
  const lastSampleRef = useRef<PoseSample | null>(null)
  const [modelState, setModelState] = useState<ModelState>('loading')
  const [analysis, setAnalysis] = useState<PoseAnalysis>({
    cue: 'Loading the on-device pose model…',
    supported: false,
    confidence: null,
    scores: null,
    sample: null,
  })
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    exerciseRef.current = exercise
    lastSampleRef.current = null
  }, [exercise])

  useEffect(() => {
    let active = true
    let animationFrame = 0
    let lastVideoTime = -1
    let lastDetectionTime = 0
    let landmarker: PoseLandmarkerTask | undefined
    const canvas = canvasRef.current

    async function initialize() {
      try {
        const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision')
        const fileset = await FilesetResolver.forVisionTasks('/pose/wasm')
        const options = {
          baseOptions: { modelAssetPath: '/pose/models/pose_landmarker_lite.task' },
          runningMode: 'VIDEO' as const,
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        }

        try {
          landmarker = await PoseLandmarker.createFromOptions(fileset, {
            ...options,
            baseOptions: { ...options.baseOptions, delegate: 'GPU' },
          })
        } catch {
          landmarker = await PoseLandmarker.createFromOptions(fileset, {
            ...options,
            baseOptions: { ...options.baseOptions, delegate: 'CPU' },
          })
        }
        if (!active) {
          landmarker.close()
          return
        }
        setModelState('ready')

        const detectFrame = (now: number) => {
          if (!active || !landmarker) return
          const video = videoRef.current
          if (video && canvas && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA
            && video.currentTime !== lastVideoTime && now - lastDetectionTime >= 100) {
            lastVideoTime = video.currentTime
            lastDetectionTime = now
            try {
              const result = landmarker.detectForVideo(video, now)
              const landmarks = result.landmarks[0]
              drawPose(canvas, video, landmarks, PoseLandmarker.POSE_CONNECTIONS)
              const nextAnalysis = analyzePose(
                exerciseRef.current,
                landmarks ?? [],
                now,
                lastSampleRef.current,
                video.videoWidth / video.videoHeight,
              )
              lastSampleRef.current = nextAnalysis.sample
              setAnalysis(nextAnalysis)
            } catch (error) {
              setModelState('error')
              setErrorMessage(error instanceof Error ? error.message : 'Pose detection stopped unexpectedly.')
              return
            }
          }
          animationFrame = window.requestAnimationFrame(detectFrame)
        }
        animationFrame = window.requestAnimationFrame(detectFrame)
      } catch (error) {
        if (!active) return
        setModelState('error')
        setErrorMessage(error instanceof Error ? error.message : 'The pose model could not be loaded.')
      }
    }

    void initialize()
    return () => {
      active = false
      window.cancelAnimationFrame(animationFrame)
      landmarker?.close()
      const context = canvas?.getContext('2d')
      if (canvas && context) context.clearRect(0, 0, canvas.width, canvas.height)
    }
  }, [videoRef])

  return (
    <>
      <canvas ref={canvasRef} className="pose-canvas" aria-hidden="true" />
      <div className={`pose-feedback ${modelState === 'error' ? 'is-error' : ''}`}>
        <span className={`pose-status-dot ${modelState}`} />
        <div className="pose-feedback-content">
          <div className="pose-feedback-heading">
            <strong>{modelState === 'loading' ? 'LOADING POSE COACH' : modelState === 'error' ? 'POSE COACH UNAVAILABLE' : analysis.supported ? 'LIVE BIOMECHANICS SCORE' : 'ON-DEVICE POSE COACH'}</strong>
            {modelState === 'ready' && analysis.supported && (
              <span className="pose-score-value">
                {analysis.scores?.overall ?? '—'}<small>/100</small>
              </span>
            )}
          </div>
          {modelState === 'ready' && analysis.supported && (
            <>
              <div className="pose-score-metrics" aria-label="Biomechanics score breakdown">
                {[
                  ['Alignment', analysis.scores?.alignment],
                  ['Range of motion', analysis.scores?.rangeOfMotion],
                  ['Movement control', analysis.scores?.control],
                ].map(([label, value]) => (
                  <div className="pose-score-metric" key={label}>
                    <div><span>{label}</span><b>{value ?? '—'}</b></div>
                    <span className="pose-score-track">
                      <span style={{ width: `${value ?? 0}%` }} />
                    </span>
                  </div>
                ))}
              </div>
              <p>{analysis.cue}</p>
              <span className={`pose-confidence ${analysis.scores?.confidenceLevel.toLowerCase() ?? 'low'}`}>
                Landmark visibility {analysis.confidence ?? 0}% · {analysis.scores?.confidenceLevel ?? 'Low'}
              </span>
              <small className="pose-score-note">On-device 2D estimate; not a medical assessment.</small>
            </>
          )}
          {modelState === 'ready' && !analysis.supported && <p>{analysis.cue}</p>}
          {modelState === 'loading' && <p>{analysis.cue}</p>}
          {modelState === 'error' && <small>{errorMessage}</small>}
        </div>
      </div>
    </>
  )
}

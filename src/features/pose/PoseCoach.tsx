import type { NormalizedLandmark, PoseLandmarker as PoseLandmarkerTask } from '@mediapipe/tasks-vision'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { getFormCue } from './poseAnalysis'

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
  const lastCueRef = useRef('')
  const [modelState, setModelState] = useState<ModelState>('loading')
  const [feedback, setFeedback] = useState('Loading the on-device pose model…')
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    exerciseRef.current = exercise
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
              const cue = landmarks
                ? getFormCue(exerciseRef.current, landmarks)
                : 'Step back so your full body is visible.'
              if (cue !== lastCueRef.current) {
                lastCueRef.current = cue
                setFeedback(cue)
              }
            } catch (error) {
              setModelState('error')
              setErrorMessage(error instanceof Error ? error.message : 'Pose detection stopped unexpectedly.')
              setFeedback('Pose detection is unavailable.')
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
        setFeedback('Pose detection is unavailable.')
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
        <div>
          <strong>{modelState === 'loading' ? 'LOADING POSE COACH' : modelState === 'error' ? 'POSE COACH UNAVAILABLE' : 'ON-DEVICE POSE COACH'}</strong>
          <p>{feedback}</p>
          {modelState === 'error' && <small>{errorMessage}</small>}
        </div>
      </div>
    </>
  )
}

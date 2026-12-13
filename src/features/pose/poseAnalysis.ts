import type { NormalizedLandmark } from '@mediapipe/tasks-vision'

const VISIBILITY_THRESHOLD = 0.45
const SCORE_CONFIDENCE_THRESHOLD = 65
const SCORE_WEIGHTS = { alignment: 0.4, rangeOfMotion: 0.35, control: 0.25 }

export type PoseScores = {
  overall: number
  alignment: number
  rangeOfMotion: number
  control: number
  confidence: number
  confidenceLevel: 'High' | 'Moderate' | 'Low'
}

export type PoseSample = {
  angle: number
  timestamp: number
}

export type PoseAnalysis = {
  cue: string
  supported: boolean
  confidence: number | null
  scores: PoseScores | null
  sample: PoseSample | null
}

function isVisible(landmark: NormalizedLandmark | undefined): landmark is NormalizedLandmark {
  return Boolean(landmark && landmark.visibility >= VISIBILITY_THRESHOLD)
}

function angleAt(
  first: NormalizedLandmark,
  vertex: NormalizedLandmark,
  last: NormalizedLandmark,
  aspectRatio: number,
): number {
  const firstVector = { x: (first.x - vertex.x) * aspectRatio, y: first.y - vertex.y }
  const lastVector = { x: (last.x - vertex.x) * aspectRatio, y: last.y - vertex.y }
  const dot = firstVector.x * lastVector.x + firstVector.y * lastVector.y
  const lengths = Math.hypot(firstVector.x, firstVector.y) * Math.hypot(lastVector.x, lastVector.y)
  if (lengths === 0) return 180
  return Math.acos(Math.max(-1, Math.min(1, dot / lengths))) * (180 / Math.PI)
}

function bestVisibleSide(
  landmarks: NormalizedLandmark[],
  leftIndices: number[],
  rightIndices: number[],
): 'left' | 'right' {
  const visibility = (indices: number[]) =>
    indices.reduce((total, index) => total + (landmarks[index]?.visibility ?? 0), 0)
  return visibility(leftIndices) >= visibility(rightIndices) ? 'left' : 'right'
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value))
}

function rangeScore(angle: number): number {
  if (angle >= 155) return 100
  if (angle >= 115 && angle <= 155) return 80 + Math.abs(angle - 135)
  if (angle >= 75) return 100
  if (angle >= 50) return 65 + ((angle - 50) / 25) * 35
  return (angle / 50) * 65
}

function confidenceLevel(confidence: number): PoseScores['confidenceLevel'] {
  if (confidence >= 85) return 'High'
  if (confidence >= SCORE_CONFIDENCE_THRESHOLD) return 'Moderate'
  return 'Low'
}

function missingLandmarksAnalysis(
  confidence: number,
  cue: string,
): PoseAnalysis {
  return {
    cue,
    supported: true,
    confidence,
    scores: null,
    sample: null,
  }
}

export function analyzePose(
  exercise: string,
  landmarks: NormalizedLandmark[],
  timestamp: number,
  previousSample: PoseSample | null,
  aspectRatio = 1,
): PoseAnalysis {
  const imageAspectRatio = Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 1
  const isSquat = exercise === 'Squat'
  const isPushUp = exercise === 'Push-up'
  const isLunge = exercise === 'Lunge'
  if (!isSquat && !isPushUp && !isLunge) {
    return {
      cue: 'Move naturally and keep your full body in view.',
      supported: false,
      confidence: null,
      scores: null,
      sample: null,
    }
  }

  const sideIndices = isPushUp
    ? [[11, 23, 27, 13, 15], [12, 24, 28, 14, 16]]
    : [[11, 23, 25, 27], [12, 24, 26, 28]]
  const side = bestVisibleSide(landmarks, sideIndices[0], sideIndices[1])
  const [shoulder, hip, knee, ankle, elbow, wrist] = side === 'left'
    ? [11, 23, 25, 27, 13, 15]
    : [12, 24, 26, 28, 14, 16]
  const requiredIndices = isPushUp
    ? [shoulder, hip, ankle, elbow, wrist]
    : [shoulder, hip, knee, ankle]
  const confidence = Math.round(clamp(
    requiredIndices.reduce((total, index) => total + (landmarks[index]?.visibility ?? 0), 0)
      / requiredIndices.length * 100,
    0,
    100,
  ))

  if (!requiredIndices.every((index) => isVisible(landmarks[index]))) {
    return missingLandmarksAnalysis(confidence, 'Step back so your full body and joints are visible.')
  }
  if (confidence < SCORE_CONFIDENCE_THRESHOLD) {
    return missingLandmarksAnalysis(confidence, 'Improve the lighting or camera view for a reliable score.')
  }

  const shoulderPoint = landmarks[shoulder]
  const hipPoint = landmarks[hip]
  const kneePoint = landmarks[knee]
  const anklePoint = landmarks[ankle]
  const torsoLean = Math.abs(
    Math.atan2(
      (shoulderPoint.x - hipPoint.x) * imageAspectRatio,
      hipPoint.y - shoulderPoint.y,
    ) * (180 / Math.PI),
  )
  const trackedAngle = isPushUp
    ? angleAt(shoulderPoint, landmarks[elbow], landmarks[wrist], imageAspectRatio)
    : angleAt(hipPoint, kneePoint, anklePoint, imageAspectRatio)
  const sample = { angle: trackedAngle, timestamp }

  let alignment: number
  let rangeOfMotion: number
  let cue: string

  if (isPushUp) {
    const bodyAngle = angleAt(shoulderPoint, hipPoint, anklePoint, imageAspectRatio)
    alignment = bodyAngle >= 165
      ? 100
      : bodyAngle >= 140
        ? 55 + (bodyAngle - 140) * 1.8
        : clamp(55 - (140 - bodyAngle) * 1.5, 20, 55)
    rangeOfMotion = rangeScore(trackedAngle)
    cue = bodyAngle < 150
      ? 'Keep your hips in line with your shoulders and ankles.'
      : trackedAngle > 150
        ? 'Bend your elbows and lower with control.'
        : 'Press the floor away while keeping a straight body line.'
  } else {
    const idealTorsoLean = isSquat ? 45 : 25
    alignment = clamp(100 - Math.max(0, torsoLean - idealTorsoLean) * 1.7, 20, 100)
    rangeOfMotion = rangeScore(trackedAngle)
    cue = trackedAngle > 155
      ? isSquat
        ? 'Start standing tall, then bend your knees and hips.'
        : 'Step into a comfortable lunge while staying tall.'
      : trackedAngle > 100
        ? isSquat
          ? 'Lower with control and keep your chest lifted.'
          : 'Lower with control and stay balanced.'
        : isSquat
          ? 'Drive through your feet to stand tall.'
          : 'Push through your front foot to rise.'
  }

  const elapsedSeconds = previousSample
    ? (timestamp - previousSample.timestamp) / 1000
    : 0
  const angularSpeed = previousSample && elapsedSeconds > 0 && elapsedSeconds <= 0.5
    ? Math.abs(trackedAngle - previousSample.angle) / elapsedSeconds
    : 0
  const control = clamp(100 - Math.max(0, angularSpeed - 50) * 0.75, 25, 100)
  const overall = Math.round(
    alignment * SCORE_WEIGHTS.alignment
      + rangeOfMotion * SCORE_WEIGHTS.rangeOfMotion
      + control * SCORE_WEIGHTS.control,
  )

  return {
    cue,
    supported: true,
    confidence,
    scores: {
      overall,
      alignment: Math.round(alignment),
      rangeOfMotion: Math.round(rangeOfMotion),
      control: Math.round(control),
      confidence,
      confidenceLevel: confidenceLevel(confidence),
    },
    sample,
  }
}

export function getFormCue(exercise: string, landmarks: NormalizedLandmark[]): string {
  return analyzePose(exercise, landmarks, 0, null).cue
}

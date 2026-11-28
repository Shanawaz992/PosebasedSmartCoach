import type { NormalizedLandmark } from '@mediapipe/tasks-vision'

const VISIBILITY_THRESHOLD = 0.45

function isVisible(landmark: NormalizedLandmark | undefined): landmark is NormalizedLandmark {
  return Boolean(landmark && landmark.visibility >= VISIBILITY_THRESHOLD)
}

function angleAt(
  first: NormalizedLandmark,
  vertex: NormalizedLandmark,
  last: NormalizedLandmark,
): number {
  const firstVector = { x: first.x - vertex.x, y: first.y - vertex.y }
  const lastVector = { x: last.x - vertex.x, y: last.y - vertex.y }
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

export function getFormCue(exercise: string, landmarks: NormalizedLandmark[]): string {
  const side = bestVisibleSide(landmarks, [11, 23, 25, 27], [12, 24, 26, 28])
  const [shoulder, hip, knee, ankle, elbow] = side === 'left'
    ? [11, 23, 25, 27, 13]
    : [12, 24, 26, 28, 14]

  if (exercise === 'Squat') {
    if (![hip, knee, ankle].every((index) => isVisible(landmarks[index]))) {
      return 'Step back so your full body is visible.'
    }
    const kneeAngle = angleAt(landmarks[hip], landmarks[knee], landmarks[ankle])
    if (kneeAngle > 155) return 'Start standing tall, then bend your knees and hips.'
    if (kneeAngle > 100) return 'Lower with control and keep your chest lifted.'
    return 'Drive through your feet to stand tall.'
  }

  if (exercise === 'Push-up') {
    if (![shoulder, hip, knee, ankle, elbow].every((index) => isVisible(landmarks[index]))) {
      return 'Step back so your full body is visible.'
    }
    const bodyAngle = angleAt(landmarks[shoulder], landmarks[hip], landmarks[ankle])
    const elbowAngle = angleAt(landmarks[shoulder], landmarks[elbow], landmarks[side === 'left' ? 15 : 16])
    if (bodyAngle < 150) return 'Keep your hips in line with your shoulders and ankles.'
    if (elbowAngle > 150) return 'Bend your elbows and lower with control.'
    return 'Press the floor away while keeping a straight body line.'
  }

  if (exercise === 'Lunge') {
    if (![hip, knee, ankle].every((index) => isVisible(landmarks[index]))) {
      return 'Step back so your full body is visible.'
    }
    const kneeAngle = angleAt(landmarks[hip], landmarks[knee], landmarks[ankle])
    if (kneeAngle > 155) return 'Step into a comfortable lunge while staying tall.'
    if (kneeAngle > 100) return 'Lower with control and stay balanced.'
    return 'Push through your front foot to rise.'
  }

  return 'Move naturally and keep your full body in view.'
}

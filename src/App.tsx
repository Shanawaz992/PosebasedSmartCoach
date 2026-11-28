import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import {
  accountProfileFromUser,
  authenticateAccount,
  registerAccount,
  signOutAccount,
  type AccountProfile,
} from './features/auth/accountStore'
import { MAX_VIDEO_SIZE_BYTES, saveTrainingVideo } from './features/videos/videoStore'
import PoseCoach from './features/pose/PoseCoach'
import { getSupabaseClient, isSupabaseConfigured } from './lib/supabase'
import './App.css'

type IconName =
  | 'activity'
  | 'arrow'
  | 'bell'
  | 'camera'
  | 'chart'
  | 'check'
  | 'chevron'
  | 'clock'
  | 'close'
  | 'dumbbell'
  | 'eye'
  | 'eyeOff'
  | 'grid'
  | 'play'
  | 'settings'
  | 'sparkle'
  | 'stop'
  | 'upload'

const icons: Record<IconName, ReactNode> = {
  activity: <><path d="M3 12h4l3-8 4 16 3-8h4" /></>,
  arrow: <><path d="M7 17 17 7M7 7h10v10" /></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
  camera: <><path d="M14 5 16 7h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h3l2-2z" /><circle cx="12" cy="13" r="3" /></>,
  chart: <><path d="M3 3v18h18" /><path d="m19 9-5 5-4-4-5 5" /></>,
  check: <><path d="m5 12 4 4L19 6" /></>,
  chevron: <><path d="m9 18 6-6-6-6" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  close: <><path d="m18 6-12 12M6 6l12 12" /></>,
  dumbbell: <><path d="m6.5 6.5 11 11M4 9l5-5M15 20l5-5M3 6l3-3M18 21l3-3M2 9l7-7M15 22l7-7" /></>,
  eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" /><circle cx="12" cy="12" r="2.5" /></>,
  eyeOff: <><path d="m3 3 18 18M10.6 6.1A10.7 10.7 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.1 3.5M6.2 6.2C3.5 8 2 12 2 12s3.5 6 10 6a10 10 0 0 0 3-.5" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
  play: <><path d="m8 5 12 7-12 7z" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.8 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.8-1l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2L5.7 12l1.4-2.4 1.7.7a8 8 0 0 1 1.8-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.8 1l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1-.1 1.9Z" /></>,
  sparkle: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path d="m19 16 .9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9z" /></>,
  stop: <><rect x="5" y="5" width="14" height="14" rx="2" /></>,
  upload: <><path d="M12 16V4m-5 5 5-5 5 5" /><path d="M20 16v4H4v-4" /></>,
}

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icons[name]}
    </svg>
  )
}

const exercises = [
  { name: 'Squat', category: 'Strength', level: 'Beginner', description: 'Build strength with confident, balanced reps.' },
  { name: 'Push-up', category: 'Strength', level: 'Beginner', description: 'Keep your shoulders and hips moving together.' },
  { name: 'Lunge', category: 'Strength', level: 'Beginner', description: 'Practice steady steps and balanced leg movement.' },
  { name: 'Cricket stance', category: 'Cricket', level: 'All levels', description: 'Practice a steady, ready-to-play batting stance.' },
  { name: 'Tennis swing', category: 'Tennis', level: 'All levels', description: 'Work on a smooth and balanced swing.' },
  { name: 'Football kick', category: 'Football', level: 'All levels', description: 'Work on balance and control through your kick.' },
  { name: 'Basketball jump shot', category: 'Basketball', level: 'All levels', description: 'Practice a balanced setup and smooth follow-through.' },
  { name: 'Badminton serve', category: 'Badminton', level: 'All levels', description: 'Build a controlled, repeatable serving motion.' },
  { name: 'Volleyball serve', category: 'Volleyball', level: 'All levels', description: 'Practice a steady approach and serving motion.' },
  { name: 'Running form', category: 'Athletics', level: 'All levels', description: 'Focus on relaxed posture and efficient movement.' },
]

const weeklyScores = [
  { day: 'M', score: 54 },
  { day: 'T', score: 68 },
  { day: 'W', score: 61 },
  { day: 'T', score: 76 },
  { day: 'F', score: 70 },
  { day: 'S', score: 88 },
  { day: 'S', score: 82 },
]

type AuthPageName = 'login' | 'signup'
type WorkspacePageName = 'dashboard' | 'practice' | 'progress' | 'settings'
type ThemePreference = 'system' | 'dark' | 'light'
type AccentPreference = 'lime' | 'blue' | 'violet' | 'coral'
type TextSizePreference = 'standard' | 'large'

type WorkspacePreferences = {
  theme: ThemePreference
  accent: AccentPreference
  textSize: TextSizePreference
}

const PREFERENCES_STORAGE_KEY = 'formperfectai.preferences'
const defaultPreferences: WorkspacePreferences = {
  theme: 'dark',
  accent: 'lime',
  textSize: 'standard',
}
const accentOptions: Array<{ value: AccentPreference; label: string }> = [
  { value: 'lime', label: 'Lime' },
  { value: 'blue', label: 'Blue' },
  { value: 'violet', label: 'Violet' },
  { value: 'coral', label: 'Coral' },
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'system' || value === 'dark' || value === 'light'
}

function isAccentPreference(value: unknown): value is AccentPreference {
  return value === 'lime' || value === 'blue' || value === 'violet' || value === 'coral'
}

function isTextSizePreference(value: unknown): value is TextSizePreference {
  return value === 'standard' || value === 'large'
}

function loadWorkspacePreferences(): { preferences: WorkspacePreferences; message: string } {
  try {
    const stored = window.localStorage.getItem(PREFERENCES_STORAGE_KEY)
    if (!stored) return { preferences: defaultPreferences, message: '' }

    const parsed: unknown = JSON.parse(stored)
    if (!isRecord(parsed)) throw new Error('Saved preferences have an invalid format.')

    return {
      preferences: {
        theme: isThemePreference(parsed.theme) ? parsed.theme : defaultPreferences.theme,
        accent: isAccentPreference(parsed.accent) ? parsed.accent : defaultPreferences.accent,
        textSize: isTextSizePreference(parsed.textSize) ? parsed.textSize : defaultPreferences.textSize,
      },
      message: '',
    }
  } catch (error) {
    return {
      preferences: defaultPreferences,
      message: error instanceof Error ? `Saved preferences could not be loaded: ${error.message}` : 'Saved preferences could not be loaded.',
    }
  }
}

function getAuthPageFromHash(): AuthPageName | null {
  const page = window.location.hash.slice(1)
  return page === 'login' || page === 'signup' ? page : null
}

function getWorkspacePageFromHash(): WorkspacePageName {
  const page = window.location.hash.slice(1)
  return page === 'practice' || page === 'progress' || page === 'settings' ? page : 'dashboard'
}

function App() {
  const [authPage, setAuthPage] = useState<AuthPageName | null>(getAuthPageFromHash)
  const [workspacePage, setWorkspacePage] = useState<WorkspacePageName>(getWorkspacePageFromHash)
  const [preferenceState, setPreferenceState] = useState(loadWorkspacePreferences)
  const [currentAccount, setCurrentAccount] = useState<AccountProfile | null>(null)
  const [selectedExercise, setSelectedExercise] = useState(exercises[0].name)
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraLoading, setCameraLoading] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [uploadedVideo, setUploadedVideo] = useState('')
  const [videoSaveMessage, setVideoSaveMessage] = useState('')
  const [videoSaveFailed, setVideoSaveFailed] = useState(false)
  const [isUploadingVideo, setIsUploadingVideo] = useState(false)
  const [authNotice, setAuthNotice] = useState('')
  const videoRef = useRef<HTMLVideoElement>(null)
  const pageHeadingRef = useRef<HTMLHeadingElement>(null)
  const previousWorkspacePageRef = useRef(workspacePage)
  const streamRef = useRef<MediaStream | null>(null)
  const uploadUrlRef = useRef('')
  const cameraAttemptRef = useRef(0)

  const exercise = exercises.find((item) => item.name === selectedExercise) ?? exercises[0]
  const workspacePageTitle = workspacePage === 'dashboard'
    ? 'Dashboard'
    : workspacePage === 'practice'
      ? 'Practice'
      : workspacePage === 'progress'
        ? 'My progress'
        : 'Settings'
  const { preferences } = preferenceState

  useEffect(() => {
    const root = document.documentElement
    const colorScheme = window.matchMedia('(prefers-color-scheme: light)')
    const updateTheme = () => {
      root.dataset.theme = preferences.theme === 'system'
        ? colorScheme.matches ? 'light' : 'dark'
        : preferences.theme
    }

    updateTheme()
    root.dataset.accent = preferences.accent
    root.dataset.textSize = preferences.textSize
    if (preferences.theme === 'system') colorScheme.addEventListener('change', updateTheme)
    return () => colorScheme.removeEventListener('change', updateTheme)
  }, [preferences])

  function stopCamera() {
    cameraAttemptRef.current += 1
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setCameraActive(false)
    setCameraLoading(false)
  }

  function updatePreference<K extends keyof WorkspacePreferences>(
    key: K,
    value: WorkspacePreferences[K],
  ) {
    const updatedPreferences = { ...preferences, [key]: value }
    try {
      window.localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(updatedPreferences))
      setPreferenceState({ preferences: updatedPreferences, message: 'Preferences saved in this browser.' })
    } catch (error) {
      setPreferenceState({
        preferences: updatedPreferences,
        message: error instanceof Error ? `Preferences could not be saved: ${error.message}` : 'Preferences could not be saved.',
      })
    }
  }

  useEffect(() => {
    return () => {
      cameraAttemptRef.current += 1
      streamRef.current?.getTracks().forEach((track) => track.stop())
      if (uploadUrlRef.current) URL.revokeObjectURL(uploadUrlRef.current)
    }
  }, [])

  useEffect(() => {
    function syncPageWithHash() {
      const nextAuthPage = getAuthPageFromHash()
      setAuthPage(nextAuthPage)
      if (nextAuthPage) {
        stopCamera()
        return
      }

      const nextWorkspacePage = getWorkspacePageFromHash()
      setWorkspacePage(nextWorkspacePage)
      if (nextWorkspacePage !== 'practice') stopCamera()
      window.scrollTo(0, 0)
    }

    window.addEventListener('hashchange', syncPageWithHash)
    return () => window.removeEventListener('hashchange', syncPageWithHash)
  }, [])

  useEffect(() => {
    if (previousWorkspacePageRef.current === workspacePage) return
    previousWorkspacePageRef.current = workspacePage
    pageHeadingRef.current?.focus()
  }, [workspacePage])

  useEffect(() => {
    if (!isSupabaseConfigured) return

    const supabase = getSupabaseClient()
    let active = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setCurrentAccount(session ? accountProfileFromUser(session.user) : null)
    })

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return
      if (error) {
        setAuthNotice(`Could not restore your sign-in: ${error.message}`)
      } else {
        setCurrentAccount(data.session ? accountProfileFromUser(data.session.user) : null)
      }
    }).catch((error: unknown) => {
      if (active) setAuthNotice(error instanceof Error ? error.message : 'Could not restore your Supabase session.')
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is not available in this browser. Try a recent version of Chrome, Edge, or Firefox.')
      return
    }

    setCameraError('')
    setCameraLoading(true)
    const requestId = cameraAttemptRef.current + 1
    cameraAttemptRef.current = requestId
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user' },
      })
      if (requestId !== cameraAttemptRef.current) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      if (requestId !== cameraAttemptRef.current) return
      setCameraActive(true)
    } catch (error) {
      if (requestId !== cameraAttemptRef.current) return
      stopCamera()
      const name = error instanceof DOMException ? error.name : ''
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraError('Camera permission was blocked. Allow camera access in your browser settings, then try again.')
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setCameraError('No camera was found. Connect a camera or choose a video file instead.')
      } else {
        setCameraError('The camera could not be started. Check that it is connected and not being used by another app.')
      }
    } finally {
      if (requestId === cameraAttemptRef.current) setCameraLoading(false)
    }
  }

  async function handleVideoUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('video/')) {
      setVideoSaveFailed(true)
      setVideoSaveMessage('Choose a video file to preview your practice session.')
      return
    }
    if (file.size === 0 || file.size > MAX_VIDEO_SIZE_BYTES) {
      setVideoSaveFailed(true)
      setVideoSaveMessage('Choose a video file that is 100 MB or smaller.')
      return
    }

    stopCamera()
    setCameraError('')
    if (uploadUrlRef.current) URL.revokeObjectURL(uploadUrlRef.current)
    const url = URL.createObjectURL(file)
    uploadUrlRef.current = url
    setUploadedVideo(url)
    setVideoSaveMessage('')
    setVideoSaveFailed(false)

    if (!currentAccount) {
      setVideoSaveFailed(true)
      setVideoSaveMessage('Sign in before choosing a video to save it to your private account.')
      return
    }

    setIsUploadingVideo(true)
    try {
      await saveTrainingVideo(currentAccount.id, exercise.name, file)
      setVideoSaveMessage('Video saved to your private Supabase account.')
    } catch (error) {
      setVideoSaveFailed(true)
      setVideoSaveMessage(error instanceof Error ? error.message : 'Could not save this video to Supabase.')
    } finally {
      setIsUploadingVideo(false)
    }
  }

  function clearUploadedVideo() {
    if (uploadUrlRef.current) URL.revokeObjectURL(uploadUrlRef.current)
    uploadUrlRef.current = ''
    setUploadedVideo('')
    setVideoSaveMessage('')
    setVideoSaveFailed(false)
  }

  function navigateToPage(page: AuthPageName | null) {
    if (page) stopCamera()
    else setWorkspacePage('dashboard')
    setAuthPage(page)
    const nextHash = page ?? 'dashboard'
    if (window.location.hash !== `#${nextHash}`) window.location.hash = nextHash
  }

  function handleAuthenticated(account: AccountProfile) {
    setCurrentAccount(account)
    setAuthNotice('')
    navigateToPage(null)
  }

  async function handleSignOut() {
    try {
      await signOutAccount()
      setCurrentAccount(null)
      setAuthNotice('You have been signed out.')
    } catch (error) {
      setAuthNotice(error instanceof Error ? error.message : 'Could not sign out. Please try again.')
    }
  }

  if (authPage) {
    return <AuthPage key={authPage} page={authPage} onNavigate={navigateToPage} onAuthenticated={handleAuthenticated} />
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#dashboard" aria-label="Form Perfect home">
          <span className="brand-mark"><Icon name="activity" size={21} /></span>
          <span className="brand-name">form<span>perfect</span><small>AI COACHING</small></span>
        </a>

        <div className="nav-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          <a className={`nav-link ${workspacePage === 'dashboard' ? 'active' : ''}`} href="#dashboard" aria-current={workspacePage === 'dashboard' ? 'page' : undefined}><Icon name="grid" />Dashboard</a>
          <a className={`nav-link ${workspacePage === 'practice' ? 'active' : ''}`} href="#practice" aria-current={workspacePage === 'practice' ? 'page' : undefined}><Icon name="dumbbell" />Practice</a>
          <a className={`nav-link ${workspacePage === 'progress' ? 'active' : ''}`} href="#progress" aria-current={workspacePage === 'progress' ? 'page' : undefined}><Icon name="chart" />My progress</a>
        </nav>

        <div className="sidebar-spacer" />
        <div className="coach-card">
          <div className="coach-icon"><Icon name="sparkle" size={17} /></div>
          <p className="coach-title">Your coach is ready</p>
          <p className="coach-copy">Choose an exercise to start your first guided session.</p>
          <a href="#practice" className="coach-link">Start practicing <Icon name="arrow" size={15} /></a>
        </div>
        <a
          className={`nav-link settings-link ${workspacePage === 'settings' ? 'active' : ''}`}
          href="#settings"
          aria-current={workspacePage === 'settings' ? 'page' : undefined}
        >
          <Icon name="settings" />Settings
        </a>
        <div className="profile">
          <div className="avatar">{currentAccount?.name.slice(0, 1).toUpperCase() ?? 'S'}</div>
          <div><strong>{currentAccount?.name ?? 'Sports enthusiast'}</strong><span>{currentAccount?.email ?? 'Free plan'}</span></div>
          <span className="profile-dots">···</span>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><Icon name="chevron" size={14} /><strong>{workspacePageTitle}</strong></div>
          <div className="topbar-actions">
            <span className="today-label"><span className="status-dot" />Your training space</span>
            <button type="button" className="icon-button notification-button" aria-label="Notifications"><Icon name="bell" /></button>
            {currentAccount ? (
              <button className="top-auth-link" type="button" onClick={handleSignOut}>Log out</button>
            ) : (
              <>
                <a className="top-auth-link" href="#login" onClick={(event) => { event.preventDefault(); navigateToPage('login') }}>Log in</a>
                <a className="top-auth-button" href="#signup" onClick={(event) => { event.preventDefault(); navigateToPage('signup') }}>Sign up</a>
              </>
            )}
            <div className="avatar top-avatar" aria-hidden="true">{currentAccount?.name.slice(0, 1).toUpperCase() ?? 'S'}</div>
          </div>
        </header>

        <div className="page-content">
          {authNotice && <p className="auth-notice" role="status">{authNotice}</p>}
          {workspacePage === 'dashboard' && (
            <>
              <section className="welcome-row">
                <div>
                  <p className="eyebrow">YOUR PERSONAL TRAINING SPACE</p>
                  <h1 id="page-title" ref={pageHeadingRef} tabIndex={-1}>Small steps.<br className="mobile-break" /> Stronger form.</h1>
                  <p className="welcome-copy">Welcome back. Ready to make today’s practice count?</p>
                </div>
                <div className="streak-card">
                  <span className="streak-spark">✦</span>
                  <div><strong>Day one starts today</strong><span>Every great athlete begins somewhere.</span></div>
                </div>
              </section>

              <section className="dashboard-shortcuts" aria-label="Dashboard shortcuts">
                <a className="dashboard-shortcut panel" href="#practice">
                  <span className="shortcut-icon"><Icon name="dumbbell" size={19} /></span>
                  <span className="shortcut-copy"><strong>Practice</strong><small>Start a session with your camera or a video.</small></span>
                  <Icon name="arrow" size={17} />
                </a>
                <a className="dashboard-shortcut panel" href="#progress">
                  <span className="shortcut-icon"><Icon name="chart" size={19} /></span>
                  <span className="shortcut-copy"><strong>My progress</strong><small>Review your practice activity and stats.</small></span>
                  <Icon name="arrow" size={17} />
                </a>
              </section>
            </>
          )}

          {workspacePage === 'practice' && (
            <>
              <section className="welcome-row page-heading-row">
                <div>
                  <p className="eyebrow">YOUR PERSONAL TRAINING SPACE</p>
                  <h1 id="page-title" ref={pageHeadingRef} tabIndex={-1}>Practice</h1>
                  <p className="welcome-copy">Work on your form with a live camera or an uploaded video.</p>
                </div>
              </section>

          <section className="session-layout">
            <div className="practice-panel panel">
              <div className="panel-heading">
                <div>
                  <div className="section-title"><span className="step-number">01</span><h2>Set up your practice</h2></div>
                  <p className="section-subtitle">Choose what you’d like to work on today.</p>
                </div>
                <span className="setup-tag"><Icon name="check" size={14} /> QUICK SETUP</span>
              </div>

              <label className="field-label" htmlFor="exercise-select">EXERCISE OR SPORT</label>
              <div className="select-wrap">
                <select
                  id="exercise-select"
                  value={selectedExercise}
                  onChange={(event) => setSelectedExercise(event.target.value)}
                >
                  {exercises.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}
                </select>
                <Icon name="chevron" size={16} />
              </div>

              <div className="exercise-summary">
                <div className="exercise-symbol"><Icon name={exercise.category === 'Strength' ? 'dumbbell' : 'activity'} size={21} /></div>
                <div className="exercise-info">
                  <div className="exercise-name">{exercise.name}<span className="level-pill">{exercise.level}</span></div>
                  <p>{exercise.description}</p>
                </div>
              </div>

              <div className="source-heading">
                <span className="field-label">CHOOSE YOUR VIDEO SOURCE</span>
                <span className="source-note">No equipment required</span>
              </div>
              <div className="source-options">
                <button
                  type="button"
                  className={`source-option ${!uploadedVideo ? 'selected' : ''}`}
                  onClick={() => { clearUploadedVideo(); setCameraError('') }}
                  aria-pressed={!uploadedVideo}
                >
                  <span className="source-icon"><Icon name="camera" size={19} /></span>
                  <span><strong>Live camera</strong><small>Practice in real time</small></span>
                  <span className="radio-dot" />
                </button>
                <label className={`source-option upload-option ${uploadedVideo ? 'selected' : ''} ${isUploadingVideo ? 'is-disabled' : ''}`}>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,video/x-matroska"
                    onChange={handleVideoUpload}
                    aria-label="Upload a practice video"
                    disabled={isUploadingVideo}
                  />
                  <span className="source-icon"><Icon name="upload" size={19} /></span>
                  <span><strong>Upload video</strong><small>Choose a clip to preview</small></span>
                  <span className="radio-dot" />
                </label>
              </div>
              {videoSaveMessage && <p className={`video-save-message ${videoSaveFailed ? 'is-error' : ''}`} role="status">{videoSaveMessage}</p>}
              {cameraError && <p className="error-message" role="alert"><Icon name="close" size={15} />{cameraError}</p>}
              <div className="privacy-note"><span className="privacy-lock">✓</span>Pose analysis stays on this device. Uploaded clips are saved privately to your account.</div>
            </div>

            <div className="video-panel panel">
              <div className="video-topline">
                <div className="section-title"><span className="step-number">02</span><h2>Your practice space</h2></div>
                <span className={`live-badge ${cameraActive ? 'is-live' : ''}`}><span />{cameraActive ? 'CAMERA ON' : uploadedVideo ? 'VIDEO READY' : 'READY WHEN YOU ARE'}</span>
              </div>

              <div className={`video-stage ${cameraActive || uploadedVideo ? 'has-video' : ''}`}>
                <video
                  ref={videoRef}
                  className="practice-video"
                  src={uploadedVideo || undefined}
                  playsInline
                  muted={cameraActive}
                  controls={Boolean(uploadedVideo)}
                  aria-label={uploadedVideo ? 'Uploaded practice video preview' : 'Live camera preview'}
                />
                {!cameraActive && !uploadedVideo && (
                  <div className="video-placeholder">
                    <div className="viewfinder"><span /><i /><b /></div>
                    <strong>Your practice starts here</strong>
                    <span>Position your whole body in the frame<br />for the best view.</span>
                  </div>
                )}
                {cameraActive && (
                  <div className="camera-overlay">
                    <span className="overlay-pill"><span className="record-dot" /> LIVE PREVIEW</span>
                    <span className="overlay-exercise">{exercise.name}</span>
                  </div>
                )}
                {(cameraActive || uploadedVideo) && <PoseCoach videoRef={videoRef} exercise={exercise.name} />}
                {uploadedVideo && <button className="remove-video" type="button" onClick={clearUploadedVideo} disabled={isUploadingVideo} aria-label="Remove video preview"><Icon name="close" size={16} /></button>}
              </div>

              <div className="video-actions">
                {cameraActive ? (
                  <button type="button" className="primary-button stop-button" onClick={stopCamera}><Icon name="stop" size={17} />Stop camera</button>
                ) : (
                  <button type="button" className="primary-button" onClick={startCamera} disabled={cameraLoading}>
                    <Icon name={cameraLoading ? 'clock' : 'play'} size={17} />{cameraLoading ? 'Starting camera…' : 'Start camera'}
                  </button>
                )}
                <span className="camera-helper">{uploadedVideo ? 'Your video is ready to preview.' : 'Your browser may ask for camera permission.'}</span>
              </div>
            </div>
          </section>
            </>
          )}

          {workspacePage === 'progress' && (
            <>
          <section className="welcome-row page-heading-row">
            <div>
              <p className="eyebrow">YOUR PERSONAL TRAINING SPACE</p>
              <h1 id="page-title" ref={pageHeadingRef} tabIndex={-1}>My progress</h1>
              <p className="welcome-copy">Review your practice activity and stats.</p>
            </div>
          </section>
          <section className="progress-section">
            <div className="progress-heading">
              <div>
                <p className="eyebrow">YOUR JOURNEY</p>
                <h2>Progress starts with practice</h2>
                <p className="section-subtitle">A little consistency goes a long way. Your session stats will show here.</p>
              </div>
              <a className="text-link" href="#practice">Start a practice <Icon name="arrow" size={15} /></a>
            </div>
            <div className="stats-grid">
              <article className="stat-card panel">
                <div className="stat-top"><span className="stat-icon mint"><Icon name="activity" /></span><span className="stat-label">PRACTICE SESSIONS</span></div>
                <strong className="stat-value">0</strong>
                <span className="stat-caption">Your first one is just a click away</span>
              </article>
              <article className="stat-card panel">
                <div className="stat-top"><span className="stat-icon lavender"><Icon name="clock" /></span><span className="stat-label">TIME PRACTICED</span></div>
                <strong className="stat-value">0 <small>min</small></strong>
                <span className="stat-caption">Every minute helps you improve</span>
              </article>
              <article className="stat-card chart-card panel">
                <div className="chart-heading"><div><span className="stat-label">WEEKLY ACTIVITY</span><strong>Build your routine</strong></div><span className="chart-period">This week <Icon name="chevron" size={13} /></span></div>
                <div className="bar-chart" role="img" aria-label="No weekly activity recorded yet">
                  {weeklyScores.map((item, index) => (
                    <div className="chart-column" key={`${item.day}-${index}`}>
                      <span className="bar-track"><i style={{ height: '4px' }} /></span>
                      <span className="chart-day">{item.day}</span>
                    </div>
                  ))}
                </div>
                <span className="chart-empty-note">Your practice history will appear here.</span>
              </article>
            </div>
          </section>
            </>
          )}

          {workspacePage === 'settings' && (
            <>
              <section className="welcome-row page-heading-row">
                <div>
                  <p className="eyebrow">YOUR PERSONAL TRAINING SPACE</p>
                  <h1 id="page-title" ref={pageHeadingRef} tabIndex={-1}>Settings</h1>
                  <p className="welcome-copy">Choose how Form Perfect looks and feels.</p>
                </div>
              </section>

              <section className="settings-layout" aria-label="Workspace preferences">
                <div className="settings-card panel">
                  <div className="settings-card-heading">
                    <h2>Appearance</h2>
                    <p>These preferences are saved in this browser.</p>
                  </div>

                  <div className="settings-field">
                    <div className="settings-field-copy">
                      <label className="settings-label" htmlFor="settings-theme">Theme</label>
                      <p className="settings-hint">Choose a theme or follow your device setting.</p>
                    </div>
                    <div className="select-wrap settings-control">
                      <select
                        id="settings-theme"
                        value={preferences.theme}
                        onChange={(event) => {
                          if (isThemePreference(event.target.value)) updatePreference('theme', event.target.value)
                        }}
                      >
                        <option value="system">System</option>
                        <option value="dark">Dark</option>
                        <option value="light">Light</option>
                      </select>
                      <Icon name="chevron" size={16} />
                    </div>
                  </div>

                  <div className="settings-field">
                    <div className="settings-field-copy">
                      <span className="settings-label" id="settings-accent-label">Accent color</span>
                      <p className="settings-hint">Change the highlight color across the workspace.</p>
                    </div>
                    <div className="accent-options" role="group" aria-labelledby="settings-accent-label">
                      {accentOptions.map((option) => (
                        <button
                          key={option.value}
                          className={`accent-choice ${preferences.accent === option.value ? 'selected' : ''}`}
                          type="button"
                          aria-pressed={preferences.accent === option.value}
                          onClick={() => updatePreference('accent', option.value)}
                        >
                          <span className={`accent-swatch ${option.value}`} />
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="settings-field">
                    <div className="settings-field-copy">
                      <label className="settings-label" htmlFor="settings-text-size">Text size</label>
                      <p className="settings-hint">Increase the workspace scale for easier reading.</p>
                    </div>
                    <div className="select-wrap settings-control">
                      <select
                        id="settings-text-size"
                        value={preferences.textSize}
                        onChange={(event) => {
                          if (isTextSizePreference(event.target.value)) updatePreference('textSize', event.target.value)
                        }}
                      >
                        <option value="standard">Standard</option>
                        <option value="large">Large</option>
                      </select>
                      <Icon name="chevron" size={16} />
                    </div>
                  </div>

                  <p className="settings-message" role="status">
                    {preferenceState.message || 'Changes are saved automatically in this browser.'}
                  </p>
                </div>
              </section>
            </>
          )}

          <footer className="footer-note"><Icon name="sparkle" size={15} />Made for your progress, one practice at a time.</footer>
        </div>
      </main>
    </div>
  )
}

function AuthPage({
  page,
  onNavigate,
  onAuthenticated,
}: {
  page: AuthPageName
  onNavigate: (page: AuthPageName | null) => void
  onAuthenticated: (account: AccountProfile) => void
}) {
  const isSignup = page === 'signup'
  const [showPassword, setShowPassword] = useState(false)
  const [formMessage, setFormMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)

    if (isSignup && formData.get('password') !== formData.get('confirmPassword')) {
      setFormMessage('Those passwords do not match. Please check and try again.')
      return
    }

    setFormMessage('')
    setIsSubmitting(true)
    let authenticatedAccount: AccountProfile | null = null
    try {
      if (isSignup) {
        const registration = await registerAccount(
          String(formData.get('name') ?? ''),
          String(formData.get('email') ?? ''),
          String(formData.get('password') ?? ''),
        )
        if (registration.requiresEmailConfirmation) {
          setFormMessage('Account created. Check your email to confirm it, then log in.')
        } else {
          authenticatedAccount = registration.account
        }
      } else {
        authenticatedAccount = await authenticateAccount(
          String(formData.get('email') ?? ''),
          String(formData.get('password') ?? ''),
        )
      }
    } catch (error) {
      setFormMessage(error instanceof Error ? error.message : 'Could not complete the Supabase account request.')
    } finally {
      setIsSubmitting(false)
    }

    if (authenticatedAccount) onAuthenticated(authenticatedAccount)
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <a className="brand auth-brand" href="#dashboard" onClick={(event) => { event.preventDefault(); onNavigate(null) }} aria-label="Form Perfect home">
          <span className="brand-mark"><Icon name="activity" size={21} /></span>
          <span className="brand-name">form<span>perfect</span><small>AI COACHING</small></span>
        </a>
        <div className="auth-story-content">
          <p className="eyebrow">YOUR PERSONAL SPORTS COACH</p>
          <h1>Better form.<br />Stronger you.</h1>
          <p className="auth-story-copy">Build confidence in every movement with a coach that helps you practice at your pace.</p>
          <div className="auth-benefits">
            <span><Icon name="check" size={16} /> Practice on your schedule</span>
            <span><Icon name="check" size={16} /> Get guidance made for your goals</span>
            <span><Icon name="check" size={16} /> Track your progress over time</span>
          </div>
        </div>
        <p className="auth-story-footer">Start where you are. Improve one rep at a time.</p>
      </section>

      <section className="auth-main">
        <a className="auth-back-link" href="#dashboard" onClick={(event) => { event.preventDefault(); onNavigate(null) }}><Icon name="chevron" size={15} />Back to dashboard</a>
        <div className="auth-card">
          <a className="brand auth-mobile-brand" href="#dashboard" onClick={(event) => { event.preventDefault(); onNavigate(null) }} aria-label="Form Perfect home">
            <span className="brand-mark"><Icon name="activity" size={21} /></span>
            <span className="brand-name">form<span>perfect</span><small>AI COACHING</small></span>
          </a>
          <p className="eyebrow">{isSignup ? 'YOUR NEXT CHAPTER STARTS HERE' : 'WELCOME BACK'}</p>
          <h2>{isSignup ? 'Create your account' : 'Log in to your account'}</h2>
          <p className="auth-intro">
            {isSignup
              ? 'Create an account to make your practice personal.'
              : 'Enter your details to continue your training journey.'}
          </p>

          <form className="auth-form" onSubmit={handleSubmit}>
            {isSignup && (
              <div className="auth-field">
                <label htmlFor="signup-name">Your name</label>
                <input id="signup-name" name="name" type="text" autoComplete="name" placeholder="How should we address you?" required />
              </div>
            )}
            <div className="auth-field">
              <label htmlFor={`${page}-email`}>Email address</label>
              <input id={`${page}-email`} name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
            </div>
            <div className="auth-field">
              <label htmlFor={`${page}-password`}>Password</label>
              <div className="password-input-wrap">
                <input
                  id={`${page}-password`}
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  placeholder="At least 8 characters"
                  minLength={8}
                  required
                />
                <button
                  className="password-toggle"
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <Icon name={showPassword ? 'eyeOff' : 'eye'} size={17} />
                </button>
              </div>
            </div>
            {isSignup && (
              <div className="auth-field">
                <label htmlFor="signup-confirm-password">Confirm password</label>
                <input
                  id="signup-confirm-password"
                  name="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Enter your password again"
                  minLength={8}
                  required
                />
              </div>
            )}
            <button className="auth-submit" type="submit" disabled={isSubmitting}>
              {isSubmitting ? (isSignup ? 'Creating account…' : 'Logging in…') : isSignup ? 'Create account' : 'Log in'}
              {!isSubmitting && <Icon name="arrow" size={16} />}
            </button>
            {formMessage && <p className="auth-message" role="status">{formMessage}</p>}
          </form>

          <p className="auth-switch">
            {isSignup ? 'Already have an account?' : 'New to Form Perfect?'}
            {' '}
            <a
              href={isSignup ? '#login' : '#signup'}
              onClick={(event) => {
                event.preventDefault()
                onNavigate(isSignup ? 'login' : 'signup')
              }}
            >
              {isSignup ? 'Log in' : 'Create an account'}
            </a>
          </p>
          <p className="auth-demo-note">Supabase Auth handles passwords. Raw passwords are never saved in the app’s database tables.</p>
        </div>
        <p className="auth-copyright">© Form Perfect AI · Practice with purpose</p>
      </section>
    </main>
  )
}

export default App

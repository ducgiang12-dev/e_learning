import { useEffect, useState, useRef } from 'react';
import api from '../../lib/api';
import { getImageUrl } from '../../env';

// YouTube IFrame API types
declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

interface Lesson {
  lesson_id: string;
  course_id: string;
  title: string;
  description?: string;
  video_url: string;
  video_provider: 'youtube' | 'local';
  video_duration: number;
  thumbnail_url?: string;
  order_index: number;
  is_preview: boolean;
  is_active: boolean;
}

interface Course {
  course_id: string;
  course_name: string;
}

interface LessonProgress {
  watchProgress: number;
  isCompleted: boolean;
}

export default function LessonPlayer() {
  const getIds = (): { courseId: string | null; lessonId: string | null } => {
    if (typeof window === 'undefined') return { courseId: null, lessonId: null };
    const path = window.location.pathname;
    const match = path.match(/\/courses\/([^/]+)\/lessons\/([^/]+)/);
    return match ? { courseId: match[1], lessonId: match[2] } : { courseId: null, lessonId: null };
  };

  const [courseId, setCourseId] = useState<string | null>(null);
  const [lessonId, setLessonId] = useState<string | null>(null);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lessonProgress, setLessonProgress] = useState<LessonProgress | null>(null);
  const [youtubeApiReady, setYoutubeApiReady] = useState(false);
  const [youtubePlayerReady, setYoutubePlayerReady] = useState(false);
  const lastSavedProgress = useRef<number>(0);
  const youtubePlayerRef = useRef<any>(null);
  const youtubePlayerContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ids = getIds();
    if (ids.courseId && ids.lessonId) {
      setCourseId(ids.courseId);
      setLessonId(ids.lessonId);
    }
  }, []);

  useEffect(() => {
    if (courseId && lessonId) {
      fetchLesson();
      fetchCourse();
      loadLessonProgress();
    }
  }, [courseId, lessonId]);

  // Load YouTube IFrame API script
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Check if script already loaded
    if (window.YT && window.YT.Player) {
      setYoutubeApiReady(true);
      return;
    }

    // Check if script tag already exists
    const existingScript = document.querySelector('script[src*="youtube.com/iframe_api"]');
    if (existingScript) {
      // Wait for API to be ready
      const checkYT = setInterval(() => {
        if (window.YT && window.YT.Player) {
          setYoutubeApiReady(true);
          clearInterval(checkYT);
        }
      }, 100);
      return () => clearInterval(checkYT);
    }

    // Load YouTube IFrame API
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    const firstScriptTag = document.getElementsByTagName('script')[0];
    firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);

    // Set callback
    window.onYouTubeIframeAPIReady = () => {
      setYoutubeApiReady(true);
    };
  }, []);

  const extractYouTubeVideoId = (url: string): string | null => {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
      /^([a-zA-Z0-9_-]{11})$/,
    ];
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match && match[1]) return match[1];
    }
    return null;
  };

  const getYouTubeEmbedUrl = (videoUrl: string): string => {
    const videoId = extractYouTubeVideoId(videoUrl);
    return videoId ? `https://www.youtube.com/embed/${videoId}?enablejsapi=1` : videoUrl;
  };

  // Initialize YouTube Player when API is ready
  useEffect(() => {
    if (
      !lesson ||
      lesson.video_provider !== 'youtube' ||
      !youtubeApiReady ||
      !youtubePlayerContainerRef.current
    ) {
      return;
    }

    // If player already exists, don't reinitialize
    if (youtubePlayerRef.current) {
      return;
    }

    const videoId = extractYouTubeVideoId(lesson.video_url);
    if (!videoId) return;

    // Initialize new player
    try {
      youtubePlayerRef.current = new window.YT.Player(youtubePlayerContainerRef.current, {
        videoId: videoId,
        playerVars: {
          autoplay: 0,
          controls: 1,
          rel: 0,
          modestbranding: 1,
          enablejsapi: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (event: any) => {
            console.log('YouTube player ready');
            setYoutubePlayerReady(true);
          },
          onStateChange: (event: any) => {
            // YT.PlayerState.ENDED = 0
            if (event.data === 0) {
              // Video ended
              updateProgressOnServer(100);
              setLessonProgress({ watchProgress: 100, isCompleted: true });
            }
          },
          onError: (event: any) => {
            console.error('YouTube player error:', event.data);
            setYoutubePlayerReady(false);
          },
        },
      });
    } catch (e) {
      console.error('Error initializing YouTube player:', e);
    }

    return () => {
      if (youtubePlayerRef.current) {
        try {
          youtubePlayerRef.current.destroy();
        } catch (e) {
          console.error('Error destroying YouTube player:', e);
        }
        youtubePlayerRef.current = null;
        setYoutubePlayerReady(false);
      }
    };
  }, [lesson, youtubeApiReady]);

  // Track YouTube video progress
  useEffect(() => {
    if (!lesson || lesson.video_provider !== 'youtube' || !youtubePlayerReady || !youtubePlayerRef.current) {
      return;
    }

    const intervalId = setInterval(() => {
      try {
        const player = youtubePlayerRef.current;
        if (!player || typeof player.getCurrentTime !== 'function' || typeof player.getDuration !== 'function') {
          return;
        }

        const currentTime = player.getCurrentTime();
        const duration = player.getDuration();

        if (!duration || duration === 0 || isNaN(currentTime) || isNaN(duration)) {
          return;
        }

        const progress = Math.round((currentTime / duration) * 100);

        // Always update UI progress (smooth tracking)
        setLessonProgress((prev) => ({
          watchProgress: progress,
          isCompleted: progress >= 90 || (prev?.isCompleted ?? false),
        }));

        // Save to server every 10% change or when >= 90% (to reduce API calls)
        if (Math.abs(progress - lastSavedProgress.current) >= 10 || progress >= 90) {
          updateProgressOnServer(progress);
          lastSavedProgress.current = progress;
        }
      } catch (error) {
        console.error('Error tracking YouTube progress:', error);
      }
    }, 1000); // Check every 1 second for smoother tracking

    return () => {
      clearInterval(intervalId);
    };
  }, [lesson, youtubePlayerReady]);

  // Track local video progress
  useEffect(() => {
    if (lesson?.video_provider === 'local' && courseId && lessonId) {
      const videoElement = document.getElementById('local-video-player') as HTMLVideoElement;
      if (videoElement) {
        const handleTimeUpdate = () => {
          const progress = Math.round((videoElement.currentTime / videoElement.duration) * 100);
          setLessonProgress((prev) => ({
            watchProgress: progress,
            isCompleted: progress >= 90 || (prev?.isCompleted ?? false),
          }));

          if (Math.abs(progress - lastSavedProgress.current) >= 10 || progress >= 90) {
            updateProgressOnServer(progress);
            lastSavedProgress.current = progress;
          }
        };

        const handleEnded = () => {
          updateProgressOnServer(100);
          setLessonProgress({ watchProgress: 100, isCompleted: true });
        };

        videoElement.addEventListener('timeupdate', handleTimeUpdate);
        videoElement.addEventListener('ended', handleEnded);

        return () => {
          videoElement.removeEventListener('timeupdate', handleTimeUpdate);
          videoElement.removeEventListener('ended', handleEnded);
        };
      }
    }
  }, [lesson, courseId, lessonId]);

  const updateProgressOnServer = async (progress: number) => {
    if (!courseId || !lessonId) return;

    try {
      await api.post(`/courses/${courseId}/lessons/${lessonId}/progress`, {
        watchProgress: progress,
      });
    } catch (error) {
      console.error('Failed to update progress:', error);
    }
  };

  const loadLessonProgress = async () => {
    if (!courseId || !lessonId) return;

    console.log('[LessonPlayer] loadLessonProgress called - courseId:', courseId, 'lessonId:', lessonId);
    try {
      const response = await api.get(`/courses/${courseId}/lessons/${lessonId}/progress`);
      console.log('[LessonPlayer] Raw API response:', response.data);
      const data = response.data.data;
      console.log('[LessonPlayer] Progress data from API:', data);
      const progress = data?.watch_progress || data?.watchProgress || 0;
      const isCompleted = data?.is_completed || data?.isCompleted || false;
      console.log('[LessonPlayer] Parsed - progress:', progress, 'isCompleted:', isCompleted);
      setLessonProgress({
        watchProgress: progress,
        isCompleted: isCompleted,
      });
      lastSavedProgress.current = progress;
    } catch (error: any) {
      console.error('[LessonPlayer] Error loading progress:', error.response?.data || error.message);
      // Initialize progress as 0 if not found
      setLessonProgress({
        watchProgress: 0,
        isCompleted: false,
      });
    }
  };

  const fetchLesson = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await api.get<{ success: boolean; data: Lesson }>(`/courses/${courseId}/lessons/${lessonId}`);
      setLesson(response.data.data || response.data);
    } catch (err: any) {
      const errorMsg = err.response?.data?.error?.message || err.response?.data?.message || 'Không thể tải bài học';
      setError(errorMsg);
      console.error('Failed to fetch lesson:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCourse = async () => {
    try {
      const response = await api.get<{ success: boolean; data: Course }>(`/courses/${courseId}`);
      setCourse(response.data.data || response.data);
    } catch (err: any) {
      console.error('Failed to fetch course:', err);
    }
  };

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
        {error}
      </div>
    );
  }

  if (!lesson) {
    return (
      <div className="text-center py-12 text-gray-500">
        Không tìm thấy bài học
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* Back Button */}
      <a
        href={`/courses/${courseId}`}
        className="inline-flex items-center text-primary-600 hover:text-primary-700 mb-4"
      >
        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Quay lại khóa học
      </a>

      {/* Lesson Header */}
      <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
        <div className="mb-4">
          {course && (
            <a href={`/courses/${courseId}`} className="text-primary-600 hover:text-primary-700 text-sm mb-2 inline-block">
              {course.course_name}
            </a>
          )}
          <h1 className="text-3xl font-bold text-gray-900">{lesson.title}</h1>
        </div>
        {lesson.description && (
          <p className="text-gray-600 text-lg mb-4">{lesson.description}</p>
        )}
        <div className="flex items-center gap-4 text-sm text-gray-500">
          <span>Thời lượng: {formatDuration(lesson.video_duration)}</span>
          {lesson.is_preview && (
            <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">Xem Trước</span>
          )}
          {lessonProgress?.isCompleted && (
            <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs flex items-center">
              <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              Đã hoàn thành
            </span>
          )}
        </div>
      </div>

      {/* Video Player */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden mb-6">
        {lesson.video_provider === 'youtube' && (
          <div className="aspect-video relative bg-black">
            {/* Fallback iframe embed - show while API is loading */}
            {!youtubeApiReady && (
              <iframe
                src={getYouTubeEmbedUrl(lesson.video_url)}
                className="w-full h-full absolute inset-0 z-10"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            )}
            {/* YouTube Player API container - always mounted, player will be initialized when API is ready */}
            <div
              ref={youtubePlayerContainerRef}
              className={`w-full h-full ${!youtubeApiReady ? 'hidden' : ''}`}
            ></div>
          </div>
        )}
        {lesson.video_provider === 'local' && (
          <div className="aspect-video">
            <video
              id="local-video-player"
              src={lesson.video_url}
              controls
              className="w-full h-full"
            >
              Your browser does not support the video tag.
            </video>
          </div>
        )}
      </div>

      {/* Progress Indicator - Always show */}
      <div className="bg-white rounded-xl shadow-lg p-4 mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700">Tiến trình học tập</span>
          <span className="text-sm font-semibold text-primary-600">
            {lessonProgress?.watchProgress || 0}%
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-gradient-primary h-2 rounded-full transition-all duration-300"
            style={{ width: `${lessonProgress?.watchProgress || 0}%` }}
          ></div>
        </div>
        {lessonProgress && lessonProgress.watchProgress >= 90 && (
          <p className="text-xs text-green-600 mt-2 flex items-center">
            <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            Đã hoàn thành bài học
          </p>
        )}
      </div>
    </div>
  );
}

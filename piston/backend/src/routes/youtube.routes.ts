import { Router, Request, Response } from 'express';
import ytdl from '@distube/ytdl-core';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();

/**
 * Extract YouTube video ID from various URL formats
 */
function extractYouTubeVideoId(url: string): string | null {
  if (!url) return null;

  // Handle different YouTube URL formats:
  // https://www.youtube.com/watch?v=VIDEO_ID
  // https://youtube.com/watch?v=VIDEO_ID
  // https://www.youtube.com/embed/VIDEO_ID
  // https://youtu.be/VIDEO_ID
  // VIDEO_ID (if it's just the ID)
  
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }

  return null;
}

/**
 * Normalize YouTube URL to full URL format
 */
function normalizeYouTubeUrl(url: string): string {
  const videoId = extractYouTubeVideoId(url);
  if (videoId && !url.includes('youtube.com') && !url.includes('youtu.be')) {
    // If it's just an ID, convert to full URL
    return `https://www.youtube.com/watch?v=${videoId}`;
  }
  return url;
}

/**
 * GET /api/youtube/video-info?url=YOUTUBE_URL
 * Get video information including duration from YouTube using ytdl-core (no API key needed!)
 */
router.get('/video-info', authenticate, requireAdmin, async (req: Request, res: Response) => {
  try {
    const { url } = req.query;

    if (!url || typeof url !== 'string') {
      return res.status(400).json({
        success: false,
        error: {
          message: 'URL is required',
        },
      });
    }

    // Validate that it's a YouTube URL or ID
    const videoId = extractYouTubeVideoId(url);
    if (!videoId) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'Invalid YouTube URL or Video ID',
        },
      });
    }

    // Normalize URL to full format for ytdl-core
    const normalizedUrl = normalizeYouTubeUrl(url);

    // Get video info using ytdl-core (no API key needed!)
    const info = await ytdl.getInfo(normalizedUrl);

    // Get the best quality thumbnail
    const thumbnails = info.videoDetails.thumbnails || [];
    const thumbnail = thumbnails.length > 0 
      ? thumbnails[thumbnails.length - 1].url 
      : null;

    return res.json({
      success: true,
      data: {
        videoId: info.videoDetails.videoId,
        title: info.videoDetails.title,
        duration: parseInt(info.videoDetails.lengthSeconds, 10), // in seconds
        thumbnail: thumbnail || info.videoDetails.thumbnails?.[0]?.url,
      },
    });
  } catch (error: any) {
    console.error('YouTube ytdl-core error:', error);
    
    // Handle specific error cases
    if (error.message?.includes('Video unavailable')) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Video not found or unavailable',
        },
      });
    }

    return res.status(500).json({
      success: false,
      error: {
        message: error.message || 'Failed to fetch video information',
      },
    });
  }
});

export default router;

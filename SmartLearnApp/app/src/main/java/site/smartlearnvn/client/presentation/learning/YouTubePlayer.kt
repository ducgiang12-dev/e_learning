package site.smartlearnvn.client.presentation.learning

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.AndroidView
import com.pierfrancescosoffritti.androidyoutubeplayer.core.player.YouTubePlayer
import com.pierfrancescosoffritti.androidyoutubeplayer.core.player.listeners.AbstractYouTubePlayerListener
import com.pierfrancescosoffritti.androidyoutubeplayer.core.player.views.YouTubePlayerView

import com.pierfrancescosoffritti.androidyoutubeplayer.core.player.options.IFramePlayerOptions

@Composable
fun YouTubePlayerContainer(
    videoId: String,
    onProgress: (Float, Float) -> Unit
) {
    AndroidView(
        factory = { context ->
            YouTubePlayerView(context).apply {
                enableAutomaticInitialization = false // Disable auto init to use custom options
                
                var videoDuration = 0f
                
                val listener = object : AbstractYouTubePlayerListener() {
                    override fun onReady(youTubePlayer: YouTubePlayer) {
                        youTubePlayer.loadVideo(videoId, 0f)
                    }

                    override fun onVideoDuration(youTubePlayer: YouTubePlayer, duration: Float) {
                        videoDuration = duration
                    }

                    override fun onCurrentSecond(youTubePlayer: YouTubePlayer, second: Float) {
                        if (videoDuration > 0) {
                            onProgress(second, videoDuration)
                        }
                    }
                }
                
                val options = IFramePlayerOptions.Builder()
                    .controls(1)
                    .rel(0)
                    .origin("https://smartlearnvn.site") // Set the allowed domain
                    .build()
                
                initialize(listener, options)
            }
        },
        modifier = Modifier
            .fillMaxWidth()
            .aspectRatio(16f / 9f)
    )
}

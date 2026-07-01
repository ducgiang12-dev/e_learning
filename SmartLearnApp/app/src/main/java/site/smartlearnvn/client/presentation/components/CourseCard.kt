package site.smartlearnvn.client.presentation.components

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.rememberAsyncImagePainter
import site.smartlearnvn.client.domain.model.Course

@Composable
fun CourseCard(
    course: Course,
    onClick: () -> Unit
) {
    Card(
        onClick = onClick,
        modifier = Modifier
            .fillMaxWidth()
            .padding(8.dp),
        shape = RoundedCornerShape(12.dp),
        elevation = CardDefaults.cardElevation(defaultElevation = 4.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
    ) {
        Column {
            // Thumbnail
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(120.dp)
                    .background(Color.Gray) // Placeholder
            ) {
                if (!course.thumbnailUrl.isNullOrEmpty()) {
                    Image(
                        painter = rememberAsyncImagePainter(
                            model = if (course.thumbnailUrl.startsWith("http")) course.thumbnailUrl else "https://smartlearnvn.site${course.thumbnailUrl}"
                        ),
                        contentDescription = course.title,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier.fillMaxSize()
                    )
                }
            }

            // Info
            Column(modifier = Modifier.padding(12.dp)) {
                Text(
                    text = course.title,
                    style = MaterialTheme.typography.titleMedium,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )
                Spacer(modifier = Modifier.height(4.dp))
                
                // Difficulty Badge
                Surface(
                    color = when (course.difficulty.lowercase()) {
                        "basic" -> Color(0xFFE6F4EA) // Light Green
                        "intermediate" -> Color(0xFFE8F0FE) // Light Blue
                        "advanced" -> Color(0xFFFCE8E6) // Light Red
                        else -> Color.LightGray
                    },
                    shape = RoundedCornerShape(4.dp)
                ) {
                    Text(
                        text = course.difficulty.uppercase(),
                        modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp),
                        style = MaterialTheme.typography.labelSmall,
                        color = when (course.difficulty.lowercase()) {
                            "basic" -> Color(0xFF137333)
                            "intermediate" -> Color(0xFF1967D2)
                            "advanced" -> Color(0xFFC5221F)
                            else -> Color.Black
                        }
                    )
                }

                if (course.isEnrolled) {
                     Spacer(modifier = Modifier.height(8.dp))
                     Text(
                        text = "Enrolled",
                        color = MaterialTheme.colorScheme.primary,
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.Bold
                    )
                }
            }
        }
    }
}

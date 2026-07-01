package site.smartlearnvn.client.presentation.profile

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.ExitToApp
import androidx.compose.material.icons.filled.List
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Person
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.navigation.NavController
import coil.compose.rememberAsyncImagePainter
import site.smartlearnvn.client.data.model.UserProfile
import site.smartlearnvn.client.data.model.UserStatistics
import androidx.navigation.NavGraph.Companion.findStartDestination
import site.smartlearnvn.client.presentation.navigation.Screen

// Premium gradient colors (Bright blue → Cyan)
private val HeaderGradient = Brush.linearGradient(
    colors = listOf(
        Color(0xFF1E88E5), // Bright blue
        Color(0xFF00ACC1), // Cyan
        Color(0xFF00BCD4)  // Teal
    )
)

@Composable
fun ProfileScreen(
    navController: NavController,
    bottomNavController: NavController? = null,
    viewModel: ProfileViewModel = hiltViewModel()
) {
    val state = viewModel.state.value
    val lifecycleOwner = androidx.compose.ui.platform.LocalLifecycleOwner.current

    androidx.compose.runtime.DisposableEffect(lifecycleOwner) {
        val observer = androidx.lifecycle.LifecycleEventObserver { _, event ->
            if (event == androidx.lifecycle.Lifecycle.Event.ON_RESUME) {
                viewModel.loadProfileData()
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose {
            lifecycleOwner.lifecycle.removeObserver(observer)
        }
    }

    val context = androidx.compose.ui.platform.LocalContext.current
    val photoPicker = androidx.activity.compose.rememberLauncherForActivityResult(
        contract = androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia(),
        onResult = { uri ->
            uri?.let { viewModel.uploadAvatar(it, context) }
        }
    )

    Scaffold(
        containerColor = Color(0xFFF8FAFC)
    ) { paddingValues ->
        if (state.isLoading) {
            Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator()
            }
        } else {
            LazyColumn(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(paddingValues),
                contentPadding = PaddingValues(bottom = 100.dp)
            ) {
                // Header Profile Card
                item {
                    ProfileHeader(
                        profile = state.profile,
                        levelDisplay = viewModel.getLevelDisplay(state.profile?.programmingLevel),
                        onAvatarClick = { 
                            photoPicker.launch(
                                androidx.activity.result.PickVisualMediaRequest(
                                    androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia.ImageOnly
                                )
                            )
                        }
                    )
                }

                // Statistics Section Title
                item {
                    Text(
                        text = "📊 Thống kê học tập",
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(16.dp)
                    )
                }

                // Statistics Grid (8 cards, 2 rows x 4 columns)
                item {
                    StatisticsGrid(
                        statistics = state.statistics,
                        viewModel = viewModel
                    )
                }

                // Progress Section Title
                item {
                    Text(
                        text = "📈 Tiến độ tổng quan",
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp)
                    )
                }

                // Progress Bars
                item {
                    ProgressSection(
                        statistics = state.statistics,
                        viewModel = viewModel
                    )
                }

                // Account Management Section
                item {
                    Text(
                        text = "⚙️ Quản lý tài khoản",
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp)
                    )
                }

                item {
                    AccountManagementSection(navController = navController)
                }

                // Quick Actions
                item {
                    QuickActionsSection(
                        navController = navController,
                        bottomNavController = bottomNavController
                    )
                }

                // Logout Button
                item {
                    LogoutButton(navController = navController)
                }
            }
        }
    }
}

@Composable
fun ProfileHeader(
    profile: UserProfile?,
    levelDisplay: String,
    onAvatarClick: () -> Unit
) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .height(200.dp)
            .background(HeaderGradient)
    ) {
        // Decorative circle
        Box(
            modifier = Modifier
                .size(120.dp)
                .offset(x = (-40).dp, y = (-20).dp)
                .background(Color.White.copy(alpha = 0.05f), CircleShape)
        )
        
        Row(
            modifier = Modifier
                .fillMaxSize()
                .padding(24.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            // Avatar
            Box(
                modifier = Modifier
                    .size(80.dp)
                    .clip(CircleShape)
                    .background(Color.White)
                    .clickable { onAvatarClick() },
                contentAlignment = Alignment.Center
            ) {
                if (!profile?.avatarUrl.isNullOrEmpty()) {
                    Image(
                        painter = rememberAsyncImagePainter(
                            model = profile?.avatarUrl,
                            placeholder = null,
                            error = null
                        ),
                        contentDescription = "Avatar",
                        contentScale = ContentScale.Crop,
                        modifier = Modifier.fillMaxSize()
                    )
                } else {
                    Text(
                        text = (profile?.username?.firstOrNull()?.uppercase() ?: "A"),
                        style = MaterialTheme.typography.headlineMedium,
                        fontWeight = FontWeight.Bold,
                        color = Color(0xFF1E3A5F)
                    )
                }
            }

            // Edit icon as a small circle badge at bottom right of avatar
            Surface(
                modifier = Modifier
                    .offset(x = (-25).dp, y = (30).dp)
                    .size(28.dp)
                    .shadow(4.dp, CircleShape)
                    .clickable { onAvatarClick() },
                shape = CircleShape,
                color = Color(0xFF1E88E5),
                border = androidx.compose.foundation.BorderStroke(2.dp, Color.White)
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(
                        imageVector = androidx.compose.material.icons.Icons.Default.Edit,
                        contentDescription = "Change Avatar",
                        tint = Color.White,
                        modifier = Modifier.size(16.dp)
                    )
                }
            }
            
            Spacer(modifier = Modifier.width(20.dp))
            
            Column {
                Text(
                    text = profile?.fullName ?: profile?.username ?: "User",
                    style = MaterialTheme.typography.headlineSmall,
                    fontWeight = FontWeight.Bold,
                    color = Color.White
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = profile?.email ?: "",
                    style = MaterialTheme.typography.bodyMedium,
                    color = Color.White.copy(alpha = 0.8f)
                )
                Spacer(modifier = Modifier.height(8.dp))
                // Level Badge
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = Color(0xFFFFB74D)
                ) {
                    Text(
                        text = levelDisplay,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 4.dp),
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.Bold,
                        color = Color.White
                    )
                }
            }
        }
    }
}

@Composable
fun StatisticsGrid(
    statistics: UserStatistics?,
    viewModel: ProfileViewModel
) {
    val stats = statistics ?: UserStatistics()
    
    Column(
        modifier = Modifier.padding(horizontal = 8.dp)
    ) {
        // Row 1: 4 stats
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            StatCard(
                emoji = "📚",
                value = stats.enrolledCourses.toString(),
                label = "Khóa học\nđăng ký",
                color = Color(0xFFE3F2FD),
                modifier = Modifier.weight(1f)
            )
            StatCard(
                emoji = "🎓",
                value = stats.completedCourses.toString(),
                label = "Khóa học\nhoàn thành",
                color = Color(0xFFE8F5E9),
                modifier = Modifier.weight(1f)
            )
            StatCard(
                emoji = "📖",
                value = "${stats.completedLessons}/${stats.totalLessonsInEnrolled}",
                label = "Bài học\nhoàn thành",
                color = Color(0xFFFFF3E0),
                modifier = Modifier.weight(1f)
            )
            StatCard(
                emoji = "⏱️",
                value = viewModel.formatLearningTime(stats.totalLearningTimeMinutes),
                label = "Thời gian\nhọc",
                color = Color(0xFFFCE4EC),
                modifier = Modifier.weight(1f)
            )
        }
        
        Spacer(modifier = Modifier.height(8.dp))
        
        // Row 2: 4 stats
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            StatCard(
                emoji = "✏️",
                value = stats.totalExercisesAttempted.toString(),
                label = "Bài tập\nđã làm",
                color = Color(0xFFE1F5FE),
                modifier = Modifier.weight(1f)
            )
            StatCard(
                emoji = "✅",
                value = stats.passedExercises.toString(),
                label = "Bài tập\nđạt",
                color = Color(0xFFE8F5E9),
                modifier = Modifier.weight(1f)
            )
            StatCard(
                emoji = "🎯",
                value = String.format("%.1f", stats.averageScore),
                label = "Điểm\ntrung bình",
                color = Color(0xFFF3E5F5),
                modifier = Modifier.weight(1f)
            )
            StatCard(
                emoji = "📈",
                value = if (stats.totalExercisesAttempted > 0) 
                    "${(stats.passedExercises * 100 / stats.totalExercisesAttempted)}%" 
                    else "0%",
                label = "Tỷ lệ\nđạt",
                color = Color(0xFFE0F7FA),
                modifier = Modifier.weight(1f)
            )
        }
    }
}

@Composable
fun StatCard(
    emoji: String,
    value: String,
    label: String,
    color: Color,
    modifier: Modifier = Modifier
) {
    Card(
        modifier = modifier
            .height(110.dp)
            .shadow(4.dp, RoundedCornerShape(12.dp)),
        shape = RoundedCornerShape(12.dp),
        colors = CardDefaults.cardColors(containerColor = color)
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(8.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            Text(emoji, fontSize = 20.sp)
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = value,
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold,
                textAlign = TextAlign.Center
            )
            Text(
                text = label,
                style = MaterialTheme.typography.labelSmall,
                textAlign = TextAlign.Center,
                color = Color.Gray,
                lineHeight = 14.sp
            )
        }
    }
}

@Composable
fun ProgressSection(
    statistics: UserStatistics?,
    viewModel: ProfileViewModel
) {
    val stats = statistics ?: UserStatistics()
    
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp, vertical = 8.dp),
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White)
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            // Course Progress
            ProgressBar(
                label = "Hoàn thành khóa học",
                current = stats.completedCourses,
                total = stats.enrolledCourses,
                color = Color(0xFF4CAF50),
                percentage = viewModel.calculatePercentage(stats.completedCourses, stats.enrolledCourses)
            )
            
            Spacer(modifier = Modifier.height(16.dp))
            
            // Lesson Progress
            ProgressBar(
                label = "Hoàn thành bài học",
                current = stats.completedLessons,
                total = stats.totalLessonsInEnrolled,
                color = Color(0xFF2196F3),
                percentage = viewModel.calculatePercentage(stats.completedLessons, stats.totalLessonsInEnrolled)
            )
            
            Spacer(modifier = Modifier.height(16.dp))
            
            // Exercise Progress
            ProgressBar(
                label = "Bài tập đạt",
                current = stats.passedExercises,
                total = stats.totalExercisesAttempted,
                color = Color(0xFFFF9800),
                percentage = viewModel.calculatePercentage(stats.passedExercises, stats.totalExercisesAttempted)
            )
        }
    }
}

@Composable
fun ProgressBar(
    label: String,
    current: Int,
    total: Int,
    color: Color,
    percentage: Float
) {
    Column {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(
                text = label,
                style = MaterialTheme.typography.bodyMedium,
                fontWeight = FontWeight.Medium
            )
            Text(
                text = "$current/$total (${(percentage * 100).toInt()}%)",
                style = MaterialTheme.typography.bodySmall,
                color = Color.Gray
            )
        }
        Spacer(modifier = Modifier.height(8.dp))
        LinearProgressIndicator(
            progress = { percentage.coerceIn(0f, 1f) },
            modifier = Modifier
                .fillMaxWidth()
                .height(10.dp)
                .clip(RoundedCornerShape(5.dp)),
            color = color,
            trackColor = color.copy(alpha = 0.2f)
        )
    }
}

@Composable
fun AccountManagementSection(navController: NavController) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        // Edit Profile Button
        OutlinedButton(
            onClick = { navController.navigate(Screen.EditProfile.route) },
            modifier = Modifier.fillMaxWidth().height(50.dp),
            shape = RoundedCornerShape(12.dp),
            border = ButtonDefaults.outlinedButtonBorder
        ) {
            Icon(
                Icons.Default.Edit,
                contentDescription = null,
                tint = Color(0xFF1E88E5)
            )
            Spacer(modifier = Modifier.width(12.dp))
            Text(
                "Chỉnh sửa thông tin cá nhân",
                color = Color(0xFF1E88E5),
                fontWeight = FontWeight.Medium
            )
        }

        // Change Password Button
        OutlinedButton(
            onClick = { navController.navigate(Screen.ChangePassword.route) },
            modifier = Modifier.fillMaxWidth().height(50.dp),
            shape = RoundedCornerShape(12.dp),
            border = ButtonDefaults.outlinedButtonBorder
        ) {
            Icon(
                Icons.Default.Lock,
                contentDescription = null,
                tint = Color(0xFFFF9800)
            )
            Spacer(modifier = Modifier.width(12.dp))
            Text(
                "Đổi mật khẩu",
                color = Color(0xFFFF9800),
                fontWeight = FontWeight.Medium
            )
        }

        OutlinedButton(
            onClick = { navController.navigate(Screen.ChatHistory.route) },
            modifier = Modifier.fillMaxWidth().height(50.dp),
            shape = RoundedCornerShape(12.dp),
            border = ButtonDefaults.outlinedButtonBorder
        ) {
            Icon(
                Icons.Default.List,
                contentDescription = null,
                tint = Color(0xFF7C4DFF)
            )
            Spacer(modifier = Modifier.width(12.dp))
            Text(
                "Lịch sử hội thoại AI",
                color = Color(0xFF7C4DFF),
                fontWeight = FontWeight.Medium
            )
        }

        OutlinedButton(
            onClick = { navController.navigate(Screen.SubmissionHistory.route) },
            modifier = Modifier.fillMaxWidth().height(50.dp),
            shape = RoundedCornerShape(12.dp),
            border = ButtonDefaults.outlinedButtonBorder
        ) {
            Icon(
                androidx.compose.material.icons.Icons.Default.List,
                contentDescription = null,
                tint = Color(0xFF4CAF50)
            )
            Spacer(modifier = Modifier.width(12.dp))
            Text(
                "Lịch sử nộp bài",
                color = Color(0xFF4CAF50),
                fontWeight = FontWeight.Medium
            )
        }
    }
}

@Composable
fun QuickActionsSection(
    navController: NavController,
    bottomNavController: NavController? = null
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(16.dp),
        horizontalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Button(
            onClick = { 
                if (bottomNavController != null) {
                    bottomNavController.navigate(Screen.Courses.route) {
                        popUpTo(bottomNavController.graph.findStartDestination().id) {
                            saveState = true
                        }
                        launchSingleTop = true
                        restoreState = true
                    }
                } else {
                    navController.navigate(Screen.Courses.route)
                }
            },

            modifier = Modifier
                .weight(1f)
                .heightIn(min = 50.dp),
            shape = RoundedCornerShape(12.dp),
            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF2196F3))
        ) {
            Text(
                "📚 Khám phá khóa học",
                fontWeight = FontWeight.Bold,
                textAlign = TextAlign.Center
            )
        }
        
        Button(
            onClick = { 
                if (bottomNavController != null) {
                    bottomNavController.navigate(Screen.Exercises.route) {
                        popUpTo(bottomNavController.graph.findStartDestination().id) {
                            saveState = true
                        }
                        launchSingleTop = true
                        restoreState = true
                    }
                } else {
                    navController.navigate(Screen.Exercises.route)
                }
            },
            modifier = Modifier
                .weight(1f)
                .heightIn(min = 50.dp),
            shape = RoundedCornerShape(12.dp),
            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF4CAF50))
        ) {
            Text(
                "✏️ Làm bài tập",
                fontWeight = FontWeight.Bold,
                textAlign = TextAlign.Center
            )
        }
    }
}

@Composable
fun LogoutButton(navController: NavController) {
    Button(
        onClick = {
            navController.navigate(Screen.Login.route) {
                popUpTo(Screen.Main.route) { inclusive = true }
            }
        },
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp)
            .height(50.dp),
        shape = RoundedCornerShape(12.dp),
        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFFFEBEE))
    ) {
        Icon(
            Icons.Default.ExitToApp,
            contentDescription = null,
            tint = Color(0xFFE53935)
        )
        Spacer(modifier = Modifier.width(8.dp))
        Text(
            "Đăng xuất",
            color = Color(0xFFE53935),
            fontWeight = FontWeight.Bold
        )
    }
}

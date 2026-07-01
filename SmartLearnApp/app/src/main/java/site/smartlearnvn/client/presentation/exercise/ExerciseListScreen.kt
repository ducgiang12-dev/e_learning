package site.smartlearnvn.client.presentation.exercise

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.navigation.NavController
import site.smartlearnvn.client.data.model.ExerciseDto
import site.smartlearnvn.client.presentation.navigation.Screen

// Premium gradient colors
private val HeaderGradient = Brush.linearGradient(
    colors = listOf(
        Color(0xFF7C4DFF),
        Color(0xFF536DFE),
        Color(0xFF448AFF)
    )
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ExerciseListScreen(
    navController: NavController,
    viewModel: ExerciseListViewModel = hiltViewModel()
) {
    val state = viewModel.state.value
    val lifecycleOwner = androidx.compose.ui.platform.LocalLifecycleOwner.current

    androidx.compose.runtime.DisposableEffect(lifecycleOwner) {
        val observer = androidx.lifecycle.LifecycleEventObserver { _, event ->
            if (event == androidx.lifecycle.Lifecycle.Event.ON_RESUME) {
                viewModel.loadExercises()
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose {
            lifecycleOwner.lifecycle.removeObserver(observer)
        }
    }

    Scaffold(
        containerColor = Color(0xFFF8FAFC)
    ) { paddingValues ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues),
            contentPadding = PaddingValues(bottom = 100.dp)
        ) {
            // Header Section
            item {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(180.dp)
                        .background(HeaderGradient)
                ) {
                    // Decorative circles
                    Box(
                        modifier = Modifier
                            .size(120.dp)
                            .offset(x = (-40).dp, y = (-20).dp)
                            .background(Color.White.copy(alpha = 0.05f), CircleShape)
                    )
                    Box(
                        modifier = Modifier
                            .size(80.dp)
                            .offset(x = 300.dp, y = 120.dp)
                            .background(Color.White.copy(alpha = 0.08f), CircleShape)
                    )

                    Column(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(24.dp),
                        verticalArrangement = Arrangement.Center
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                text = "✏️",
                                fontSize = 32.sp
                            )
                            Spacer(modifier = Modifier.width(12.dp))
                            Column {
                                Text(
                                    text = "Bài Tập Lập Trình",
                                    style = MaterialTheme.typography.headlineMedium,
                                    fontWeight = FontWeight.Bold,
                                    color = Color.White
                                )
                                Spacer(modifier = Modifier.height(4.dp))
                                Text(
                                    text = "Rèn luyện kỹ năng coding mỗi ngày",
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = Color.White.copy(alpha = 0.85f)
                                )
                            }
                        }
                    }
                }
            }

            // Filters Section
            item {
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp)
                        .offset(y = (-24).dp)
                        .shadow(8.dp, RoundedCornerShape(16.dp)),
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(containerColor = Color.White)
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Text(
                            text = "🔍 Bộ lọc",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold
                        )
                        Spacer(modifier = Modifier.height(12.dp))
                        
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            // Course Filter
                            val courseOptions = listOf("Tất cả") + state.courses.map { it.title }
                            val selectedCourseTitle = state.courses.find { it.courseId == state.selectedCourse }?.title ?: "Tất cả"

                            PremiumFilterDropdown(
                                modifier = Modifier.weight(1f),
                                label = "Khóa học",
                                options = courseOptions,
                                selectedOption = selectedCourseTitle,
                                onOptionSelected = { selectedTitle ->
                                    val courseId = state.courses.find { it.title == selectedTitle }?.courseId
                                    viewModel.onCourseFilterChanged(courseId)
                                }
                            )
                            
                            // Difficulty Filter
                            PremiumFilterDropdown(
                                modifier = Modifier.weight(1f),
                                label = "Độ khó",
                                options = listOf("Tất cả", "🌱 Dễ", "🌿 Trung bình", "🔥 Khó"),
                                selectedOption = when(state.selectedDifficulty) {
                                    "Easy" -> "🌱 Dễ"
                                    "Medium" -> "🌿 Trung bình"
                                    "Hard" -> "🔥 Khó"
                                    else -> "Tất cả"
                                },
                                onOptionSelected = {
                                    val diff = when(it) {
                                        "🌱 Dễ" -> "Easy"
                                        "🌿 Trung bình" -> "Medium"
                                        "🔥 Khó" -> "Hard"
                                        else -> null
                                    }
                                    viewModel.onDifficultyFilterChanged(diff)
                                }
                            )
                        }
                    }
                }
            }

            // Results Stats
            item {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "📋 ${state.exercises.size} bài tập",
                        style = MaterialTheme.typography.bodyMedium,
                        color = Color.Gray
                    )
                }
                Spacer(modifier = Modifier.height(8.dp))
            }

            // Loading State
            if (state.isLoading) {
                item {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(200.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        CircularProgressIndicator(color = Color(0xFF7C4DFF))
                    }
                }
            } else if (state.error != null) {
                item {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(200.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(text = state.error, color = MaterialTheme.colorScheme.error)
                    }
                }
            } else if (state.exercises.isEmpty()) {
                item {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(200.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text("📭", fontSize = 48.sp)
                            Spacer(modifier = Modifier.height(8.dp))
                            Text(
                                text = "Chưa có bài tập nào",
                                style = MaterialTheme.typography.bodyLarge,
                                color = Color.Gray
                            )
                        }
                    }
                }
            } else {
                items(state.exercises) { exercise ->
                    PremiumExerciseCard(
                        exercise = exercise,
                        onClick = {
                            navController.navigate(Screen.CodeEditor.createRoute(exercise.exerciseId))
                        }
                    )
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PremiumFilterDropdown(
    modifier: Modifier = Modifier,
    label: String,
    options: List<String>,
    selectedOption: String,
    onOptionSelected: (String) -> Unit
) {
    var expanded by remember { mutableStateOf(false) }

    ExposedDropdownMenuBox(
        expanded = expanded,
        onExpandedChange = { expanded = !expanded },
        modifier = modifier
    ) {
        OutlinedTextField(
            value = selectedOption,
            onValueChange = {},
            readOnly = true,
            modifier = Modifier
                .menuAnchor()
                .fillMaxWidth(),
            label = { Text(label, fontSize = 12.sp) },
            trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = expanded) },
            shape = RoundedCornerShape(12.dp),
            colors = OutlinedTextFieldDefaults.colors(
                focusedBorderColor = Color(0xFF7C4DFF),
                unfocusedBorderColor = Color.LightGray
            ),
            textStyle = MaterialTheme.typography.bodySmall
        )

        ExposedDropdownMenu(
            expanded = expanded,
            onDismissRequest = { expanded = false }
        ) {
            options.forEach { option ->
                DropdownMenuItem(
                    text = { Text(option) },
                    onClick = {
                        onOptionSelected(option)
                        expanded = false
                    },
                    leadingIcon = if (selectedOption == option) {
                        {
                            Icon(
                                Icons.Default.Check,
                                contentDescription = null,
                                tint = Color(0xFF7C4DFF),
                                modifier = Modifier.size(16.dp)
                            )
                        }
                    } else null
                )
            }
        }
    }
}

@Composable
fun PremiumExerciseCard(exercise: ExerciseDto, onClick: () -> Unit) {
    // Debug logging - remove in production
    android.util.Log.d("ExerciseCard", "Exercise: ${exercise.title}")
    android.util.Log.d("ExerciseCard", "Difficulty raw: ${exercise.difficulty} (type: ${exercise.difficulty?.javaClass?.simpleName})")
    android.util.Log.d("ExerciseCard", "Points: ${exercise.points}, MaxScore: ${exercise.maxScore}")
    
    // Parse difficulty - can be Int, Double or String
    val difficultyValue = when (val diff = exercise.difficulty) {
        is Double -> diff.toInt()
        is Int -> diff
        is Number -> diff.toInt()
        is String -> when (diff.lowercase()) {
            "rất dễ", "rat de" -> 1
            "dễ", "de", "easy" -> 2
            "trung bình", "trung binh", "medium" -> 3
            "khó", "kho", "hard" -> 4
            "rất khó", "rat kho", "very hard" -> 5
            else -> diff.toIntOrNull() ?: 3
        }
        else -> 3
    }
    
    // Difficulty mapping per API spec: 1=Rất Dễ, 2=Dễ, 3=Trung Bình, 4=Khó, 5=Rất Khó
    val (diffText, diffColor, diffBgColor) = when (difficultyValue) {
        1 -> Triple("Rất Dễ", Color(0xFF4CAF50), Color(0xFFE8F5E9))
        2 -> Triple("Dễ", Color(0xFF8BC34A), Color(0xFFF1F8E9))
        3 -> Triple("Trung Bình", Color(0xFFFF9800), Color(0xFFFFF3E0))
        4 -> Triple("Khó", Color(0xFFFF5722), Color(0xFFFBE9E7))
        5 -> Triple("Rất Khó", Color(0xFFF44336), Color(0xFFFFEBEE))
        else -> Triple("Trung Bình", Color(0xFFFF9800), Color(0xFFFFF3E0))
    }
    
    // Determine actual points - use maxScore if available, fallback to points, then 100
    val actualPoints = (exercise.maxScore ?: exercise.points ?: 100.0).toInt()
    
    // Determine completion status
    val isPassed = exercise.submissionStatus?.lowercase() == "passed"
    val isFailed = exercise.submissionStatus?.lowercase() == "failed"
    val hasSubmission = exercise.submissionStatus != null

    Card(
        onClick = onClick,
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp, vertical = 6.dp)
            .shadow(6.dp, RoundedCornerShape(16.dp)),
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White)
    ) {
        Row(
            modifier = Modifier
                .padding(16.dp)
                .fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            // Icon Box with completion indicator
            Box(
                modifier = Modifier
                    .size(56.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(
                        if (isPassed) Brush.linearGradient(
                            colors = listOf(Color(0xFF4CAF50), Color(0xFF66BB6A))
                        ) else if (isFailed) Brush.linearGradient(
                            colors = listOf(Color(0xFFF44336), Color(0xFFEF5350))
                        ) else Brush.linearGradient(
                            colors = listOf(Color(0xFF7C4DFF), Color(0xFF536DFE))
                        )
                    ),
                contentAlignment = Alignment.Center
            ) {
                if (isPassed) {
                    Icon(
                        imageVector = Icons.Default.Check,
                        contentDescription = "Passed",
                        tint = Color.White,
                        modifier = Modifier.size(28.dp)
                    )
                } else {
                    Icon(
                        imageVector = Icons.Default.Edit,
                        contentDescription = null,
                        tint = Color.White,
                        modifier = Modifier.size(28.dp)
                    )
                }
            }
            
            Spacer(modifier = Modifier.width(16.dp))
            
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = exercise.title,
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    maxLines = 2,
                    lineHeight = 20.sp
                )
                Spacer(modifier = Modifier.height(6.dp))
                
                Row(verticalAlignment = Alignment.CenterVertically) {
                    // Language Badge
                    Surface(
                        color = Color(0xFFE3F2FD),
                        shape = RoundedCornerShape(8.dp)
                    ) {
                        Text(
                            text = "Python",
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                            style = MaterialTheme.typography.labelSmall,
                            color = Color(0xFF1976D2),
                            fontWeight = FontWeight.SemiBold
                        )
                    }
                    
                    Spacer(modifier = Modifier.width(8.dp))
                    
                    // Difficulty Badge
                    Surface(
                        color = diffBgColor,
                        shape = RoundedCornerShape(8.dp)
                    ) {
                        Text(
                            text = diffText,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                            style = MaterialTheme.typography.labelSmall,
                            color = diffColor,
                            fontWeight = FontWeight.SemiBold
                        )
                    }
                }
            }
            
            // Points & Status Column
            Column(horizontalAlignment = Alignment.End) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        Icons.Default.Star,
                        contentDescription = null,
                        tint = if (isPassed) Color(0xFF4CAF50) else Color(0xFFFFB300),
                        modifier = Modifier.size(18.dp)
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(
                        text = "+$actualPoints",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        color = if (isPassed) Color(0xFF4CAF50) else Color(0xFFFF6F00)
                    )
                }
                Text(
                    text = if (isPassed) "✓ Hoàn thành" else "điểm",
                    style = MaterialTheme.typography.labelSmall,
                    color = if (isPassed) Color(0xFF4CAF50) else Color.Gray,
                    fontWeight = if (isPassed) FontWeight.SemiBold else FontWeight.Normal
                )
            }
        }
    }
}


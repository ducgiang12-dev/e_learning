package site.smartlearnvn.client.presentation.exercise

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.navigation.NavController
import site.smartlearnvn.client.data.model.ExerciseDetail
import site.smartlearnvn.client.data.model.Submission
import site.smartlearnvn.client.data.model.TestCaseResult

// Premium gradient
private val HeaderGradient = Brush.linearGradient(
    colors = listOf(Color(0xFF7C4DFF), Color(0xFF536DFE), Color(0xFF448AFF))
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CodeEditorScreen(
    navController: NavController,
    viewModel: CodeEditorViewModel = hiltViewModel()
) {
    val state = viewModel.state.value
    val exercise = state.exercise

    Scaffold(
        topBar = {
            TopAppBar(
                title = { 
                    Text(
                        exercise?.title ?: "Bài tập",
                        maxLines = 1,
                        fontWeight = FontWeight.Bold
                    )
                },
                navigationIcon = {
                    IconButton(onClick = { navController.popBackStack() }) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back")
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = Color(0xFF7C4DFF),
                    titleContentColor = Color.White,
                    navigationIconContentColor = Color.White
                )
            )
        },
        containerColor = Color(0xFFF8FAFC)
    ) { paddingValues ->
        Box(
            modifier = Modifier
                .padding(paddingValues)
                .fillMaxSize()
        ) {
            if (state.isLoading) {
                CircularProgressIndicator(
                    modifier = Modifier.align(Alignment.Center),
                    color = Color(0xFF7C4DFF)
                )
            } else if (exercise != null) {
                Column(modifier = Modifier.fillMaxSize()) {
                    // Tabs
                    TabRow(
                        selectedTabIndex = state.selectedTab,
                        containerColor = Color.White,
                        contentColor = Color(0xFF7C4DFF)
                    ) {
                        Tab(
                            selected = state.selectedTab == 0,
                            onClick = { viewModel.onTabChange(0) },
                            text = { Text("Đề Bài", fontWeight = FontWeight.SemiBold) }
                        )
                        Tab(
                            selected = state.selectedTab == 1,
                            onClick = { viewModel.onTabChange(1) },
                            text = { Text("Code Editor", fontWeight = FontWeight.SemiBold) }
                        )
                    }

                    // Content based on tab
                    when (state.selectedTab) {
                        0 -> ProblemTabContent(exercise = exercise, viewModel = viewModel)
                        1 -> CodeEditorTabContent(state = state, viewModel = viewModel)
                    }
                }
            } else if (state.error != null) {
                Text(
                    text = "Lỗi: ${state.error}",
                    color = MaterialTheme.colorScheme.error,
                    modifier = Modifier
                        .align(Alignment.Center)
                        .padding(16.dp)
                )
            }
        }
    }

    if (state.showReviewSheet) {
        ModalBottomSheet(
            onDismissRequest = { viewModel.closeReviewSheet() },
            containerColor = Color.White,
            sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp)
                    .padding(bottom = 32.dp)
            ) {
                Text(
                    text = "✨ Đánh giá từ AI",
                    style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.Bold,
                    color = Color(0xFF7C4DFF)
                )
                Spacer(modifier = Modifier.height(16.dp))

                if (state.isReviewing) {
                    Box(modifier = Modifier.fillMaxWidth().height(200.dp), contentAlignment = Alignment.Center) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            CircularProgressIndicator(color = Color(0xFF7C4DFF))
                            Spacer(modifier = Modifier.height(16.dp))
                            Text("AI đang phân tích code...")
                        }
                    }
                } else if (state.reviewError != null) {
                    Text("Lỗi: ${state.reviewError}", color = Color.Red)
                } else if (state.reviewResult != null) {
                    val review = state.reviewResult
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            text = "Chất lượng code: ",
                            fontWeight = FontWeight.Medium
                        )
                        Text(
                            text = "${review.qualityScore ?: 0.0}/10",
                            color = Color(0xFF3F51B5),
                            fontWeight = FontWeight.Bold
                        )
                    }
                    Spacer(modifier = Modifier.height(16.dp))
                    Text(
                        text = "Nhận xét:",
                        fontWeight = FontWeight.Bold,
                        style = MaterialTheme.typography.titleMedium
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = review.review ?: "",
                        style = MaterialTheme.typography.bodyMedium,
                        lineHeight = 22.sp
                    )

                    if (!review.suggestions.isNullOrEmpty()) {
                        Spacer(modifier = Modifier.height(16.dp))
                        Text(
                            text = "Gợi ý cải thiện:",
                            fontWeight = FontWeight.Bold,
                            style = MaterialTheme.typography.titleMedium
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = review.suggestions,
                            style = MaterialTheme.typography.bodyMedium,
                            lineHeight = 22.sp
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun ProblemTabContent(exercise: ExerciseDetail, viewModel: CodeEditorViewModel) {
    val (diffText, diffColor) = viewModel.getDifficultyText(exercise.difficulty)
    val (statusText, statusColor) = viewModel.getStatusText(exercise.submissionStatus)

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        // Title
        item {
            Text(
                text = exercise.title,
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.Bold
            )
        }

        // Badges Row
        item {
            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                // Difficulty Badge
                Surface(
                    color = Color(diffColor).copy(alpha = 0.15f),
                    shape = RoundedCornerShape(20.dp)
                ) {
                    Text(
                        text = diffText,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                        color = Color(diffColor),
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 13.sp
                    )
                }
                
                // Score Badge
                Surface(
                    color = Color(0xFFE8EAF6),
                    shape = RoundedCornerShape(20.dp)
                ) {
                    Text(
                        text = "Điểm: ${exercise.maxScore}",
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                        color = Color(0xFF3F51B5),
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 13.sp
                    )
                }
                
                // Time Badge
                exercise.timeLimitMinutes?.let { time ->
                    Surface(
                        color = Color(0xFFFFF3E0),
                        shape = RoundedCornerShape(20.dp)
                    ) {
                        Text(
                            text = "Time: ${time}p",
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                            color = Color(0xFFE65100),
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 13.sp
                        )
                    }
                }
            }
        }

        // Problem Description Card
        item {
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(12.dp),
                colors = CardDefaults.cardColors(containerColor = Color.White)
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(
                        text = "Đề Bài:",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = exercise.problemDescription,
                        style = MaterialTheme.typography.bodyMedium,
                        lineHeight = 22.sp
                    )
                }
            }
        }

        // Sample Input/Output
        item {
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(12.dp),
                colors = CardDefaults.cardColors(containerColor = Color.White)
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    // Input
                    Text(
                        text = "Input Mẫu:",
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Surface(
                        color = Color(0xFFF5F5F5),
                        shape = RoundedCornerShape(8.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = exercise.sampleInput ?: "N/A",
                            modifier = Modifier.padding(12.dp),
                            fontFamily = FontFamily.Monospace,
                            fontSize = 14.sp
                        )
                    }
                    
                    Spacer(modifier = Modifier.height(16.dp))
                    
                    // Output
                    Text(
                        text = "Output Mẫu:",
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Surface(
                        color = Color(0xFFF5F5F5),
                        shape = RoundedCornerShape(8.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = exercise.sampleOutput ?: "N/A",
                            modifier = Modifier.padding(12.dp),
                            fontFamily = FontFamily.Monospace,
                            fontSize = 14.sp
                        )
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CodeEditorTabContent(state: CodeEditorState, viewModel: CodeEditorViewModel) {
    var languageExpanded by remember { mutableStateOf(false) }

    Column(modifier = Modifier.fillMaxSize()) {
        // Language Selector
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text("Ngôn ngữ:", fontWeight = FontWeight.Medium)
            Spacer(modifier = Modifier.width(12.dp))
            
            ExposedDropdownMenuBox(
                expanded = languageExpanded,
                onExpandedChange = { languageExpanded = !languageExpanded }
            ) {
                Surface(
                    modifier = Modifier.menuAnchor(),
                    shape = RoundedCornerShape(20.dp),
                    color = Color(0xFFE3F2FD)
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "${state.selectedLanguage?.label ?: "Python"} (${state.selectedLanguage?.versions?.firstOrNull() ?: "3.10"})",
                            color = Color(0xFF1976D2),
                            fontWeight = FontWeight.SemiBold
                        )
                        ExposedDropdownMenuDefaults.TrailingIcon(expanded = languageExpanded)
                    }
                }
                
                ExposedDropdownMenu(
                    expanded = languageExpanded,
                    onDismissRequest = { languageExpanded = false }
                ) {
                    state.languages.forEach { lang ->
                        DropdownMenuItem(
                            text = { Text("${lang.label} (${lang.versions.firstOrNull() ?: ""})") },
                            onClick = {
                                viewModel.onLanguageChange(lang)
                                languageExpanded = false
                            },
                            leadingIcon = if (state.selectedLanguage?.value == lang.value) {
                                {
                                    Icon(
                                        Icons.Default.Check,
                                        contentDescription = null,
                                        tint = Color(0xFF4CAF50)
                                    )
                                }
                            } else null
                        )
                    }
                }
            }
        }

        // Code Editor
        val scrollState = rememberScrollState()
        Box(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
                .padding(horizontal = 16.dp)
                .clip(RoundedCornerShape(12.dp))
                .background(Color(0xFF1E1E1E))
                .verticalScroll(scrollState)
                .padding(16.dp)
        ) {
            BasicTextField(
                value = state.code,
                onValueChange = { viewModel.onCodeChange(it) },
                textStyle = TextStyle(
                    color = Color(0xFFD4D4D4),
                    fontFamily = FontFamily.Monospace,
                    fontSize = 14.sp,
                    lineHeight = 22.sp
                ),
                cursorBrush = SolidColor(Color.White),
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
            )
            
            if (state.code.isEmpty()) {
                Text(
                    text = "# Nhập code của bạn ở đây...",
                    color = Color.Gray,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 14.sp
                )
            }
        }

        // Submit Result
        state.submitResult?.let { result ->
            SubmitResultCard(
                result = result,
                maxScore = state.exercise?.maxScore ?: 100,
                onAiReviewClick = { viewModel.requestAIReview() }
            )
        }

        // Bottom Actions
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color.White)
                .padding(16.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // Reset Button
            OutlinedButton(
                onClick = { viewModel.resetCode() },
                shape = RoundedCornerShape(12.dp)
            ) {
                Icon(Icons.Default.Refresh, contentDescription = null)
                Spacer(modifier = Modifier.width(8.dp))
                Text("Reset")
            }
            
            // Submit Button
            Button(
                onClick = { viewModel.submitCode() },
                modifier = Modifier.weight(1f),
                shape = RoundedCornerShape(12.dp),
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF7C4DFF)),
                enabled = !state.isSubmitting
            ) {
                if (state.isSubmitting) {
                    CircularProgressIndicator(
                        modifier = Modifier.size(20.dp),
                        color = Color.White,
                        strokeWidth = 2.dp
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text("Đang chấm...")
                } else {
                    Icon(Icons.Default.PlayArrow, contentDescription = null)
                    Spacer(modifier = Modifier.width(8.dp))
                    Text("Chạy Code", fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}

@Composable
fun SubmitResultCard(
    result: Submission,
    maxScore: Int,
    onAiReviewClick: () -> Unit
) {
    val isPassed = result.status == "passed"
    val bgColor = if (isPassed) Color(0xFFE8F5E9) else Color(0xFFFFEBEE)
    val textColor = if (isPassed) Color(0xFF2E7D32) else Color(0xFFC62828)

    Card(
        modifier = Modifier
            .fillMaxWidth()
            .padding(16.dp),
        shape = RoundedCornerShape(12.dp),
        colors = CardDefaults.cardColors(containerColor = bgColor)
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = if (isPassed) "✓ Đạt!" else "✗ Chưa đạt",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    color = textColor
                )
                Spacer(modifier = Modifier.weight(1f))
                Text(
                    text = "Điểm: ${result.score?.toInt() ?: 0}/$maxScore",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    color = textColor
                )
            }
            
            Spacer(modifier = Modifier.height(8.dp))
            
            Text(
                text = "Test cases: ${result.passedTestCases}/${result.totalTestCases}",
                style = MaterialTheme.typography.bodyMedium,
                color = Color.Gray
            )
            
            // Show test case results if available
            result.executionResult?.let { testCases ->
                Spacer(modifier = Modifier.height(12.dp))
                testCases.forEachIndexed { index, tc ->
                    TestCaseResultItem(index = index + 1, testCase = tc)
                    if (index < testCases.size - 1) {
                        Spacer(modifier = Modifier.height(8.dp))
                    }
                }
            }
            
            // Show error if any
            result.errorMessage?.let { error ->
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = "Lỗi: $error",
                    color = Color(0xFFC62828),
                    fontSize = 13.sp
                )
            }
            
            Spacer(modifier = Modifier.height(16.dp))
            Button(
                onClick = onAiReviewClick,
                modifier = Modifier.fillMaxWidth(),
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF7C4DFF))
            ) {
                Icon(
                    Icons.Default.Info,
                    contentDescription = null,
                    modifier = Modifier.size(16.dp)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text("Gợi ý từ Hệ thống AI")
            }
        }
    }
}

@Composable
fun TestCaseResultItem(index: Int, testCase: TestCaseResult) {
    val isPassed = testCase.isPassed
    val bgColor = if (isPassed) Color(0xFFE8F5E9) else Color(0xFFFFEBEE)
    val iconColor = if (isPassed) Color(0xFF4CAF50) else Color(0xFFF44336)

    Surface(
        color = bgColor,
        shape = RoundedCornerShape(8.dp)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(24.dp)
                    .background(iconColor, CircleShape),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = if (isPassed) "✓" else "✗",
                    color = Color.White,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold
                )
            }
            
            Spacer(modifier = Modifier.width(12.dp))
            
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "Test case #$index",
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 14.sp
                )
                testCase.executionTimeMs?.let {
                    Text(
                        text = "${it}ms",
                        color = Color.Gray,
                        fontSize = 12.sp
                    )
                }
            }
            
            testCase.points?.let { points ->
                Text(
                    text = "+${points.toInt()} pts",
                    color = Color(0xFF7C4DFF),
                    fontWeight = FontWeight.Bold
                )
            }
        }
    }
}

package site.smartlearnvn.client.presentation.navigation

sealed class Screen(val route: String) {
    object Splash : Screen("splash")
    object Login : Screen("login")
    object Register : Screen("register")
    object Main : Screen("main")
    
    // Bottom Tabs
    object Home : Screen("home")
    object Courses : Screen("courses")
    object Exercises : Screen("exercises")
    object AiAssistant : Screen("ai_assistant")
    object Profile : Screen("profile")

    object CourseDetail : Screen("course_detail/{courseId}") {
        fun createRoute(courseId: String) = "course_detail/$courseId"
    }
    object Learning : Screen("learning/{courseId}/{lessonId}") {
        fun createRoute(courseId: String, lessonId: String) = "learning/$courseId/$lessonId"
    }
    object CodeEditor : Screen("code_editor/{exerciseId}") {
        fun createRoute(exerciseId: String) = "code_editor/$exerciseId"
    }
    object LessonExercises : Screen("lesson_exercises/{lessonId}") {
        fun createRoute(lessonId: String) = "lesson_exercises/$lessonId"
    }

    // Profile Management
    object EditProfile : Screen("edit_profile")
    object ChangePassword : Screen("change_password")
    object SubmissionHistory : Screen("submission_history")

    // AI Chat History
    object ChatHistory : Screen("chat_history")
    object ChatConversation : Screen("chat_conversation/{conversationId}") {
        fun createRoute(conversationId: String) = "chat_conversation/$conversationId"
    }
}


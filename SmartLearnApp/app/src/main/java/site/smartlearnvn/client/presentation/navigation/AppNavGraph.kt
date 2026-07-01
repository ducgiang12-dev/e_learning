package site.smartlearnvn.client.presentation.navigation

import androidx.compose.runtime.Composable
import androidx.navigation.NamedNavArgument
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import site.smartlearnvn.client.presentation.home.HomeScreen
import site.smartlearnvn.client.presentation.login.LoginScreen
import site.smartlearnvn.client.presentation.splash.SplashScreen

@Composable
fun AppNavGraph(
    navController: NavHostController
) {
    NavHost(
        navController = navController,
        startDestination = Screen.Splash.route
    ) {
        composable(route = Screen.Splash.route) {
            SplashScreen(navController = navController)
        }
        composable(route = Screen.Login.route) {
            LoginScreen(navController = navController)
        }
        composable(route = Screen.Register.route) {
            site.smartlearnvn.client.presentation.register.RegisterScreen(navController = navController)
        }
        composable(route = Screen.Main.route) {
            site.smartlearnvn.client.presentation.main.MainScreen(rootNavController = navController)
        }
        composable(
            route = Screen.CourseDetail.route,
            arguments = listOf(androidx.navigation.navArgument("courseId") { type = androidx.navigation.NavType.StringType })
        ) {
            site.smartlearnvn.client.presentation.course_detail.CourseDetailScreen(navController = navController)
        }
        composable(
            route = Screen.Learning.route,
            arguments = listOf(
                androidx.navigation.navArgument("courseId") { type = androidx.navigation.NavType.StringType },
                androidx.navigation.navArgument("lessonId") { type = androidx.navigation.NavType.StringType }
            )
        ) {
            site.smartlearnvn.client.presentation.learning.LearningScreen(navController = navController)
        }
        composable(
            route = Screen.CodeEditor.route,
             arguments = listOf(
                androidx.navigation.navArgument("exerciseId") { type = androidx.navigation.NavType.StringType }
            )
        ) {
             site.smartlearnvn.client.presentation.exercise.CodeEditorScreen(navController = navController)
        }
        composable(
            route = Screen.LessonExercises.route,
            arguments = listOf(
                androidx.navigation.navArgument("lessonId") { type = androidx.navigation.NavType.StringType }
            )
        ) {
            site.smartlearnvn.client.presentation.exercise.LessonExercisesScreen(navController = navController)
        }
        
        // Profile Management Screens
        composable(route = Screen.EditProfile.route) {
            site.smartlearnvn.client.presentation.profile.EditProfileScreen(navController = navController)
        }
        composable(route = Screen.ChangePassword.route) {
            site.smartlearnvn.client.presentation.profile.ChangePasswordScreen(navController = navController)
        }
        composable(route = Screen.SubmissionHistory.route) {
            site.smartlearnvn.client.presentation.profile.SubmissionHistoryScreen(navController = navController)
        }

        // AI Chat History
        composable(route = Screen.ChatHistory.route) {
            site.smartlearnvn.client.presentation.ai.ChatHistoryScreen(navController = navController)
        }
        composable(
            route = Screen.ChatConversation.route,
            arguments = listOf(androidx.navigation.navArgument("conversationId") { type = androidx.navigation.NavType.StringType })
        ) { backStackEntry ->
            val conversationId = backStackEntry.arguments?.getString("conversationId")
            site.smartlearnvn.client.presentation.ai.AiAssistantScreen(
                conversationId = conversationId,
                onBack = { navController.popBackStack() },
                navController = navController
            )
        }
    }
}


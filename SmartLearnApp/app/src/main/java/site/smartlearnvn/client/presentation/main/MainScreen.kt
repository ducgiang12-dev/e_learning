package site.smartlearnvn.client.presentation.main

import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.List
import androidx.compose.material.icons.filled.Face
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Person
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.navigation.NavController
import androidx.navigation.NavDestination.Companion.hierarchy
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import site.smartlearnvn.client.presentation.navigation.Screen
import site.smartlearnvn.client.presentation.home.HomeScreen
import androidx.hilt.navigation.compose.hiltViewModel


sealed class BottomNavItem(val route: String, val title: String, val icon: ImageVector) {
    object Home : BottomNavItem(Screen.Home.route, "Trang chủ", Icons.Default.Home)
    object Courses : BottomNavItem(Screen.Courses.route, "Khóa học", Icons.Default.List)
    object Exercises : BottomNavItem(Screen.Exercises.route, "Bài tập", Icons.Default.Edit)
    object AiAssistant : BottomNavItem(Screen.AiAssistant.route, "Trợ lý AI", Icons.Default.Face)
    object Profile : BottomNavItem(Screen.Profile.route, "Cá nhân", Icons.Default.Person)
}

@Composable
fun MainScreen(
    rootNavController: NavController
) {
    val bottomNavController = rememberNavController()
    
    val items = listOf(
        BottomNavItem.Home,
        BottomNavItem.Courses,
        BottomNavItem.Exercises,
        BottomNavItem.AiAssistant,
        BottomNavItem.Profile
    )

    Scaffold(
        bottomBar = {
            NavigationBar(
                containerColor = androidx.compose.ui.graphics.Color(0xFFF0F8FF) // Alice Blue (Light Blue)
            ) {
                val navBackStackEntry by bottomNavController.currentBackStackEntryAsState()
                val currentDestination = navBackStackEntry?.destination
                
                items.forEach { item ->
                    NavigationBarItem(
                        icon = { Icon(item.icon, contentDescription = item.title) },
                        label = { Text(item.title, maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis) },
                        selected = currentDestination?.hierarchy?.any { it.route == item.route } == true,
                        alwaysShowLabel = false, // Only show label when selected to prevent overflow
                        onClick = {
                            bottomNavController.navigate(item.route) {
                                popUpTo(bottomNavController.graph.findStartDestination().id) {
                                    saveState = true
                                }
                                launchSingleTop = true
                                restoreState = true
                            }
                        },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = MaterialTheme.colorScheme.onPrimaryContainer,
                            selectedTextColor = MaterialTheme.colorScheme.onSurface,
                            indicatorColor = androidx.compose.ui.graphics.Color(0xFFE1F5FE), // Light Blue
                            unselectedIconColor = MaterialTheme.colorScheme.onSurfaceVariant,
                            unselectedTextColor = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    )
                }
            }
        }
    ) { innerPadding ->
        NavHost(
            navController = bottomNavController,
            startDestination = Screen.Home.route,
            modifier = Modifier.padding(innerPadding)
        ) {
            composable(Screen.Home.route) {
                HomeScreen(
                    navController = rootNavController, 
                    bottomNavController = bottomNavController,
                    viewModel = hiltViewModel()
                )
            }
            composable(Screen.Courses.route) {
                site.smartlearnvn.client.presentation.courses.CoursesScreen(navController = rootNavController)
            }
            composable(Screen.Exercises.route) {
                site.smartlearnvn.client.presentation.exercise.ExerciseListScreen(navController = rootNavController)
            }
            composable(Screen.AiAssistant.route) {
                site.smartlearnvn.client.presentation.ai.AiAssistantScreen(navController = rootNavController)
            }
            composable(Screen.Profile.route) {
                site.smartlearnvn.client.presentation.profile.ProfileScreen(
                    navController = rootNavController,
                    bottomNavController = bottomNavController
                )
            }
        }
    }
}

package site.smartlearnvn.client.presentation.splash

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import site.smartlearnvn.client.domain.repository.AuthRepository
import javax.inject.Inject

@HiltViewModel
class SplashViewModel @Inject constructor(
    private val authRepository: AuthRepository
) : ViewModel() {

    private val _isLoading = MutableStateFlow(true)
    val isLoading: StateFlow<Boolean> = _isLoading.asStateFlow()

    private val _startDestination = MutableStateFlow<String?>(null)
    val startDestination: StateFlow<String?> = _startDestination.asStateFlow()

    init {
        checkStartDestination()
    }

    private fun checkStartDestination() {
        viewModelScope.launch {
            authRepository.isUserLoggedIn().collect { isLoggedIn ->
                if (isLoggedIn) {
                    _startDestination.value = site.smartlearnvn.client.presentation.navigation.Screen.Main.route
                } else {
                    _startDestination.value = site.smartlearnvn.client.presentation.navigation.Screen.Login.route
                }
                _isLoading.value = false
            }
        }
    }
}

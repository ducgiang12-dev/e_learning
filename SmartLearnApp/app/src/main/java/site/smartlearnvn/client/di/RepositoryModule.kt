package site.smartlearnvn.client.di

import dagger.Binds
import dagger.Module
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import site.smartlearnvn.client.data.repository.AuthRepositoryImpl
import site.smartlearnvn.client.domain.repository.AuthRepository
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
abstract class RepositoryModule {

    @Binds
    @Singleton
    abstract fun bindAuthRepository(
        authRepositoryImpl: AuthRepositoryImpl
    ): AuthRepository

    @Binds
    @Singleton
    abstract fun bindCourseRepository(
        courseRepositoryImpl: site.smartlearnvn.client.data.repository.CourseRepositoryImpl
    ): site.smartlearnvn.client.domain.repository.CourseRepository

    @Binds
    @Singleton
    abstract fun bindAiRepository(
        aiRepositoryImpl: site.smartlearnvn.client.data.repository.AiRepositoryImpl
    ): site.smartlearnvn.client.domain.repository.AiRepository

    @Binds
    @Singleton
    abstract fun bindProfileRepository(
        profileRepositoryImpl: site.smartlearnvn.client.data.repository.ProfileRepositoryImpl
    ): site.smartlearnvn.client.domain.repository.ProfileRepository
}

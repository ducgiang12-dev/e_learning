package site.smartlearnvn.client.data.api

import retrofit2.Response
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.Query
import site.smartlearnvn.client.data.model.ApiResponse
import site.smartlearnvn.client.data.model.CourseDto

interface CourseApi {
    @GET("courses")
    suspend fun getCourses(
        @Query("page") page: Int = 1,
        @Query("limit") limit: Int = 10,
        @Query("difficulty_level") difficultyLevel: String? = null
    ): Response<ApiResponse<List<CourseDto>>>

    @GET("courses/{id}")
    suspend fun getCourseDetail(
        @retrofit2.http.Path("id") id: String
    ): Response<ApiResponse<site.smartlearnvn.client.data.model.CourseDetailDto>>

    @retrofit2.http.POST("courses/{id}/enroll")
    suspend fun enrollCourse(
        @retrofit2.http.Path("id") id: String
    ): Response<ApiResponse<Any>>

    @GET("courses/{id}/lessons")
    suspend fun getCourseLessons(
        @retrofit2.http.Path("id") id: String
    ): Response<ApiResponse<List<site.smartlearnvn.client.data.model.LessonDto>>>

    @GET("courses/{courseId}/lessons/{lessonId}")
    suspend fun getLessonDetail(
        @retrofit2.http.Path("courseId") courseId: String,
        @retrofit2.http.Path("lessonId") lessonId: String
    ): Response<ApiResponse<site.smartlearnvn.client.data.model.LessonDetailDto>>

    @retrofit2.http.POST("courses/{courseId}/lessons/{lessonId}/progress")
    suspend fun updateProgress(
        @retrofit2.http.Path("courseId") courseId: String,
        @retrofit2.http.Path("lessonId") lessonId: String,
        @Body request: site.smartlearnvn.client.data.model.ProgressRequest
    ): Response<ApiResponse<Any>>

    @GET("courses/{courseId}/lessons/progress")
    suspend fun getLessonsProgress(
        @retrofit2.http.Path("courseId") courseId: String
    ): Response<site.smartlearnvn.client.data.model.AllLessonsProgressResponse>

    @retrofit2.http.POST("submissions")
    suspend fun submitCode(
        @Body request: site.smartlearnvn.client.data.model.SubmissionRequest
    ): Response<ApiResponse<site.smartlearnvn.client.data.model.SubmissionResponse>>

    @GET("lessons/{lessonId}/exercises")
    suspend fun getExercises(
        @retrofit2.http.Path("lessonId") lessonId: String
    ): Response<ApiResponse<List<site.smartlearnvn.client.data.model.ExerciseDto>>>
    @GET("exercises")
    suspend fun getAllExercises(
        @Query("course_id") courseId: String? = null,
        @Query("difficulty") difficulty: String? = null,
        @Query("status") status: String? = null // status: "active", "draft"
    ): Response<ApiResponse<List<site.smartlearnvn.client.data.model.ExerciseDto>>>

    @GET("exercises/submissions/me")
    suspend fun getSubmissionHistory(): Response<site.smartlearnvn.client.data.model.SubmissionHistoryResponse>

    @GET("exercises/{id}")
    suspend fun getExerciseDetail(
        @retrofit2.http.Path("id") id: String
    ): Response<site.smartlearnvn.client.data.model.ExerciseDetailResponse>

    @GET("languages")
    suspend fun getLanguages(): Response<site.smartlearnvn.client.data.model.LanguagesResponse>

    @GET("exercises/{id}/submissions")
    suspend fun getSubmissions(
        @retrofit2.http.Path("id") exerciseId: String
    ): Response<site.smartlearnvn.client.data.model.SubmissionsHistoryResponse>

    @retrofit2.http.POST("exercises/{id}/submit")
    suspend fun submitExerciseCode(
        @retrofit2.http.Path("id") exerciseId: String,
        @Body request: site.smartlearnvn.client.data.model.SubmitCodeRequest
    ): Response<site.smartlearnvn.client.data.model.SubmitCodeResponse>
}

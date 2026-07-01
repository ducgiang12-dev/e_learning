package site.smartlearnvn.client.domain.repository

import site.smartlearnvn.client.domain.model.Course
import site.smartlearnvn.client.data.model.*

interface CourseRepository {
    suspend fun getCourses(page: Int, limit: Int): Result<List<Course>>
    suspend fun getCourseDetail(courseId: String): Result<site.smartlearnvn.client.domain.model.CourseDetail>
    suspend fun enrollCourse(courseId: String): Result<Boolean>
    suspend fun getLessonDetail(courseId: String, lessonId: String): Result<site.smartlearnvn.client.domain.model.LessonDetail>
    suspend fun updateLessonProgress(courseId: String, lessonId: String, progress: Int): Result<Boolean>
    suspend fun submitCode(exerciseId: String, sourceCode: String, languageId: Int): Result<SubmissionResponse>
    suspend fun getExercises(lessonId: String): Result<List<ExerciseDto>>
    suspend fun getAllExercises(courseId: String?, difficulty: String?, status: String?): Result<List<ExerciseDto>>
    suspend fun getExerciseDetail(exerciseId: String): Result<ExerciseDetail>
    suspend fun getLessonsProgress(courseId: String): Result<Map<String, LessonProgressItem>>
    
    // New methods for exercise submit flow
    suspend fun getLanguages(): Result<List<ProgrammingLanguage>>
    suspend fun getSubmissions(exerciseId: String): Result<List<Submission>>
    suspend fun getSubmissionHistory(): Result<List<site.smartlearnvn.client.data.model.SubmissionHistoryItem>>
    suspend fun submitExerciseCode(exerciseId: String, sourceCode: String, language: String): Result<Submission>
}


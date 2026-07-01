# API Documentation - Smart Learning Platform

This document provides a detailed reference for the Smart Learning Platform API, designed for mobile application development (Android/Kotlin).

## Base URL
`https://smartlearnvn.site/api`

## Authentication
The system uses JWT (JSON Web Token) for authentication.
- **Header**: `Authorization: Bearer <token>`
- **Token Expiry**: 7 days (default)

## User Roles
1. **User (Student)**: Can view courses, enroll, take lessons, submit exercises.
2. **Admin**: Full access to manage users, courses, content, and system settings.

---

## 1. Authentication & Users

### POST /auth/register
Register a new user account.

**Request Body:**
```json
{
  "username": "student123",
  "email": "student@example.com",
  "password": "StrongPassword123!",
  "full_name": "Nguyen Van A"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "user": {
      "user_id": "uuid-string",
      "username": "student123",
      "email": "student@example.com",
      "full_name": "Nguyen Van A",
      "role": "user",
      "created_at": "2024-..."
    },
    "token": "jwt-token-string"
  }
}
```

### POST /auth/login
Login to an existing account.

**Request Body:**
```json
{
  "email": "student@example.com",
  "password": "StrongPassword123!"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "user": { ... },
    "token": "jwt-token-string"
  }
}
```

### GET /users/me
Get current user profile.

**Headers:** `Authorization: Bearer <token>`

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "user_id": "...",
    "username": "...",
    "email": "...",
    "full_name": "...",
    "role": "user",
    "avatar_url": "/uploads/..."
  }
}
```

---

## 2. Courses (Public & Private)

### GET /courses
Get a list of all available courses with pagination and filters.

**Auth:** Optional (Public)

**Query Params:**
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10)
- `search`: Search by title (optional)
- `difficulty_level`: Filter by `basic`, `intermediate`, `advanced`

**Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "course_id": "...",
      "course_name": "Python Basics",
      "description": "...",
      "difficulty_level": "basic",
      "thumbnail_url": "/images/...",
      "is_active": true
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 50,
    "totalPages": 5
  }
}
```

### GET /courses/:id
Get detailed information about a specific course.

**Auth:** Optional (Soft Auth works: if token provided, check enrollment)

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "course_id": "...",
    "course_name": "Python Basics",
    "description": "...",
    "programming_language": "python",
    "difficulty_level": "basic",
    "isEnrolled": true, // false if guest or not enrolled
    "enrollment": { // null if not enrolled
        "enrollment_id": "...",
        "progress": 20
    }
  }
}
```

### POST /courses/:id/enroll
Enroll in a course.

**Auth:** Required (User)

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "enrollment_id": "...",
    "status": "active"
  }
}
```

---

## 3. Lessons & Content

### GET /courses/:courseId/lessons
Get all lessons for a course.

**Auth:** Optional (Public list, but individual access logic applies)

**Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "lesson_id": "...",
      "title": "Introduction",
      "order_index": 1,
      "is_preview": true,
      "video_duration": 120
    },
    {
      "lesson_id": "...",
      "title": "Variables",
      "order_index": 2,
      "is_preview": false // Requires enrollment to view detail
    }
  ]
}
```

### GET /courses/:courseId/lessons/:lessonId
Get lesson details (video URL, content).

**Auth:** 
- **Public** if `is_preview = true`
- **User** + **Enrolled** if `is_preview = false`

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "lesson_id": "...",
    "title": "Introduction",
    "content": "Markdown content...",
    "video_url": "https://youtube.com/...",
    "video_provider": "youtube"
  }
}
```

---

## 4. Exercises & Code Submission

### GET /lessons/:lessonId/exercises
Get coding exercises for a lesson.

**Auth:** User + Enrolled

**Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "exercise_id": "...",
      "title": "Print Hello World",
      "description": "Write a program that prints Hello World",
      "initial_code": "print('Hello World')",
      "difficulty": "easy",
      "points": 10
    }
  ]
}
```

### POST /submissions
Submit code for an exercise/challenge. This uses the Piston API internally to execute code.

**Auth:** User + Enrolled

**Request Body:**
```json
{
  "exercise_id": "...",
  "source_code": "print('Hello World')",
  "language_id": 71 // Piston language ID (e.g., 71 for Python)
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "submission_id": "...",
    "status": "success", // or "error"
    "output": "Hello World\n",
    "score": 10, // Calculated based on test cases
    "passed": true
  }
}
```

---

## 5. User Progress

### GET /courses/me/enrollments
Get list of courses the current user is enrolled in.

**Auth:** Required

**Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
        "enrollment_id": "...",
        "course_id": "...",
        "progress": 45, // Percentage
        "course": {
            "course_name": "Python Basics",
            "thumbnail_url": "..."
        }
    }
  ]
}
```

---

## Workflow for Android App (Kotlin)

### 1. App Startup (Splash)
- Check if JWT token exists in `SharedPreferences` or Encrypted Storage.
- If yes, call `GET /users/me` to validate. 
  - If 401, clear token -> Go to Login.
  - If 200, Store user info -> Go to Main Dashboard.
- If no token -> Go to Login/Welcome Screen.

### 2. Login Flow
- User enters email/pass.
- Call `POST /auth/login`.
- Save `token` securely.
- Navigate to Dashboard.

### 3. Dashboard (Home)
- Call `GET /courses` to display featured/all courses.
- Filter by `difficulty_level` using chips/tabs.
- Handle "401" errors gracefully (if token expired).

### 4. Course Detail
- Call `GET /courses/:id`.
- Check `isEnrolled` in response.
- If `isEnrolled == true`: Show "Continue Learning" button.
- If `isEnrolled == false`: Show "Enroll Now" button.
  - On Click Enroll: Call `POST /courses/:id/enroll`.
  - On Success: Refresh UI.

### 5. Learning Screen (Video Player)
- Call `GET /lessons/:id`.
- If `video_provider == 'youtube'`, use YouTube Player API or WebView.
- Display Markdown content below video (`content` field).

### 6. Coding Exercise Screen
- Call `GET /lessons/:id/exercises`.
- Display problem statement.
- Provide a Code Editor (using a library like `CodeView` or simple EditText).
- "Run/Submit" button calls `POST /submissions`.
- Display `output` and `status` from response.

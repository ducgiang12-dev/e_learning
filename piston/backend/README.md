# Smart Programming Platform - Backend API

Backend API built with Node.js, Express, TypeScript, and PostgreSQL.

## Project Structure

```
backend/
├── src/
│   ├── config/          # Configuration files
│   ├── middleware/      # Express middleware
│   ├── routes/          # API routes
│   ├── controllers/     # Route controllers
│   ├── services/        # Business logic
│   ├── repositories/    # Database access layer
│   ├── utils/           # Utilities
│   ├── types/           # TypeScript types
│   ├── app.ts           # Express app setup
│   └── index.ts         # Entry point
├── scripts/             # Utility scripts
├── package.json
└── tsconfig.json
```

## Setup

1. **Install dependencies:**
```bash
npm install
```

2. **Setup environment variables:**
Copy `.env.example` to `.env` and fill in your values:
```bash
# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=smart_programming_platform
DB_USER=postgres
DB_PASSWORD=123456

# JWT
JWT_SECRET=your-secret-key

# OpenAI
OPENAI_API_KEY=your-api-key
```

3. **Run database migrations:**
```bash
# Run notifications table migration
psql -U postgres -d smart_programming_platform -f scripts/create_notifications_table.sql
```

4. **Start development server:**
```bash
npm run dev
```

Server will run on http://localhost:3000

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login

### User
- `GET /api/users/me` - Get current user profile
- `PUT /api/users/me` - Update profile

### Courses (User)
- `GET /api/courses` - List courses
- `GET /api/courses/:id` - Get course details

### Admin
- `POST /api/admin/courses` - Create course
- `PUT /api/admin/courses/:id` - Update course
- `DELETE /api/admin/courses/:id` - Delete course

## Database

PostgreSQL database: `smart_programming_platform`

Connection string:
```
postgresql://postgres:123456@localhost:5432/smart_programming_platform
```

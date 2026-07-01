# Database Migrations Guide

## Chạy Migration

### Migration 002: Add User Lesson Progress Table

File: `002_add_user_lesson_progress_table.sql`

#### Cách 1: Dùng psql (Recommended cho VPS)

```bash
# Từ thư mục backend
psql -U your_username -d your_database_name -f scripts/002_add_user_lesson_progress_table.sql
```

#### Cách 2: Dùng pgAdmin hoặc Database Client

1. Mở file `backend/scripts/002_add_user_lesson_progress_table.sql`
2. Copy toàn bộ nội dung
3. Paste vào query editor
4. Execute

#### Cách 3: Từ Node.js script (Optional)

```bash
# Tạo script run-migration.js nếu cần
node run-migration.js
```

### Verify Migration

Sau khi chạy migration, verify bằng cách:

```sql
-- Check table exists
SELECT * FROM user_lesson_progress LIMIT 1;

-- Check indexes
\d user_lesson_progress

-- Check constraints
SELECT conname, contype 
FROM pg_constraint 
WHERE conrelid = 'user_lesson_progress'::regclass;
```

### Rollback (Nếu cần)

```sql
-- Xóa table và indexes
DROP TABLE IF EXISTS user_lesson_progress CASCADE;
```

## Lưu ý khi Deploy lên VPS

1. **Backup database trước khi chạy migration**
   ```bash
   pg_dump -U your_username -d your_database_name > backup_before_migration.sql
   ```

2. **Chạy migration trong maintenance window** (nếu có nhiều users)

3. **Kiểm tra logs** để đảm bảo không có lỗi

4. **Verify** bằng cách test API endpoints sau khi deploy

## Notes

- Migration này **không ảnh hưởng** đến dữ liệu hiện có
- Table mới sẽ tự động tạo indexes và constraints
- Nếu có lỗi, rollback và kiểm tra lại













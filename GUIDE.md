# Template Node.js — Hướng dẫn sử dụng


## Yêu cầu

- Node.js >= 18
- npm >= 9
- PostgreSQL (hoặc đổi sang SQLite cho môi trường dev)

---

## Scripts

| Lệnh | Mô tả |
|------|-------|
| `npm run dev` | Chạy dev server với hot reload |
| `npm run build` | Compile TypeScript sang `dist/` |
| `npm start` | Chạy production build |
| `npm run prisma:migrate` | Tạo migration và apply vào database |
| `npm run prisma:generate` | Generate Prisma Client |
| `npm run prisma:studio` | Mở Prisma Studio (GUI quản lý data) |

---

## Bắt đầu

### 1. Cài dependencies

```bash
npm install
```

`postinstall` sẽ tự động tạo `.env` từ `.env.example` (nếu chưa có) và chạy `prisma generate`.

### 2. Chạy server

```bash
npm run dev
```

Server khởi động ngay tại `http://localhost:3000` — không cần database.

> Swagger UI: `http://localhost:3000/api/docs`

Các route gọi database sẽ trả về lỗi kết nối cho đến khi bạn cấu hình PostgreSQL ở bước dưới.

### 3. Cấu hình database (khi cần)

Mở `.env` và cập nhật connection string:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/mydb
```

Sau đó chạy migration:

```bash
npm run prisma:migrate
```

### 4. Dùng database có sẵn (Prisma db pull)

Nếu database PostgreSQL đã tồn tại (ví dụ: do team khác tạo, hoặc legacy system), **không cần viết schema tay** — để Prisma tự đọc cấu trúc từ database:

**Bước 1: Đảm bảo `DATABASE_URL` đã trỏ đúng database**

```env
DATABASE_URL=postgresql://user:password@localhost:5432/mydb
```

**Bước 2: Chạy `db pull`**

```bash
npx prisma db pull
```

Lệnh này kết nối vào database, đọc toàn bộ bảng/cột/quan hệ và **ghi đè `prisma/schema.prisma`** với cấu trúc hiện có.

**Bước 3: Generate Prisma Client**

```bash
npm run prisma:generate
```

> **Lưu ý:** `db pull` chỉ đồng bộ schema vào Prisma, không tạo migration file. Nếu sau này muốn quản lý thay đổi qua migration, chạy `npx prisma migrate diff` hoặc chuyển sang workflow `migrate dev` từ trạng thái baseline.

---

## Cấu trúc thư mục

```
src/
├── app.ts              # Cấu hình Express (middleware, routes, swagger)
├── server.ts           # Khởi động HTTP server
├── config/
│   ├── env.ts          # Validate biến môi trường bằng Zod
│   ├── prisma.ts       # Prisma Client singleton
│   └── swagger.ts      # Cấu hình Swagger JSDoc
├── controllers/        # Nhận request, gọi service, trả response
├── dtos/               # Schema validate input (Zod)
├── middlewares/
│   ├── error.middleware.ts    # Xử lý lỗi toàn cục
│   └── validate.middleware.ts # Validate req.body theo DTO
├── routes/             # Định nghĩa endpoint và gắn controller
├── services/           # Logic nghiệp vụ, tương tác Prisma
├── types/              # Custom types dùng chung
└── utils/
    ├── pagination.util.ts  # Tính toán phân trang
    └── response.util.ts    # Format response chuẩn
```

---

## Thay thế nội dung có sẵn

Template đi kèm resource `User` làm ví dụ. Khi bắt đầu dự án mới, bạn có thể **thay thế hoàn toàn** hoặc **đổi tên** thành resource phù hợp với dự án.

### Trường hợp 1 — Xóa User, thay bằng resource khác

Ví dụ thay `User` bằng `Product`:

**Bước 1: Sửa `prisma/schema.prisma`**

Xóa model `User` và `enum Role`, thay bằng model mới:

```prisma
model Product {
  id          String   @id @default(cuid())
  name        String
  price       Float
  description String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}
```

```bash
npm run prisma:migrate
```

**Bước 2: Xóa các file User cũ**

```
src/controllers/user.controller.ts  → xóa
src/services/user.service.ts        → xóa
src/dtos/user.dto.ts                → xóa
src/routes/user.route.ts            → xóa
```

**Bước 3: Tạo các file mới cho `Product`** (xem hướng dẫn "Thêm resource mới" bên dưới)

**Bước 4: Cập nhật `src/routes/index.ts`**

```typescript
import { Router } from 'express';
import productRouter from './product.route';

const router = Router();

router.use('/products', productRouter);

export default router;
```

---

## Thêm một resource mới

Ví dụ thêm resource `Post`:

### 1. Thêm model vào Prisma schema

```prisma
// prisma/schema.prisma
model Post {
  id        String   @id @default(cuid())
  title     String
  content   String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

```bash
npm run prisma:migrate
```

### 2. Tạo DTO

```typescript
// src/dtos/post.dto.ts
import { z } from 'zod';

export const createPostDto = z.object({
  title: z.string().min(1),
  content: z.string().optional(),
});

export const updatePostDto = createPostDto.partial();

export type CreatePostDto = z.infer<typeof createPostDto>;
export type UpdatePostDto = z.infer<typeof updatePostDto>;
```

### 3. Tạo Service

```typescript
// src/services/post.service.ts
import { prisma } from '../config/prisma';
import { AppError } from '../middlewares/error.middleware';
import { getPaginationParams, getPaginationMeta } from '../utils/pagination.util';
import type { PaginationQuery } from '../utils/pagination.util';
import type { CreatePostDto, UpdatePostDto } from '../dtos/post.dto';

export const postService = {
  async findAll(query: PaginationQuery) {
    const { page, limit, skip } = getPaginationParams(query);
    const [posts, total] = await Promise.all([
      prisma.post.findMany({ skip, take: limit, orderBy: { createdAt: 'desc' } }),
      prisma.post.count(),
    ]);
    return { posts, meta: getPaginationMeta(total, page, limit) };
  },

  async findById(id: string) {
    const post = await prisma.post.findUnique({ where: { id } });
    if (!post) throw new AppError(404, 'Post not found');
    return post;
  },

  async create(data: CreatePostDto) {
    return prisma.post.create({ data });
  },

  async update(id: string, data: UpdatePostDto) {
    await postService.findById(id);
    return prisma.post.update({ where: { id }, data });
  },

  async delete(id: string) {
    await postService.findById(id);
    await prisma.post.delete({ where: { id } });
  },
};
```

### 4. Tạo Controller

```typescript
// src/controllers/post.controller.ts
import type { Request, Response, NextFunction } from 'express';
import { postService } from '../services/post.service';
import { sendResponse } from '../utils/response.util';

type WithId = Request<{ id: string }>;

export const postController = {
  getAll: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await postService.findAll(req.query);
      sendResponse(res, 200, 'Posts retrieved', result);
    } catch (error) { next(error); }
  },

  getOne: async (req: WithId, res: Response, next: NextFunction): Promise<void> => {
    try {
      const post = await postService.findById(req.params.id);
      sendResponse(res, 200, 'Post retrieved', post);
    } catch (error) { next(error); }
  },

  create: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const post = await postService.create(req.body);
      sendResponse(res, 201, 'Post created', post);
    } catch (error) { next(error); }
  },

  update: async (req: WithId, res: Response, next: NextFunction): Promise<void> => {
    try {
      const post = await postService.update(req.params.id, req.body);
      sendResponse(res, 200, 'Post updated', post);
    } catch (error) { next(error); }
  },

  delete: async (req: WithId, res: Response, next: NextFunction): Promise<void> => {
    try {
      await postService.delete(req.params.id);
      sendResponse(res, 200, 'Post deleted');
    } catch (error) { next(error); }
  },
};
```

### 5. Tạo Route

```typescript
// src/routes/post.route.ts
import { Router } from 'express';
import { postController } from '../controllers/post.controller';
import { validate } from '../middlewares/validate.middleware';
import { createPostDto, updatePostDto } from '../dtos/post.dto';

const router = Router();

router.get('/', postController.getAll);
router.get('/:id', postController.getOne);
router.post('/', validate(createPostDto), postController.create);
router.patch('/:id', validate(updatePostDto), postController.update);
router.delete('/:id', postController.delete);

export default router;
```

### 6. Đăng ký route

```typescript
// src/routes/index.ts
import { Router } from 'express';
import userRouter from './user.route';
import postRouter from './post.route'; // thêm dòng này

const router = Router();

router.use('/users', userRouter);
router.use('/posts', postRouter); // thêm dòng này

export default router;
```

---

## Xử lý lỗi

Ném `AppError` từ bất kỳ đâu trong service — middleware sẽ tự bắt và trả về JSON:

```typescript
import { AppError } from '../middlewares/error.middleware';

throw new AppError(404, 'Resource not found');
throw new AppError(400, 'Invalid input');
throw new AppError(409, 'Already exists');
```

Response format chuẩn:

```json
{ "success": false, "message": "Resource not found" }
{ "success": true,  "message": "Post created", "data": { ... } }
```

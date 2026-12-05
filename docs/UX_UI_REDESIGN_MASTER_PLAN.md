# UX/UI AUDIT & REDESIGN MASTER PLAN
## ABC Tutor Center Management System (PeasyEdu) — Source Code + Figma

> **Document Status:** Planning & Audit Only (Zero edits made to source code, styles, APIs, database, or Figma during this phase).  
> **Scope:** Full-product audit covering the Next.js frontend (`fe/`), NestJS/Prisma API contracts (`be/`), official business rules (`SE100.R12`), and the live Figma project (`SE100 – Gia sư (Copy)`, fileKey: `LZg8LmKaYFfRGqSFH8gBg3`).  
> **Evidence Markers Used Throughout:**  
> - `[Verified]` — Directly confirmed in repository source code, OpenAPI/Prisma schema, Notion spec, or live Figma file.  
> - `[Issue]` — Confirmed UX, visual, architectural, accessibility, or business-rule defect with exact file/line or Figma node references.  
> - `[Proposed]` — Concrete, implementation-ready redesign specification traceable to one or more `ISS-xxx` IDs.  
> - `[BE Change Needed]` — Improvement that requires a backend schema, DTO, or endpoint addition (strictly separated from FE-only refactors).  
> - `[Requires Confirmation]` — Business rule ambiguity where a conservative default is proposed pending stakeholder confirmation.

---

## 1. Executive Summary

### 1.1 Audit Scope & Verification Status `[Verified]`
This audit inspected **both** deliverables end-to-end:
1. **Frontend & Backend Codebase (`d:\peasy-edu`):** All **23 Next.js App Router pages**, all **4 layouts**, all **3 sidebars**, all shared UI/common/auth/admin/profile/request components, the mock store (`fe/src/lib/yeu-cau/store.ts`, `data.ts`, `tutors.ts`), `fe/src/app/globals.css`, `be/prisma/schema.prisma`, `be/prisma/seed.ts`, global auth/RBAC/ownership guards, and all REST controllers & DTOs (`auth`, `users`, `subjects`, `tutors`, `parents`, `students`, `requests`, `storage`), plus `docs/W2-FE3.md`, `docs/pr-notes.md`, and Notion's `Quy tắc Nghiệp vụ & Sơ đồ Trạng thái (Chuẩn Báo cáo SE100.R12)`.
2. **Figma Design Project (`LZg8LmKaYFfRGqSFH8gBg3`):** Both pages (`Page 1` `0:1` and `Review` `2198:5751`), all **127 product frames**, all **69 components/component sets**, **4 variable collections** (56 color tokens + 125 prototype state variables), **6 text styles** (0 paint styles, 0 effect styles), **8 prototype flows**, and direct visual inspection of rendered screenshots across the 4 focus areas and adjacent operational screens.

### 1.2 Top Systemic Findings `[Issue]`
The four reported review areas are symptoms of **five deeper systemic issues** shared across both Figma and source code:
1. **Figma Annotations & Mock States Shipped as Production UI:** Static Figma developer notes and demo fixtures were translated verbatim into React components—most visibly the hardcoded fake horizontal-scroll progress bar (`↔ Cuộn ngang (màn hình 13 inch)...`) appearing on **5 Figma screens** and live in `/dieu-phoi/yeu-cau`, pre-filled form data with pre-checked PDPL legal consents (`dongY: true`), initial-load red error states before user interaction (`yeu-cau-form.tsx:111-118`), a permanent duplicate-phone warning card on `/dieu-phoi/ho-so`, and leaked spec copy (`chi-tiet-hoc-vien.tsx:214`, `admin/settings/page.tsx:167`).
2. **Severe Contract Drift Between Forms/UI and Backend `W2-C2` DTOs:** The backend OpenAPI contract already defines clean structured inputs (`soBuoiMoiTuan: 1..7`, `thoiLuongPhut: 1..1440`, `khungGioMongMuon: Array<{thu: 1..7, gioBatDau, gioKetThuc}>`, conditional `diaChi` only for `TAI_NHA`, single `nganSachMoiBuoi`, TT 29/2024 subject rules, strict 3-status cancellation window with mandatory `lyDoHuy`), yet FE forms and Figma combine sessions + duration into free text, hardcode 2–6 fixed schedule checkboxes, force min/max budgets, show `"Học nhóm (2–5 học viên)"` vs BE cap of 4 (MVP 1:1), and omit required public-submission fields (`matKhau`, `loaiDangKy`, `ngaySinh`, `capHoc`).
3. **Navigation, RBAC & Cross-Role Boundary Gaps:** Coordinator and Family route groups (`(dashboard)/layout.tsx`, `(family)/layout.tsx`) have **zero auth or role guards**; `homeForRole()` strands logged-in `DIEU_PHOI` and `PHU_HUYNH` users on `/welcome`; `DashboardHeader` leaks hardcoded Coordinator notifications onto Parent pages (`ISS-045`); `"Ghép gia sư"` is a disabled, redundant sidebar item that hijacks active state from `"Yêu cầu"`; and all 3 portals duplicate the `#075568` sidebar with zero mobile drawer support (breaking `390px`).
4. **Weak Action Hierarchy & Interaction Affordances:** Destructive actions (`Hủy yêu cầu này`) are rendered as faint muted body text (`#52677d`) and missing entirely from Figma `2431:11239`; internal notes textareas lack visible boundaries and focus rings; table rows highlight on hover without being clickable; and shared primitives (`DataTable`, `EmptyState`, `LoadingSkeleton`, `Card`, `Input`) have **0% page adoption**.
5. **Figma File & Design System Fragmentation:** All 127 frames sit on one monolithic `Page 1` with **4 overlapping frame pairs**, 26 loose un-sectioned frames, 6 standalone Button components with inconsistent heights (`44px` vs `46px`) and radii (`8px` vs `10px`), 5 standalone Badge components, 45 `ALL_SCOPES` color variables, and broken prototype loops.

### 1.3 Redesign Objective
Do **not** rebrand PeasyEdu or add decorative dashboard widgets. Preserve the clean teal/navy visual identity (`#075568`, `#116f7c`, `#172b4d`, `#f5f8fa`) while making every screen task-driven, semantically accurate for its backend contract and role permissions, accessible (WCAG 2.1 AA), responsive down to `390px`, and 100% synchronized between Figma and source code.

---

## 2. Project and Architecture Discovery `[Verified]`

### 2.1 Tech Stack & Monorepo Structure
- **Monorepo:** npm Workspaces (`be/`, `fe/`), Node.js `v24.20.0`, Contract-First workflow (`npm run openapi:export` → `openapi.json` → `npm run gen:api` via Orval v8).
- **Frontend (`fe/package.json`):**
  - Framework: **Next.js `16.4.6`** (App Router, Turbopack, Cache Components enabled — dynamic `[ma]` pages use `generateStaticParams` + `<Suspense>`).
  - UI & Styling: **React `19.3.0`**, **Tailwind CSS v4** (`@tailwindcss/turbopack 4.3.3`), **`lucide-react 1.74.0`**, `tailwind-merge 3.7.0`. *(Note: No Radix/shadcn primitive package is installed; `components/ui/*` are custom React components.)*
  - Data & State: **TanStack Query v5** (`@tanstack/react-query 5.107.1`), **Axios `1.21.1`** (cookie auth + 401 refresh mutator in `fe/src/api/mutator/`), **Orval v8** (`fe/src/api/generated/`), **MSW v3** (`fe/src/mocks/`), **Zustand `5.1.0`** (`fe/src/stores/auth-store.ts` — currently write-only / dead read!).
  - Charts / Calendar: **`recharts 3.10.1`** (used in `/dieu-phoi`), **`@fullcalendar/*`** (installed in `package.json`, currently unused in MVP).
- **Backend (`be/`):**
  - **NestJS 12**, **Prisma 6** (PostgreSQL / Supabase), JWT in `httpOnly` `SameSite=Lax` cookies, global `ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true })`, global guard chain `JwtAuthGuard → RolesGuard → OwnershipGuard (@CuaMinh)`.
  - **Implementation Status:** `Auth`, `Users`, `Subjects`, `Tutors`, and `Storage` have live services. `Parents`, `Students`, and `Requests` are `W2-C2` contract stubs returning `501 Not Implemented` (`W2-BE2` in progress).

### 2.2 Frontend Layouts, Routing & Data Layers
| Layer | Path | Guard / Auth | Layout Chrome | Data Source |
|---|---|---|---|---|
| Root | `fe/src/app/layout.tsx` | None (`AppProviders`) | Fonts (`Inter`, `Be Vietnam Pro`, `Fredoka`) | Global QueryClient + MSW init |
| Public & Auth | `/`, `/dich-vu-hoc-phi`, `/ho-so-gia-su`, `/ung-tuyen-gia-su`, `/yeu-cau-tim-gia-su`, `/login`, `/register`, `/welcome` | Auth pages redirect if logged in; `/ho-so-gia-su` missing from `PUBLIC_ROUTES` | `PublicNavbar` + `PublicFooter` or `BrandPanel` | `/login`, `/register`, `/welcome` = Real API; others = Static or `peasyedu.mock.v1` |
| Coordinator (`(dashboard)`) | `fe/src/app/(dashboard)/layout.tsx` → `/dieu-phoi/*` | **NONE (P0 gap)** | `Sidebar` (`layout/sidebar.tsx`) + `DashboardHeader` | `/dieu-phoi` = Static; `/yeu-cau/*` & `/ho-so/*` = `localStorage` store (`peasyedu.mock.v1`) |
| Family (`(family)`) | `fe/src/app/(family)/layout.tsx` → `/gia-dinh/*` | **NONE (P0 gap)** | `FamilySidebar` (`layout/family-sidebar.tsx`) + `DashboardHeader` | `localStorage` store (`peasyedu.mock.v1`, hardcoded `PH00042`) |
| Admin (`admin`) | `fe/src/app/admin/layout.tsx` → `/admin/*` | `VaiTro.QUAN_LY` (leaks child mount before auth check) | `AdminSidebar` (`admin/sidebar.tsx`) + inline `<header>` | `/accounts` & `/categories` (Subjects) = Real API; `/settings` = `localStorage` (`peasy-mock-db-v1`) |

### 2.3 Role Model Reconciliation: Full Report (8 Roles) vs MVP Backend (4 Roles) `[Verified]`
Per `be/src/common/enums/tai-khoan.enum.ts:1-11` and `be/prisma/seed.ts:26-43`:
- **`QUAN_LY`** merges **Chủ trung tâm (Owner)** + **Quản trị viên (Admin)** + **Kế toán (Accountant)** in MVP. Per Bảng 9, `QUAN_LY` owns `/users` and `/subjects` and is **read-only** on `/requests`, `/parents`, `/students`, and `/tutors`.
- **`DIEU_PHOI`** = **Nhân viên điều phối (Coordinator)**. Sole staff role with write/review/transition authority on `/requests`, `/parents`, `/students`, and `/tutors`.
- **`GIA_SU`** = **Gia sư (Tutor)**. Self-scoped via `@CuaMinh('GIA_SU')`. Account created exclusively through `POST /tutors/apply`.
- **`PHU_HUYNH`** merges **Phụ huynh (Parent)** and **Học viên tự đại diện ≥ 18 tuổi (`BAN_THAN`)** in MVP, self-scoped via `@CuaMinh` through `NguoiThanhToan`.
- **Khách (Guest)** = unauthenticated access to `@Public()` endpoints.

---

## 3. Existing Screen Inventory `[Verified]`

### 3.1 Implemented Frontend Routes (23 Routes) & Figma Mapping
| Screen ID | Screen Name | User Role | Workflow | Source File | Figma Page | Figma Frame (Node ID) | Main Purpose | Key Actions | Status |
|---|---|---|---|---|---|---|---|---|---|
| PUB-01 | Public · Trang chủ | Guest / All | Discovery | `fe/src/app/page.tsx` | Page 1 | `Public · Trang chủ` (`2431:9389`) | Marketing overview, 4-step process, featured tutors, fees, FAQ | Navigate to `/yeu-cau-tim-gia-su`, `/dich-vu-hoc-phi`, `/ho-so-gia-su` | Static UI (hardcoded data) |
| PUB-02 | Public · Dịch vụ và học phí | Guest | Discovery | `fe/src/app/dich-vu-hoc-phi/page.tsx` | Page 1 | `Public · Dịch vụ và học phí` (`2431:9580`) | Reference tuition tiers & comparison | Grade/subject select (broken: discarded), link to `/yeu-cau-tim-gia-su` | Static UI (broken widget) |
| PUB-03 | Public · Hồ sơ gia sư | Guest | Discovery | `fe/src/app/ho-so-gia-su/page.tsx` | Page 1 | `Public · Hồ sơ gia sư` (`2431:9892`) | Showcase single tutor profile (`Nguyễn Minh Anh`) | Link to `/yeu-cau-tim-gia-su` | Static hardcoded mockup (missing from `PUBLIC_ROUTES`) |
| PUB-04 | Public · Yêu cầu tìm gia sư | Guest | Request Intake (6.1) | `fe/src/app/yeu-cau-tim-gia-su/page.tsx` | Page 1 | `Public · Yêu cầu tìm gia sư` (`2431:9639`) | Public first-time tutoring request submission | Submit request to mock store, link to `/register` or `/login` | Mock UI (contract mismatch with `POST /requests/submit`) |
| PUB-05 | Public · Ứng tuyển gia sư | Guest / Tutor | Tutor Apply (6.2) | `fe/src/app/ung-tuyen-gia-su/page.tsx` | Page 1 | `Public · Ứng tuyển gia sư` (`2431:9728`) | Tutor recruitment form | Local state submit only; fake upload divs; pre-checked consents | Mock prototype (no API) |
| AUTH-01 | Tài khoản · Đăng nhập | Unauth | Auth | `fe/src/app/login/page.tsx` | Page 1 | `Tài khoản · Đăng nhập` (`2431:9849`) | Phone/username login via httpOnly cookie | Login (`useAuthLogin`), remember me, placeholder forgot password | Real API (forgot-pw stub) |
| AUTH-02 | Tài khoản · Đăng ký | Unauth | Auth | `fe/src/app/register/page.tsx` | Page 1 | `Tài khoản · Đăng ký` (`2431:9814`) | Parent self-registration; Tutor redirect | Register `PHU_HUYNH` (`useAuthRegister`), redirect Tutor → `/ung-tuyen-gia-su` | Real API |
| AUTH-03 | Chào mừng (Fallback) | `DIEU_PHOI`, `GIA_SU`, `PHU_HUYNH` | Auth Landing | `fe/src/app/welcome/page.tsx` | *None in Figma* | *None* | Temporary post-login holding page | Sign out; auto-redirects `QUAN_LY` → `/admin/settings` | Placeholder (strands active roles) |
| FAM-01 | Gia đình · Danh sách yêu cầu | Parent (`PHU_HUYNH`) | Request Tracking (6.1) | `fe/src/app/(family)/gia-dinh/yeu-cau/page.tsx` | *None in Figma* | *Missing in Figma* | List parent's submitted requests | Create new request, open `/gia-dinh/yeu-cau/[ma]` | Mock store (no auth guard) |
| FAM-02 | Gia đình · Tạo yêu cầu *(Area 01)* | Parent (`PHU_HUYNH`) | Request Intake (6.1) | `fe/src/app/(family)/gia-dinh/yeu-cau/tao/page.tsx` → `components/yeu-cau/yeu-cau-form.tsx` | Page 1 | `Gia đình · Tạo yêu cầu` (`2431:10020`) | Authenticated parent submits tutoring request | Fill form, submit → redirect `/gia-dinh/yeu-cau/[ma]` | Mock store (severe UX & contract issues) |
| A01 / FAM-03 | A01 · Gia đình · Đã gửi yêu cầu *(Area 02)* | Parent (`PHU_HUYNH`) | Request Confirmation & Detail | `fe/src/app/(family)/gia-dinh/yeu-cau/[ma]/page.tsx` → `components/yeu-cau/da-gui-yeu-cau.tsx` | Page 1 | `A01 Gia đình · Đã gửi yêu cầu` (`2431:15096`) | View submitted request summary & status | Back link, redundant `Xem yêu cầu`, `Tạo yêu cầu khác` (no cancel) | Mock store (conflated purpose, redundant CTA) |
| DP-01 | Điều phối · Tổng quan | Coordinator (`DIEU_PHOI`) | Operations Dashboard | `fe/src/app/(dashboard)/dieu-phoi/page.tsx` | Page 1 | `Điều phối · Tổng quan điều phối` (`2431:10518`) | Operational KPIs, 10-week chart, upcoming trials, priority tasks | `+ Tạo yêu cầu`; other buttons/links non-functional | Static mockup (no auth guard) |
| DP-02 | Điều phối · Yêu cầu *(Area 03)* | Coordinator (`DIEU_PHOI`) | Request Triage (6.1) | `fe/src/app/(dashboard)/dieu-phoi/yeu-cau/page.tsx` | Page 1 | `Điều phối · Yêu cầu` (`2431:11158`) | Triage, filter, search, and open tutoring requests | Tabs (5/7), search/filters, pagination (fake total), link to `[ma]` | Mock store (fake scroll bar, fake pagination, weak rows) |
| DP-03 | Điều phối · Tạo yêu cầu thay PH *(Area 01)* | Coordinator (`DIEU_PHOI`) | Request Intake (6.1) | `fe/src/app/(dashboard)/dieu-phoi/yeu-cau/tao/page.tsx` → `components/yeu-cau/yeu-cau-form.tsx` | Page 1 | `Điều phối · Tạo yêu cầu thay phụ huynh` (`2431:11790`) | Staff creates request for existing/new parent via phone/Zalo/center | Select/create parent, pick channel, fill form, save | Mock store (Figma clips CTA & breaks breadcrumb) |
| DP-04 | Quy trình · Chi tiết yêu cầu *(Area 04)* | Coordinator (`DIEU_PHOI`) | Request Processing (6.1/6.3) | `fe/src/app/(dashboard)/dieu-phoi/yeu-cau/[ma]/page.tsx` → `components/yeu-cau/chi-tiet-yeu-cau.tsx` | Page 1 | `Quy trình · Chi tiết yêu cầu` (`2431:11239`) | Review request, advance status, notes, reassign, cancel, launch matching | Advance status, `+ Đề xuất gia sư`, save note, reassign modal, cancel modal | Mock store (cancel missing in Figma, weak UX & RBAC ambiguity) |
| DP-05 | Quy trình · Ghép gia sư theo tiêu chí | Coordinator (`DIEU_PHOI`) | Tutor Matching (6.3) | `fe/src/app/(dashboard)/dieu-phoi/yeu-cau/[ma]/ghep-gia-su/page.tsx` → `components/yeu-cau/ghep-gia-su.tsx` | Page 1 | `Quy trình · Ghép gia sư theo tiêu chí` (`2431:11340`) | Filter/rank tutors, select ≤3, check TT 29 warning, send proposals | Apply filters, select ≤3 tutors, save draft, send proposals, mark not found | Mock store (sidebar active bug, Backlog #5 formula shown) |
| DP-06 | Điều phối · Hồ sơ PH và HV | Coordinator (`DIEU_PHOI`) | CRM Profiles (6.1) | `fe/src/app/(dashboard)/dieu-phoi/ho-so/page.tsx` | Page 1 | `Điều phối · Hồ sơ phụ huynh và học viên` (`2431:10858`) | Search, filter, sort, create parent/student profiles | Search, sort, tabs, `+ Tạo hồ sơ` modal, duplicate phone card | Mock store (fake pagination, permanent duplicate warning) |
| DP-07 | Điều phối · Chi tiết học viên | Coordinator (`DIEU_PHOI`) | CRM Profiles (6.1) | `fe/src/app/(dashboard)/dieu-phoi/ho-so/[ma]/page.tsx` → `components/ho-so/chi-tiet-hoc-vien.tsx` | Page 1 | `Điều phối · Chi tiết học viên` (`2431:11082`) | View/edit student, parent, PDPL consent, classes, history | Inline edit HV, hidden pill toggle for PH, immediate consent radio | Mock store (1:1 limit, leaked spec copy, consent mutability bug) |
| ADM-00 | Admin Index Redirect | Manager (`QUAN_LY`) | Admin | `fe/src/app/admin/page.tsx` | *N/A* | *N/A* | Redirect `/admin` → `/admin/settings` | Server redirect | Real |
| ADM-01 | Quản trị · Tài khoản | Manager (`QUAN_LY`) | Access Control | `fe/src/app/admin/accounts/page.tsx` | Page 1 (loose) | `Quản trị · Tài khoản` (`2431:17942`) | Manage staff & user accounts | Create, edit, lock/unlock accounts (no search/filter/pagination) | Real API (hardcoded `Chờ kích hoạt: 0`, discarded lock reason) |
| ADM-02 | Quản trị · Danh mục dùng chung | Manager (`QUAN_LY`) | Catalogs | `fe/src/app/admin/categories/page.tsx` | Page 1 (loose) | `Quản trị · Danh mục dùng chung` (`2431:18074`) | CRUD subjects; view grade levels & areas | Add/edit/toggle/delete subjects (no delete confirmation) | Hybrid (Real Subjects API; static Levels/Areas) |
| ADM-03 | Quản trị · Cài đặt và phân quyền | Manager (`QUAN_LY`) | Settings & RBAC | `fe/src/app/admin/settings/page.tsx` | Page 1 | `Quản trị · Cài đặt và phân quyền` (`2431:14702`) | Edit center display info, view 8-role matrix | Save to localStorage mock, view static matrix | Mock/Static (leaks `"(mock)"` in toast) |

### 3.2 Major Figma-Only Screens (Not Yet Implemented in Code — Planned for W2–W4 & Backlog) `[Verified]`
- **Auth:** `Tài khoản · Quên mật khẩu` (`2431:9873`) — referenced by `/login` error copy, no route in code.
- **Parent & Student (W3–W4):** `Gia đình · Tổng quan` (`2431:9941`), `Gia đình · So sánh ba gia sư` (`2431:10117`), `Gia đình · Xác nhận học thử` (`2431:10253`), `A03/A05/A06/A09/A11`, `Gia đình · Lịch và báo nghỉ` (`2431:18502`), `Gia đình · Chi tiết phiếu học phí` (`2431:10349`), `Gia đình · Công nợ và lịch sử thanh toán` (`2431:18574`), `Gia đình · Đánh giá gia sư` (`2431:10402`), `Học viên · Góc học tập` (`2431:10461`).
- **Coordinator (W2-FE1, W3–W4):** `Điều phối · Hồ sơ ứng tuyển` (`2431:10661`), `Điều phối · Xác minh ứng viên` (`2431:10740`), `Quy trình · Hồ sơ gia sư` (`2431:11510`), `A02/A04/A07/A08`, `Quy trình · Lên lịch học thử` (`2431:11585`), `Quy trình · Tạo lớp chính thức` (`2431:11676`), `Điều phối · Danh sách lớp học` (`2431:11917`), `Chi tiết lớp học` (`2431:12013`), `Lịch tuần` (`2431:12248`), `Điểm danh buổi học` (`2431:12376`), `S05 · Trùng lịch` (`2431:16651`).
- **Tutor Portal (W2-FE2, W3–W4):** 7 frames in Section `05 · Gia sư` (`2431:12985`) + 2 loose frames (`2431:18748`, `18820`).
- **Finance / Accounting (W4-FE2):** 7 frames in Section `06 · Tài chính` (`2431:13539`) + `S06–S09` (`2431:16729–17006`).
- **Admin / Owner (W4 / Backlog):** `Quản trị · Báo cáo trung tâm` (`2431:14338`) + 3 sub-reports, `Khung giá`, `Phê duyệt ngoại lệ`, `Nhật ký thay đổi`, `Nhật ký truy cập`, `Sao lưu dữ liệu`, Modals `G01–G06`, `D01–D07`, `B01–B07`, `N01`.
- **Responsive Mobile (`390px`):** 8 frames in Section `10 · Web thích ứng (390 px)` (`2431:17091`) + 2 loose `350px` modal frames (`2431:19146`, `2431:19152`).

---

## 4. Existing Figma Inventory `[Verified]`

### 4.1 File Structure (`SE100 – Gia sư (Copy)`, `fileKey: LZg8LmKaYFfRGqSFH8gBg3`)
| Page | Node ID | Top-Level Nodes | Summary | Structural Issues `[Issue]` |
|---|---|---|---|---|
| `Page 1` | `0:1` | 41 top-level nodes (14 Sections, 26 loose Frames, 1 stray Rectangle) | Contains ALL **127 product frames**, all shared components, AND an obsolete `Đối chiếu · Trước & Sau nâng cấp` comparison section (`2431:19159`) | Monolithic single page causes slow canvas navigation; 26 loose frames sit outside sections (`Quản trị · Tài khoản`, `G01–G06`, `B01–B07`, `N01`, parent/tutor self-service screens, 2 mobile dialogs); stray ungrouped image `2431:9387` at `(0, 2756)`. |
| `Review (Không thuộc sản phẩm)` | `2198:5751` | 2 Sections (19 review matrices `R00–R07`, `A13`, Before/After log + 27 screen review notes) | Internal review & traceability audit notes from earlier design review | Still references old brand name `"Trung tâm Gia sư ABC"` (`2236:28274`, `2236:29516`); not linked to current W2-C2 contract changes. |

### 4.2 Product Sections & Canvas Defects on `Page 1`
| Section Name | Node ID | Frames | Confirmed Canvas / Layout Defects `[Issue]` |
|---|---|---|---|
| `01 · Khách & tài khoản` | `2431:9388` | 8 | **Overlap:** `Tài khoản · Đăng ký` (`2431:9814`) and `Public · Hồ sơ gia sư` (`2431:9892`) sit at identical coordinates `(6360, 120)`. |
| `02 · Gia đình & học viên` | `2431:9940` | 7 | **Missing screen:** No `Gia đình · Danh sách yêu cầu` frame; Sidebar `"Yêu cầu gia sư"` jumps straight to `Tạo yêu cầu`. |
| `03 · Điều phối · Tiếp nhận đến mở lớp` | `2431:10517` | 12 | **Overlap:** `Quy trình · Ghép gia sư theo tiêu chí` (`2431:11340`) and `Điều phối · Tạo yêu cầu thay phụ huynh` (`2431:11790`) sit at identical `(3240, 1740)`. `2431:11790` clips bottom CTA button & has breadcrumb `"Gia đình / Yêu cầu / Yêu cầu"`. `2431:11158` has fake scroll bar & stray text `"Lớp đang tạm dừng"`. |
| `04 · Điều phối · Lớp & buổi học` | `2431:11916` | 13 | **Overlap:** `Điều phối · Chi tiết lớp nhóm` (`2431:12107`) and `Điều phối · Chi tiết lớp học trực tuyến` (`2431:12891`) overlap at `(3240, 120)`. `2431:11917` has fake scroll bar. |
| `05 · Gia sư` | `2431:12985` | 7 | 2 tutor frames (`2431:18748`, `18820`) sit loose outside this section. |
| `06 · Tài chính` | `2431:13539` | 7 | **3 frames** (`2431:13540`, `13679`, `13886`) contain the fake horizontal scroll progress bar. |
| `07 · Chất lượng & quản trị` | `2431:14174` | 10 | 3 report frames (`2431:14759`, `14865`, `14989`) overflow outside section width `11040`; 4 Admin screens (`2431:17942–18293`) + 6 modals (`G01–G06`) sit loose outside this section. |
| `08 · Hành trình A01–A12` | `2431:15095` | 12 | `A01` (`2431:15096`) wraps H1 awkwardly and has duplicate navigation to `Gia đình · Tổng quan`; `A05` jumps directly across roles into Coordinator `A07`. |
| `09 · Kịch bản S01–S09` | `2431:16445` | 10 | All `1440px` vertical frames; includes `S06` variant frame. |
| `10 · Web thích ứng (390 px)` | `2431:17091` | 8 | **Overlap:** `Web thích ứng · Báo nghỉ buổi học` (`2431:17474`) overlaps `Web thích ứng · Menu` (`2431:17508`); 4 frames overflow section width (`2160`); 2 loose mobile modal frames (`2431:19146`, `19152`) are `350px` instead of `390px`. |
| `Sidebar · Hệ thống dùng chung` | `2431:17530` | 27 comps | `Sidebar` ComponentSet (`2431:17568`) has 7 roles (vs 4 MVP roles); `Điều phối` has redundant `"Ghép gia sư"` & duplicate `"Hồ sơ gia sư"`/`"Gia sư"`; `Chủ trung tâm` has 19 items overflowing `1024px`; `Quản trị viên` omits `Danh mục dùng chung`. |
| `Thành phần dùng chung` | `2431:19049` | 25 comps | Buttons split into 6 separate components with mismatched heights (`44px` vs `46px`) & radii (`8px` vs `10px`); Badges split into 5 components; `Ô nhập` (`2431:19063`) lacks Focus/Read-only/Textarea/Select variants and hardcodes helper text; `Bảng / Dòng` lacks Hover/Selected/Clickable variants (and tables on frames like `2431:11158` don't even use it—they use raw newline-separated text columns + transparent `Hotspot` rectangles!). |
| `11 · Hộp thoại & trạng thái thao tác` | `2431:17830` | 7 | Dialog frames (`D01–D07`) use `layoutMode: NONE` (no Auto Layout). |
| `Đối chiếu · Trước & Sau nâng cấp` | `2431:19159` | 10 | Obsolete before/after comparison frames cluttering the main product page. |

### 4.3 Variables, Styles & Prototype Flows
- **Variables (4 collections, 181 total):**
  - `Theme · Navy Turquoise Blue-gray` (`VariableCollectionId:2085:42`): **56 color variables**, single mode `Default`. **45 of 56 have `scopes: ["ALL_SCOPES"]`** polluting every Figma picker. Slight token drifts vs `globals.css`: Figma `Neutral/500 = #576b80` vs CSS `--color-text-muted = #52677d`; Figma `Border/Focus = #168b9a` vs CSS `--ring = #116f7c`; Figma `Warning/Default = #e6a23c` vs CSS `--color-warn-dot = #b2730d`.
  - 3 prototype state collections (`2202:23438`, `2202:23440`, `2202:23451` — 125 variables) power interactive Figma prototype toggles.
- **Styles:** **0 Paint Styles**, **0 Effect Styles**, only **6 Text Styles** (all `Be Vietnam Pro` Display/Heading 20–48px; zero `Inter` Body/Label/Caption/Table text styles!).
- **Prototype Flows (8 starting points):** `0 · Đăng nhập`, `1 · Phụ huynh`, `2 · Học viên`, `3 · Điều phối`, `4 · Gia sư`, `5 · Kế toán`, `6 · Chủ trung tâm`, `7 · Quản trị viên`. **Broken/flawed links:** `A01` duplicate nav to `Gia đình · Tổng quan`; `A03` duplicate nav to `Tổng quan`; `Gia đình · Xác nhận học thử` (`2431:10253`) is a dead end (0 non-nav links); `A05` (Parent) jumps directly to `A07` (Coordinator); `Public · Yêu cầu` submit links to `Đăng ký` instead of confirmation.

---

## 5. Comprehensive UX/UI Audit `[Issue]`

### 5.1 Unnecessary UI and Decorative Components
- **Fake horizontal-scroll progress bar (`ISS-012`):** `dieu-phoi/yeu-cau/page.tsx:221-226` + 5 Figma frames (`2431:11158`, `11917`, `13540`, `13679`, `13886`). Static teal bar + Figma spec text that communicates zero live scroll state and misnames the last column. **Verdict: Remove completely.**
- **In-box redundant helper text (`ISS-019`):** `"Ngân sách hợp lệ: tối đa lớn hơn tối thiểu."` rendered inside the max-budget input border (`yeu-cau-form.tsx:473-477`, Figma `2431:10020`, `2431:11790`). **Verdict: Remove.**
- **Parent marketing box on Coordinator form (`ISS-019`):** `"Gia đình sẽ được hỗ trợ thế nào?"` shown to internal Coordinators (`yeu-cau-form.tsx:716-726`, Figma `2431:11790`). **Verdict: Remove in Coordinator mode.**
- **Permanent duplicate-phone panel on Profiles list (`ISS-028`):** `dieu-phoi/ho-so/page.tsx:244-302` & Figma `2431:10858` permanently show a duplicate warning for `PH00042` below the table even though `TaoHoSoModal` already validates duplicates in real time. **Verdict: Remove from list page; keep inside modal.**
- **Redundant green dots beside checkboxes (`ISS-036`):** `ghep-gia-su.tsx:218` & Figma `2431:11340` render `● ☑` on every tutor card. **Verdict: Remove dot.**
- **Oversized confirmation header & duplicate CTA on A01 (`ISS-020`):** `da-gui-yeu-cau.tsx:85,165` & Figma `2431:15096`. **Verdict: Replace with compact detail header + one-time post-submit banner; delete `Xem yêu cầu YC01024`.**
- **Leaked Figma/dev copy (`ISS-028`, `ISS-043`):** `"Khi chưa có ghi nhận: hiển thị..."` (`chi-tiet-hoc-vien.tsx:214`), `"(mock)"` (`admin/settings/page.tsx:167`), `"Đã lưu bản nháp."` (`ung-tuyen-gia-su/page.tsx:58`), hardcoded `"Chờ kích hoạt: 0"` (`admin/accounts/page.tsx:91`). **Verdict: Remove all.**

### 5.2 Form UX and Input Semantics
- **Combined & unrestricted inputs (`ISS-004`, `ISS-039`):** `"2 buổi / tuần · 90 phút"` (`yeu-cau-form.tsx:437`), `"Lớp 8 · THCS Đống Đa"` & `"90 phút · 2 buổi / tuần"` (`yeu-cau-tim-gia-su/page.tsx:62,73`), free-text dates (`batDau`, `ngaySinh` in `ung-tuyen-gia-su/page.tsx:89`), free-text CCCD/subjects/fees (`ung-tuyen-gia-su/page.tsx:131-368`).
- **Rigid availability checkboxes (`ISS-003`):** Only 2–6 hardcoded slots (`yeu-cau-form.tsx:27-33,397-427`) vs BE `KhungGioMongMuonDto` (`thu: 1..7`, `gioBatDau`, `gioKetThuc`).
- **Unrelated fields sharing a row (`ISS-018`):** `Khu vực học *` + `Hình thức` + `Hình thức lớp` crammed on one row (`yeu-cau-form.tsx:329-384`).
- **Pre-errored & pre-filled anti-patterns (`ISS-009`, `ISS-019`):** `yeu-cau-form.tsx:111-118` shows red error on untouched `diaChi`; all request & tutor application forms pre-fill fake identities and pre-check PDPL consent (`dongY: true`).
- **Missing TT 29/2024 client filtering (`ISS-005`):** Request forms and `/dich-vu-hoc-phi` allow `Tiểu học` + cultural subjects (`Toán`/`Ngữ văn`/`Vật lý`), guaranteed `400` from BE.
- **Silently discarded inputs (`ISS-040`, `ISS-041`):** `LockDialog` requires `"Lý do thao tác"` (`account-dialogs.tsx:379-392`) and discards it; `/dich-vu-hoc-phi` discards `grade`/`subject` on CTA click (`dich-vu-hoc-phi/page.tsx:194`).

### 5.3 Layout and Information Hierarchy
- **Excessive card nesting & repeated data (`ISS-029`):** `chi-tiet-yeu-cau.tsx:116-156` splits one request across 3 left cards that repeat `Học viên`, `Khu vực`, `Lịch mong muốn`, and `Mục tiêu` 2–3 times.
- **Hidden Parent info behind non-obvious badge (`ISS-037`):** `chi-tiet-hoc-vien.tsx:123-130,182-199` hides Parent contact details until the user clicks a top-right blue pill badge (`PH: Trần Thu Hà · PH00042`).
- **Inconsistent Page Titles & CTA Placement (`ISS-043`):** `dieu-phoi/yeu-cau` hides `<h1>` (`sr-only`) and puts `+ Tạo yêu cầu` in `DashboardHeader`, whereas `dieu-phoi/ho-so` renders `32px` visible `<h1>` + `+ Tạo hồ sơ` inside `<main>`, and `admin/accounts` uses `24px` `PageHeading` while `admin/settings` uses `32px` `font-normal`.
- **Inconsistent Modal Button Alignment:** `account-dialogs.tsx:215` & `category-dialog.tsx:230` left-align `[Primary] [Hủy]`, while `chi-tiet-yeu-cau.tsx:302` & `tao-ho-so-modal.tsx:96` right-align `[Hủy] [Primary]`.

### 5.4 Navigation and Information Architecture
- **Redundant `"Ghép gia sư"` sidebar item (`ISS-016`):** Disabled (`href: null`) in `sidebar.tsx:43` yet steals active state from `"Yêu cầu"` on `/dieu-phoi/yeu-cau/[ma]/ghep-gia-su`.
- **Broken breadcrumb (`ISS-025`):** `/dieu-phoi/yeu-cau/tao` displays `"Gia đình / Yêu cầu / Yêu cầu"` (`dashboard-header.tsx:28`, Figma `2431:11790`), and breadcrumbs are non-clickable `<p>` elements.
- **Duplicate/dead sidebar entries:** 9/12 Coordinator items and 8/9 Family items are disabled `"Sắp có"` entries; Figma Coordinator sidebar splits `"Hồ sơ gia sư"` & `"Gia sư"`, Family splits `"Yêu cầu gia sư"` & `"Chọn gia sư"`, Accountant splits `"Phiếu học phí"` / `"Học phí"` / `"Công nợ"`.
- **Stranded post-login landing (`ISS-011`):** `homeForRole` (`lib/auth-labels.ts:72-74`) routes `DIEU_PHOI` and `PHU_HUYNH` to `/welcome` placeholder instead of `/dieu-phoi` and `/gia-dinh/yeu-cau`.
- **Missing Sign Out (`ISS-024`):** Coordinator and Family portals have no Logout control anywhere.

### 5.5 CTA and Interaction Design
- **Destructive action disguised as body text (`ISS-007`):** `"Hủy yêu cầu này"` (`chi-tiet-yeu-cau.tsx:277`) is `text-xs text-[#52677d]` with no destructive color/border at rest; absent in Figma `2431:11239`.
- **Unconfirmed destructive deletion (`ISS-040`):** `"Xóa môn"` (`category-dialog.tsx:236-245`) immediately calls `DELETE` without confirmation; toggling consent radio `"Không"` (`chi-tiet-hoc-vien.tsx:207-208`) immediately wipes consent metadata without confirmation.
- **Ambiguous table row affordance (`ISS-015`):** `dieu-phoi/yeu-cau/page.tsx:198-215` highlights full row on hover, yet only column 1 text is a `<Link>` (unstyled at rest).
- **Borderless/focusless textarea (`ISS-017`):** `Ghi chú nội bộ` (`chi-tiet-yeu-cau.tsx:159-171`) & `Lời nhắn cho gia đình` (`ghep-gia-su.tsx:266-276`) have `bg-transparent focus:outline-none` inside a shared label box.
- **Dead interactive lookalikes (`ISS-043`):** `/dieu-phoi` renders `"01/11–24/11/2026"`, `"Xuất báo cáo"`, `"Mở hàng đợi xác minh →"`, `"Ghép gia sư theo tiêu chí →"`, `"Xem báo cáo chất lượng →"` with zero handlers.

### 5.6 Business Logic and Role Permissions
- **Unprotected Coordinator & Family layouts (`ISS-001`):** Zero auth/role checks in `(dashboard)/layout.tsx` & `(family)/layout.tsx`.
- **Pre-auth query leak (`ISS-002`):** `admin/layout.tsx:33-36` mounts `{children}` inside `hidden={!granted}`, firing API calls before role verification; `use-auth-session.ts:45` trusts stale `localStorage` cache as `ready`.
- **Cross-role notification leakage (`ISS-045`):** `DashboardHeader` shows internal Coordinator notifications on Parent pages.
- **Invalid cancellation & reassignment windows (`ISS-007`, `ISS-008`):** `chi-tiet-yeu-cau.tsx` enables Cancel & Reassign on `DA_DE_XUAT` / `DANG_HOC_THU` (BE returns `409` outside `MOI | DA_TU_VAN | DANG_TIM_GS`), and Parent has no cancel button despite BE authorization.
- **Coordinator reassignment governance & contract gaps (`ISS-008` / `OQ-01` `[Confirmed]`):** BE `@Roles(DIEU_PHOI)` currently lets any coordinator reassign any request without `lyDo`; business confirmed: **unassigned requests may be claimed by any `DIEU_PHOI`, assigned requests may ONLY be handed off by the currently assigned `DIEU_PHOI` with mandatory `lyDo` (`[BE Change Needed]`), and `QUAN_LY` stays strictly read-only in MVP**.
- **Consent immutability violation (`ISS-006`):** `chi-tiet-hoc-vien.tsx:201-216` puts consent on Student and lets staff toggle it off; BE stores consent on `PhuHuynh` and makes it immutable via `PATCH /parents/:id`.
- **Public duplicate-phone auto-merge conflict (`ISS-006`):** `yeu-cau-tim-gia-su/page.tsx:144` silently merges onto an existing parent by phone, whereas BE `POST /requests/submit` strictly rejects duplicate phone with `409` to prevent account takeover.

### 5.7 Terminology and Microcopy — Canonical Vietnamese Terminology Table
Observed punctuation/copy anti-patterns (`ISS-042`): trailing periods in headings (`app/page.tsx:265,328,386,524`, `login/page.tsx:87`, `register/page.tsx:102`, `public-footer.tsx:52`) and short labels; decorative arrows (`→`, `←`, `↔`, `↓`) inside buttons and metadata (`Trần Thu Hà → Lê Hoàng Nam`); pervasive middle dots (`·`) and Unicode pseudo-icons (`●`, `○`, `✓`, `ⓘ`).

| Business Concept | Current Variations Observed `[Verified]` | Recommended Canonical Term `[Proposed]` | Notes |
|---|---|---|---|
| Tutoring Request (entity) | `Yêu cầu`, `Yêu cầu gia sư`, `Yêu cầu tìm gia sư`, `Nhu cầu đã gửi`, `Nhu cầu` | **Yêu cầu tìm gia sư** (page/module) / **Yêu cầu** (compact nav/badge/column) | Never switch to `Nhu cầu` for the same entity (use `Thông tin nhu cầu học` only for the academic needs subsection). |
| Request Creation Form | `Tìm gia sư phù hợp cho con`, `Kể chúng tôi nghe điều con cần`, `Tạo yêu cầu thay phụ huynh` | **Tạo yêu cầu tìm gia sư** (Parent) · **Đăng ký tìm gia sư** (Public) · **Tạo yêu cầu hộ phụ huynh** (Coordinator) | Clear role-specific verb; avoid vague marketing titles on internal portal forms. |
| Parent's Request Detail | `Đã gửi yêu cầu tìm gia sư` (H1), `Nhu cầu đã gửi` (Card), `Xem yêu cầu YC01024` (CTA) | **Chi tiết yêu cầu** (or **Yêu cầu [Mã]**) | Show `"Đã gửi yêu cầu thành công"` only as a one-time post-submit banner (`?submitted=1`). |
| Coordinator Role | `Điều phối`, `NV Điều phối`, `Nhân viên điều phối`, `Điều phối viên` | **Điều phối viên** (prose/UI) / **Điều phối** (short sidebar/badge) | Align with `VaiTro.DIEU_PHOI`. |
| Manager / Admin Role | `Quản lý`, `Quản trị viên`, `Quản trị truy cập`, `Chủ trung tâm` | **Quản lý** (MVP `VaiTro.QUAN_LY` label) + module title **Quản trị hệ thống** | Explicitly note in Settings matrix which capabilities belong to `QUAN_LY` in MVP vs 8-role target. |
| Parent & Student CRM | `Gia đình` (sidebar), `Hồ sơ phụ huynh và học viên` (list), `Học viên / Chi tiết học viên` (detail) | **Phụ huynh & học viên** (sidebar & list) / **Chi tiết hồ sơ** (detail) | Avoid colliding `"Gia đình"` (Parent portal name) with Coordinator's CRM module. |
| Tutor Application CTA | `Trở thành gia sư` (Navbar), `Ứng tuyển gia sư` (Footer), `Đi tới trang Ứng tuyển Gia sư →` (Register) | **Ứng tuyển gia sư** (consistent across Navbar, Footer, Register; no `→`) | Matches route `/ung-tuyen-gia-su`. |
| Study Mode | `Tại nhà gia đình`, `Tại nhà`, `Gia sư 1:1 tại nhà học viên`, `Trực tuyến`, `Online` | **Tại nhà** · **Trực tuyến** | Short, crisp, matches `HinhThucHoc` (`TAI_NHA`, `ONLINE`). |
| Session Schedule | `Khung giờ có thể học`, `Lịch mong muốn`, `Lịch khả dụng`, `Lịch rảnh trùng khớp` | **Lịch học mong muốn** (Request) · **Lịch rảnh** (Tutor) | Distinguish student demand vs tutor supply cleanly. |
| Cancel Request CTA | `Hủy yêu cầu này` (muted text) | **Hủy yêu cầu** (destructive-outline button) | Concise verb + noun, styled clearly as destructive. |

### 5.8 Tables, Lists, and Pagination
- **7+ hand-rolled tables, 0 uses of `DataTable` (`ISS-031`):** Header backgrounds vary across `#eaf0f5` (`yeu-cau`), `#f5f8fa` (`ho-so`), `#f1f5f9` (`dieu-phoi`, `admin/settings`), and white (`admin/accounts`). Column 1 headers are inconsistently `font-semibold` while other headers are `font-normal`.
- **Unjustified pagination (`ISS-013`):** Both `/dieu-phoi/yeu-cau` and `/dieu-phoi/ho-so` render pagination (`1 2 3`) for 8 mock rows by inflating `total` with hardcoded Figma totals (`86` and `24`), yielding dead empty pages 2–3. Conversely, `/admin/accounts` fetches ALL pages (`pageSize: 100`) into an unsearchable, unpaginated table.
- **Missing status tabs (`ISS-010`):** `/dieu-phoi/yeu-cau` omits `DA_TU_VAN`, `DANG_TIM_GS`, and `HUY`.

### 5.9 Visual Consistency and Design System
- **3 competing CSS token vocabularies in `globals.css` (`ISS-035`):** Shadcn tokens (`border-border`, `bg-card`), custom tokens (`border-line`, `text-ink`), and hardcoded hex (`border-[#dce4eb]`, `border-[#dbe4eb]`, `text-[#172b4d]`).
- **Button & radius drift (`ISS-033`):** Figma buttons mix `h: 44px`/`46px` and `r: 8px`/`10px`; cards mix `r: 10px` (`Thẻ KPI`, `admin/*`), `12px` (`yeu-cau/*`), `14px` (`Thẻ hành động ưu tiên`).
- **Status color collapse (`ISS-027`):** 4 distinct request statuses (`MOI`, `DA_TU_VAN`, `DANG_TIM_GS`, `DANG_HOC_THU`) share identical gray `#52677d` dots.

---

## 6. Detailed Issue Register `[Verified]` `[Issue]`

> **Priority Key:** **P0** Critical (wrong business logic, invalid permissions, broken workflow, security/data leak) · **P1** High (major usability or contract gap on core tasks) · **P2** Medium (noticeable UX/visual/systemic inconsistency) · **P3** Low (cosmetic polish).

| Issue ID | Screen / Component (Code & Figma) | Current Behavior / Appearance | Specific Problem | Why Problematic | User Impact | Business Impact | Root Cause | Recommended Direction | Priority |
|---|---|---|---|---|---|---|---|---|---|
| **ISS-001** | `(dashboard)/layout.tsx`, `(family)/layout.tsx` | Layouts render children immediately without checking auth or role | Zero authentication or RBAC guard on Coordinator & Family portals | Any guest or wrong role can navigate directly to `/dieu-phoi/*` or `/gia-dinh/*` | Wrong-role UI exposure; broken experience when connected to real 401/403 APIs | Unauthorized operational screen access | MVP layouts built before `RoleGuard` | Create shared `RoleGuard` wrapping both layouts (`DIEU_PHOI` / `QUAN_LY` read-only; `PHU_HUYNH`) | **P0** |
| **ISS-002** | `admin/layout.tsx:33-36`, `use-auth-session.ts:45` | Renders `{children}` inside `hidden={!granted}`; trusts stale localStorage cache as `ready` | Protected admin queries fire before session verification | Triggers premature API calls/403 errors and flashes stale role state | Potential unauthorized fetch attempts on shared devices | Security hygiene defect | Conditional hiding instead of conditional mounting | Mount `{granted && children}` only after `/auth/me` confirms session | **P0** |
| **ISS-003** | `yeu-cau-form.tsx:27-33,397-427`, `yeu-cau-tim-gia-su/page.tsx:433`, Figma `2431:10020`, `11790`, `9639` | 2 fixed schedule checkboxes (+4 hidden) or regex-parsed plain text | Users cannot select arbitrary days, multiple same-day windows, or custom start/end times | Violates BE `KhungGioMongMuonDto` (`thu: 1..7`, `gioBatDau`, `gioKetThuc`, non-overlapping) | Parents cannot express real availability; coordinators must re-call | Blocks API integration (`W2-BE2`) & matching accuracy | Figma mocked 2 static checkboxes | Build shared `AvailabilityIntervalPicker` with add/edit/remove, overlap check, ISO `thu` | **P0** |
| **ISS-004** | `yeu-cau-form.tsx:99,437`, `yeu-cau-tim-gia-su/page.tsx:73,448`, Figma `2431:10020`, `11790`, `9639` | Single free-text input `"2 buổi / tuần · 90 phút"` | Merges two independent integer fields into unrestricted text with no unit or bounds | Cannot map safely to BE `soBuoiMoiTuan (1..7)` & `thoiLuongPhut (1..1440)` | Users type unparseable strings; calculation/matching fails | Direct contract failure on API integration | Copied static Figma text box | Split into `Số buổi mỗi tuần` (`1–7` stepper) + `Thời lượng mỗi buổi` (`60/90/120` presets + custom minutes) | **P0** |
| **ISS-005** | `yeu-cau-form.tsx:18-26`, `dich-vu-hoc-phi/page.tsx:159-192`, `data.ts:88` | Static subjects allow `Lớp 1–5` (`TIEU_HOC`) + `Toán`/`Ngữ văn`/`Vật lý`; fixture `YC01021` is `Toán lớp 5` | Violates Circular 29/2024 (TT 29/2024): primary students only allowed `NANG_KHIEU_KY_NANG` | BE rejects `TIEU_HOC` + non-skill subjects with `400 Bad Request` | Users complete entire form only to fail submission | Regulatory compliance breach (TT 29/2024) | Hardcoded subject list instead of `GET /api/subjects` | Load subjects from `/api/subjects`, cascade filter by `capHoc`, fix seed fixture `YC01021` | **P0** |
| **ISS-006** | `yeu-cau-tim-gia-su/page.tsx:57-168`, `chi-tiet-hoc-vien.tsx:104-115,201-216`, Figma `2431:9639`, `11082` | Public form lacks `matKhau`, `loaiDangKy`, `ngaySinh`, `capHoc` & auto-merges duplicate phone; Student detail toggles consent `Có↔Không` | Direct conflict with BE `POST /requests/submit` (`409` on dup phone, atomic account creation) & immutable `PhuHuynh` consent | Auto-merging by unverified phone allows account hijacking; toggling consent fails BE `PATCH` | Broken public intake & invalid PDPL audit trail | Legal/security defect & failed BE integration | Mock store written independently of `W2-C2` | Align public form with `SubmitRequestDto` (handle `409` → prompt login); make consent read-only after creation | **P0** |
| **ISS-007** | `chi-tiet-yeu-cau.tsx:90,273-281`, `da-gui-yeu-cau.tsx`, Figma `2431:11239`, `15096` | Coordinator cancel is plain gray text (`#52677d`), missing in Figma, enabled on `DA_DE_XUAT`/`DANG_HOC_THU`; Parent has no cancel button | Destructive action lacks affordance; status gate violates BE `409` rule; Parent lacks BE-authorized cancel | Coordinators miss cancel or hit `409`; Parents cannot cancel pending requests | Frustration, accidental/blocked cancellations | Mismatch with BE `PATCH /requests/:id/status` contract | Ad-hoc button added in code without Figma sync | Style as `destructive-outline` button + confirmation modal; gate strictly to `MOI\|DA_TU_VAN\|DANG_TIM_GS`; add to Figma & Parent detail | **P0** |
| **ISS-008** | `chi-tiet-yeu-cau.tsx:208-216,285-308`, Figma `2431:11239` | Any coordinator can reassign request (even in `DA_DE_XUAT`/`DANG_HOC_THU`) with optional `lyDo`; Figma/code mismatch payload | Reassignment outside first 3 statuses returns `409`; `UpdateRequestDto` currently lacks `lyDo` & owner-only handoff check | Unauthorized or failed reassignments disrupt ownership accountability | Confusing transfer UX & API errors | Operational ownership breach `[Confirmed: OQ-01]` `[BE Change Needed]` | BE contract lacked owner-only handoff check & `lyDo`; FE ignored status gate | Gate to `MOI\|DA_TU_VAN\|DANG_TIM_GS`; if unassigned, any `DIEU_PHOI` sees `"Nhận phụ trách"`; if assigned, ONLY current owner `DIEU_PHOI` sees `"Bàn giao phụ trách"` with mandatory `lyDo` (`QUAN_LY` read-only) | **P0** |
| **ISS-009** | `yeu-cau-form.tsx:88-110`, `yeu-cau-tim-gia-su/page.tsx:57-77`, `ung-tuyen-gia-su/page.tsx:14-37` | All 3 intake forms pre-fill fictional person data and pre-check PDPL consent (`true`) | Violates informed consent law (Nghị định 13/2023) & forces users to delete fake text | Users may accidentally submit fake data or invalid consent | High error rate & distrust | Legal compliance risk | Figma demo values copied as React `useState` defaults | Initialize all forms empty (or from real logged-in user session); always default consent checkboxes to `false` | **P0** |
| **ISS-010** | `dieu-phoi/yeu-cau/page.tsx:16-24`, Figma `2431:11158` | Only 5 tabs (`ALL`, `MOI`, `DA_DE_XUAT`, `DANG_HOC_THU`, `THANH_CONG`) | Missing `DA_TU_VAN`, `DANG_TIM_GS`, and `HUY` tabs — hiding `YC01024` (`DANG_TIM_GS`) from status tabs | Coordinators cannot filter to requests ready for tutor matching (`DANG_TIM_GS`) | Slow triage; active requests appear lost | Missed SLA on matching queue | Figma simplified 7 Prisma states to 5 tabs | Support all 7 `TrangThaiYeuCau` statuses in tabs/filters | **P0** |
| **ISS-011** | `lib/auth-labels.ts:72-74`, `welcome/page.tsx` | `homeForRole` routes only `QUAN_LY` → `/admin/settings`; all other roles → `/welcome` | Logged-in `DIEU_PHOI` and `PHU_HUYNH` users are stranded on a placeholder screen | Real implemented workspaces (`/dieu-phoi`, `/gia-dinh/yeu-cau`) are unreachable after login | Dead-end post-login UX | Broken end-to-end demo & production flow | W1 stub never updated after W2 pages merged | Route `DIEU_PHOI → /dieu-phoi`, `PHU_HUYNH → /gia-dinh/yeu-cau`, `QUAN_LY → /admin/accounts` | **P0** |
| **ISS-045** | `components/layout/dashboard-header.tsx:8-24` | Hardcodes 3 Coordinator notifications (`3 hồ sơ gia sư...`, `YC01028`) on BOTH `(dashboard)` and `(family)` layouts | Cross-role internal data leakage to Parent portal | Parents see center internal operations & other families' requests | Confusion & privacy alarm | Data privacy breach | Shared header built with hardcoded coordinator mock array | Scope notifications strictly by role; hide bell or show role-safe empty state until real notification API exists | **P0** |
| **ISS-012** | `dieu-phoi/yeu-cau/page.tsx:221-226`, Figma `2431:11158`, `11917`, `13540`, `13679`, `13886` | Static teal progress bar (`w-11` of `w-24`) + `"↔ Cuộn ngang (màn hình 13 inch)..."` | Meaningless decorative progress bar & leaked Figma design spec note | Confuses users (looks like progress/completion) and misnames last column | Visual clutter & distrust | Unprofessional UI across 5 screens | Figma responsive spec box implemented literally | Delete from code and from all 5 Figma frames | **P1** |
| **ISS-013** | `dieu-phoi/yeu-cau/page.tsx:96-101,228-247`, `dieu-phoi/ho-so/page.tsx:84-89,232-241`, Figma `2431:11158`, `10858` | Pagination renders `1 2 3` for 8 rows using fake totals (`86` / `24`); stays visible for 1 page | Unjustified pagination & broken empty pages 2–3 | Violates progressive disclosure; users click into empty tables | Wasted clicks & contradictory counts | Poor operational credibility | Hardcoded `YEU_CAU_TAB_COUNTS` / `HO_SO_TAB_COUNTS` | Show pagination strictly when `total > pageSize`; use real counts | **P1** |
| **ISS-014** | `dieu-phoi/yeu-cau/page.tsx:249-261`, Figma `2431:11158` | Priority shown as generic light-blue Info box below pagination with hardcoded `12` | Priority resembles dismissible tip, buried below fold, not attached to rows | Coordinators cannot scan urgent requests inside the triage table | Missed urgent start dates / SLA breaches | Slower tutor placement | No priority column/indicator in table | Surface urgency/SLA directly on table rows (derived from `ngayMuonBatDau` / `ngayTiepNhan > 24h`) + quick filter | **P1** |
| **ISS-015** | `dieu-phoi/yeu-cau/page.tsx:198-215`, Figma `2431:11158` | Row background changes on hover, but only col 1 dark text is `<Link>` | Misleading row click affordance; weak visual link cue | Users click anywhere on row and nothing happens | Friction on highest-frequency coordinator task | Reduced throughput | `<Link>` placed only in cell 1 without row click handler or action cue | Make full row clickable (`cursor-pointer`), style `Mã yêu cầu` as brand link, add explicit `Chi tiết` cue | **P1** |
| **ISS-016** | `components/layout/sidebar.tsx:43,103-106`, Figma `2431:17622`, `17703` | `"Ghép gia sư"` is a disabled sidebar item (`href: null`) that activates only on `/yeu-cau/[ma]/ghep-gia-su` | Sub-workflow promoted to dead sidebar destination; breaks `"Yêu cầu"` active state | Violates IA principle that every sidebar item is an independent destination | Confusing navigation & unclickable menu entry | Cluttered sidebar | Figma prototype linked sidebar directly to `YC01024` matching frame | Remove `"Ghép gia sư"` from sidebar in code & Figma; keep `"Yêu cầu"` active on matching sub-route | **P1** |
| **ISS-017** | `chi-tiet-yeu-cau.tsx:158-185`, `ghep-gia-su.tsx:266-276`, Figma `2431:11239`, `11340` | `<textarea className="bg-transparent focus:outline-none">` inside shared label wrapper; `YeuCau` has no `ghiChuNoiBo` in BE | Textarea has no visible boundary or focus state; Request Detail internal note is unsupported in BE | Looks like read-only text box; keyboard users get zero focus indicator; unpersisted notes mislead staff | Missed edits / lost notes on API migration | Data loss & clutter `[Confirmed: OQ-03]` | Copied flat Figma note box without BE backing | **Remove `Ghi chú nội bộ` completely** from Request Detail (FE & Figma `2431:11239`); upgrade `Lời nhắn cho gia đình` (`ghep-gia-su.tsx` / `2431:11340`) to bordered `TextareaField` with focus ring | **P1** |
| **ISS-018** | `yeu-cau-form.tsx:329-384`, Figma `2431:10020`, `11790` | `Khu vực học *` + `Hình thức` + `Hình thức lớp` crammed on one 3-col row; `Khu vực` required even for `ONLINE` | Semantically unrelated controls grouped arbitrarily; breaks `ONLINE` submission | Cluttered uneven heights; forces irrelevant location for online learners | Confusion & form abandonment | Invalid `ONLINE` request friction | Forced 3-column grid to compress height | Group `Hình thức học` first (`Tại nhà` / `Trực tuyến`); hide `Hình thức lớp` in MVP (`OQ-05`); conditionally reveal & require `Địa chỉ` ONLY when `TAI_NHA` | **P1** |
| **ISS-019** | `yeu-cau-form.tsx:111-118,473-477,511-513,716-726`, Figma `2431:10020`, `11790` | Initial-load red error on `diaChi`; positive validation text inside max-budget box; parent marketing card on coordinator form | Excessive/misplaced helper text & premature error state | Creates anxiety on load and visually breaks field alignment | Higher cognitive load & visual fatigue | Lower form conversion | Figma component `Ô nhập` baked in helper text; Figma error frame copied verbatim | Never show errors before blur/submit; remove in-box helper text & coordinator marketing card | **P1** |
| **ISS-020** | `da-gui-yeu-cau.tsx:83-90,112,164-167`, Figma `2431:15096` | Oversized `"Đã gửi yêu cầu tìm gia sư"` H1; redundant `"Xem yêu cầu YC01024"` + `"← Về tổng quan gia đình"` both linking to same page; `"Nhu cầu đã gửi"` drift | Conflates confirmation toast with permanent detail screen; duplicate CTA; inconsistent naming | Users see `"Đã gửi..."` weeks later and click `"Xem yêu cầu YC01024"` expecting detail only to be kicked back to list | Disorientation & broken mental model | Weak parent trust | Figma `A01` was designed as a static flow snapshot, not a persistent route | Convert route to canonical `Chi tiết yêu cầu`; show compact banner only on `?submitted=1`; delete duplicate button; unify term to `Yêu cầu` | **P1** |
| **ISS-021** | `yeu-cau-form.tsx:101-102,449-487`, Figma `2431:10020`, `11790` | 2 budget inputs (`min`, required `max`) vs BE single optional `nganSachMoiBuoi` | UI data model disagrees with Prisma/OpenAPI contract | Min value is dropped on BE save; forcing required `max` contradicts BE optionality | Extra required field for parents | Contract mismatch `[Confirmed: OQ-04]` | Figma designed range before `W2-C2` | Consolidate into **1 single optional `CurrencyField` `Ngân sách dự kiến / buổi`** matching BE `nganSachMoiBuoi` | **P1** |
| **ISS-022** | `yeu-cau-form.tsx:373-382`, `yeu-cau-tim-gia-su/page.tsx:394`, Figma `2431:10020`, `11790`, `9639`, `12107` | Shows `"Học nhóm (2–5 học viên)"` radio option & group class frame `2431:12107` | Contradicts BE cap (`maxItems: 4`) & MVP scope (1:1 only; group is Backlog #7) | Promises a group-class feature unsupported in MVP | Unfulfilled parent expectations | Scope creep `[Confirmed: OQ-05]` | Pre-MVP Figma copy | **Hide `Học nhóm` completely in MVP** (both FE & active Figma forms; move `2431:12107` to `99 · Review, Backlog & Archive`) | **P1** |
| **ISS-023** | `yeu-cau-form.tsx:196`, `gia-dinh/yeu-cau/tao/page.tsx` | Family submit passes `kenh: "Cổng gia đình"` | BE `POST /requests` returns `403 Forbidden` if `PHU_HUYNH` sends `kenhTiepNhan` or `nhanVienPhuTrachId` | Guaranteed failure when wired to real API | Parents cannot submit requests | Broken core flow | Shared handler didn't omit staff-only fields | Omit `kenhTiepNhan` and `nhanVienPhuTrachId` completely from `PHU_HUYNH` payloads | **P1** |
| **ISS-024** | `layout/sidebar.tsx`, `layout/family-sidebar.tsx`, `admin/sidebar.tsx` | 3 duplicated `228px` sidebars; no mobile drawer (crushes `390px` viewport); Coordinator & Family lack Sign Out; hardcoded mock user names | Breaks mobile DoD (`390px`), traps users without Logout, duplicates maintenance | Unusable on phones; inconsistent auth UX across portals | Mobile users cannot operate app; parents/coordinators cannot sign out | Fails SE100 DoD mobile check | Separate devs built per-portal sidebars | Consolidate into single `AppSidebar` with mobile slide-over drawer, real `useAuthSession`, and Sign Out | **P1** |
| **ISS-025** | `dashboard-header.tsx:28,30,50-54`, Figma `2431:11790` | Breadcrumb on `/dieu-phoi/yeu-cau/tao` says `"Gia đình / Yêu cầu / Yêu cầu"`; non-clickable `<p>` | Broken copy-paste breadcrumb; cannot navigate up hierarchy | Disorients coordinator creating a request | Extra clicks to return to list | Inconsistent IA | Copied Figma typo verbatim | Build semantic clickable `<nav aria-label="Breadcrumb">` with accurate hierarchy on all routes | **P1** |
| **ISS-026** | `quy-trinh-stepper.tsx`, `data.ts:48-63`, Figma `2431:11239`, `15096` | Maps `MOI`, `DA_TU_VAN`, `DANG_TIM_GS`, and `HUY` all to Step 0 (`Tiếp nhận`) | Cancelled requests still show active Step 1; `DANG_TIM_GS` never advances visually | Misrepresents true workflow progress | Parents & coordinators misread status | Workflow confusion | Coarse `switch` in `buocHienTai` | Map all active stages accurately; replace stepper with cancelled banner when `HUY` | **P1** |
| **ISS-046** | `chi-tiet-yeu-cau.tsx:201-205` | Shows `"● Đã xác nhận nhu cầu"` whenever `row.trangThai !== "MOI"` | Displays false confirmation badge on `DA_TU_VAN` (not yet confirmed) and `HUY` | Contradicts 2-step state machine (`MOI → DA_TU_VAN → DANG_TIM_GS`) | Coordinator assumes needs are confirmed prematurely | Operational error | Condition checked `!== "MOI"` instead of confirmed stages | Display only when `trangThai ∈ {DANG_TIM_GS, DA_DE_XUAT, DANG_HOC_THU, THANH_CONG}` | **P1** |
| **ISS-027** | `data.ts:29-37`, `dieu-phoi/yeu-cau/page.tsx:209-212` | `MOI`, `DA_TU_VAN`, `DANG_TIM_GS`, `DANG_HOC_THU` all use `#52677d` gray dot | Statuses are visually indistinguishable during scanning | Slows visual triage in list view | Higher cognitive load | Slower request processing | Only 3 dot colors defined for 7 states | Assign distinct accessible `StatusBadge` palettes across all 7 request statuses | **P2** |
| **ISS-028** | `dieu-phoi/ho-so/page.tsx:244-302`, `chi-tiet-hoc-vien.tsx:214,240`, `admin/settings/page.tsx:167` | Permanent duplicate-phone alert for `PH00042` on list page; leaked Figma spec sentence & `"(mock)"` text | Non-functional demo artifacts in live screens | Confuses coordinators into thinking an error occurred on page load | Erodes trust in system reliability | Looks unfinished during evaluation | Figma state illustrations & dev notes copied literally | Remove duplicate card from list (keep inside `TaoHoSoModal`); strip all spec/mock strings | **P2** |
| **ISS-029** | `chi-tiet-yeu-cau.tsx:116-156`, Figma `2431:11239` | 3 left cards repeat `Học viên`, `Khu vực`, `Lịch mong muốn`, `Mục tiêu`; subtitle uses `Trần Thu Hà → Lê Hoàng Nam` | Redundant information & vertical bloat | Forces unnecessary scrolling to review unique request details | Slow review of request details | Lower coordinator efficiency | Summary card duplicated below detail cards | Merge into 2 non-overlapping left cards (`Thông tin học viên & nhu cầu học`, `Lịch học, hình thức & ngân sách`) and drop `Ghi chú nội bộ` (`OQ-03`) | **P2** |
| **ISS-030** | `page.tsx`, `dich-vu-hoc-phi`, `ho-so-gia-su`, `dieu-phoi`, `public-navbar`, `empty-state`, `ung-tuyen-gia-su`, `ui/field.tsx`, `ui/modal.tsx` | 15+ `<Link><Button>` nested interactives; 20+ unassociated `<label>`s; `SelectField`/`TextareaField` omit `aria-describedby`; `Modal` lacks focus trap | Violates HTML5 & WCAG 2.1 AA (2.1.1, 2.4.3, 1.3.1, 4.1.2) | Double Tab stops; screen readers fail to announce labels/errors; Tab escapes modals | Blocks keyboard & assistive-tech users | Fails WCAG AA compliance | Mixed custom markup & incomplete `ui/` primitives | Replace `<Link><Button>` with `<Link className={buttonClasses(...)}>`; fix `field.tsx` & add focus trap in `Modal` | **P2** |
| **ISS-031** | `components/common/data-table.tsx`, `empty-state.tsx`, `loading-skeleton.tsx`, `ui/card.tsx`, `ui/input.tsx`, `ui/logo.tsx` | Shared table/skeleton/card/input have 0 page usages; 7+ hand-rolled tables; 2 Logo wrappers; unused `auth-store.ts` & `root-redirect.tsx` | High code duplication & visual drift across pages | Every screen drifts in spacing, header color, loading & empty states | Inconsistent UX across portals | Higher maintenance cost | Feature screens bypassed W1 shared components | Upgrade & adopt `DataTable`, `EmptyState`, `LoadingSkeleton`, `Field`; remove dead wrappers | **P2** |
| **ISS-032** | Figma `Page 1` (`0:1`): `2431:9814`/`9892`, `11340`/`11790`, `12107`/`12891`, `17474`/`17508`, `19159`, `9387` | 4 overlapping frame pairs; `11790` clips CTA; 26 loose frames; 2 mobile modals `350px` vs `390px`; obsolete Before/After section on Page 1 | Broken Figma canvas hygiene & handoff ambiguity | Developers cannot inspect overlapped frames or tell which frames are active vs archive | Slows design-to-dev handoff | Figma-code drift `[Confirmed: OQ-09]` | All 127 frames appended onto 1 page without organization | Clean 4 overlaps & garbage first (`14.1a`), then split into 4 zero-breakage pages (`01 Design System`, `02 Sản phẩm & Prototype`, `03 Đặc tả Handoff`, `99 Review & Archive`) | **P2** |
| **ISS-033** | Figma `Thành phần dùng chung` (`2431:19049`), `Theme` (`2085:42`) | 6 separate Button comps (`44px`/`46px`, `r:8`/`10`); 5 separate Badge comps; 45 `ALL_SCOPES` variables; 0 Body text styles; 0 Effect styles | Fragmented component library encourages detaching & inconsistent overrides | Designers & devs pick arbitrary heights, radii, and colors | Visual inconsistency across modules | Design system entropy | Components built incrementally without ComponentSet consolidation | Consolidate `Button` & `Badge` ComponentSets, add `Ô nhập`/`Bảng` states, restrict variable scopes, add Inter text styles | **P2** |
| **ISS-034** | Figma prototypes (`2431:15096`, `15327`, `10253`, `15550`, `9639`) | `A01` & `A03` duplicate links; `Xác nhận học thử` dead end; `Public` submit jumps to `Đăng ký`; missing `A01→Điều phối` & `A02→Gia đình` E2E demo bridges | Prototype has duplicate/dead links within roles & incomplete E2E demo bridges | Reviewers hit dead ends on `Xác nhận học thử` or duplicate targets on `A01`/`A03` | Misaligned expectations | Rework during FE implementation `[Confirmed: OQ-09]` | Prototype patched without aligning to W2-C2 flows | Keep all interconnected role/mobile/overlay/Sidebar prototype frames on `02 · Sản phẩm & Prototype Liên Vai Trò`, fix role links & add explicit cross-role demo bridges (`14.4`) | **P2** |
| **ISS-035** | `fe/src/app/globals.css`, all FE pages, Figma `Theme` | 3 CSS token vocabularies + hex drifts (`#576b80` vs `#52677d`, `#168b9a` vs `#116f7c`, `#dbe4eb` vs `#dce4eb`) | No single source of truth for colors, radii, or borders | Changing a token updates only a fraction of the app | Subtle visual disharmony | Slow styling updates | Parallel W1/W2 commits used different Tailwind classes | Standardize 1 canonical token layer in `globals.css` matched 1:1 to Figma Variables | **P2** |
| **ISS-036** | `ghep-gia-su.tsx:134-136,176,179-192,218,235`, Figma `2431:11340` | Redundant dot next to checkbox (`● ☑`); `"Xem hồ sơ →"` hardcoded to static `/ho-so-gia-su`; Backlog #5 formula shown; hardcoded `64 gia sư` | Misleads coordinators on tutor profile & scoring scope | Clicking any tutor opens `Nguyễn Minh Anh`; formula clutters sidebar | Broken tutor verification during matching | Matching accuracy risk | Mock UI wired before `W3-C1` matching API | Remove decorative dot, link profile to dynamic `/dieu-phoi/gia-su/[id]` (or drawer), collapse formula info | **P2** |
| **ISS-037** | `chi-tiet-hoc-vien.tsx:123-130,182-199`, `tao-ho-so-modal.tsx:68-80`, `ho-so/page.tsx:69-74,210` | Parent info hidden behind badge click; modal mixes Parent & Student fields; `HVxxxxx` search broken (`ISS-047`); only `PH00042` shows student name | Poor discoverability & broken CRM search | Coordinators struggle to find parent contact or search by student ID | Slow CRM lookups | Operational friction | Hardcoded Figma mock behavior | Show Parent section visibly in `chi-tiet-hoc-vien`; group modal into 2 sections; fix `HVxxxxx` search & all rows | **P2** |
| **ISS-038** | `ung-tuyen-gia-su/page.tsx:75-381`, Figma `2431:9728` | Unstructured text inputs for DOB/CCCD/subjects/schedule/fee; fake upload divs; detached CCCD hint; missing `matKhau`, 3 education fields | Cannot integrate with live `POST /api/tutors/apply` + Supabase presigned upload | Prospective tutors cannot actually upload documents or submit valid applications | Completely broken recruitment UX | Blocks tutor onboarding (`W2-FE1`) | Static prototype page | Rebuild with `Field` suite, `AvailabilityIntervalPicker`, real presigned upload dropzones, `matKhau` | **P1** |
| **ISS-039** | `yeu-cau-form.tsx:441-447`, `yeu-cau-tim-gia-su/page.tsx:480` | `Bắt đầu dự kiến` is plain `type="text"` (`dd/mm/yyyy`) | Manual date typing invites format errors | Fails BE strict `YYYY-MM-DD` validation | Unnecessary validation retries | Slower form completion | Copied Figma text field | Replace with `DateField` (`YYYY-MM-DD`, `min=today`) | **P2** |
| **ISS-040** | `admin/account-dialogs.tsx:379-392`, `admin/category-dialog.tsx:236-245`, `admin/accounts/page.tsx` | `LockDialog` requires & discards reason; `SubjectDialog` deletes without confirmation; Accounts table lacks search/filter/pagination | Misleading audit field & unsafe deletion | Admin types lock reason thinking it's logged; accidental subject deletion | Operational mistakes | Audit integrity gap | Incomplete W1-FE2 dialogs | Remove unpersisted lock reason (or add BE support); add `ConfirmDialog` for subject delete; add search/filter + conditional pagination | **P2** |
| **ISS-041** | `dich-vu-hoc-phi/page.tsx:150-197`, `ho-so-gia-su/page.tsx`, `providers/app-providers.tsx:14-21` | Grade/subject dropdowns discarded on navigation; `/ho-so-gia-su` missing from `PUBLIC_ROUTES` | Broken interactive widget & unexpected logout redirect on public page | Parents select grade/subject only to re-enter them; public visitors redirected to `/login` | Frustration on public funnel | Drop in lead conversion | Unwired state & omitted route constant | Forward `?capHoc=&mon=` query params to `/yeu-cau-tim-gia-su`; add `/ho-so-gia-su` to `PUBLIC_ROUTES` | **P2** |
| **ISS-042** | App-wide (Public, Auth, Parent, Coordinator, Admin) + Figma | Excessive trailing periods in headings/labels, decorative `→`/`←`/`↔`, pervasive `·`, Unicode `●`/`✓`/`ⓘ` | Cluttered AI-template typography & noisy visual scanning | Slows reading speed and visually cheapens management UI | Visual fatigue | Less polished brand perception | Initial Figma copy conventions | Establish concise Vietnamese microcopy rules (Section 5.7); use Lucide icons & whitespace instead of punctuation | **P3** |
| **ISS-043** | `dieu-phoi/page.tsx`, `admin/layout.tsx:47-55`, `sidebar.tsx:42` | Hardcoded static KPIs (`24/7/5/32`), static `"12"` sidebar badge, dead buttons (`Xuất báo cáo`, `Thông báo 3` in admin settings, `Mở hàng đợi →`) | Deceptive UI showing fake numbers and dead buttons | Users click buttons that do nothing and trust stale numbers | Distrust in dashboard metrics | Bad operational decisions | Figma demo numbers hardcoded before APIs | Wire to real API counts or hide/omit unsupported badges & dead controls until backed by API | **P2** |
| **ISS-044** | `admin/settings/page.tsx:20-29`, `register/page.tsx:165`, `ung-tuyen-gia-su/page.tsx:450` | 8-role matrix conflicts with 4-role MVP API; contradictory tutor account creation copy | Users & admins get conflicting mental models of roles and onboarding | Confusion about who creates tutor accounts & how roles map | Support inquiries | Misaligned training/docs | Pre-MVP 8-role report copy not reconciled with MVP 4-role decision | Reconcile copy with `POST /tutors/apply` (self-created account at `CHO_DUYET`) & clarify MVP role mapping in Settings | **P3** |

---

## 7. Four Identified Areas — Detailed Analysis

### 7.1 Area 01 — Form tạo yêu cầu (Tutoring Request Creation Form)
**Affected Surfaces `[Verified]`:**
- Source: `fe/src/components/yeu-cau/yeu-cau-form.tsx` (shared by `/gia-dinh/yeu-cau/tao` and `/dieu-phoi/yeu-cau/tao`) + `fe/src/app/yeu-cau-tim-gia-su/page.tsx` (Public guest intake)
- Figma: `Gia đình · Tạo yêu cầu` (`2431:10020`), `Điều phối · Tạo yêu cầu thay phụ huynh` (`2431:11790`), `Public · Yêu cầu tìm gia sư` (`2431:9639`)
- BE Contracts: `POST /api/requests` (`CreateRequestDto` + `RequestNeedsDto` + `KhungGioMongMuonDto`) and `POST /api/requests/submit` (`SubmitRequestDto`)

#### Confirmed Observations & Deep Root-Cause Findings `[Verified]` `[Issue]`
1. **Excessive & Misplaced Helper Text (`ISS-019`):**
   - `yeu-cau-form.tsx:473-477` renders `"Ngân sách hợp lệ: tối đa lớn hơn tối thiểu."` *inside* the max-budget input border box, inflating its height relative to the sibling min-budget input.
   - `yeu-cau-form.tsx:511-513` embeds `"Địa chỉ chỉ chia sẻ với gia sư đã chọn."` inside the address input border box (Coordinator mode).
   - `yeu-cau-form.tsx:111-118` pre-sets a red validation error on `diaChi` at initial mount (`errors.diaChi`), so parents land on a red error state before typing a single character.
   - `yeu-cau-form.tsx:716-726` displays the parent-facing marketing card `"Gia đình sẽ được hỗ trợ thế nào?"` on Coordinator's internal intake screen (`mode="dieu-phoi"`, Figma `2431:11790`).
2. **Combined & Unrestricted Sessions/Duration Input (`ISS-004`):**
   - `yeu-cau-form.tsx:99,436-440` stores `soBuoi: "2 buổi / tuần · 90 phút"` in one free-text `<input>` with zero numeric bounds or units. Public form (`yeu-cau-tim-gia-su/page.tsx:73,448`) does the same (`"90 phút · 2 buổi / tuần"`).
   - BE `RequestNeedsDto` (`request-needs.dto.ts:53-62`) requires two separate validated integers: `soBuoiMoiTuan` (`1..7`) and `thoiLuongPhut` (`1..1440`; operational presets `90` / `120` in `seed.ts:834-838`).
3. **Unrelated Format & Location Controls Crammed on One Row (`ISS-018`):**
   - `yeu-cau-form.tsx:329-384` packs `Khu vực học *` (text input), `Hình thức` (radio box), and `Hình thức lớp` (radio box) into `grid-cols-[1.2fr_1fr_1fr]`. Even when `Trực tuyến` (`ONLINE`) is selected, `Khu vực học *` remains required (`yeu-cau-form.tsx:149`), violating BE `RequestNeedsDto` where `diaChi` is optional/nullable for `ONLINE`.
4. **Rigid Predefined Schedule Checkboxes (`ISS-003`):**
   - `yeu-cau-form.tsx:27-33,396-427` displays only 2 checkboxes (`Thứ 3 18:30–20:00`, `Thứ 5 18:30–20:00`) + 4 hidden extra slots. Users cannot enter morning, afternoon, weekend evening, or multiple intervals on the same day (e.g., Monday `08:00–10:00` and `14:00–17:00`). Public form (`yeu-cau-tim-gia-su/page.tsx:433`) uses a fragile regex-parsed text box (`parseLich`).
5. **Additional Critical Contract & UX Findings Discovered During Inspection:**
   - **Pre-filled fake data + pre-checked PDPL consent (`ISS-009`):** All 3 forms default `dongY = true` and pre-fill fictional person data (`Trần Thu Hà`, `Lê Hoàng Nam`).
   - **Budget min/max vs single BE field (`ISS-021`):** Forms force `nganSachMin` + required `nganSachMax`, whereas BE stores a single optional `nganSachMoiBuoi`.
   - **TT 29/2024 violation (`ISS-005`):** Static `MON_HOC` allows `Lớp 1–5` (`TIEU_HOC`) + `Toán`/`Ngữ văn`/`Vật lý`, which BE rejects with `400`.
   - **Group class cap mismatch (`ISS-022`):** UI says `"Học nhóm (2–5 học viên)"` while BE caps at `1–4` (`@ArrayMaxSize(4)`) and MVP scope is 1:1 only.
   - **Date as plain text (`ISS-039`):** `Bắt đầu dự kiến` uses manual `dd/mm/yyyy` text input instead of a date picker emitting `YYYY-MM-DD`.
   - **Parent `kenhTiepNhan` 403 trap (`ISS-023`):** Family mode passes `kenh: "Cổng gia đình"`, which triggers HTTP `403` on `POST /requests`.
   - **Figma clipping (`ISS-032`):** `Điều phối · Tạo yêu cầu thay phụ huynh` (`2431:11790`) clips the primary `"Lưu yêu cầu vào hàng đợi"` button at the bottom of the frame and displays broken breadcrumb `"Gia đình / Yêu cầu / Yêu cầu"`.

#### Concrete Redesign Direction `[Proposed]`
1. **Form Structure (Logical Vertical Sections — Max 2 Columns Inside, Clean Right Sticky Summary):**
   - **Section 1 — Người liên hệ & Kênh tiếp nhận** *(Conditional by mode)*:
     - *Family mode (authenticated)*: Compact read-only bar showing logged-in parent name & phone from `useAuthSession()` + student selector (dropdown of existing children from `GET /students` + `"+ Thêm học viên mới"` modal/inline flow).
     - *Coordinator mode*: Parent combobox/search (select existing `PHxxxxx` + select 1–4 `hocVienIds`, or toggle `"Phụ huynh mới"` creating parent + student) + `Kênh tiếp nhận *` radio group (`Hotline`, `Zalo`, `Facebook`, `Website`, `Giới thiệu`, `Tại trung tâm`).
     - *Public Guest mode (`POST /requests/submit`)*: Registration type toggle (`Phụ huynh đăng ký cho con` vs `Học viên tự đăng ký (từ 18 tuổi)`), contact fields, password (`8–72` chars with show/hide toggle), student profile (`hoTen`, `ngaySinh` DateField, `capHoc`, `khoiLop`, `quanHe`).
   - **Section 2 — Nhu cầu học tập**:
     - Row 1: `Cấp học *` (`CapHoc` select) + `Khối / lớp *` (dynamic options per `capHoc`: Lớp 1–5 / 6–9 / 10–12 / Năm 1–4 / Không áp dụng).
     - Row 2: `Môn cần học *` (loaded from `GET /subjects`, dynamically filtered by `capHoc` — automatically enforcing TT 29/2024 for `TIEU_HOC` with a 1-line inline note only when `TIEU_HOC` is selected) + `Trường` (optional).
     - Row 3: `Mục tiêu học tập *` (standard `TextareaField`, 3 rows, concise placeholder, max 2000 chars).
     - Row 4 (optional 2-col): `Học lực hiện tại` (optional) + `Yêu cầu về gia sư` (`tieuChiGiaSu`, optional — previously missing from FE form!).
   - **Section 3 — Hình thức & địa điểm học**:
     - Row 1: `Hình thức học *` as two clear radio cards (`Tại nhà` vs `Trực tuyến`). *(Confirmed `OQ-05`: Hide `"Học nhóm"` completely in MVP — MVP supports 1-on-1 classes only.)*
     - Row 2 *(Shown ONLY when `Tại nhà` is selected)*: `Khu vực (Quận/Huyện)` + `Địa chỉ học cụ thể *` (full-width input with 1-line privacy hint underneath: `"Chỉ chia sẻ với gia sư sau khi gia đình chọn và gia sư nhận lớp"`). Hidden & cleared cleanly when `Trực tuyến` is chosen.
   - **Section 4 — Lịch học & ngân sách**:
     - Row 1 (balanced grid, separated semantically):
       - `Số buổi mỗi tuần *`: Numeric stepper / select (`1`–`7`, explicit unit `buổi/tuần`).
       - `Thời lượng mỗi buổi *`: Segmented presets (`60 phút`, `90 phút`, `120 phút`, `Khác`) — choosing `Khác` reveals numeric input (`30`–`240` phút, step `15`, unit `phút`).
       - `Ngày muốn bắt đầu`: Structured `DateField` (`YYYY-MM-DD`, optional, `min=today`).
     - Row 2: **`Lịch học mong muốn *` — Dynamic `AvailabilityIntervalPicker`** (detailed in Section 11.2):
       - Users add 1..50 recurring weekly intervals: select weekday (`Thứ 2`–`Chủ nhật`, serialized to ISO `thu: 1..7`), `Giờ bắt đầu` (`HH:mm`), `Giờ kết thúc` (`HH:mm`), with quick `+ Thêm khung giờ` and optional multi-weekday selector (`"Áp dụng cùng giờ cho nhiều thứ"`, e.g., check Thứ 3 & Thứ 5 with `18:30–20:00` → adds 2 structured intervals).
       - Supports multiple non-overlapping intervals on the same day (e.g., Thứ 2 `08:00–10:00` and `14:00–17:00`).
       - Inline validation prevents `gioKetThuc <= gioBatDau`, softly warns if interval length `< thoiLuongPhut`, and rejects overlapping intervals on the same weekday with exact conflict explanation.
       - Renders compact, sorted, readable summary chips grouped by weekday inside the sticky summary panel.
     - Row 3: `Ngân sách dự kiến / buổi` *(Confirmed `OQ-04`)*: **1 single optional numeric `CurrencyField`** with `₫ / buổi` suffix, formatted with thousand separators, mapping 1:1 to BE `RequestNeedsDto.nganSachMoiBuoi` (replacing `nganSachMin` + required `nganSachMax`).
   - **Section 5 — Xác nhận & gửi**:
     - Unchecked-by-default PDPL consent checkbox (`dongYXuLyDuLieu`, mandatory).
     - Clear primary CTA (`"Gửi yêu cầu tìm gia sư"` for Parent/Public; `"Tạo yêu cầu"` for Coordinator) + secondary `"Hủy"` returning to list.
   - **Right Sticky Summary Panel (`320px` desktop)**:
     - Shows live structured summary (`Học viên`, `Môn & khối`, `Hình thức`, `Tần suất & thời lượng`, `Lịch học mong muốn` grouped by day, `Ngân sách`).
     - **Remove** `"Mã dự kiến YC01024"` (codes are server-generated), **remove** `"Còn thiếu..."` pre-error box, and **remove** `"Gia đình sẽ được hỗ trợ thế nào?"` in Coordinator mode (keep a compact 3-step note in Parent/Public mode only, without trailing periods).

---

### 7.2 Area 02 — Gia đình đã gửi yêu cầu (Parent's Submitted Request)
**Affected Surfaces `[Verified]`:**
- Source: `fe/src/components/yeu-cau/da-gui-yeu-cau.tsx` (`/gia-dinh/yeu-cau/[ma]`) and `fe/src/app/(family)/gia-dinh/yeu-cau/page.tsx` (`/gia-dinh/yeu-cau`)
- Figma: `A01 Gia đình · Đã gửi yêu cầu` (`2431:15096`) and `Gia đình · Tổng quan` (`2431:9941`) — *Note: `/gia-dinh/yeu-cau` list screen does NOT exist in Figma yet!*

#### Confirmed Observations & Deep Root-Cause Findings `[Verified]` `[Issue]`
1. **Conflated Screen Purposes (`ISS-020`):** `DaGuiYeuCau` is simultaneously used as (a) post-submit confirmation page and (b) the permanent request detail page (`/gia-dinh/yeu-cau/[ma]`). Reopening a week-old request still shouts `"Đã gửi yêu cầu tìm gia sư"` in 28px/24px display type!
2. **Redundant & Contradictory Navigation (`ISS-020`):**
   - Top-left: `← Về tổng quan gia đình` (`da-gui-yeu-cau.tsx:84` links to `/gia-dinh/yeu-cau`, even though label says `"tổng quan gia đình"`!).
   - Bottom-left: Primary button `Xem yêu cầu YC01024` (`da-gui-yeu-cau.tsx:165`) ALSO links to `/gia-dinh/yeu-cau` (and in Figma `2431:15096` BOTH buttons point to `Gia đình · Tổng quan`!). The user is *already* viewing `YC01024`.
3. **Terminology Inconsistency (`ISS-020`, Section 5.7):** Within a single screen, the entity is called `"Yêu cầu gia sư"` (sidebar), `"Đã gửi yêu cầu tìm gia sư"` (H1), `"yêu cầu YC01024"` (banner), `"Nhu cầu đã gửi"` (Card 1 heading), and `"Xem yêu cầu YC01024"` (bottom button).
4. **Oversized Confirmation Messaging & Duplicated Metadata (`ISS-020`, `ISS-042`):**
   - Submission timestamp (`26/10/2026 · 09:10`) appears twice (header teal badge + sidebar card `"Thời điểm gửi"`).
   - H1 wraps awkwardly onto 2 lines (`"Đã gửi yêu cầu tìm gia\nsư"`) in Figma `2431:15096`.
   - Status banner and sidebar card both repeat `"Chờ điều phối tiếp nhận"` with trailing periods and middle dots.
5. **Missing Parent Cancellation Capability (`ISS-007`):** BE `PATCH /requests/:id/status` explicitly authorizes owning `PHU_HUYNH` to cancel (`HUY`) from `MOI`, `DA_TU_VAN`, or `DANG_TIM_GS` with a reason, yet Parent UI has no cancel action.
6. **Hardcoded Fixture Hack (`da-gui-yeu-cau.tsx:76-79`):** `yeuCauGiaSu` renders a hardcoded string *only* if `record.ma === "YC01024"`, silently hiding `tieuChiGiaSu` for every other request.

#### Concrete Redesign Direction `[Proposed]`
1. **Separate Post-Submission Toast/Banner from Permanent Request Detail View:**
   - **Route `/gia-dinh/yeu-cau`**: Dedicated `"Yêu cầu tìm gia sư"` list screen (add matching Figma frame `Gia đình · Danh sách yêu cầu`!).
   - **Route `/gia-dinh/yeu-cau/[ma]`**: Permanent **`Chi tiết yêu cầu`** screen.
     - When redirected immediately after creation (`/gia-dinh/yeu-cau/YC01025?submitted=1`), show ONE concise dismissible green confirmation strip (`"Đã tiếp nhận yêu cầu YC01025. Điều phối viên sẽ liên hệ xác nhận trong 24 giờ làm việc"`). On subsequent visits (without `?submitted=1`), omit the submission confirmation banner and rely on the status badge & workflow stepper.
2. **Clean Page Header (No Oversized Message, No Duplicate Back Controls):**
   - Breadcrumb in `AppHeader`: `Gia đình / Yêu cầu tìm gia sư / YC01024` (clickable!).
   - Page Header: `Yêu cầu YC01024` (H1, `24px–28px` `Be Vietnam Pro` semibold, single line) + semantic status badge (`Mới` / `Đang tìm gia sư` / etc.) + concise subtitle (`Toán — Lớp 8 — Lê Hoàng Nam`, without `·` noise).
   - Right header actions (context-aware by status):
     - If `DA_DE_XUAT`: Primary CTA `"So sánh gia sư được đề xuất"` (future W3-FE1 route).
     - If `MOI | DA_TU_VAN | DANG_TIM_GS`: Secondary `destructive-outline` button `"Hủy yêu cầu"` → opens `ConfirmDialog` requiring `lyDoHuy` (1–500 chars) matching BE contract.
   - **Remove** top-left `"← Về tổng quan gia đình"` button (replaced by clickable breadcrumb + sidebar) AND **remove** redundant bottom `"Xem yêu cầu YC01024"` button completely!
3. **Unify Terminology & De-duplicate Layout:**
   - Rename `"Nhu cầu đã gửi"` → `"Thông tin yêu cầu"`.
   - Keep `"Thời điểm gửi"` in ONE place (`Thông tin tiếp nhận` sidebar card), removing duplicate timestamp badge in header.
   - Show `"Bước tiếp theo"` dynamically based on `record.trangThai` (not static 3 bullets even when already in `DANG_HOC_THU` or `HUY`!), without trailing periods.
   - Render `tieuChiGiaSu` from real record data (remove `record.ma === "YC01024"` hardcode).

---

### 7.3 Area 03 — Điều phối · Yêu cầu (Coordinator Request List)
**Affected Surfaces `[Verified]`:**
- Source: `fe/src/app/(dashboard)/dieu-phoi/yeu-cau/page.tsx`
- Figma: `Điều phối · Yêu cầu` (`2431:11158`)
- BE Contract: `GET /api/requests` (`ListRequestsQueryDto` → `RequestListResponseDto`)

#### Confirmed Observations & Deep Root-Cause Findings `[Verified]` `[Issue]`
1. **Meaningless Decorative Progress Bar (`ISS-012`):** Lines 221–226 render a static fake bar (`w-11` inside `w-24`) + `"↔ Cuộn ngang (màn hình 13 inch) · Cột đầu (Mã ID) và cột cuối (Trạng thái / Thao tác) cố định (sticky)"` — a Figma design annotation accidentally shipped as UI, and factually wrong because the last column is `"Phụ trách"`, not `"Trạng thái / Thao tác"`. Also occurs on 4 other Figma screens (`2431:11917`, `13540`, `13679`, `13886`).
2. **Unjustified Pagination (`ISS-013`):** Displays `Hiển thị 1–8 / 86 kết quả` and `‹ 1 2 3 ›` when only 8 mock rows exist; clicking pages 2–3 renders an empty table; pagination stays visible even when filtering returns 1–8 items (`pageCount === 1`).
3. **Visually Weak Priority Disguised as an Info Alert (`ISS-014`):** Lines 249–261 bury `"12 yêu cầu chưa có đề xuất / Ưu tiên YC01024: phụ huynh mong muốn bắt đầu học từ 03/11/2026..."` inside a generic light-blue `Info` banner below pagination, with hardcoded count `12`. Neither Prisma `YeuCau` nor `RequestDto` has a `doUuTien` column (`[Verified]`) — real urgency comes from **start-date proximity (`ngayMuonBatDau`) and SLA wait time since `ngayTiepNhan` (`yeu_cau_han_tu_van_gio_lam_viec = 24h` in `seed.ts:810`)**.
4. **Weak Table Row Click Affordance (`ISS-015`):** Hovering highlights the entire row, yet only the text `<Link>` in column 1 is clickable (and styled as plain dark text `#172b4d` at rest without underline or link color). No right-aligned action indicator exists.
5. **Incomplete Status Tabs & Indistinguishable Status Colors (`ISS-010`, `ISS-027`):**
   - Only 5 tabs (`ALL`, `MOI`, `DA_DE_XUAT`, `DANG_HOC_THU`, `THANH_CONG`) — missing `DA_TU_VAN`, `DANG_TIM_GS` (hiding `YC01024`!), and `HUY`.
   - 4 statuses share the same gray dot `#52677d`.
6. **Hardcoded Static KPIs & Inconsistent Header (`ISS-043`):** KPI values (`24`, `7`, `5`, `32`) are hardcoded constants (lines 26–31), H1 is `sr-only` (line 109), and `"+ Tạo yêu cầu"` is injected into `DashboardHeader` (inconsistent with `/dieu-phoi/ho-so`).
7. **Excessive Punctuation (`ISS-042`):** Middle dots in cells (`YC01024 · Trần Thu Hà`, `Toán · 8`) merge distinct scannable attributes into noisy strings; Figma `2431:11158` also contains a stray hidden text layer `"Lớp đang tạm dừng"`.

#### Concrete Redesign Direction `[Proposed]`
1. **Standardized Page Header:** Visible `<h1>` (`Yêu cầu tìm gia sư`) + live total count badge + primary button `+ Tạo yêu cầu` in `<main>` (matching `/dieu-phoi/ho-so`), removing route-specific CTA injection from `AppHeader`.
2. **Live Actionable Summary Row (4 KPI Cards — Computed from Real Data/API):**
   - `Cần tiếp nhận / tư vấn` (`MOI` + `DA_TU_VAN`)
   - `Đang tìm gia sư` (`DANG_TIM_GS`)
   - `Đang đề xuất / học thử` (`DA_DE_XUAT` + `DANG_HOC_THU`)
   - `Thành công` (`THANH_CONG`)
   - Clicking a KPI card optionally activates the corresponding status filter. Remove fabricated static sub-notes (`"Tỷ lệ chuyển đổi 78%"` until backed by real API metrics).
3. **Complete 7-Status Filter Tabs (No Hidden States):**
   - Clean tab bar covering all active triage stages: `Tất cả`, `Mới`, `Đã tư vấn`, `Đang tìm gia sư`, `Đã đề xuất`, `Đang học thử`, `Thành công`, `Đã hủy` (ensuring ZERO requests are unreachable!).
4. **Compact Filter Bar:** Search (`Mã yêu cầu, phụ huynh, học viên` — note BE gap in `ListRequestsQueryDto` flagged in Section 15.3) + `Môn học` + `Người phụ trách` + optional `"Cần xử lý gấp"` toggle (filters requests overdue >24h or starting within 7 days). Only keep `Khu vực` filter if BE adds `khuVuc`/address search (`OQ-07`).
5. **Triage-Optimized Interactive Table (Built on Shared `DataTable`):**
   - **Columns (Clean, Scannable, Zero `·` Stacking):**
     1. `Mã yêu cầu` (brand-colored semibold link `YC01024` + concise urgency tag `Gấp` or `Quá hạn 24h` when applicable — **replacing the bottom info alert!**)
     2. `Phụ huynh & học viên` (2 stacked clean lines: Parent name bold, Student name muted below)
     3. `Môn & lớp` (`Toán` / `Lớp 8`)
     4. `Hình thức & khu vực` (`Tại nhà — Bình Thạnh` or `Trực tuyến`)
     5. `Bắt đầu dự kiến` (date + subtle amber highlight if ≤ 7 days and not yet matched — directly surfacing urgency!)
     6. `Trạng thái` (distinct semantic pill `StatusBadge` for all 7 states)
     7. `Phụ trách` (coordinator name)
     8. `Thao tác` (clear `"Chi tiết"` action + chevron icon)
   - **Row Interaction:** Entire `<tr>` is clickable (`cursor-pointer`, subtle `hover:bg-[#f5f8fa]`, `onClick` navigates to `/dieu-phoi/yeu-cau/[ma]`, while preserving native `<Link>` on `Mã yêu cầu` and `Chi tiết` for right-click/Ctrl+click/keyboard Tab!). Avoid nested clickable buttons inside row cells.
6. **Delete Decorative Progress Bar & Make Pagination Strictly Conditional:**
   - Completely remove the fake `"↔ Cuộn ngang..."` bar (and delete from all 5 Figma frames!).
   - Render pagination footer ONLY when `total > pageSize` (`pageCount > 1`). Show real result count `Hiển thị {from}–{to} / {total} yêu cầu` without fabricated Figma totals.

---

### 7.4 Area 04 — Chi tiết yêu cầu (Coordinator Request Detail)
**Affected Surfaces `[Verified]`:**
- Source: `fe/src/components/yeu-cau/chi-tiet-yeu-cau.tsx` (`/dieu-phoi/yeu-cau/[ma]`), `fe/src/components/layout/sidebar.tsx`, `fe/src/components/yeu-cau/ghep-gia-su.tsx`
- Figma: `Quy trình · Chi tiết yêu cầu` (`2431:11239`), `Sidebar[Role=Điều phối]` (`2431:17622`), `Quy trình · Ghép gia sư theo tiêu chí` (`2431:11340`)
- BE Contracts: `GET /api/requests/:id`, `PATCH /api/requests/:id`, `PATCH /api/requests/:id/status`

#### Confirmed Observations & Deep Root-Cause Findings `[Verified]` `[Issue]`
1. **Reassignment Control Governance & Contract Bugs (`ISS-008`, `OQ-01` `[Confirmed]`):**
   - `chi-tiet-yeu-cau.tsx:213` enables `"Đổi người phụ trách"` for any coordinator whenever `!ketThuc` (even in `DA_DE_XUAT` & `DANG_HOC_THU`, where BE `PATCH /requests/:id` returns `409`).
   - FE sends `{ phuTrach }` + optional `lyDo`, whereas BE `UpdateRequestDto` currently expects `{ nhanVienPhuTrachId: number }` without `lyDo` or owner-only check.
   - **Confirmed Business Policy (`OQ-01` `[Confirmed]`):**
     1. If a request has **no assigned coordinator** (`nhanVienPhuTrachId == null`), **any `DIEU_PHOI`** may claim it (`"Nhận phụ trách"`).
     2. If a request **already has an assigned coordinator**, **ONLY that currently assigned `DIEU_PHOI`** may hand it off (`"Bàn giao phụ trách"`), and entering **`lyDo` (`1–500` chars) is mandatory** (`[BE Change Needed]` on `PATCH /requests/:id`).
     3. **`QUAN_LY` stays strictly read-only in MVP.**
2. **Excessive Punctuation, Decorative Arrows & Duplicated Cards (`ISS-029`, `ISS-042`):**
   - Header H1 `YC01024 · Lê Hoàng Nam` is immediately followed by Card 1 title `YC01024 · Toán lớp 8` + subtitle `Trần Thu Hà → Lê Hoàng Nam` (decorative arrow `→`).
   - 3 separate left cards duplicate `Học viên`, `Khu vực`, `Lịch mong muốn`/`Lịch khả dụng`, and `Mục tiêu`.
   - Middle dots `·` appear 20+ times across labels, timestamps, buttons (`"Phụ huynh đã chọn · Chuyển học thử"`), and history items.
3. **Destructive Cancel Action Looks Like Body Text & Missing in Figma (`ISS-007`):**
   - `chi-tiet-yeu-cau.tsx:274-280`: `<button className="text-xs text-[#52677d] hover:text-[#9f2424]">Hủy yêu cầu này</button>` — visually indistinguishable from muted caption text at rest.
   - Completely absent from Figma frame `2431:11239`!
   - Enabled during `DA_DE_XUAT` & `DANG_HOC_THU` despite BE returning `409` outside `{MOI, DA_TU_VAN, DANG_TIM_GS}`.
4. **Redundant Sidebar Item `"Ghép gia sư"` (`ISS-016`):**
   - `sidebar.tsx:43,103-106`: `"Ghép gia sư"` has `href: null` (disabled with `cursor-not-allowed`, `title="Sắp có"`), yet becomes highlighted as active on `/dieu-phoi/yeu-cau/[ma]/ghep-gia-su` while turning `"Yêu cầu"` inactive!
   - Proves tutor matching is a sub-route/step of a specific Request, NOT an independent sidebar destination.
5. **Unbacked & Borderless Internal Notes Textarea (`ISS-017`, `OQ-03` `[Confirmed]`):**
   - `chi-tiet-yeu-cau.tsx:159-171` puts `<label>` and `<textarea className="bg-transparent focus:outline-none">` inside a shared faint box — zero visible textarea boundary, zero focus ring, and Prisma `model YeuCau` has **no `ghiChuNoiBo` column**.
   - **Confirmed Business Policy (`OQ-03` `[Confirmed]`):** **Remove `Ghi chú nội bộ` / `Ghi chú điều phối` completely** from Request Detail (both FE and Figma `2431:11239`). *(Still upgrade `Lời nhắn cho gia đình` on `Ghép gia sư` `2431:11340` / `ghep-gia-su.tsx` to a bordered `TextareaField` with focus ring.)*
6. **Additional Bugs Discovered:**
   - Line 201–205 displays `"Đã xác nhận nhu cầu"` whenever `row.trangThai !== "MOI"`, falsely showing it for `DA_TU_VAN` (not yet confirmed) and `HUY` (cancelled)! (`ISS-046`)
   - `QuyTrinhStepper` maps `MOI`/`DA_TU_VAN`/`DANG_TIM_GS`/`HUY` all to Step 0 (`Tiếp nhận`) (`ISS-026`).
   - Lines 254–271 render mock coordinator buttons (`"Phụ huynh đã chọn · Chuyển học thử"`, `"Học thử thành công · Mở lớp"`) for actions that belong to Parent/Tutor/Class endpoints in W3!

#### Concrete Redesign Direction `[Proposed]` `[Confirmed]`
1. **Role- & Ownership-Gated Claim / Handoff (`OQ-01` `[Confirmed]`):**
   - Active ONLY when `trangThai ∈ {MOI, DA_TU_VAN, DANG_TIM_GS}` AND current user role is `DIEU_PHOI` (`QUAN_LY` sees zero write buttons):
     - **Unassigned (`nhanVienPhuTrachId == null`):** Any `DIEU_PHOI` sees secondary CTA **`"Nhận phụ trách"`** inside the `Phụ trách & tiến độ` card (immediately claims ownership for the logged-in coordinator).
     - **Assigned (`nhanVienPhuTrachId != null`):** **ONLY the currently assigned `DIEU_PHOI`** (`currentStaffId === row.nhanVienPhuTrachId`) sees **`"Bàn giao phụ trách"`**. Other `DIEU_PHOI` see the assigned owner's name in read-only mode.
     - **Handoff Modal:** Selecting another active `DIEU_PHOI` + **mandatory `TextareaField` `Lý do bàn giao *` (`1–500` chars)** → sends `{ nhanVienPhuTrachId, lyDo }` (`[BE Change Needed]`: extend `PATCH /requests/:id` to require `lyDo` on handoff and enforce owner-only handoff).
2. **Streamlined Visual Hierarchy & Card Consolidation:**
   - **Breadcrumb:** `Điều phối / Yêu cầu / YC01024` (clickable!).
   - **Page Header:** Left: `Yêu cầu YC01024` + concise status pill `Đang tìm gia sư` + metadata line (`Lê Hoàng Nam — Toán lớp 8 — Tiếp nhận 26/10/2026`). Right: Primary workflow CTA matching current state:
     - `MOI`: `"Ghi nhận đã tư vấn"`
     - `DA_TU_VAN`: `"Xác nhận nhu cầu"`
     - `DANG_TIM_GS`: `"Ghép gia sư"` (links to `/dieu-phoi/yeu-cau/[ma]/ghep-gia-su`)
     - `DA_DE_XUAT`: `"Xem đề xuất đã gửi"`
   - **Accurate Workflow Stepper:** 5 steps cleanly mapped (`MOI`/`DA_TU_VAN` → 1, `DANG_TIM_GS` → 2, `DA_DE_XUAT` → 3, `DANG_HOC_THU` → 4, `THANH_CONG` → 5); when `HUY`, replace stepper with a clear cancelled banner displaying `lyDoHuy` and timestamp.
   - **Left Column (2 Consolidated Info Cards ONLY — `Ghi chú nội bộ` Removed per `OQ-03`):**
     1. `Thông tin học viên & nhu cầu học`: Học viên, Khối/lớp, Trường, Môn học, Học lực hiện tại, Mục tiêu học tập, Yêu cầu gia sư (`tieuChiGiaSu`). *(Zero repeated fields, zero `→` arrows!)*
     2. `Lịch học, hình thức & ngân sách`: Hình thức (`Tại nhà` / `Trực tuyến`), Khu vực / Địa chỉ (with privacy indicator), Số buổi/tuần & Thời lượng/buổi (separate facts), Lịch học mong muốn (structured readable intervals), Ngày bắt đầu dự kiến, Ngân sách dự kiến/buổi (`nganSachMoiBuoi`), Kênh tiếp nhận.
   - **Right Column (Operational Context + Danger Zone):**
     1. `Thông tin phụ huynh`: Tên + link to `/dieu-phoi/ho-so/[ma]`, SĐT (`tel:` link), Email (`mailto:` link). Fix confirmation pill to display ONLY when `trangThai ∈ {DANG_TIM_GS, DA_DE_XUAT, DANG_HOC_THU, THANH_CONG}`!
     2. `Phụ trách & tiến độ`: Điều phối viên phụ trách (or `"Chưa phân công"` badge), Ngày tiếp nhận, Hạn xử lý SLA, and ownership-gated `"Nhận phụ trách"` / `"Bàn giao phụ trách"` button (`OQ-01`).
     3. `Lịch sử xử lý`: Clean vertical timeline (without redundant `✓` checkmarks on every event — use clean timeline dots/rail; records handoff `lyDo` and status transitions).
     4. **Explicit Destructive Action Zone** *(Only when `trangThai ∈ {MOI, DA_TU_VAN, DANG_TIM_GS}` and role is `DIEU_PHOI`)*:
        - Styled with **`Button variant="destructive-outline"`** (visible red border `#c93b3b`, soft rose hover `#fdeeee`, red label `#9f2424`, ban icon) — unmistakable as destructive without competing with the primary teal CTA!
        - Opens confirmation modal (`ConfirmDialog` with warning copy explaining that cancelled requests cannot be reopened per BE `409` rule, mandatory `TextareaField` for `lyDoHuy` 1–500 chars with live character counter, `"Giữ yêu cầu"` secondary + `"Xác nhận hủy yêu cầu"` solid `destructive` button).
3. **Navigation Cleanup (`ISS-016`):**
   - Remove `"Ghép gia sư"` from Coordinator sidebar (both `sidebar.tsx` and Figma `2431:17622`).
   - Keep `"Yêu cầu"` active across `/dieu-phoi/yeu-cau`, `/dieu-phoi/yeu-cau/tao`, `/dieu-phoi/yeu-cau/[ma]`, and `/dieu-phoi/yeu-cau/[ma]/ghep-gia-su`.

---

## 8. System-Wide Design Problems `[Verified]` `[Issue]`

Beyond the 4 areas, our full-codebase + full-Figma audit uncovered **10 cross-cutting systemic defects** that must be fixed at the architectural level so they never recur in W3–W4:

1. **Cross-Role Notification Leakage (`ISS-045` — P0):** `components/layout/dashboard-header.tsx:8-24` hardcodes 3 Coordinator notifications (`"3 hồ sơ gia sư chờ xác minh..."`, `"Yêu cầu mới YC01028"`) and renders them inside `(family)/layout.tsx` too — exposing internal center operations to Parents! Fix by scoping notifications strictly by authenticated role (or hiding the bell until a real role-scoped notification endpoint exists).
2. **False `"Đã xác nhận nhu cầu"` Indicator (`ISS-046` — P1):** `chi-tiet-yeu-cau.tsx:201-205` renders `"Đã xác nhận nhu cầu"` whenever `trangThai !== "MOI"`, mislabeling `DA_TU_VAN` and `HUY` requests.
3. **Broken `HVxxxxx` Search on Profiles List (`ISS-037`):** `dieu-phoi/ho-so/page.tsx:125` promises search by `"mã PHxxxxx hoặc HVxxxxx"`, but filter logic (`lines 69-74`) never checks `r.hocVien.ma`.
4. **Systemic Figma Spec Leakage Across 5 Screens (`ISS-012`, `ISS-028`):** Static horizontal-scroll bar (`2431:11158`, `11917`, `13540`, `13679`, `13886`), permanent duplicate-SĐT panel (`2431:10858`), leaked consent spec string (`chi-tiet-hoc-vien.tsx:214`), and hardcoded `"Đã lưu bản nháp."` (`ung-tuyen-gia-su/page.tsx:58`) prove teams are copying Figma developer annotations as UI elements. **Rule going forward:** Figma annotations must live in a dedicated Figma Review layer outside product frames.
5. **Bypassed Shared Components (`ISS-031`):** `DataTable`, `EmptyState`, `LoadingSkeleton`, `Card`, and `Input` sit at 0 page usages while every screen re-implements tables, modals, badges, and filter bars with inconsistent paddings, borders, and pagination.
6. **Three Duplicated Sidebars & Two Icon Systems (`ISS-024`):** `components/layout/sidebar.tsx`, `components/layout/family-sidebar.tsx`, and `components/admin/sidebar.tsx` duplicate `#075568` navigation chrome with incompatible responsive behavior, inconsistent Sign Out availability, and custom SVGs (`admin/icons.tsx`) vs `lucide-react`.
7. **Broken Mobile Viewport Across All Authenticated Portals (`ISS-024`):** Fixed `228px` sidebars crush mobile screens (`390px`), violating the project's own DoD (`Notion Section 2.2`).
8. **Invalid `<Link><Button>` Nesting & Unassociated Form Labels (`ISS-030`):** 15+ `<Link><Button>` violations and 20+ unassociated `<label>` elements break keyboard navigation and screen readers across Public, Dashboard, and Tutor Application pages.
9. **Missing Auth/Role Guards & Stranded Post-Login Routing (`ISS-001`, `ISS-002`, `ISS-011`):** `(dashboard)` and `(family)` layouts have zero guards; `AdminLayout` fires child queries before auth completes; `homeForRole` strands `DIEU_PHOI` and `PHU_HUYNH` at `/welcome`.
10. **Figma Canvas & Library Fragmentation (`ISS-032`, `ISS-033`, `ISS-034`):** 127 frames crammed onto 1 page with 4 overlapping frame pairs, 26 loose frames, fragmented button/badge components, 45 `ALL_SCOPES` variables, and broken prototype links.

---

## 9. Information Architecture Recommendations `[Proposed]`

### 9.1 Existing Navigation Structure (Code + Figma — Showing Defects)
```mermaid
flowchart TD
    Root["Public Site (/)"] --> Login["/login & /register"]
    Login -->|"QUAN_LY"| AdminSettings["/admin/settings (Mock)"]
    Login -->|"DIEU_PHOI / PHU_HUYNH / GIA_SU (BUG ISS-011)"| Welcome["/welcome (Dead-end Placeholder)"]

    subgraph CoordSidebar["Coordinator Sidebar (sidebar.tsx — No Auth Guard, 9/12 Disabled)"]
        C1["Tổng quan (/dieu-phoi)"]
        C2["Hồ sơ gia sư (disabled)"]
        C3["Yêu cầu 12 (/dieu-phoi/yeu-cau)"]
        C4["Ghép gia sư (REDUNDANT disabled; activates on /[ma]/ghep-gia-su)"]
        C5["Gia sư (disabled)"]
        C6["Gia đình (/dieu-phoi/ho-so)"]
        C7["Lớp học / Lịch học / Điểm danh / Báo cáo / Đánh giá / Khiếu nại (6 disabled)"]
    end

    C3 --> CD["Chi tiết yêu cầu (/dieu-phoi/yeu-cau/[ma])"]
    CD -->|"Sidebar switches active to disabled Ghép gia sư"| CM["Ghép gia sư (/dieu-phoi/yeu-cau/[ma]/ghep-gia-su)"]

    subgraph FamSidebar["Family Sidebar (family-sidebar.tsx — No Auth Guard, 8/9 Disabled)"]
        F1["Tổng quan (disabled)"]
        F2["Yêu cầu gia sư (/gia-dinh/yeu-cau)"]
        F3["Chọn gia sư (REDUNDANT sub-step, disabled)"]
        F4["6 other items (disabled)"]
    end

    F2 --> FC["Tạo yêu cầu (/gia-dinh/yeu-cau/tao)"]
    FC --> FD["A01 Đã gửi yêu cầu (/gia-dinh/yeu-cau/[ma])"]
    FD -->|"BOTH Back & Xem yêu cầu YC01024 loop back"| F2
```

### 9.2 Proposed Clean Navigation Architecture (Task-Driven, Zero Redundancy)
```mermaid
flowchart TD
    Root["Public Site (/)"] --> Login["/login & /register"]
    Root --> PubReq["/yeu-cau-tim-gia-su (POST /requests/submit)"]
    Root --> PubTut["/ung-tuyen-gia-su (POST /tutors/apply)"]

    Login -->|"DIEU_PHOI"| CoordHome["/dieu-phoi"]
    Login -->|"PHU_HUYNH"| FamHome["/gia-dinh/yeu-cau"]
    Login -->|"QUAN_LY"| AdminHome["/admin/accounts"]
    Login -->|"GIA_SU"| TutorHome["/gia-su (or /welcome until W2-FE2)"]

    subgraph CoordNav["Coordinator Portal (RoleGuard: DIEU_PHOI; QUAN_LY read-only)"]
        CN1["Tổng quan (/dieu-phoi)"]
        CN2["Yêu cầu tìm gia sư (/dieu-phoi/yeu-cau)"]
        CN3["Phụ huynh & học viên (/dieu-phoi/ho-so)"]
        CN4["Gia sư (/dieu-phoi/gia-su — Tabs: Chờ duyệt | Đang hoạt động | Khác)"]
        CN5["Lớp học (/dieu-phoi/lop-hoc — W3)"]
        CN6["Lịch & buổi học (/dieu-phoi/buoi-hoc — W4)"]
    end

    CN2 --> CN2a["Tạo yêu cầu (/dieu-phoi/yeu-cau/tao)"]
    CN2 --> CN2b["Chi tiết yêu cầu (/dieu-phoi/yeu-cau/[ma])"]
    CN2b -->|"Child workflow (Yêu cầu stays active)"| CN2c["Ghép gia sư (/dieu-phoi/yeu-cau/[ma]/ghep-gia-su)"]
    CN3 --> CN3a["Chi tiết hồ sơ (/dieu-phoi/ho-so/[ma])"]

    subgraph FamNav["Family Portal (RoleGuard: PHU_HUYNH)"]
        FN1["Yêu cầu tìm gia sư (/gia-dinh/yeu-cau)"]
        FN2["Lịch & buổi học (/gia-dinh/buoi-hoc — W4)"]
        FN3["Phiếu học phí (/gia-dinh/hoc-phi — W4)"]
    end

    FN1 --> FN1a["Tạo yêu cầu (/gia-dinh/yeu-cau/tao)"]
    FN1 --> FN1b["Chi tiết yêu cầu (/gia-dinh/yeu-cau/[ma])"]
    FN1b -->|"When status = DA_DE_XUAT (W3)"| FN1c["So sánh gia sư (/gia-dinh/yeu-cau/[ma]/de-xuat)"]

    subgraph AdminNav["Manager Portal (RoleGuard: QUAN_LY)"]
        AN1["Tài khoản (/admin/accounts)"]
        AN2["Danh mục dùng chung (/admin/categories)"]
        AN3["Cài đặt & phân quyền (/admin/settings)"]
        AN4["Tài chính & Báo cáo (W4)"]
    end
```

### 9.3 Parent Request Workflow (Aligned With BE `W2-C2` + W3)
```mermaid
flowchart LR
    A["Parent: /gia-dinh/yeu-cau"] --> B["Click + Tạo yêu cầu mới"]
    B --> C["Fill structured form: Student, Subject (TT 29), Mode/Location, Sessions+Duration, Availability Intervals, Budget, Unchecked Consent"]
    C -->|"POST /requests (no kenhTiepNhan)"| D["Redirect /gia-dinh/yeu-cau/[ma]?submitted=1"]
    D --> E["Permanent Request Detail + One-time Confirmation Strip"]
    E -->|"Status in MOI / DA_TU_VAN / DANG_TIM_GS"| F["Optional: Hủy yêu cầu (Modal + lyDoHuy) -> HUY"]
    E -->|"Coordinator sends <= 3 proposals (DA_DE_XUAT)"| G["Primary CTA: So sánh gia sư (W3)"]
    G --> H["Select 1 Tutor -> Tutor Accepts -> Học thử (DANG_HOC_THU)"]
    H -->|"Trial Pass"| I["Mở lớp chính thức (THANH_CONG)"]
```

### 9.4 Coordinator Request Workflow (Aligned With BE `W2-C2` State Machine)
```mermaid
flowchart LR
    Q["/dieu-phoi/yeu-cau (All 7 statuses + Urgency indicators)"] -->|"Click row"| D["/dieu-phoi/yeu-cau/[ma]"]
    Q -->|"+ Tạo yêu cầu"| C["/dieu-phoi/yeu-cau/tao (Existing or New Parent + Channel)"]
    C --> D
    D -->|"MOI -> PATCH /status {DA_TU_VAN}"| S1["Đã tư vấn"]
    S1 -->|"DA_TU_VAN -> PATCH /status {DANG_TIM_GS}"| S2["Đang tìm gia sư"]
    S2 -->|"Primary CTA: Ghép gia sư"| M["/dieu-phoi/yeu-cau/[ma]/ghep-gia-su (Sidebar keeps Yêu cầu active)"]
    M -->|"Send <= 3 proposals (W3)"| S3["Đã đề xuất (DA_DE_XUAT)"]
    D -->|"MOI/DA_TU_VAN/DANG_TIM_GS -> Destructive CTA + Modal"| H["Đã hủy (HUY — Terminal)"]
    S1 -->|"Destructive CTA + Modal"| H
    S2 -->|"Destructive CTA + Modal"| H
```

---

## 10. Navigation Redesign Plan `[Proposed]`

### 10.1 Sidebar Governance Rules
1. **Every sidebar entry must be a real, independent destination (`OQ-08` `[Confirmed]`):**
   - **Frontend (`AppSidebar`):** **Hide all unimplemented `"Sắp có"` / Backlog items** so users only see live, working destinations (`Điều phối`: `Tổng quan`, `Yêu cầu tìm gia sư`, `Phụ huynh & học viên`; `Gia đình`: `Yêu cầu tìm gia sư`; `Quản lý`: `Tài khoản`, `Danh mục dùng chung`, `Cài đặt & phân quyền` — reveal W2-FE2/W3/W4 destinations only as their routes ship).
   - **Figma (`Sidebar` `2431:17568`):** **Keep planned `"Sắp có"` / W3–W4 / Backlog module entries intact on Figma** so the design file preserves the complete system IA and prototype navigation across future sprint screens.
2. **Eliminate Sub-Workflow Entries (Both FE & Figma):**
   - Remove `"Ghép gia sư"` from Coordinator & Owner sidebars (`ISS-016`).
   - Remove `"Chọn gia sư"` from Parent sidebar (selecting a tutor belongs inside an active `DA_DE_XUAT` request detail).
3. **Merge Overlapping Entity Entries (Figma + Future Sprints):**
   - Coordinator: Merge `"Hồ sơ gia sư"` (pending applications) + `"Gia sư"` (active tutors) into one **`Gia sư`** destination with status tabs (`Chờ duyệt`, `Đang hoạt động`, `Tạm ngưng`, `Bị từ chối`, `Ngừng hợp tác`) matching `GET /api/tutors?trangThai=...`.
   - Finance / Accountant: Merge `"Phiếu học phí"` + `"Học phí"` + `"Công nợ"` into **`Học phí & thanh toán`** (tabs: `Tính học phí`, `Phiếu học phí`, `Công nợ`) + **`Thù lao gia sư`**.
   - Tutor: Merge `"Thù lao của tôi"` + `"Nhận thù lao"` into **`Thù lao`** (bank account lives inside `Hồ sơ của tôi` or a tab).
   - Admin (`QUAN_LY`): Promote **`Danh mục dùng chung`** directly into the Admin sidebar alongside `Tài khoản` and `Cài đặt & phân quyền` (instead of hiding it inside a sub-tab of `Cài đặt & quyền`).
4. **Unified `AppSidebar` Shell (Replaces 3 Duplicated Sidebars):**
   - Single component `fe/src/components/layout/app-sidebar.tsx` receiving `roleConfig` + `useAuthSession()`.
   - Real user name, initials, and canonical role label (zero hardcoded `"Phạm Ngọc Linh"` or `"Trần Thu Hà"`).
   - Includes a consistent **`Đăng xuất`** button in the footer block for EVERY authenticated portal.
   - Desktop (`>=1024px`): sticky `228px` sidebar. Tablet/Mobile (`<1024px`): slide-over drawer triggered by hamburger button in `AppHeader`, with backdrop, Escape close, and focus trap.

### 10.2 Breadcrumb & Back Navigation Rules
- Replace static `<p>` in `DashboardHeader` with `<nav aria-label="Breadcrumb"><ol>...</ol></nav>`.
- Every ancestor segment is a clickable `<Link>` (e.g., `Điều phối` → `/dieu-phoi`, `Yêu cầu` → `/dieu-phoi/yeu-cau`, `YC01024` → `/dieu-phoi/yeu-cau/YC01024`, current leaf `Ghép gia sư` with `aria-current="page"`).
- Fix `/dieu-phoi/yeu-cau/tao` breadcrumb from `"Gia đình / Yêu cầu / Yêu cầu"` to **`Điều phối / Yêu cầu / Tạo yêu cầu`** (`ISS-025`).
- Fix `/dieu-phoi/ho-so/[ma]` breadcrumb from `"Học viên / Chi tiết học viên"` to **`Điều phối / Phụ huynh & học viên / [Mã hoặc Tên]`**.
- Remove redundant in-page `"← Về ..."` buttons when breadcrumb + sidebar already provide predictable return navigation.

---

## 11. Form and Input Redesign Plan `[Proposed]`

### 11.1 Semantic Input Mapping (Aligned With BE DTOs)
| Field | BE DTO Type & Constraint | Current UI Control `[Verified]` | Proposed UI Control `[Proposed]` |
|---|---|---|---|
| `soBuoiMoiTuan` | `int`, `1..7` | Combined free text `"2 buổi / tuần · 90 phút"` | `NumberStepperField` (`min=1, max=7, step=1`, unit suffix `buổi/tuần`) |
| `thoiLuongPhut` | `int`, `1..1440` (seed presets `[90, 120]`) | Combined free text | `DurationField`: preset chips (`60`, `90`, `120` phút) + `"Khác"` revealing numeric input (`min=30, max=240, step=15`, suffix `phút`) |
| `khungGioMongMuon` | `Array<{thu: 1..7, gioBatDau: HH:mm, gioKetThuc: HH:mm}>` (1–50 items, non-overlapping) | 2 hardcoded checkboxes / regex text | **`AvailabilityIntervalPicker`** (see Section 11.2) |
| `ngayMuonBatDau` / `ngaySinh` | ISO `YYYY-MM-DD` strict calendar date | Raw `<input type="text">` (`dd/mm/yyyy`) | `DateField` (`<input type="date">` outputting ISO `YYYY-MM-DD`; `min=today` for start date, `max=today` for DOB) |
| `hinhThuc` | `TAI_NHA \| ONLINE` | Radio box crammed next to address | Radio card pair (`Tại nhà` / `Trực tuyến`) controlling conditional visibility of Location fields |
| `diaChi` | Conditional required string (`<=255`) when `TAI_NHA`; optional/null when `ONLINE` | Always-visible `Khu vực` + pre-errored `Địa chỉ` | Hidden & cleared when `ONLINE`; when `TAI_NHA`, structured `Quận/Huyện` + `Địa chỉ chi tiết *` with concise privacy note underneath |
| `capHoc` & `monHocId` | `CapHoc` enum + active `MonHoc` matching `capHocApDung` (TT 29) | Static `MON_HOC` array / plain text | Dynamic `SelectField`s backed by `GET /api/subjects`; selecting `TIEU_HOC` filters subjects strictly to `NANG_KHIEU_KY_NANG` |
| `nganSachMoiBuoi` | Optional `int >= 1` (VND/session) | 2 text boxes (`min` + required `max`) with inner helper text | Single optional `CurrencyField` (`inputMode="numeric"`, formatted `250.000`, suffix `₫ / buổi`) — `[Confirmed: OQ-04]` |
| `soDienThoai` | `/^0\d{9}$/` | Mixed `text` / `tel` | `PhoneField` (`type="tel"`, `inputMode="tel"`, strips whitespace on submit, validates `^0\d{9}$`) |
| `matKhau` | `8..72` non-blank chars | Plain `type="password"` without toggle | `PasswordField` with accessible show/hide toggle (`aria-label="Hiện/Ẩn mật khẩu"`) |
| `dongYXuLyDuLieu` | Required `true` (explicit opt-in) | Pre-checked `true`! | Always initialized to `false` (unchecked); clear validation message on submit if unchecked |

### 11.2 Detailed Interaction Specification: `AvailabilityIntervalPicker` (Shared by Request Forms & Tutor Profile/Application)
Because BOTH `KhungGioMongMuonDto` (Requests) and `LichRanhInputDto` (Tutors) use the **exact same schema** (`{ thu: 1..7, gioBatDau: 'HH:mm', gioKetThuc: 'HH:mm' }`), building ONE shared `AvailabilityIntervalPicker` solves `ISS-003` and `ISS-038` together!

**Core Capabilities:**
1. **Add Interval Bar:**
   - Weekday selector (`Thứ 2` → `1`, `Thứ 3` → `2`, …, `Thứ 7` → `6`, `Chủ nhật` → `7`).
   - Quick multi-day toggle (`T2`–`CN` pills) + Start time (`gioBatDau`) & End time (`gioKetThuc`) paired `HH:mm` controls (`06:00`–`22:30` in 15/30-min steps for consistent cross-browser UX) → clicking `"+ Thêm khung giờ"` appends structured intervals for every toggled weekday.
2. **Edit & Remove Intervals:**
   - Displays a clean day-grouped list sorted by `thu` asc, then `gioBatDau` asc (matching BE `PUT /availability` sort order):
     - **Thứ 2:** `08:00 – 10:00` `[×]` · `14:00 – 17:00` `[×]`
     - **Thứ 4:** `09:00 – 12:00` `[×]`
     - **Thứ 7:** `18:00 – 20:00` `[×]`
   - Clicking an interval chip allows inline time editing; clicking `×` removes it (`aria-label="Xóa khung giờ Thứ 2 08:00 đến 10:00"`).
3. **Validation & Edge-Case Rules:**
   - **Invalid range:** If `gioKetThuc <= gioBatDau`, block addition and show inline error: `"Giờ kết thúc phải sau giờ bắt đầu"`.
   - **Overlap detection (same `thu`):** Two intervals `[s1, e1)` and `[s2, e2)` overlap iff `s1 < e2 && s2 < e1`. Touching intervals (`08:00–10:00` and `10:00–12:00`) are valid (matching `quy-tac-gia-su.ts:94-119`). On overlap, block addition and show exact conflict: `"Trùng với khung giờ Thứ 2 (08:00–10:00)"`.
   - **Duration sanity warning (non-blocking soft hint):** If interval length `< thoiLuongPhut` (e.g., 60-min window for a 90-min session), show a gentle warning: `"Khung giờ ngắn hơn thời lượng buổi học (90 phút)"`.
   - **Bounds:** Enforce `>= 1` interval on submit (`"Thêm ít nhất 1 khung giờ học"`) and cap at `50` items (`ArrayMaxSize(50)`).
   - **Empty state:** Clean prompt `"Chọn thứ và giờ bắt đầu/kết thúc, sau đó bấm Thêm khung giờ"` (never pre-selecting fake slots).
   - **Readable Summary Formatter:** Reusable `formatAvailabilitySummary(slots)` renders grouped human-readable schedules in Summary sidebars and Detail screens.

### 11.3 Validation Timing & Error UX Rules
- **Never display red errors on initial untouched render** (`ISS-019`).
- Validate individual fields on `blur` (once touched) and validate all fields on `submit`, focusing the first invalid field automatically.
- Clear a field's error as soon as the user corrects its value.
- Display error messages below the input (`aria-describedby` + `role="alert"`), never inside the input border box.
- Remove positive "field is valid" inline text (`"Ngân sách hợp lệ..."`) — absence of error IS valid.

---

## 12. Shared Component Redesign Plan `[Proposed]`

Every shared component below is justified by multi-screen reuse across ≥3 pages. All 9 required specifications are defined:

| Component | 1. Current Implementation | 2. Current Problems | 3. Proposed Behavior | 4. Visual Specs | 5. Variants | 6. Interaction States | 7. Accessibility | 8. Shared? | 9. Consumers to Migrate |
|---|---|---|---|---|---|---|---|---|---|
| **`PageHeader`** *(NEW)* | `admin/page-heading.tsx` (2 pages) + ad-hoc `<h1>` + `sr-only` in `dieu-phoi/yeu-cau` | 4 inconsistent title sizes (`24/28/32px`, `font-normal` vs `semibold`), CTA split between header & main | Renders consistent page title, optional status/count badge, optional subtitle, right-aligned primary/secondary action slot | `Be Vietnam Pro` `24px–28px` `font-semibold` `#172b4d`; `gap-3`; wraps cleanly on mobile | `default`, `with-back` (standalone only) | Responsive flex wrap | Semantic `<h1>` (1 per page) | **Yes** (`ui/page-header.tsx`) | All `/dieu-phoi/*`, `/gia-dinh/*`, `/admin/*` pages (replaces `admin/page-heading.tsx`) |
| **`Button`** *(MODIFY)* | `components/ui/button.tsx` | 9 variant names with 3 duplicate pairs; missing `destructive-outline`; loading spinner lacks `aria-hidden`; nested inside `<Link>` | Unified button + `buttonClasses()` for `<Link>` | `h-10` (`40px` md) / `h-9` (`36px` sm) / `h-11` (`44px` lg); `rounded-[8px]`; `font-semibold` | `primary`, `secondary`, `ghost`, `destructive`, `destructive-outline`, `link` *(deprecate aliases cleanly)* | `default`, `hover`, `active`, `focus-visible` (`2px #116f7c`), `disabled`, `loading` (`aria-busy`) | `type="button"` default; `aria-busy`; spinner `aria-hidden`; min `44px` touch target on mobile | **Yes** (`ui/button.tsx`) | All pages; replace all `<Link><Button>` with `<Link className={buttonClasses(...)}>` |
| **`FormField` Suite** *(MODIFY)* | `components/ui/field.tsx` (`Field`, `SelectField`, `TextareaField`) + unused `ui/input.tsx` + raw `<input>`s | `SelectField`/`TextareaField` missing `aria-describedby`; `auth` vs `dialog` padding inconsistency; no `DateField`, `CurrencyField`, `NumberStepper`, `PasswordField` | Single unified field density (`h-11` / `44px` controls, external label, optional concise hint, error slot); delete unused `ui/input.tsx` | White bg, `1px #bac7d6` border (`1.5px #b81c1c` error), `rounded-[8px]`, `focus:border-[#116f7c] focus:ring-2 focus:ring-[#116f7c]/20` | `Field`, `SelectField`, `TextareaField`, `DateField`, `NumberStepper`, `CurrencyField`, `PasswordField` | `default`, `hover`, `focus`, `error`, `disabled`, `readOnly` | Explicit `htmlFor`/`id`, `aria-invalid`, `aria-describedby` on ALL controls, `role="alert"` errors | **Yes** (`ui/field.tsx`) | `yeu-cau-form.tsx`, `yeu-cau-tim-gia-su`, `ung-tuyen-gia-su`, `chi-tiet-yeu-cau`, `ghep-gia-su`, `ho-so/*`, `admin/*`, `login`, `register` |
| **`AvailabilityIntervalPicker`** *(NEW)* | Hardcoded checkboxes (`yeu-cau-form.tsx`) + regex text (`yeu-cau-tim-gia-su`, `ung-tuyen-gia-su`) | Rigid slots, no multi-interval/same-day support, no overlap check, wrong weekday numbering | Structured add/edit/remove recurring weekly intervals emitting `Array<{thu: 1..7, gioBatDau, gioKetThuc}>` | Clean container (`border-[#dce4eb] rounded-[10px] p-4`), inline add bar + day-grouped removable chips | `request` (soft duration check), `tutor` (free availability) | `empty`, `editing`, `overlap-error`, `invalid-range-error`, `disabled` | Keyboard navigable controls, `aria-label` per remove button, `role="alert"` on conflict | **Yes** (`components/common/availability-picker.tsx`) | `yeu-cau-form.tsx`, `yeu-cau-tim-gia-su/page.tsx`, `ung-tuyen-gia-su/page.tsx`, future Tutor Profile (W2-FE2) |
| **`DataTable` + Conditional Pagination** *(MODIFY)* | `components/common/data-table.tsx` (0 usages!) + 7 hand-rolled tables | Unused; stale `currentPage` bug; pages hand-roll fake pagination & non-clickable rows | Reusable data table supporting clickable rows (`onRowClick`/`rowHref`), optional sticky cols (NO fake scroll bar), sortable headers (`aria-sort`), loading skeleton, empty state, and **strictly conditional pagination (`total > pageSize`)** | Header `bg-[#f1f5f9]` `12px` `font-semibold` `#52677d`; rows `border-t #e3e8f0`, `hover:bg-[#f5f8fa]`, `tabular-nums` | `default`, `compact`, `clickable-row` | `loading`, `empty`, `populated`, `row-hover`, `row-focus` | `<th scope="col">`, `aria-sort`, keyboard Enter on clickable rows, semantic `<nav aria-label="Phân trang">` | **Yes** (`common/data-table.tsx`) | `dieu-phoi/yeu-cau`, `dieu-phoi/ho-so`, `admin/accounts`, `chi-tiet-hoc-vien` classes table, future W3–W4 tables |
| **`StatusBadge` & `PriorityBadge`** *(MODIFY)* | `ui/badge.tsx` + `TRANG_THAI_DOT` (`data.ts`) + inline spans | `Badge` uses `<div>`; 4 request statuses share identical gray dot; priority buried in Info alert | Semantic `<span>` badge with distinct accessible color pairings for all 7 `TrangThaiYeuCau`, 4 `TrangThaiHoSo`, 2 `TrangThaiTaiKhoan`, plus compact `PriorityBadge` (`Gấp` / `Quá hạn SLA`) | `rounded-[6px] px-2.5 py-1 text-xs font-semibold`; contrast ≥ 4.5:1 on every tone | `neutral`, `info`, `brand`, `warning`, `success`, `danger`, `trial` | Static display (non-interactive) | `<span>` inline semantics; color never sole cue (always paired with explicit text label) | **Yes** (`ui/badge.tsx`) | `dieu-phoi/yeu-cau`, `gia-dinh/yeu-cau`, `chi-tiet-yeu-cau`, `da-gui-yeu-cau`, `dieu-phoi/ho-so`, `admin/accounts` |
| **`Modal` & `ConfirmDialog`** *(MODIFY)* | `components/ui/modal.tsx` | No focus trap; Tab escapes to background; header uses bulky secondary `"Đóng"` button; inconsistent footer button order | Accessible dialog with focus trap, Escape/backdrop close, icon `×` close button, standardized right-aligned footer `[Hủy / Giữ] [Xác nhận]`, plus `ConfirmDialog` preset for destructive actions (optional mandatory reason textarea with char count) | `rounded-[12px] bg-white p-6 shadow-xl max-w-[560px]` | `default`, `destructive-confirm` | `open`, `submitting` (locks close & disables submit), `error` | `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, full keyboard focus trap, restores focus on close | **Yes** (`ui/modal.tsx`) | `chi-tiet-yeu-cau` (cancel/reassign), `da-gui-yeu-cau` (parent cancel), `ghep-gia-su`, `tao-ho-so-modal`, `admin/account-dialogs`, `admin/category-dialog` |
| **`AppSidebar` & `AppHeader`** *(CONSOLIDATE)* | 3 sidebars (`layout/sidebar`, `layout/family-sidebar`, `admin/sidebar`) + `dashboard-header` + inline `admin/layout` header | Duplicated code, 8–9 dead `"Sắp có"` rows, broken mobile (`390px`), missing Sign Out, cross-role notification leak, static non-clickable breadcrumb, custom SVGs in admin | Single role-driven `AppSidebar` (**hiding `"Sắp có"` items in FE per `OQ-08`**, desktop fixed + mobile slide-over drawer + Sign Out) + `AppHeader` (clickable `<nav>` breadcrumb + role-scoped notifications only when API-backed) | `#075568` sidebar (`228px`), active `bg-[#77c5cf]/22 border-[#8fd9e3]/35`, `lucide-react` icons only; `72px` white topbar | `COORDINATOR`, `FAMILY`, `MANAGER`, `TUTOR` | `default`, `hover`, `active`, `focus-visible`, `mobile-open` | `<nav aria-label>`, `aria-current="page"`, mobile drawer focus trap & `aria-expanded`, ≥4.5:1 contrast on footer metadata (`text-white/82`) | **Yes** (`layout/app-sidebar.tsx`, `layout/app-header.tsx`) | `(dashboard)/layout.tsx`, `(family)/layout.tsx`, `admin/layout.tsx` (deletes `admin/sidebar.tsx`, `admin/icons.tsx`, `family-sidebar.tsx`) |
| **`WorkflowStepper`** *(MODIFY)* | `components/yeu-cau/quy-trinh-stepper.tsx` | Maps 4 statuses (including `HUY`) to step 0; overflows on mobile `390px` | Accurate 5-step mapping across active lifecycle; renders distinct cancelled banner on `HUY`; compact progress indicator (`Bước 2/5: Tìm gia sư`) on `<640px` mobile | `rounded-[12px] border-[#dce4eb] bg-white px-4 py-3`; active teal outline `#116f7c` + `#eef8f9`; completed check circle | `horizontal` (desktop), `compact` (mobile), `cancelled` | Read-only status progress | `<ol aria-label="Tiến độ yêu cầu">`, `aria-current="step"` | **Yes** (`yeu-cau/quy-trinh-stepper.tsx`) | `chi-tiet-yeu-cau`, `da-gui-yeu-cau`, `ghep-gia-su`, future W3 proposal/trial pages |
| **`EmptyState` & `LoadingSkeleton`** *(MODIFY)* | `components/common/empty-state.tsx`, `loading-skeleton.tsx` | 0 direct page usages; `EmptyState` nests `<Link><Button>` (`ISS-030`) | Fix `<Link className={buttonClasses(...)}>`; adopt across all list/detail loading & empty views (replacing plain `"Đang tải…"` text) | Subtle dashed/clean card `#ffffff`, `#52677d` copy, optional primary CTA | `EmptyState`: `default`, `filter-empty`; `Skeleton`: `table-row`, `card`, `detail` | Loading shimmer / actionable reset filter | No nested interactive elements; `aria-busy` / `role="status"` | **Yes** (`common/empty-state.tsx`, `common/loading-skeleton.tsx`) | All list & detail pages (DoD requirement in Notion Section 2.2) |
| **`RoleGuard`** *(NEW)* | Ad-hoc `useEffect` in `admin/layout.tsx` (broken hidden-mount); missing in `(dashboard)` & `(family)` | Unprotected coordinator & family routes; pre-auth API leak in admin | Shared client guard verifying `useAuthSession()`, conditionally mounting children ONLY when authorized, redirecting unauthenticated → `/login` and wrong role → `homeForRole()` | Centered clean loading state while checking `/auth/me` | `allowedRoles: VaiTro[]`, optional `readOnlyRoles?: VaiTro[]` | `checking`, `authorized`, `redirecting` | `role="status"` loading message | **Yes** (`components/auth/role-guard.tsx`) | `(dashboard)/layout.tsx`, `(family)/layout.tsx`, `admin/layout.tsx` |

*(Also retire dead/duplicate components after verifying zero references: `components/ui/logo.tsx` → use `LogoPeasyEdu`, `components/ui/input.tsx` → unified into `ui/field.tsx`, `components/auth/root-redirect.tsx`, `components/admin/icons.tsx`, and write-only `stores/auth-store.ts`.)*

---

## 13. Design System Recommendations `[Proposed]`

### 13.1 Visual Identity Principle
Preserve PeasyEdu's established academic brand identity (`#075568` deep teal sidebar, `#116f7c` primary teal action, `#172b4d` navy ink, `#f5f8fa` slate canvas, `#ffffff` clean flat surfaces, `Be Vietnam Pro` + `Inter` + `Fredoka`). Refine and reconcile drift rather than rebranding.

### 13.2 Reconciled Token System (1:1 Parity Between `globals.css` & Figma `Theme`)
| Token Category | Canonical CSS Token (`globals.css`) | Canonical Figma Variable (`Theme`) | Resolved Value | Reconciled Drift / Fix | Figma Scope |
|---|---|---|---|---|---|
| **Brand Primary** | `--color-brand` (`--primary`) | `Action/Primary` | `#116f7c` | Canonical (AA contrast 5.75:1 with `#ffffff`) | `FRAME_FILL`, `SHAPE_FILL`, `STROKE_COLOR`, `TEXT_FILL` |
| **Brand Hover** | `--color-brand-hover` | `Action/PrimaryHover` *(NEW)* | `#0e5f6a` | Add missing hover token to Figma | `FRAME_FILL`, `SHAPE_FILL` |
| **Brand Soft** | `--color-brand-soft` | `Accent/Light` | `#ddf2f4` | Keep (pair with `#155e75` or `#116f7c` text) | `FRAME_FILL`, `SHAPE_FILL` |
| **Sidebar Bg** | `--color-sidebar` | `Sidebar/Background` | `#075568` | Canonical | `FRAME_FILL` |
| **Sidebar Text Muted** | `--color-sidebar-muted` | `Sidebar/TextMuted` | `rgba(255,255,255,0.82)` | Raise from `0.70` in code to `0.82` (matches Figma `0.84` & passes WCAG AA 4.5:1 on `#075568`) | `TEXT_FILL` |
| **Canvas Bg** | `--color-canvas` (`--background`) | `Background/Main` | `#f5f8fa` | Canonical | `FRAME_FILL` |
| **Surface Card** | `--color-surface` (`--card`) | `Surface/Card` | `#ffffff` | Canonical | `FRAME_FILL` |
| **Surface Subtle** | `--color-surface-subtle` (`--muted`) | `Neutral/100` | `#eaf0f5` | Canonical | `FRAME_FILL`, `SHAPE_FILL` |
| **Table Header Bg** | `--color-table-head` | `Surface/TableHeader` *(NEW)* | `#f1f5f9` | Unify across all tables (retire `#eaf0f5` vs `#f5f8fa` split) | `FRAME_FILL` |
| **Text Primary** | `--color-ink` (`--foreground`) | `Text/Main` | `#172b4d` | Canonical | `TEXT_FILL` |
| **Text Body** | `--color-body` | `Text/Body` | `#33465c` | Canonical | `TEXT_FILL` |
| **Text Muted** | `--color-text-muted` | `Text/Muted` *(reconcile `Neutral/500`)* | `#52677d` | Reconcile Figma `#576b80` → `#52677d` (contrast 5.9:1 on white) | `TEXT_FILL` |
| **Border Default** | `--color-line` (`--border`) | `Border/Default` | `#dce4eb` | Retire stray `#dbe4eb` (`dieu-phoi/page.tsx`, Figma `Thẻ KPI`) | `STROKE_COLOR` |
| **Border Input** | `--color-field` (`--input`) | `Border/Input` *(NEW)* | `#bac7d6` | Dedicated visible input border (contrast >3:1 UI boundary) | `STROKE_COLOR` |
| **Border Focus** | `--color-ring` | `Border/Focus` | `#116f7c` | Reconcile Figma `#168b9a` → `#116f7c` to match CSS `--ring` | `STROKE_COLOR` |
| **Success** | `--color-success-fg` / `-bg` | `Success/Foreground`, `Background` | `#166534` / `#ecfdf3` | Canonical | Scoped |
| **Warning** | `--color-warn-fg` / `-bg` / `-dot` | `Warning/Foreground`, `Background`, `Accent` | `#7a440a` / `#fff7de` / `#b2730d` | Reconcile Figma `#e6a23c` → `#b2730d` (better contrast) | Scoped |
| **Danger** | `--color-danger-fg` / `-default` / `-bg` | `Error/Foreground`, `Default`, `Background` | `#9f2424` / `#c93b3b` / `#fdeeee` | Use `#c93b3b` for solid destructive button & border; `#9f2424` for text on `#fdeeee` | Scoped |
| **Info** | `--color-info-fg` / `-bg` | `Info/Foreground`, `Background` | `#155e75` / `#eaf7fa` | Canonical | Scoped |
| **Trial / In-Progress** | `--color-trial-fg` / `-bg` *(NEW)* | `Status/TrialFg`, `TrialBg` *(NEW)* | `#4338ca` / `#eef2ff` | Distinct tone for `DANG_HOC_THU` so 7 statuses are visually distinct (`ISS-027`) | Scoped |

### 13.3 Typography, Spacing, Radius & Elevation Standards
- **Typography Scale (Add Missing `Inter` Text Styles in Figma):**
  - `Display / Hero`: `Be Vietnam Pro` Bold `40–48px` (Public hero only)
  - `Heading / Page`: `Be Vietnam Pro` SemiBold `24px / 32px` (mobile) → `28px / 36px` (desktop)
  - `Heading / Section`: `Inter` SemiBold `16px / 24px`
  - `Body / Default`: `Inter` Regular `14px / 22px`
  - `Body / Compact (Table)`: `Inter` Regular `13px / 20px` (with `tabular-nums` for codes, dates, money, counts)
  - `Label / Field`: `Inter` Medium `13px / 18px` (`#33465c`)
  - `Caption / Meta`: `Inter` Regular `12px / 18px` (`#52677d`)
- **Spacing Scale (4px base):** `4 / 8 / 12 / 16 / 20 / 24 / 32px`. Standard card padding: `20px` (`p-5`) or `24px` (`p-6`); section gap: `20px–24px`; form field gap: `16px–20px`.
- **Border Radius (Standardized — Retire Ad-Hoc 5/7/10/14px):**
  - Badges / Chips: `6px` (`rounded-[6px]`)
  - Buttons / Inputs / Alerts / Dropdowns: `8px` (`rounded-[8px]`)
  - Cards / Modals / Tables: `12px` (`rounded-[12px]`)
  - Pills / Avatars / Stepper dots: `9999px` (`rounded-full`)
- **Component Heights:**
  - Buttons: `sm = 36px`, `md (default) = 40px` (or `44px` for form submit/touch), `lg = 48px` — **identical height across Primary, Secondary, Destructive, and Ghost (fixing Figma `44px` vs `46px` mismatch)**.
  - Inputs / Selects: `42px`–`44px` consistent height everywhere.
  - Table Header: `44px`; Table Row: `52px–56px` min-height.
- **Shadows (Add 2 Figma Effect Styles):**
  - Cards: **Flat** (`0` shadow, `1px solid #dce4eb`).
  - Dropdowns / Popovers: `shadow-md` (`0 4px 12px rgba(23, 43, 77, 0.08)`).
  - Modals / Drawers: `shadow-xl` (`0 16px 32px rgba(23, 43, 77, 0.16)`).
- **Focus Ring & Disabled State:**
  - Focus: `2px solid #116f7c` with `2px` offset (buttons/links) or `border-[#116f7c] ring-2 ring-[#116f7c]/20` (inputs/textareas).
  - Disabled: `opacity: 0.55`, `bg-[#eaf0f5]`, `text-[#52677d]`, `cursor-not-allowed`.

---

## 14. Figma Restructuring and Redesign Plan `[Proposed]` `[Confirmed: OQ-09]`

### 14.1a Pre-Split Overlap & Garbage Cleanup Checklist (`Condition B` — Execute Before Moving Any Nodes) `[Verified]`
A full bounding-box and prototype-graph scan of `Page 1` (`0:1`) confirmed **zero duplicate frame names**, **exact 4 overlapping frame pairs**, **1 legacy comparison section (`2431:19159`)**, and **1 stray image rectangle (`2431:9387`)**. Every item below MUST be cleaned up **before** page splitting so zero garbage or broken coordinates are carried forward:

| Item | Node IDs & Current Coordinates `[Verified]` | Inspection Verdict `[Verified]` | Exact Pre-Split Action `[Confirmed]` |
|---|---|---|---|
| **Overlap Pair 1** (`01 · Khách & tài khoản` `2431:9388`) | `2431:9814` `Tài khoản · Đăng ký` (`1440×1100` at `6360, 120`) **vs** `2431:9892` `Public · Hồ sơ gia sư` (`1440×1195` at `6360, 120`) | **NOT duplicates.** Both are distinct active MVP screens (`/register` `"Tạo tài khoản mới"` vs `/ho-so-gia-su` `"Nguyễn Minh Anh"`), both with active incoming/outgoing prototype links, accidentally placed at identical `(6360, 120)`. | **Keep both.** Reposition `2431:9892` to `(7920, 120)` (`120px` grid gap) inside Section `01`; keep `2431:9814` at `(6360, 120)`. |
| **Overlap Pair 2** (`03 · Điều phối · Tiếp nhận đến mở lớp` `2431:10517`) | `2431:11340` `Quy trình · Ghép gia sư theo tiêu chí` (`1440×1644` at `3240, 1740`) **vs** `2431:11790` `Điều phối · Tạo yêu cầu thay phụ huynh` (`1440×1672` at `3240, 1740`) | **NOT duplicates.** Both are core active Coordinator screens (`/dieu-phoi/yeu-cau/[ma]/ghep-gia-su` vs `/dieu-phoi/yeu-cau/tao`), collided at `(3240, 1740)`, and `2431:11790` clips its bottom submit CTA. | **Keep both, rename & un-overlap.** Rename `2431:11790` → `Điều phối · Tạo yêu cầu hộ phụ huynh` & `2431:11340` → `Điều phối · Ghép gia sư theo tiêu chí`; reposition `2431:11790` onto its own non-overlapping column next to `2431:11158` and set height to Auto Layout `HUG`. |
| **Overlap Pair 3** (`04 · Điều phối · Lớp & buổi học` `2431:11916`) | `2431:12107` `Điều phối · Chi tiết lớp nhóm` (`1440×1665` at `3240, 120`) **vs** `2431:12891` `Điều phối · Chi tiết lớp học trực tuyến` (`1440×1412` at `3240, 120`) | `2431:12891` (`LP00825` 1:1 online class) is active W3 scope with 6 outgoing links; `2431:12107` (`LP00830 · 3 học viên`) is **Backlog #7 Group Class — hidden in MVP per confirmed `OQ-05`** (only 1 incoming link from `2431:11917`). | **Archive Backlog frame.** Remove the single link from `2431:11917` → `2431:12107`, rename `2431:12107` → `[Backlog · Học nhóm] Điều phối · Chi tiết lớp nhóm`, and **move `2431:12107` to Page `99 · Review, Backlog & Archive`**. Keep `2431:12891` cleanly at `(3240, 120)`. |
| **Overlap Pair 4** (`10 · Web thích ứng (390 px)` `2431:17091`) | `2431:17474` `Web thích ứng · Báo nghỉ buổi học` (`390×1080` at `3300, 0`) **vs** `2431:17508` `Web thích ứng · Menu` (`390×600` at `3270, 0`) | **NOT duplicates.** `2431:17474` is the Parent mobile absence form; `2431:17508` is the Public mobile navbar drawer (`Trang chủ / Dịch vụ / Đội ngũ GS / Đăng nhập`), collided by `30px` at `y=0`. | **Keep both, rename & un-overlap.** Rename `2431:17508` → `Web thích ứng · Menu điều hướng (Public)` and reposition to `(3810, 0)` (`120px` gap); also standardize loose mobile modals `2431:19146` & `2431:19152` from `350px` → `390px` inside Section `10`. |
| **Stray Image Garbage** | `2431:9387` (`1794899884445_... 2`, `RECTANGLE` `1240×1754` at `0, 2756`) | Raw pasted screenshot with **0** incoming/outgoing prototype links. | **Delete** before page split. |
| **Legacy Comparison Clutter** | `2431:19159` `Đối chiếu · Trước & Sau nâng cấp` (`SECTION` `5310×9620`, 10 `"Trước / Sau"` frames) | Historical audit snapshot; **0 active product frames link into `2431:19159`** (its outgoing hotspots pollute incoming link counts on active frames). | **Move entire section to Page `99 · Review, Backlog & Archive`** before reorganizing product screens. |

---

### 14.1b Cross-Role Prototype Graph Audit & 4-Page Zero-Breakage Architecture (`Condition A` of `OQ-09`) `[Verified]`
Because Figma prototype `Reaction`s (`NAVIGATE`, `OPEN_OVERLAY`, `SWAP_OVERLAY`) **only function when source and destination reside on the same `PageNode`**, we programmatically traversed all **326 unique screen-to-screen edges** and **60 component-level reactions** on `Page 1` (`0:1`).

**Empirical Proof Why Splitting Roles Across Separate Pages Would Break 275+ Prototype Links `[Verified]`:**
1. **Wired `Sidebar` ComponentSet (`2431:17568` — 60 `NAVIGATE` reactions):** All 7 role variants (`Phụ huynh`, `Học viên`, `Điều phối`, `Gia sư`, `Kế toán`, `Chủ trung tâm`, `Quản trị viên`) hold hardwired `NAVIGATE` links directly to product screens. Moving `Sidebar` to a Design System page—or splitting `Chủ trung tâm` (`19` links spanning `03 Tiếp nhận`, `04 Lớp học`, `06 Tài chính`, `07 Quản trị`) and `Điều phối` (`12` links spanning `03`, `04`, `07`) across pages—severs sidebar navigation.
2. **Shared Cross-Role Overlays (`71+` incoming links):** `2431:19026 N01 · Bảng thông báo` is targeted by **65+ frames across all 6 authenticated roles**, and `2431:18994 B06 · Kết quả yêu cầu` is targeted by **6 modals across Parent (`B01, 10402`), Student (`B03`), Support (`B04`), and Tutor (`B02, B05`)**.
3. **Bi-Directional Desktop ↔ Mobile (`390px`) Links (`26+` edges):** Desktop screens (`9389, 9941, 10117, 10349, 10518, 13257, 16152`) link via `"Xem trên điện thoại"` to `10 · Web thích ứng (390 px)` frames (`17092–17508`), which link back via `"Bản máy tính"` / `Menu` (`17508`) to `Public`, `Gia đình`, `Điều phối`, and `Gia sư`.
4. **5 Direct Cross-Role Workflow Handoffs Already Wired on `Page 1`:**
   - `2431:9849 Đăng nhập` & `2431:9814 Đăng ký` (`Public/Auth`) → `2431:9941 Gia đình · Tổng quan` (`Gia đình`)
   - `2431:10117 Gia đình · So sánh ba gia sư` (`Gia đình`) → `2431:9892 Public · Hồ sơ gia sư` (`Public`)
   - `2431:15550 A05 Gia đình · Quyết định sau học thử` (`Gia đình`) → `2431:15740 A07 Điều phối · Xác nhận mở lớp` (`Điều phối`)
   - `2431:13257 Gia sư · Không gian buổi học` (`Gia sư`) → `2431:16278 A11 Gia đình · Xác nhận buổi 7` (`Gia đình`)
   - `2431:16868 S08 Gia sư — Bảng thù lao nháp` (`Gia sư`) → `2431:16957 S09 Kế toán — Đối soát phản hồi thù lao` (`Kế toán`)

**Confirmed 4-Page Zero-Breakage Architecture (`LZg8LmKaYFfRGqSFH8gBg3`):**
| Target Page | Exact Contents | Prototype Integrity Proof |
|---|---|---|
| **`01 · Design System & Tokens`** | `Thành phần dùng chung` (`2431:19049` — consolidated `Button`, `StatusBadge`, `FormField`, `AvailabilityIntervalPicker`, `TableRow`, `EmptyState`, `WorkflowStepper`, `ConfirmDialog`), atomic 0-reaction `Sidebar` sub-components (`2431:17531 Brand block`, `17538 Nav item`, `17558 Section label`, `17561 Account block`), plus Color/Typography/Spacing/Radius Spec Boards. | **100% safe (`0` broken links):** Verified `0` prototype reactions exist on these atomic components; Figma preserves cross-page `INSTANCE` links automatically. |
| **`02 · Sản phẩm & Prototype Liên Vai Trò`** | All active MVP + W3/W4 product screens, wired `Sidebar` `COMPONENT_SET` (`2431:17568`), and shared overlays (`N01` `19026`, `B06` `18994`, `B07` `19003`), reorganized into **8 clean, strictly non-overlapping Sections** (folding all **26 loose frames** `A01–A12`, `B01–B07`, `D01–D07`, `G01–G06`, `S01–S09`, `17942–18820`, `19146–19152` into their proper role/mobile sections so **0 loose frames** remain at canvas root!). | **100% safe (`0` broken links):** Keeps all 8 `flowStartingPoints`, all 60 `Sidebar` links, all `N01`/`B06` overlays, all Desktop↔Mobile `390px` links, and all cross-role journeys on one clean canvas! |
| **`03 · Đặc tả Handoff & Trạng thái`** | Dedicated developer documentation boards: validation timing rules, sticky-column responsive specs (replacing the deleted `"↔ Cuộn ngang..."` UI bars!), RBAC permission matrix, and duplicate-phone modal state specs. | Separates dev notes from live UI frames (`ISS-012`, `ISS-028`) with zero impact on product prototypes. |
| **`99 · Review, Backlog & Archive (Không thuộc sản phẩm)`** | Existing `Review (Không thuộc sản phẩm)` (`2198:5751`) + moved `Đối chiếu · Trước & Sau nâng cấp` (`2431:19159`) + moved Backlog #7 `[Backlog · Học nhóm] Điều phối · Chi tiết lớp nhóm` (`2431:12107`). *(Stray `2431:9387` deleted.)* | Removes `5310×9620` legacy clutter & non-MVP Group Class from product workspace cleanly. |

### 14.2 Frame-Level Redesign Specifications (Priority Frames)
| Existing Frame (Node ID) | Problems `[Issue]` | Proposed Frame Name & Layout Changes `[Proposed]` | Component & Interaction Changes | Prototype Connections |
|---|---|---|---|---|
| `Gia đình · Tạo yêu cầu` (`2431:10020`) | 3-col cramped row (`Khu vực`/`Hình thức`/`Hình thức lớp`); 2 fixed checkboxes; combined free-text `Số buổi / thời lượng`; helper text inside `Ngân sách tối đa`; pre-errored `Địa chỉ`; pre-checked consent | Keep `Gia đình · Tạo yêu cầu` (`1440px`, Auto Layout `HUG`). Reorganize into 5 clean sections: (1) Học viên (select child), (2) Nhu cầu học (Cấp học → Môn TT 29 → Mục tiêu + Yêu cầu GS), (3) Hình thức & địa điểm (radio cards `Tại nhà` / `Trực tuyến` — hide `Học nhóm` per `OQ-05` → conditional `Địa chỉ`), (4) Lịch học & ngân sách (`Số buổi` stepper + `Thời lượng` presets + `AvailabilityIntervalPicker` + `DateField` + single optional `Ngân sách dự kiến / buổi` per `OQ-04`), (5) Xác nhận (unchecked consent). Clean right summary without `"Mã dự kiến"` or `"Còn thiếu"`. | Use new `FormField` (default state, zero initial error), `AvailabilityIntervalPicker`, `NumberStepper`, `DurationPreset`, `Button[Primary]`. Add mobile `390px` sibling frame. | Submit → `Gia đình · Chi tiết yêu cầu (A01, JustSubmitted=True)`. Cancel/Breadcrumb → `Gia đình · Danh sách yêu cầu`. |
| `Điều phối · Tạo yêu cầu thay phụ huynh` (`2431:11790`) | Overlaps `2431:11340`; clips bottom CTA (`h: 1672`); breadcrumb `"Gia đình / Yêu cầu / Yêu cầu"`; parent marketing box in sidebar; same form defects as `10020` | Rename `Điều phối · Tạo yêu cầu hộ phụ huynh`. Un-overlap on canvas; set height `HUG` so CTA is never clipped. Fix breadcrumb → `Điều phối / Yêu cầu / Tạo yêu cầu`. Add visible Parent combobox (`Chọn PH có sẵn` / `+ Tạo PH mới`) + `Kênh tiếp nhận` at top. Remove `"Gia đình sẽ được hỗ trợ thế nào?"`. | Same shared request-needs form components as `10020` + Coordinator intake header. | Submit → `Điều phối · Chi tiết yêu cầu`. Breadcrumb `Yêu cầu` → `Điều phối · Yêu cầu`. |
| `Public · Yêu cầu tìm gia sư` (`2431:9639`) | Combined `Lớp / trường`, `Lịch mong muốn`, `Thời lượng`, `Ngân sách` text inputs; helper text pre-filled as `Địa chỉ` value; missing `loaiDangKy`, `matKhau`, `ngaySinh`, `capHoc` | Keep `Public · Yêu cầu tìm gia sư`. Add `Loại đăng ký` toggle (`Phụ huynh` / `Học viên ≥ 18 tuổi`), `Mật khẩu` field, `Ngày sinh` DateField, `Cấp học` + filtered `Môn học`, conditional `Địa chỉ` (no `Học nhóm`), `Số buổi` + `Thời lượng` + `AvailabilityIntervalPicker`, single optional `Ngân sách dự kiến / buổi`, unchecked PDPL consent. | Match `SubmitRequestDto` 1:1. Add error variant frame for `409 SĐT đã có tài khoản → Đăng nhập`. | Submit → `Public · Đã gửi yêu cầu (Mời đăng nhập)` (replacing jump to `Đăng ký`). |
| *(NEW)* `Gia đình · Danh sách yêu cầu` | Missing in Figma (exists in code `/gia-dinh/yeu-cau`) | Create new `1440px` frame with `Sidebar[Role=Phụ huynh]` (`Yêu cầu gia sư` active), `PageHeader` (`Yêu cầu tìm gia sư` + `+ Tạo yêu cầu mới`), clean request cards/table with status pill & `"Xem chi tiết"` action + `EmptyState` variant. | Uses `Sidebar`, `PageHeader`, `StatusBadge`, `Button[Primary]`. | `+ Tạo yêu cầu mới` → `Gia đình · Tạo yêu cầu`; Row click → `Gia đình · Chi tiết yêu cầu`. |
| `A01 Gia đình · Đã gửi yêu cầu` (`2431:15096`) | Oversized wrapped H1 `"Đã gửi yêu cầu tìm gia\nsư"`; redundant `← Về tổng quan` + `Xem yêu cầu YC01024`; `"Nhu cầu đã gửi"` drift; duplicated timestamp; missing cancel action | Rename `Gia đình · Chi tiết yêu cầu (A01)`. Single-line H1 `Yêu cầu YC01024` + `StatusBadge`; compact dismissible post-submit confirmation bar (variant property `JustSubmitted=True/False`); rename card `"Thông tin yêu cầu"`; remove duplicate timestamp badge & bottom `Xem yêu cầu YC01024` button; add `Button[DestructiveOutline]` `"Hủy yêu cầu"` + `Modal · Xác nhận hủy yêu cầu`. | Uses `PageHeader`, `StatusBadge`, `WorkflowStepper`, `Button[DestructiveOutline]`, `ConfirmDialog`. | Breadcrumb → `Gia đình · Danh sách yêu cầu`; `Hủy yêu cầu` → Cancel Modal overlay; optional subtle demo pill `"Chuyển góc nhìn: Điều phối tiếp nhận"` → `2431:11158`. |
| `Điều phối · Yêu cầu` (`2431:11158`) | Fake horizontal-scroll progress bar; stray text `"Lớp đang tạm dừng"`; fake pagination `1–8 / 86`; weak bottom Info priority alert; raw newline text table with `Hotspot` overlays; missing 3 status tabs; H1 absent | Keep `Điều phối · Yêu cầu`. Add visible `PageHeader` (`Yêu cầu tìm gia sư` + `+ Tạo yêu cầu`); remove `+ Tạo yêu cầu` from topbar; 7 status tabs (all `TrangThaiYeuCau`); rebuild table using real `TableHeader` + `TableRow` component instances with `Mã yêu cầu` + `UrgencyTag`, 2-line Parent/Student cell, `Bắt đầu dự kiến`, distinct `StatusBadge`, and `Chi tiết` action; **delete fake scroll bar & bottom Info alert**; show conditional pagination note only for `> pageSize`. | Uses `Sidebar` (without `"Ghép gia sư"`), `PageHeader`, `StatusBadge`, `PriorityBadge`, `TableRow[Default/Hover]`. Also remove fake scroll bar from `2431:11917`, `13540`, `13679`, `13886`! | `+ Tạo yêu cầu` → `2431:11790`; Row click → `2431:11239`. |
| `Quy trình · Chi tiết yêu cầu` (`2431:11239`) | Missing `Hủy yêu cầu` action; unbacked `Ghi chú nội bộ`; duplicated info across 3 left cards; decorative `→` & `·`; stepper stuck on Step 1; permissive `Đổi người phụ trách` | Rename `Điều phối · Chi tiết yêu cầu`. Consolidate left column into **2 non-overlapping cards ONLY (`Thông tin học viên & nhu cầu học`, `Lịch học, hình thức & ngân sách`) — delete `Ghi chú điều phối` completely (`OQ-03`)**. Add explicit right-sidebar `Hủy yêu cầu` (`Button[DestructiveOutline]`) + `Modal · Xác nhận hủy yêu cầu`. Update `Phụ trách & tiến độ` card with `"Nhận phụ trách"` (unassigned) / `"Bàn giao phụ trách"` (owner-only + modal with mandatory `Lý do bàn giao *`, per `OQ-01`). Remove `→` arrows & redundant `YC01024` title repeat. | Uses `Sidebar` (`Yêu cầu` active), `WorkflowStepper`, `Button[Primary/Secondary/DestructiveOutline]`, `ConfirmDialog`. | `Ghép gia sư` → `2431:11340`; `Hủy yêu cầu` → Cancel Modal; `Bàn giao phụ trách` → Handoff Modal; Breadcrumb `Yêu cầu` → `2431:11158`. |
| `Quy trình · Ghép gia sư theo tiêu chí` (`2431:11340`) | Overlaps `2431:11790`; sidebar highlights disabled `"Ghép gia sư"`; redundant `● ☑` on tutor cards; borderless `Lời nhắn` textarea; orphaned `"Không tìm được..."` row | Rename `Điều phối · Ghép gia sư theo tiêu chí` & un-overlap on canvas. Keep `Sidebar[Role=Điều phối]` with **`Yêu cầu` active** + breadcrumb `Điều phối / Yêu cầu / YC01024 / Ghép gia sư`. Move `"Không tìm được gia sư phù hợp"` cleanly into `PageHeader` secondary action slot. Remove decorative `●` next to checkboxes. Replace `Lời nhắn` with bordered `TextareaField`. | Uses `Sidebar`, `PageHeader`, `TextareaField`, `Checkbox`. | Breadcrumb `YC01024` → `2431:11239`; Submit → `A02 Điều phối · Đã gửi đề xuất`. |

### 14.3 Figma Component Set & Variant Consolidation Plan
| Current Figma Asset(s) | Target ComponentSet | Required Variant / Component Properties |
|---|---|---|
| 6 separate Button components (`2431:19050, 19052, 19131, 19133, 19135, 19137`) | **`Button`** (`COMPONENT_SET`) | `Variant`: `Primary \| Secondary \| Ghost \| Destructive \| DestructiveOutline` · `Size`: `SM (36px) \| MD (40px) \| LG (44px)` · `State`: `Default \| Hover \| Focus \| Disabled` · `Radius: 8px` unified |
| 5 separate Badge components (`2431:19054, 19056, 19058, 19091, 19093`) | **`StatusBadge`** (`COMPONENT_SET`) | `Tone`: `Neutral \| Info \| Brand \| Trial \| Warning \| Success \| Danger` · `Text` property (`Radius: 6px`, `Height: 26px`) |
| `Ô nhập` (`2431:19063` — 3 states, forced helper text) | **`FormField`** (`COMPONENT_SET`) | `Type`: `Text \| Select \| Textarea \| Date \| Currency \| NumberStepper` · `State`: `Default \| Focus \| Error \| Disabled \| ReadOnly` · Boolean `ShowHint` (default `false`!), `Required` |
| *(NEW)* | **`AvailabilityIntervalPicker`** (`COMPONENT_SET`) | `State`: `Empty \| Populated \| OverlapError` (demonstrating multi-slot same-day intervals) |
| `Bảng / Đầu bảng` + `Bảng / Dòng` (`2431:19083, 19087`) | **`TableRow`** (`COMPONENT_SET`) | `Type`: `Header \| Body` · `State`: `Default \| Hover \| Selected \| Disabled` · Boolean `Clickable` (adds trailing chevron) |
| `Trạng thái rỗng` (`2431:19118` — 3 hardcoded variants) | **`EmptyState`** (`COMPONENT`) | Generic reusable component with `Title`, `Description`, Boolean `ShowAction`, `ActionLabel` |
| `Sidebar` (`2431:17568` — 7 roles, stays on Page `02` so 60 prototype links stay live!) | **`Sidebar`** (`COMPONENT_SET`) | **Keep planned `"Sắp có"` W3/W4/Backlog destination items on Figma (`OQ-08`)**; remove ONLY invalid sub-steps `"Ghép gia sư"` (`Điều phối`/`Chủ TT`) & `"Chọn gia sư"` (`Phụ huynh`); update `Phụ huynh` `"Yêu cầu gia sư"` link → new `Gia đình · Danh sách yêu cầu`; add `Danh mục dùng chung` to `Quản trị viên`; add `Đăng xuất` in `Account block` (`2431:17561`) |

### 14.4 Prototype Consistency & Cross-Role Continuity Plan (`ISS-034`, `OQ-09`)
1. **Role-Internal Repairs:**
   - `Sidebar[Role=Phụ huynh] :: Yêu cầu gia sư` → `Gia đình · Danh sách yêu cầu` → `+ Tạo yêu cầu mới` → `Gia đình · Tạo yêu cầu` (`2431:10020`) → `Gia đình · Chi tiết yêu cầu (A01)` (`2431:15096`) → breadcrumb back to `Gia đình · Danh sách yêu cầu`.
   - `A03 Gia đình · Đã chọn, chờ gia sư` (`2431:15327`): Differentiate primary & secondary button destinations (fix duplicate link to `Gia đình · Tổng quan`).
   - `Gia đình · Xác nhận học thử` (`2431:10253`): Wire primary confirm action to `A05 Gia đình · Quyết định sau học thử` (eliminate dead end).
   - `Public · Yêu cầu tìm gia sư` (`2431:9639`): Submit → `Public · Đã gửi yêu cầu (Mời đăng nhập)` instead of `Tài khoản · Đăng ký`.
2. **Cross-Role E2E Demo Bridges (Preserved & Completed on Page `02`):**
   - Keep existing verified cross-role prototype handoffs (`Đăng nhập/Đăng ký → Gia đình · Tổng quan`, `So sánh ba gia sư → Public · Hồ sơ gia sư`, `A05 Gia đình → A07 Điều phối · Xác nhận mở lớp`, `Gia sư · Không gian buổi học → A11 Gia đình · Xác nhận buổi 7`, `S08 Gia sư → S09 Kế toán`) 100% intact on `02 · Sản phẩm & Prototype Liên Vai Trò`.
   - Add clearly labeled, non-UI prototype bridge badges (`"Luồng liên vai trò: Xem bước tiếp theo ở vai trò [X]"`) on key handoff frames (`A01 Gia đình vừa gửi YC` → `2431:11158 Điều phối · Yêu cầu`, `A02 Điều phối đã gửi đề xuất` → `2431:10117 Gia đình · So sánh ba gia sư`, `A03 Gia đình đã chọn` → `2431:13466 Gia sư · Chi tiết lời mời`) so reviewers can walk the complete Parent → Coordinator → Parent → Tutor → Coordinator matching lifecycle without confusing cross-role demo jumps with real single-role UI buttons!

---

## 15. Source Code Refactoring Plan `[Proposed]`

### 15.1 File-by-File Component Implementation Mapping
| Action | Exact Source Path | Proposed Change | Related Pages / Consumers |
|---|---|---|---|
| **[MODIFY]** | `fe/src/app/globals.css` | Consolidate 3 CSS token vocabularies into one canonical primitive → semantic token map (Table 13.2); add `--color-trial-bg`/`-fg`; unify radii | Entire app |
| **[MODIFY]** | `fe/src/components/ui/button.tsx` | Add `destructive-outline` variant; normalize height (`h-10` default, `h-9` sm, `h-11` lg); add `aria-busy` & `aria-hidden` on spinner; keep backwards-compatible variant aliases marked `@deprecated` | Entire app |
| **[MODIFY]** | `fe/src/components/ui/badge.tsx` | Render `<span>` (not `<div>`); add `trial` tone; export `RequestStatusBadge` (7 distinct `TrangThaiYeuCau` styles), `ProfileStatusBadge`, and `UrgencyBadge` | Request & Profile lists/details |
| **[MODIFY]** | `fe/src/components/ui/field.tsx` | Add `aria-describedby` to `SelectField` & `TextareaField`; unify padding/height; add `DateField`, `CurrencyField`, `NumberStepperField`, `PasswordField`, and explicit `focus-within`/`focus` ring | All forms |
| **[MODIFY]** | `fe/src/components/ui/modal.tsx` | Add Tab focus trap, `×` icon close button, standardized footer alignment, and `ConfirmDialog` wrapper (with optional mandatory reason textarea + 500-char counter) | Cancel, Reassign, Lock, Subject Delete, Profile Create modals |
| **[NEW]** | `fe/src/components/ui/page-header.tsx` | Standard `PageHeader` (`h1`, optional badge/subtitle, right actions slot) | Replaces `admin/page-heading.tsx` & ad-hoc headers across all portals |
| **[NEW]** | `fe/src/components/common/availability-picker.tsx` | Shared `AvailabilityIntervalPicker` (`{ thu: 1..7, gioBatDau, gioKetThuc }[]`) with multi-day add, inline edit, remove, overlap & range validation, duration hint, and `formatAvailabilitySummary` helper | `yeu-cau-form.tsx`, `yeu-cau-tim-gia-su/page.tsx`, `ung-tuyen-gia-su/page.tsx`, future W2-FE2 |
| **[MODIFY]** | `fe/src/components/common/data-table.tsx` | Fix stale `currentPage` reset; support `onRowClick`/`rowHref` + keyboard Enter; `aria-sort`; **strictly conditional pagination (`total > pageSize`)**; match canonical `#f1f5f9` header | `dieu-phoi/yeu-cau`, `dieu-phoi/ho-so`, `admin/accounts`, `chi-tiet-hoc-vien` |
| **[MODIFY]** | `fe/src/components/common/empty-state.tsx` | Fix `<Link><Button>` violation (`buttonClasses`) | All list views via `DataTable` & standalone |
| **[NEW]** | `fe/src/components/auth/role-guard.tsx` | Client auth + role guard using `useAuthSession()` (waits for verified `/auth/me` before mounting children); supports read-only `QUAN_LY` inspection on coordinator routes | `(dashboard)/layout.tsx`, `(family)/layout.tsx`, `admin/layout.tsx` |
| **[NEW]** | `fe/src/components/layout/app-sidebar.tsx` & `app-header.tsx` | Consolidate 3 sidebars into one responsive `AppSidebar` (desktop `228px` + mobile `<1024px` drawer + real user info + `Đăng xuất`; **hide all `"Sắp có"` items in FE per `OQ-08`**; remove `"Ghép gia sư"` & `"Chọn gia sư"`); replace `DashboardHeader` with clickable `<nav>` breadcrumb & role-scoped notifications (fixing `ISS-045` & `ISS-025`) | `(dashboard)/layout.tsx`, `(family)/layout.tsx`, `admin/layout.tsx` |
| **[MODIFY]** | `fe/src/hooks/use-auth-session.ts` & `fe/src/lib/auth-labels.ts` & `fe/src/providers/app-providers.tsx` | Do not treat unverified cache as `ready` for protected mutations; fix `homeForRole` (`DIEU_PHOI → /dieu-phoi`, `PHU_HUYNH → /gia-dinh/yeu-cau`, `QUAN_LY → /admin/accounts`); add `/ho-so-gia-su` to `PUBLIC_ROUTES`; deduplicate phone validation | Auth & routing |
| **[MODIFY]** | `fe/src/components/yeu-cau/yeu-cau-form.tsx` | Redesign per Section 7.1 (empty defaults, unchecked consent, `useSubjectsFindAll` + TT 29 filter, split sessions & duration, `AvailabilityIntervalPicker`, `DateField`, conditional `diaChi`, **hide `Học nhóm` per `OQ-05`**, **single optional `nganSachMoiBuoi` per `OQ-04`**, omit `kenh` in family mode, remove initial errors & inner helper text) | `/gia-dinh/yeu-cau/tao`, `/dieu-phoi/yeu-cau/tao` |
| **[MODIFY]** | `fe/src/app/yeu-cau-tim-gia-su/page.tsx` | Reuse shared needs/schedule sub-components; add `loaiDangKy`, `matKhau`, `ngaySinh`, `capHoc`; hide `Học nhóm`; single optional budget; replace phone auto-merge with `409` login prompt matching `POST /requests/submit` | Public request intake |
| **[MODIFY]** | `fe/src/components/yeu-cau/da-gui-yeu-cau.tsx` & `fe/src/app/(family)/gia-dinh/yeu-cau/page.tsx` | Redesign per Section 7.2 (`Chi tiết yêu cầu`, one-time `?submitted=1` banner, delete redundant `Xem yêu cầu` & back button, unify terminology, add Parent `Hủy yêu cầu` in first 3 statuses) | `/gia-dinh/yeu-cau`, `/gia-dinh/yeu-cau/[ma]` |
| **[MODIFY]** | `fe/src/app/(dashboard)/dieu-phoi/yeu-cau/page.tsx` | Redesign per Section 7.3 (use `PageHeader` + `DataTable`, delete fake scroll bar & bottom Info alert, all 7 status tabs, live KPIs, row-level urgency/SLA badge, full row clickability, conditional pagination) | `/dieu-phoi/yeu-cau` |
| **[MODIFY]** | `fe/src/components/yeu-cau/chi-tiet-yeu-cau.tsx` & `quy-trinh-stepper.tsx` & `ghep-gia-su.tsx` & `lib/yeu-cau/{store,data}.ts` | Redesign per Section 7.4 (**2 consolidated left cards ONLY — remove `Ghi chú nội bộ` & `luuGhiChu` completely per `OQ-03`**, `destructive-outline` Cancel + 3-status gate + `ConfirmDialog`, **owner-only `Bàn giao phụ trách` with mandatory `lyDo` + unassigned `Nhận phụ trách` + read-only `QUAN_LY` per `OQ-01`**, fix false `"Đã xác nhận nhu cầu"` & stepper mapping; bordered `TextareaField` for `Lời nhắn`, remove `● ☑` dot & static `/ho-so-gia-su` link in `ghep-gia-su`) | `/dieu-phoi/yeu-cau/[ma]`, `/dieu-phoi/yeu-cau/[ma]/ghep-gia-su` |
| **[MODIFY]** | `fe/src/app/(dashboard)/dieu-phoi/ho-so/page.tsx`, `chi-tiet-hoc-vien.tsx`, `tao-ho-so-modal.tsx` | Adopt `DataTable` (conditional pagination), delete permanent bottom duplicate-phone card, fix `HVxxxxx` search & student name display for all rows, make Parent section visible, make consent read-only post-creation, remove spec string (`line 214`), group modal fields | `/dieu-phoi/ho-so`, `/dieu-phoi/ho-so/[ma]` |
| **[MODIFY]** | `fe/src/app/admin/*`, `account-dialogs.tsx`, `category-dialog.tsx`, `dieu-phoi/page.tsx`, `ung-tuyen-gia-su/page.tsx`, `dich-vu-hoc-phi/page.tsx`, `page.tsx`, `public-navbar.tsx` | Fix `<Link><Button>` nesting, add Subject delete confirmation, drop discarded lock reason (or wire BE), add Accounts search/filter/conditional pagination, wire `/dich-vu-hoc-phi` query params, rebuild `/ung-tuyen-gia-su` with `Field` + `AvailabilityIntervalPicker`, strip dead buttons/`(mock)` text | Admin, Dashboard Overview, Public |
| **[DELETE]** *(after migration)* | `components/ui/logo.tsx`, `components/ui/input.tsx`, `components/ui/card.tsx` *(if unused)*, `components/auth/root-redirect.tsx`, `components/admin/sidebar.tsx`, `components/admin/icons.tsx`, `components/admin/page-heading.tsx`, `components/layout/family-sidebar.tsx`, `components/layout/sidebar.tsx`, `stores/auth-store.ts` | Eliminate dead code and duplicated shells only after grep confirms 0 remaining imports | Cleanup |

### 15.2 Component State & Interaction Behavior Matrix
| Changed Surface | Initial State | Interacting | Loading State | Success State | Error State | Empty State | Disabled State | Validation & Post-Action |
|---|---|---|---|---|---|---|---|---|
| **Request Creation Form** | Clean empty form (logged-in parent pre-bound from session); `dongY = false`; **zero initial errors** | Switching `hinhThuc` toggles `diaChi`; changing `capHoc` filters `monHoc`; `AvailabilityPicker` validates ranges/overlaps live | Submit button `isLoading` (`aria-busy`), inputs disabled | Redirect to `/gia-dinh/yeu-cau/[ma]?submitted=1` (Parent) or `/dieu-phoi/yeu-cau/[ma]` (Coordinator) | Inline field alerts (`role="alert"`) + top `Notice tone="error"` for API `400/403/409` (on `409` dup phone in Public → clear CTA to `/login`) | Subjects loading/empty fallback | Submit blocked while submitting | Validate on blur + submit; focus first invalid field; omit `kenhTiepNhan` for `PHU_HUYNH` |
| **Parent Request Detail (`/gia-dinh/yeu-cau/[ma]`)** | Loads request; shows one-time green strip ONLY if `?submitted=1` | Click `Hủy yêu cầu` → opens `ConfirmDialog` | `LoadingSkeleton variant="detail"` | Status updates to `HUY`, banner shows reason, cancel button hidden | `403/404` → clean Not Found card with return link; cancel API error stays inside modal | Not found view | `QUAN_LY` or non-cancelable statuses hide cancel | Require `lyDoHuy` 1–500 Unicode chars |
| **Coordinator Request List (`/dieu-phoi/yeu-cau`)** | `ALL` tab active; live KPIs; rows sorted newest / urgent highlighted | Tab/search/filter resets page to `1`; row click navigates to `[ma]` | `LoadingSkeleton variant="table-row"` | Filtered rows + conditional pagination (`total > pageSize` only) | `Notice tone="error"` + `"Thử lại"` button | `EmptyState` (`"Chưa có yêu cầu"` vs `"Không khớp bộ lọc"` + `"Đặt lại bộ lọc"`) | Disabled pagination edges | Sync filter state cleanly without mutating stale pages |
| **Coordinator Request Detail (`/dieu-phoi/yeu-cau/[ma]`)** | 2 consolidated info cards (no internal notes) + `WorkflowStepper` + right context | Status advance CTA; `Nhận phụ trách` (if unassigned) / `Bàn giao phụ trách` modal (if current owner); `Hủy yêu cầu` modal | `LoadingSkeleton variant="detail"` | Inline toast/status feedback + updated stepper & history | API `403/409` → banner prompting reload or modal error | Not found view | Read-only mode for `QUAN_LY` (all write buttons hidden); non-owner `DIEU_PHOI` cannot reassign; Cancel & Reassign hidden outside first 3 statuses | Mandatory `lyDo` (`1–500` chars) on handoff (`OQ-01`) & cancel |

### 15.3 Backend Contract & Schema Gaps Requiring Separate BE Work `[BE Change Needed]`
**Strict separation rule:** Frontend redesign must NOT invent or mutate backend APIs silently. The following gaps were verified against `be/prisma/schema.prisma` and `openapi.json` and require coordinated BE tickets:
1. **Coordinator Claim & Owner-Only Reassignment With Mandatory `lyDo` (`PATCH /api/requests/:id` — Confirmed `OQ-01`):**
   - Currently `UpdateRequestDto` rejects `lyDo` (`forbidNonWhitelisted: true`) and `@Roles(DIEU_PHOI)` lets any coordinator overwrite `nhanVienPhuTrachId`.
   - **Required BE update (`W2-BE2`):**
     - Make `YeuCau.nhanVienPhuTrachId` nullable so unassigned requests are representable; expose the nullable value in `RequestDto`.
     - If `request.nhanVienPhuTrachId === null`, allow **any `DIEU_PHOI`** to claim (`nhanVienPhuTrachId = callerStaffId`, `lyDo` optional).
     - If `request.nhanVienPhuTrachId !== null`, allow changing `nhanVienPhuTrachId` **ONLY when `callerStaffId === request.nhanVienPhuTrachId`**, require non-blank **`lyDo` (`1–500` chars)** in `UpdateRequestDto`, and persist `lyDo` into `NhatKyThayDoi`.
     - Keep `QUAN_LY` strictly read-only (`403` on write).
2. **`RequestDto` Display Fields & Search (`GET /api/requests`):** Currently returns only numeric IDs (`nguoiThanhToanId`, `monHocId`, `nhanVienPhuTrachId`) and omits `nganSachMoiBuoi`, `diaChi`, `ngayMuonBatDau`, and names (`phuHuynh`, `hocVien`, `mon`, `phuTrach`); `q` searches only `ma` and has no `khuVuc` filter. Recommend extending `RequestDto` (or summary DTO) in `W2-BE2` to avoid N+1 lookups on the request list table.
3. **Audit Log Read Endpoint (`GET /api/requests/:id/history`):** `NhatKyThayDoi` table exists in Prisma, but no read API exposes request/profile history yet (`docs/W2-FE3.md:43`).
4. **Proposal Drafts & Message (`DeXuatGiaSu`):** Prisma `DeXuatGiaSu` has no `loiNhan` column and no draft state (`thoiDiemGui` is NOT NULL) — coordinate in `W3-C1`.
5. **Center Settings Persistence & Account Lock Reason:** `/admin/settings` has no BE endpoint yet; `DELETE /users/:id` accepts no `lyDo` body.
*(Note: `YeuCau.ghiChuNoiBo` is NO LONGER needed — internal notes on Request Detail were dropped per confirmed `OQ-03`.)*

---

## 16. Figma-to-Code Traceability Matrix `[Verified]` `[Proposed]`

| Screen / Component | Figma Frame (Node ID) | Source File | Current Difference `[Verified]` | Required Change `[Proposed]` | Priority |
|---|---|---|---|---|---|
| **Form tạo YC (Gia đình)** | `Gia đình · Tạo yêu cầu` (`2431:10020`) | `fe/src/components/yeu-cau/yeu-cau-form.tsx` + `gia-dinh/yeu-cau/tao/page.tsx` | Figma has only 2 schedule checkboxes; code added `+ Khung giờ khác` (4 more) + pre-set error on `diaChi`. Both combine sessions/duration, cram format+location, pre-fill fake data, violate TT 29. | Sync BOTH to 5-section structured form: split sessions & duration, `AvailabilityIntervalPicker`, conditional `diaChi`, TT 29 subject filter, unchecked consent, zero initial errors. | **P0** |
| **Form tạo YC (Điều phối)** | `Điều phối · Tạo yêu cầu thay phụ huynh` (`2431:11790`) | `fe/src/components/yeu-cau/yeu-cau-form.tsx` + `dieu-phoi/yeu-cau/tao/page.tsx` | Figma overlaps `2431:11340`, clips CTA button, lacks Parent selector (code added toggle). Both have broken breadcrumb `"Gia đình / Yêu cầu / Yêu cầu"` & parent marketing box. | Un-overlap & extend Figma height; add Parent combobox in Figma; fix breadcrumb to `Điều phối / Yêu cầu / Tạo yêu cầu`; remove marketing box in both. | **P0** |
| **Form tạo YC (Public)** | `Public · Yêu cầu tìm gia sư` (`2431:9639`) | `fe/src/app/yeu-cau-tim-gia-su/page.tsx` | Both use unstructured free text & omit `loaiDangKy`, `matKhau`, `ngaySinh`, `capHoc`; Figma submit jumps to `Đăng ký`; code auto-merges dup phone. | Sync BOTH to `POST /requests/submit` contract (including `AvailabilityIntervalPicker`, `409` login prompt, confirmation view). | **P0** |
| **Danh sách YC (Gia đình)** | *(Missing in Figma)* | `fe/src/app/(family)/gia-dinh/yeu-cau/page.tsx` | Screen exists in code but does NOT exist in Figma! Figma sidebar jumps directly to `Tạo yêu cầu`. | Create `Gia đình · Danh sách yêu cầu` frame in Figma; update Figma Parent sidebar prototype link to point to it. | **P1** |
| **Chi tiết YC đã gửi (A01)** | `A01 Gia đình · Đã gửi yêu cầu` (`2431:15096`) | `fe/src/components/yeu-cau/da-gui-yeu-cau.tsx` + `gia-dinh/yeu-cau/[ma]/page.tsx` | Code adds `Tạo yêu cầu khác`; both have oversized H1, `"Nhu cầu đã gửi"` drift, duplicate `Xem yêu cầu YC01024` CTA, missing Parent Cancel button. | Sync BOTH to `Gia đình · Chi tiết yêu cầu`: compact one-time submitted banner, canonical `Yêu cầu` copy, delete duplicate CTA, add Parent `Hủy yêu cầu` + modal. | **P1** |
| **Danh sách YC (Điều phối)** | `Điều phối · Yêu cầu` (`2431:11158`) | `fe/src/app/(dashboard)/dieu-phoi/yeu-cau/page.tsx` | Figma uses newline text table + stray `"Lớp đang tạm dừng"`; both have fake scroll progress bar, fake pagination `1–8 / 86`, bottom Info alert priority, only 5/7 tabs, weak row affordance. | Sync BOTH: delete fake scroll bar (also on 4 other Figma frames!), 7 status tabs, real `TableRow` components, row-level urgency badge, full clickable rows, conditional pagination, visible `PageHeader`. | **P0** |
| **Chi tiết YC (Điều phối)** | `Quy trình · Chi tiết yêu cầu` (`2431:11239`) | `fe/src/components/yeu-cau/chi-tiet-yeu-cau.tsx` | Code added gray-text `Hủy yêu cầu này` & mock status buttons absent in Figma; both have unbacked `Ghi chú nội bộ`, 3 redundant left cards, decorative `→`/`·`, permissive reassign control. | Sync BOTH: 2 consolidated left cards (**delete `Ghi chú nội bộ` per `OQ-03`**), `Button[DestructiveOutline]` `Hủy yêu cầu` + modal (first 3 statuses), **unassigned `Nhận phụ trách` + owner-only `Bàn giao phụ trách` with mandatory `lyDo` (`OQ-01`)**, fix stepper & `"Đã xác nhận nhu cầu"`. | **P0** |
| **Ghép gia sư** | `Quy trình · Ghép gia sư theo tiêu chí` (`2431:11340`) | `fe/src/components/yeu-cau/ghep-gia-su.tsx` | Figma overlaps `2431:11790`; both activate disabled `"Ghép gia sư"` sidebar item, show `● ☑` dot, borderless `Lời nhắn`, static tutor link. | Un-overlap in Figma; keep `"Yêu cầu"` active in sidebar; remove `●` dot; use bordered `TextareaField` for `Lời nhắn`; move `"Không tìm được..."` into `PageHeader`. | **P1** |
| **Hồ sơ PH & HV (List & Detail)** | `2431:10858`, `2431:11082` | `dieu-phoi/ho-so/page.tsx`, `chi-tiet-hoc-vien.tsx`, `tao-ho-so-modal.tsx` | Both have permanent bottom duplicate-phone card & fake `24` pagination; code hides Parent card behind pill badge & toggles immutable consent. | Remove bottom dup-phone card & fake pagination; show Parent section visibly; make consent read-only post-creation; fix `HVxxxxx` search. | **P2** |
| **Sidebars & Header** | `Sidebar` (`2431:17568`) | `layout/sidebar.tsx`, `family-sidebar.tsx`, `admin/sidebar.tsx`, `dashboard-header.tsx` | Figma has 7 role variants (no Sign Out); code has 3 separate sidebars (only Admin has Sign Out), 8–9 dead `"Sắp có"` items, no mobile drawer, cross-role notification leak. | **FE:** Unified `AppSidebar` hiding `"Sắp có"` items (`OQ-08`), mobile drawer, Sign Out. **Figma:** Keep `"Sắp có"` items (`OQ-08`), remove `"Ghép gia sư"`/`"Chọn gia sư"`, add Sign Out, keep `Sidebar` on Page `02` so 60 prototype links stay live (`OQ-09`). | **P0** |
| **Design Tokens & Shared Components** | `Theme` (`2085:42`), `Thành phần dùng chung` (`2431:19049`) | `globals.css`, `ui/button.tsx`, `ui/badge.tsx`, `ui/field.tsx`, `common/data-table.tsx` | Hex drifts (`#576b80` vs `#52677d`, `#168b9a` vs `#116f7c`), Figma split buttons/badges & `ALL_SCOPES`, code 0% `DataTable` usage. | Reconcile tokens 1:1 (Table 13.2), consolidate Figma ComponentSets, migrate all code pages to shared `ui/` & `DataTable`. | **P1** |

**Parity Governance Rule:** No Phase B/C/D frontend PR may merge without updating the corresponding Figma frame(s) to match labels, hierarchy, variants, validation states, and responsive intent (and vice versa).

---

## 17. Role and Permission Concerns `[Verified]` `[Confirmed]`

| Role (`VaiTro` MVP) | Maps From 8-Role Spec | Requests (`/requests`) | Profiles (`/parents`, `/students`) | Tutors (`/tutors`) | Users & Subjects (`/users`, `/subjects`) | Verified Code/UI Permission Defects |
|---|---|---|---|---|---|---|
| **`QUAN_LY`** | Chủ TT + QTV + Kế toán | **Read-only in MVP (`OQ-01`)** (`GET` all; `POST`/`PATCH` → `403`) | **Read-only** (`GET` all; `POST`/`PATCH` → `403`) | **Read-only** (`GET` all; `PATCH`/`PUT`/`review` → `403`) | **Full CRUD** (`@Roles(QUAN_LY)`) | `AdminLayout` leaks child mount before auth check (`ISS-002`); `dieu-phoi/*` has no read-only mode if `QUAN_LY` views requests/profiles. |
| **`DIEU_PHOI`** | NV điều phối | **Create** (with channel), **Read** all, **Claim** unassigned (`nhanVienPhuTrachId == null`), **Hand off** ONLY if current owner + mandatory `lyDo` (`OQ-01`, `MOI\|DA_TU_VAN\|DANG_TIM_GS`), **Status** (`MOI→DA_TU_VAN→DANG_TIM_GS`, or `→HUY` from first 3) | **Full CRUD** (`POST`/`GET`/`PATCH`); `ghiChu` write-only on create; consent immutable on patch | **Read/Patch/Put** all statuses + **Review** (`CHO_DUYET` only) | Subjects read-only (`GET`); Users `403` | `(dashboard)/layout.tsx` has **no guard** (`ISS-001`); `homeForRole` strands at `/welcome` (`ISS-011`); `chi-tiet-yeu-cau` allows Cancel/Reassign outside first 3 statuses & by non-owners (`ISS-007`/`ISS-008`). |
| **`PHU_HUYNH`** | Phụ huynh + Học viên tự đại diện (`≥18`) | **Create** own (NO `kenhTiepNhan`/`nhanVienPhuTrachId` else `403`), **Read** own (`@CuaMinh`), **Cancel (`HUY`)** own in first 3 statuses (`DA_TU_VAN`/`DANG_TIM_GS` → `403`) | **Read/Patch** own parent & children (`@CuaMinh`); **Create** child under own `phuHuynhId` | `403` (public profiles only) | Subjects read-only; Users `403` | `(family)/layout.tsx` has **no guard** (`ISS-001`); `DashboardHeader` leaks Coordinator notifications (`ISS-045`); form sends `kenh` (`403` trap, `ISS-023`); Parent detail lacks Cancel button (`ISS-007`); `homeForRole` strands at `/welcome` (`ISS-011`). |
| **`GIA_SU`** | Gia sư | `403` (future proposals only via W3) | `403` | **Read/Patch/Put** own (`@CuaMinh`, blocked `409` if `BI_TU_CHOI`/`NGUNG_HOP_TAC`) | Subjects read-only; Users `403` | Contradictory account creation copy between `/register` and `/ung-tuyen-gia-su` (`ISS-044`). |
| **Guest** | Khách | `POST /requests/submit` (`@Public()`, `409` on dup phone) | `401` | `POST /tutors/apply` (`@Public()`) | `GET /subjects` (`@Public()`) | Public form auto-merges dup phone (`ISS-006`); `/ho-so-gia-su` missing from `PUBLIC_ROUTES` (`ISS-041`). |

---

## 18. Responsive and Accessibility Plan `[Proposed]`

### 18.1 Responsive Strategy Across Breakpoints
- **Desktop (`>=1280px`):** Fixed `228px` `AppSidebar` + `max-w-[1180px]` centered fluid content; 2-column form/detail layout (`1fr 320px`); full multi-column `DataTable`.
- **Tablet (`768px–1279px`):** Collapsible slide-over `AppSidebar` drawer (`<1024px`) triggered from `AppHeader`; form/detail stacks summary panel below or collapses into clean top summary strip; tables allow smooth native overflow without fake progress bars, prioritizing essential columns (`Mã`, `Phụ huynh/HV`, `Môn`, `Trạng thái`, `Thao tác`).
- **Mobile (`390px` — Mandatory SE100 DoD Target):**
  - **Sidebar:** Slide-over drawer (`max-w-[280px]`), `100vw` available for `<main>` with `p-4` padding (fixes current `228px` permanent crush!).
  - **Tables (`/dieu-phoi/yeu-cau`, `/dieu-phoi/ho-so`, `/admin/accounts`):** Render structured **mobile list cards** below `md` (`<768px`) showing key triage fields (`Mã + Urgency`, `Phụ huynh / HV`, `Môn & lớp`, `Trạng thái`, tap entire card to open detail) — NOT just tiny horizontally squeezed tables!
  - **Forms & `AvailabilityIntervalPicker`:** Full-width single-column inputs (`min-h-[44px]` tap targets); weekday selector wraps cleanly as `T2–CN` compact toggle pills; start/end time selects sit 2-up (`grid-cols-2`); sticky bottom submit bar optional on long forms.
  - **`WorkflowStepper`:** Compact mobile header (`"Bước 2/5 — Đang tìm gia sư"` + clean segmented progress bar) instead of overflowing 5 horizontal pills.
  - **Dialogs (`Modal`):** Full-width bottom-sheet or padded `max-w-[calc(100vw-32px)]` modal with scrollable body and sticky footer actions.

### 18.2 WCAG 2.1 AA Accessibility Remediation Checklist
1. **Eliminate Nested Interactive Controls (`ISS-030`):** Replace all 15+ `<Link><Button>` pairs with `<Link className={buttonClasses(...)}>` (`page.tsx`, `dich-vu-hoc-phi`, `ho-so-gia-su`, `dieu-phoi`, `public-navbar`, `empty-state`).
2. **Programmatic Form Associations (`ISS-030`):** Add `aria-describedby` to `SelectField` & `TextareaField` (`ui/field.tsx`); migrate all 20+ unassociated `<label>`s in `ung-tuyen-gia-su` and `dich-vu-hoc-phi` to `Field`/`SelectField`.
3. **Keyboard & Focus Management (`ISS-017`, `ISS-030`):**
   - Implement genuine keyboard focus trap inside `Modal` and mobile `AppSidebar` drawer.
   - Restore visible focus indicators on all inputs, textareas (`Lời nhắn cho gia đình`, cancel/handoff `lyDo` modals), and `public-navbar` mobile toggle (never `focus:outline-none` without replacement focus ring!).
   - Add roving arrow-key navigation to custom `role="radiogroup"` on `register/page.tsx:132-160`.
   - Ensure clickable table rows also remain keyboard-accessible via focusable `<Link>` inside column 1 (no `<div>` click traps).
4. **Semantics & Landmarks:**
   - Replace breadcrumb `<p>` with `<nav aria-label="Breadcrumb"><ol>`.
   - Add `aria-expanded` / `aria-haspopup` / Escape / outside-click dismissal to notification popover and mobile menu button.
   - Fix heading order (`h1` before `h2` on `login`/`register`; no `h1 → h3` skip on `ung-tuyen-gia-su`; `1` visible `<h1>` per page).
   - Add `<th scope="col">` and `aria-sort` on sortable table headers; change `Badge` from `<div>` to `<span>`; add `aria-hidden="true"` to decorative icons/spinners & `aria-busy` to loading buttons.
5. **Contrast Verification:** Raise sidebar muted footer text from `text-white/70` to `text-white/82` on `#075568` (≥ 4.5:1 AA); verify every `StatusBadge` foreground/background pair ≥ 4.5:1 (all proposed pairs in Table 13.2 exceed 4.5:1).

---

## 19. Implementation Roadmap `[Proposed]`

### 19.1 Dependency Graph
```mermaid
flowchart TD
    Q["Gate 0: Business Decisions Locked (OQ-01, 03, 04, 05, 08, 09 Confirmed)"] --> A1["Phase A1: Design System Tokens & Figma ComponentSets"]
    Q --> A2["Phase A2: Shared FE Primitives, RoleGuard, AppSidebar & AppHeader"]
    A1 --> A3["Phase A3: Figma Pre-Split Cleanup (4 Overlaps + Garbage) & 4-Page Split"]
    A3 --> B1["Phase B: Parent Request Flow (Figma + FE — Areas 01 & 02)"]
    A2 --> B1
    A3 --> C1["Phase C: Coordinator Request Management (Figma + FE — Areas 03 & 04)"]
    A2 --> C1
    A2 --> D1["Phase D: Remaining Portals (Ho-So, Admin, Public, Tutor Apply)"]
    A3 --> D1
    B1 --> E["Phase E: QA, a11y, Mobile 390px, RBAC & Figma-Code Parity Audit"]
    C1 --> E
    D1 --> E
```

### 19.2 Phased Execution Plan

#### Phase A — Foundation, Auth Guards, Navigation & Design System *(Effort: **L**)*
- **Objectives:** Establish canonical terminology, unify tokens & Figma ComponentSets, execute pre-split overlap/garbage cleanup + 4-page zero-breakage Figma split (`14.1a` & `14.1b`), and build `RoleGuard`, `AppSidebar`/`AppHeader`, `AvailabilityIntervalPicker`, `PageHeader`, upgraded `FormField`/`Button`/`StatusBadge`/`Modal`/`DataTable`.
- **Exact Tasks:**
  1. *(Sequential First)* Reconcile tokens in `fe/src/app/globals.css` and Figma `Theme` (`2085:42`) with proper variable scopes + Inter text styles + elevation effects (`ISS-033`, `ISS-035`).
  2. *(Sequential Before Page Split)* Execute **Pre-Split Cleanup (`14.1a`)**: delete stray `2431:9387`; archive `2431:19159` & Backlog `2431:12107` (`Học nhóm`) to Page `99`; un-overlap & rename `2431:9814`/`9892`, `2431:11340`/`11790`, and `2431:17474`/`17508`; fold all 26 loose frames into owning sections; then split into the **4-Page Zero-Breakage Architecture** (`01 · Design System & Tokens`, `02 · Sản phẩm & Prototype Liên Vai Trò`, `03 · Đặc tả Handoff & Trạng thái`, `99 · Review, Backlog & Archive`), keeping `Sidebar` (`2431:17568`) and `N01`/`B06` on Page `02` so 100% of prototype links remain intact (`ISS-032`, `OQ-09`).
  3. *(Parallel)* Consolidate Figma `Button`, `StatusBadge`, `FormField`, `TableRow`, `EmptyState`, and `Sidebar` (keep `"Sắp có"` items on Figma per `OQ-08`; remove `"Ghép gia sư"` & `"Chọn gia sư"` per `ISS-016`).
  4. *(Parallel)* Implement FE `RoleGuard`, `AppSidebar` (hide `"Sắp có"` items in FE per `OQ-08`, remove `"Ghép gia sư"`/`"Chọn gia sư"`, add mobile drawer + Sign Out), `AppHeader` (clickable breadcrumb, removing cross-role mock notifications), `PageHeader`, upgraded `Button`/`Badge`/`Field`/`Modal`/`DataTable`/`EmptyState`/`AvailabilityIntervalPicker` (`ISS-001`, `ISS-002`, `ISS-011`, `ISS-016`, `ISS-024`, `ISS-025`, `ISS-030`, `ISS-031`, `ISS-045`).
  5. Wire `(dashboard)/layout.tsx`, `(family)/layout.tsx`, `admin/layout.tsx`, `homeForRole`, and `PUBLIC_ROUTES`.
- **Affected Screens:** All authenticated layouts + Figma shared library & page structure.
- **Dependencies:** Core business rules (`OQ-01, 03, 04, 05, 08, 09`) are **confirmed**.
- **Expected Outputs:** Working protected layouts with `390px` mobile drawer, Sign Out, zero `"Sắp có"` clutter in FE, zero cross-role leaks, 4-page Figma file with zero overlaps and zero broken prototype links.
- **Acceptance Criteria:** `npm run build --workspace=fe` passes; unauthenticated `/dieu-phoi` & `/gia-dinh` redirect to `/login`; mobile `390px` renders full-width main content with drawer; Figma overlap count = `0` and broken prototype link count = `0`.
- **Risks:** Breaking existing consumers during `Button`/`Field` refactors → mitigate via deprecated aliases during migration.

#### Phase B — Parent & Public Request Experience *(Areas 01 & 02 — Effort: **M**)*
- **Objectives:** Deliver clean, contract-aligned tutoring request creation (Family + Public) and permanent Parent Request Detail & List views in both Figma and code.
- **Exact Tasks:**
  1. Update Figma frames `2431:10020`, `2431:9639`, `2431:15096`, create new `Gia đình · Danh sách yêu cầu`, and repair Parent prototype transitions (`ISS-034`).
  2. Refactor `fe/src/components/yeu-cau/yeu-cau-form.tsx` (split sessions & duration, `AvailabilityIntervalPicker`, conditional `diaChi`, **hide `Học nhóm` (`OQ-05`)**, `useSubjectsFindAll` + TT 29 filter, `DateField`, **single optional `Ngân sách dự kiến / buổi` (`OQ-04`)**, unchecked consent, zero initial errors, omit `kenh` for `PHU_HUYNH`) (`ISS-003`, `ISS-004`, `ISS-005`, `ISS-009`, `ISS-018`, `ISS-019`, `ISS-021`, `ISS-022`, `ISS-023`, `ISS-039`).
  3. Refactor `fe/src/app/yeu-cau-tim-gia-su/page.tsx` to share form components and align with `SubmitRequestDto` (`loaiDangKy`, `matKhau`, `ngaySinh`, `409` dup-phone login prompt) (`ISS-006`).
  4. Refactor `fe/src/components/yeu-cau/da-gui-yeu-cau.tsx` & `gia-dinh/yeu-cau/page.tsx` (one-time `?submitted=1` banner, canonical `Yêu cầu` copy, delete duplicate `Xem yêu cầu` & back CTA, add Parent `Hủy yêu cầu` modal in first 3 statuses) (`ISS-007`, `ISS-020`).
- **Dependencies:** Phase A (`Field`, `AvailabilityIntervalPicker`, `Modal`, `PageHeader`, `StatusBadge`).
- **Acceptance Criteria:** Parent can add multiple intervals on same day, cannot submit overlapping intervals or TT 29 invalid subjects, sees single optional budget & no `Học nhóm`, sees zero red errors on initial load, submits cleanly without `kenhTiepNhan`, and sees concise detail screen with working Cancel in `MOI`/`DA_TU_VAN`/`DANG_TIM_GS`.

#### Phase C — Coordinator Request Management *(Areas 03 & 04 — Effort: **M**)*
- **Objectives:** Deliver triage-optimized Request List, clean Request Detail, and properly integrated Tutor Matching workflow in both Figma and code.
- **Exact Tasks:**
  1. Update Figma frames `2431:11158`, `2431:11790` (fix clipping & breadcrumb), `2431:11239` (**delete `Ghi chú nội bộ` per `OQ-03`**, add `Hủy yêu cầu` + cancel modal, add unassigned `Nhận phụ trách` & owner-only `Bàn giao phụ trách` modal with mandatory `lyDo` per `OQ-01`), `2431:11340` (sidebar keeps `Yêu cầu` active, remove `● ☑`), and delete fake horizontal scroll bars from `2431:11917`, `13540`, `13679`, `13886` (`ISS-012`, `ISS-032`).
  2. Refactor `fe/src/app/(dashboard)/dieu-phoi/yeu-cau/page.tsx` using `PageHeader` + `DataTable` (delete fake scroll bar & bottom Info alert, all 7 status tabs, distinct status badges, row-level urgency/SLA tag, full clickable rows, live KPIs, conditional pagination) (`ISS-010`, `ISS-012`, `ISS-013`, `ISS-014`, `ISS-015`, `ISS-027`).
  3. Refactor `fe/src/components/yeu-cau/chi-tiet-yeu-cau.tsx`, `quy-trinh-stepper.tsx`, & `lib/yeu-cau/{store,data}.ts` (**2 consolidated info cards ONLY — remove `Ghi chú nội bộ` completely (`OQ-03`)**, `destructive-outline` Cancel + `ConfirmDialog` gated to first 3 statuses, **unassigned `Nhận phụ trách` + owner-only `Bàn giao phụ trách` with mandatory `lyDo` + read-only `QUAN_LY` (`OQ-01`)**, fix false `"Đã xác nhận nhu cầu"` & stepper mapping, remove decorative `→`/`·`) (`ISS-007`, `ISS-008`, `ISS-017`, `ISS-026`, `ISS-029`, `ISS-046`). *(Coordinate BE update `15.3 #1` for `lyDo` & owner-only check on `PATCH /requests/:id`.)*
  4. Refactor `fe/src/components/yeu-cau/ghep-gia-su.tsx` (remove `●` dot, bordered `TextareaField` message with focus ring, move `"Không tìm được..."` into `PageHeader`, fix tutor profile link) (`ISS-017`, `ISS-036`).
- **Dependencies:** Phase A; **can run in parallel with Phase B!**
- **Acceptance Criteria:** Zero fake progress bars; pagination hidden when `<= 8` items; all 7 statuses filterable; full rows clickable; `Ghi chú nội bộ` completely removed; `Hủy yêu cầu` unmistakably destructive & blocked outside first 3 statuses; unassigned requests claimable by any `DIEU_PHOI` and assigned requests handoff-able ONLY by current owner with mandatory `lyDo`; `"Yêu cầu"` stays active on `ghep-gia-su`.

#### Phase D — Remaining Modules & Systemic Cleanup *(Effort: **L**)*
- **Objectives:** Apply shared components and fix verified defects across Profiles (`ho-so`), Admin, Dashboard Overview, Tutor Application, and Public pages.
- **Exact Tasks:**
  1. Refactor `dieu-phoi/ho-so/page.tsx`, `chi-tiet-hoc-vien.tsx`, `tao-ho-so-modal.tsx` (adopt `DataTable` + conditional pagination, delete permanent duplicate-phone card, fix `HVxxxxx` search & all rows, reveal Parent card visibly, make consent read-only post-creation, remove spec copy) (`ISS-006`, `ISS-013`, `ISS-028`, `ISS-037`).
  2. Refactor `admin/accounts/page.tsx`, `admin/categories/page.tsx`, `admin/settings/page.tsx`, `account-dialogs.tsx`, `category-dialog.tsx` (add Accounts search/filter/conditional pagination, remove hardcoded `Chờ kích hoạt: 0`, add Subject delete confirmation, fix discarded lock reason, remove `"(mock)"`, align 4-role vs 8-role copy) (`ISS-040`, `ISS-043`, `ISS-044`).
  3. Refactor `ung-tuyen-gia-su/page.tsx` (rebuild with `Field` suite + `AvailabilityIntervalPicker` + presigned upload inputs + `matKhau` + unchecked consents) (`ISS-009`, `ISS-038`).
  4. Polish `dieu-phoi/page.tsx`, `page.tsx`, `dich-vu-hoc-phi/page.tsx`, `ho-so-gia-su/page.tsx`, `public-navbar.tsx`, `login/page.tsx`, `register/page.tsx` (fix all `<Link><Button>`, wire `/dich-vu-hoc-phi` query params, remove dead buttons & decorative punctuation, delete unused legacy files) (`ISS-030`, `ISS-041`, `ISS-042`, `ISS-043`).
- **Dependencies:** Phase A (can start `ho-so` & `admin` in parallel with Phases B/C!).

#### Phase E — Quality Assurance, Accessibility & Parity Sign-Off *(Effort: **M**)*
- **Objectives:** Verify production readiness across code, browser viewports, RBAC roles, and Figma parity.
- **Exact Tasks:**
  1. Run `npm run build:all` and ESLint/TypeScript checks.
  2. Test every role (`QUAN_LY`, `DIEU_PHOI`, `PHU_HUYNH`, `GIA_SU`, Guest) for route guards, read-only enforcement, and zero cross-role leaks.
  3. Keyboard-only & screen-reader pass (Tab order, modal focus trap, labels, contrast, zero `<Link><Button>`).
  4. Viewport check at `1440px`, `1024px`, `768px`, and `390px` (mobile drawer, card lists, availability picker, modals).
  5. Side-by-side Figma-vs-Code parity sign-off against Section 16 matrix.
- **Dependencies:** Phases B, C, D.

---

## 20. Dependencies and Risks

| Risk / Dependency | Likelihood | Impact | Mitigation |
|---|---|---|---|
| **Backend `W2-BE2` Reassignment Contract (`OQ-01`) & `501` Stubs** | High *(Verified)* | High | Keep FE mock store (`store.ts`) updated to match exact `W2-C2` DTO shapes + confirmed `OQ-01` handoff (`{ nhanVienPhuTrachId, lyDo }` & unassigned claim), and track BE ticket `15.3 #1` on `PATCH /requests/:id` before switching to Orval hooks. |
| **Figma Prototype Links Breaking Across Pages (`OQ-09`)** | Mitigated *(Verified)* | High | Verified 275+ cross-section/component/overlay/mobile/cross-role prototype edges on `Page 1`; solved via **4-Page Zero-Breakage Architecture (`14.1b`)** keeping `Sidebar` (`2431:17568`), `N01`/`B06` overlays, mobile `390px`, and all role screens co-located on Page `02` while moving atomic Design System (`01`), Dev Specs (`03`), and Archive/Backlog (`99`) onto separate pages. |
| **Scope Creep Into W3–W4 Features** | Medium | Medium | Restrict Phases A–D strictly to existing screens + shared primitives; hide `"Sắp có"` in FE (`OQ-08`) and `"Học nhóm"` in MVP (`OQ-05`). |
| **Component Migration Regressions** | Low | Medium | Keep temporary deprecated aliases on `Button` variants until all consumers migrate, then run full `next build` + typecheck. |

---

## 21. Acceptance Criteria `[Proposed]`

### UX & Interaction
- [ ] Zero fake/decorative progress bars (`↔ Cuộn ngang...`) in code or across all 5 Figma frames.
- [ ] Zero unjustified pagination controls when `total <= pageSize`; zero broken empty pages.
- [ ] Zero redundant navigation buttons (`Xem yêu cầu YC01024` removed; clickable breadcrumbs active).
- [ ] Zero initial-load red error states or in-box helper text (`"Ngân sách hợp lệ..."`, leaked spec strings, `"(mock)"`).
- [ ] All interactive table rows communicate hover + pointer + click affordance; destructive actions (`Hủy yêu cầu`, `Xóa môn`) use destructive styling + confirmation dialog.
- [ ] `Ghi chú nội bộ` completely removed from Coordinator Request Detail (FE & Figma `2431:11239`, per `OQ-03`); `Lời nhắn cho gia đình` (`ghep-gia-su`) has a visible border and clear focus ring.

### Forms & Validation
- [ ] `Số buổi/tuần` (`1–7`) and `Thời lượng/buổi` (`phút`) are separate validated structured controls.
- [ ] `AvailabilityIntervalPicker` supports adding/editing/removing multiple intervals per day, enforces `gioKetThuc > gioBatDau`, blocks same-day overlaps, and outputs ISO `thu: 1..7`.
- [ ] `Hình thức học` (`Tại nhà` / `Trực tuyến`) conditionally controls visibility and requirement of `Địa chỉ`; `"Học nhóm"` is hidden in MVP (`OQ-05`).
- [ ] `Ngân sách dự kiến / buổi` is a single optional currency field matching BE `nganSachMoiBuoi` (`OQ-04`).
- [ ] `Môn học` dynamically respects TT 29/2024 (`TIEU_HOC` → `NANG_KHIEU_KY_NANG` only).
- [ ] All intake forms start clean (no pre-filled fake persons) with PDPL consent checkboxes defaulting to unchecked (`false`).

### Navigation & Business Consistency
- [ ] `"Ghép gia sư"` and `"Chọn gia sư"` removed from sidebars (FE & Figma); `"Sắp có"` items hidden from FE sidebar while preserved on Figma (`OQ-08`); `"Yêu cầu"` stays active on `/dieu-phoi/yeu-cau/[ma]/ghep-gia-su`.
- [ ] All 7 `TrangThaiYeuCau` states are reachable via tabs/filters with visually distinct status badges.
- [ ] `RoleGuard` protects `(dashboard)`, `(family)`, and `admin` without pre-auth query leaks; `homeForRole` routes logged-in roles to real workspaces; Sign Out exists in every portal.
- [ ] `DashboardHeader` never exposes Coordinator notifications to Parents; Cancel & Reassign strictly enforce the 3-status BE gate (`MOI`, `DA_TU_VAN`, `DANG_TIM_GS`); unassigned requests can be claimed by any `DIEU_PHOI`, assigned requests can ONLY be handed off by the current owner `DIEU_PHOI` with mandatory `lyDo`, and `QUAN_LY` is strictly read-only (`OQ-01`).

### Visual, Responsive, Accessibility & Figma Parity
- [ ] Single canonical token vocabulary in `globals.css` matching Figma `Theme` 1:1; unified radii (`6/8/12px`) and button heights.
- [ ] All portals usable at `390px` mobile width with slide-over sidebar drawer and zero horizontal overflow crashes.
- [ ] Zero `<Link><Button>` violations, 100% associated `<label htmlFor>`, working `Modal` focus trap, WCAG 2.1 AA contrast (≥ 4.5:1).
- [ ] Figma cleaned of all 4 frame overlaps, stray `2431:9387`, legacy `2431:19159`, and Backlog `2431:12107` before splitting into 4 pages (`01`, `02`, `03`, `99`), with **zero broken prototype links** (`OQ-09`).

---

## 22. Business Decisions & Remaining Technical Coordination

| ID | Topic | Status | Confirmed Decision / Default |
|---|---|---|---|
| **OQ-01** | **Coordinator Request Reassignment (`Nhận phụ trách` / `Bàn giao phụ trách`)** | **`[Confirmed]`** | Unassigned requests (`nhanVienPhuTrachId == null`): **any `DIEU_PHOI`** may claim (`Nhận phụ trách`). Assigned requests: **ONLY the currently assigned `DIEU_PHOI`** may hand off (`Bàn giao phụ trách`) with **mandatory `lyDo`** (`[BE Change Needed]` on `PATCH /requests/:id`). **`QUAN_LY` stays strictly read-only in MVP.** Gated to `MOI \| DA_TU_VAN \| DANG_TIM_GS`. |
| **OQ-02** | **Coordinator & Parent Cancellation Beyond `DANG_TIM_GS`** | `[Default Locked]` | Follow `W2-C2` contract strictly: allow Cancel (`HUY`) in `MOI`, `DA_TU_VAN`, `DANG_TIM_GS` now; later-stage cancellation (`DA_DE_XUAT`, `DANG_HOC_THU`) belongs to W3 proposal/trial endpoints. |
| **OQ-03** | **Request Internal Notes (`ghiChuNoiBo`)** | **`[Confirmed]`** | **Remove `Ghi chú nội bộ` completely** from Coordinator Request Detail (both FE `chi-tiet-yeu-cau.tsx` / `store.ts` and Figma `2431:11239`). |
| **OQ-04** | **Budget Field (`nganSachMoiBuoi`)** | **`[Confirmed]`** | Merge `nganSachMin` + `nganSachMax` into **1 single optional field `Ngân sách dự kiến / buổi`**, matching BE `nganSachMoiBuoi`. |
| **OQ-05** | **Group Classes (`Học nhóm`)** | **`[Confirmed]`** | **Hide `Học nhóm` completely in MVP** (FE + active Figma forms; move `2431:12107 Chi tiết lớp nhóm` to Page `99 · Review, Backlog & Archive`). |
| **OQ-06** | **Priority / Urgency Rule on Request List** | `[Default Locked]` | Derive visual urgency badge purely from existing `ngayTiepNhan > 24h` SLA + `ngayMuonBatDau <= 7 ngày` without inventing a new DB column. |
| **OQ-07** | **Request List Search & Area Filter Support in BE** | `[BE Coordination]` | Coordinate with `W2-BE2` (`15.3 #2`) to include display names & search support on `GET /requests`; keep client-side filter compatible until API swap. |
| **OQ-08** | **Unimplemented `"Sắp có"` Sidebar Items** | **`[Confirmed]`** | **Hide `"Sắp có"` items from FE `AppSidebar`** in MVP; **keep them intact on Figma `Sidebar`** (removing only invalid sub-steps `"Ghép gia sư"` & `"Chọn gia sư"`). |
| **OQ-09** | **Figma Multi-Page Split + Pre-Split Cleanup + Cross-Role Prototype** | **`[Confirmed]`** | Clean 4 overlaps + stray `2431:9387` + archive `2431:19159` & `2431:12107` **before** splitting (`14.1a`), then split into **4 zero-breakage pages (`14.1b`)** keeping `Sidebar` (`2431:17568`), `N01`/`B06` overlays, `390px` mobile, and all cross-role journeys together on Page `02` so **0 prototype links break**. |

---

## 23. Final Recommendations & Self-Review Verification

### Recommended Execution Order
1. **Coordinate `W2-BE2` contract ticket (`15.3 #1` & `#2`):** Share the confirmed `OQ-01` reassignment rule (owner-only handoff + mandatory `lyDo` + unassigned claim by any `DIEU_PHOI`) with the backend owner while starting Phase A immediately.
2. **Execute Phase A first (Figma Pre-Split Cleanup → 4-Page Split + Design System + FE Auth/Layout/Primitives):** Cleaning the 4 Figma overlaps and moving Design System (`01`), Dev Specs (`03`), and Archive (`99`) off the product canvas while shipping `RoleGuard`, `AppSidebar` (no `"Sắp có"` clutter, `390px` drawer, Sign Out), `AppHeader`, and `AvailabilityIntervalPicker` establishes a rock-solid foundation.
3. **Run Phases B & C in parallel:** Implement Parent Request creation/detail (`Areas 01–02`) and Coordinator Request triage/detail/matching (`Areas 03–04`) across Figma Page `02` and Next.js simultaneously to maintain 100% parity.
4. **Complete Phase D & Phase E QA** before W3 feature freeze so W3 (`Ghép gia sư`, `Lớp học`) and W4 (`Buổi học`, `Tài chính`) inherit clean shared components and clean Figma libraries from day one.

### Self-Review Checklist (Master Prompt Section 14) `[Verified]`
1. Inspected entire relevant application (all 23 FE routes, layouts, sidebars, shared components, BE schema/controllers/DTOs/guards) beyond the 4 areas? **Yes.**
2. Inspected actual source code with exact file paths & line numbers? **Yes.**
3. Inspected actual Figma project (`LZg8LmKaYFfRGqSFH8gBg3`, all 2 pages, 127 frames, 69 components, 4 variable collections, prototypes, and 6 rendered screenshots)? **Yes.**
4. Identified systemic issues (fake scroll bars on 5 Figma frames, 3 duplicated sidebars, 0% `DataTable` usage, token drift, cross-role notification leak, missing guards)? **Yes.**
5. Distinguished visual, UX, contract, and business-logic problems? **Yes.**
6. Verified role permissions against BE guards & Notion Bảng 9 before recommending actions? **Yes.**
7. Identified redundant components and navigation (`Ghép gia sư`, `Xem yêu cầu YC01024`, `Chọn gia sư`, duplicate buttons/logos/sidebars)? **Yes.**
8. Proposed concrete form interactions (full `AvailabilityIntervalPicker`, split sessions/duration, conditional address, TT 29 filtering)? **Yes.**
9. Accounted for initial, loading, success, error, empty, disabled, and validation states? **Yes.**
10. Identified genuinely reusable shared components eliminating inconsistencies? **Yes.**
11. Created exact Figma-to-Code Traceability Matrix? **Yes (Section 16).**
12. Created dependency-aware phased roadmap with relative effort (`XS–XL`) & Mermaid DAG? **Yes (Section 19).**
13. Defined measurable acceptance criteria? **Yes (Section 21).**
14. Documented all unresolved business questions (`OQ-01`–`OQ-09`) instead of inventing rules? **Yes (Section 22).**
15. Avoided modifying any source code, CSS, components, routing, APIs, DB, config, or Figma nodes during planning? **Yes — ONLY created `docs/UX_UI_REDESIGN_MASTER_PLAN.md` (and plan review artifact).**

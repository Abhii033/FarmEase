# FarmEase – Farm Equipment Rental Platform

FarmEase is a full-stack MERN (MongoDB, Express.js, React, Node.js) web application that connects farmers who need agricultural machinery with equipment owners who want to rent out their tools and vehicles.

---

## Features

- **Role-Based Authentication:** Register and log in as a **Farmer** or **Equipment Owner** using JWT authentication and `bcryptjs` password hashing.
- **Equipment Marketplace:** Browse available farm machinery with search and filters (keyword, category, location, min/max daily price, and availability).
- **Equipment CRUD (Owners):** Equipment owners can add, edit, toggle availability, and delete their own machinery listings.
- **Rental Booking (Farmers):** Farmers can select start and end dates, preview inclusive day count and total rental cost, and submit booking requests with automatic date-overlap prevention.
- **Booking Management:**
  - **Farmers** can view their bookings, filter by status, and cancel `pending` or `approved` bookings.
  - **Owners** can approve or reject `pending` requests and mark `approved` bookings as `completed`.
- **Validation & Error Handling:** Request validation middleware and centralized Express error handling for invalid inputs, duplicate emails, invalid IDs, and unauthorized actions.

---

## Tech Stack

- **Frontend:** React 19, Vite 6, React Router DOM 7, CSS
- **Backend:** Node.js, Express 4, Mongoose 9
- **Database:** MongoDB Atlas
- **Authentication:** JSON Web Tokens (`jsonwebtoken`) & `bcryptjs`

---

## Project Structure

```text
FarmEase/
├── .gitignore
├── README.md
├── CODE0_AI_DOCS.md
├── client/
│   ├── .env.example
│   ├── .gitignore
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── assets/
│       │   └── equipment-placeholder.svg
│       ├── components/
│       │   ├── EquipmentCard.jsx
│       │   ├── FarmerBookingsView.jsx
│       │   ├── Navbar.jsx
│       │   ├── OwnerDashboardView.jsx
│       │   └── ProtectedRoute.jsx
│       ├── context/
│       │   └── AuthContext.jsx
│       ├── pages/
│       │   ├── EquipmentDetailPage.jsx
│       │   ├── EquipmentListPage.jsx
│       │   ├── HomePage.jsx
│       │   ├── LoginPage.jsx
│       │   ├── MyBookingsPage.jsx
│       │   └── RegisterPage.jsx
│       ├── services/
│       │   ├── api.js
│       │   ├── authService.js
│       │   ├── bookingService.js
│       │   └── equipmentService.js
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
└── server/
    ├── .env.example
    ├── .gitignore
    ├── app.js
    ├── package.json
    ├── server.js
    ├── config/
    │   └── db.js
    ├── controllers/
    │   ├── authController.js
    │   ├── bookingController.js
    │   └── equipmentController.js
    ├── middleware/
    │   ├── authMiddleware.js
    │   ├── errorMiddleware.js
    │   └── validateMiddleware.js
    ├── models/
    │   ├── Booking.js
    │   ├── Equipment.js
    │   └── User.js
    ├── routes/
    │   ├── authRoutes.js
    │   ├── bookingRoutes.js
    │   └── equipmentRoutes.js
    └── tests/
        ├── auth.test.js
        ├── booking.test.js
        └── equipment.test.js
```

---

## Setup & Installation

### 1. Prerequisites
- Node.js (v18+ recommended)
- npm
- A MongoDB Atlas cluster (or local MongoDB connection URI)

### 2. Configure Backend

```bash
cd FarmEase/server
npm install
```

Create a `.env` file in `FarmEase/server/` based on `FarmEase/server/.env.example`:

```env
PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string_here
JWT_SECRET=your_jwt_secret_here
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

Start the backend server:

```bash
npm run dev
```

The API will run at `http://localhost:5000` (health check: `GET /api/health`).

### 3. Configure Frontend

```bash
cd FarmEase/client
npm install
```

Optionally create `FarmEase/client/.env` from `FarmEase/client/.env.example`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Start the frontend development server:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## REST API Endpoints

### Health
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server & DB connection status |

### Authentication
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a farmer or owner account |
| `POST` | `/api/auth/login` | Public | Log in and receive a JWT |
| `GET` | `/api/auth/me` | Protected | Get logged-in user profile |

### Equipment
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/equipment` | Public | List equipment with search & filters |
| `GET` | `/api/equipment/my-listings` | Owner | List logged-in owner's equipment |
| `GET` | `/api/equipment/:id` | Public | Get single equipment details |
| `POST` | `/api/equipment` | Owner | Create new equipment listing |
| `PUT` | `/api/equipment/:id` | Owner | Update own equipment listing |
| `DELETE` | `/api/equipment/:id` | Owner | Delete own equipment listing |

### Bookings
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/bookings` | Farmer | Create a rental booking request |
| `GET` | `/api/bookings/my-bookings` | Farmer | View farmer's bookings |
| `GET` | `/api/bookings/owner-requests` | Owner | View requests for owner's equipment |
| `PATCH` | `/api/bookings/:id/status` | Farmer / Owner | Update booking status (`approved`, `rejected`, `cancelled`, `completed`) |

---

## Running Tests & Builds

### Backend Unit Tests
Uses Node's built-in test runner (`node --test`):

```bash
cd FarmEase/server
npm test
```

### Frontend Production Build

```bash
cd FarmEase/client
npm run build
```
